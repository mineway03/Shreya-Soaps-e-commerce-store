import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  EXPRESS_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  FULFILLMENT_STAGES,
  PROMO_RULES,
  SOAP_CATEGORIES,
  STANDARD_SHIPPING_FEE,
  type DeliveryConfigPublic,
  type DeliverySpeed,
  type FulfillmentStage,
  type OrderItemSnapshot,
  type OrderRecord,
  type PaymentMethod,
  type ProductReview,
  type SoapCategory,
  type SoapProduct,
} from './src/types.js';
import {
  buildDeliveryPayload,
  dispatchToDeliveryPartner,
  validateWebhookUrl,
} from './server/deliveryAdapter.js';
import { loadStore, saveStore } from './server/store.js';

const PORT = 3000;
const SESSION_SIGNING_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasscodeHash(passcode: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(passcode, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function verifyEnvPasscode(candidate: string, envPasscode: string): boolean {
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(envPasscode, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      exp: Date.now() + 12 * 60 * 60 * 1000,
      jti: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authorization required.' });
    return;
  }
  const token = header.slice(7).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Admin session expired or invalid. Please sign in again.' });
    return;
  }
  next();
}

function sanitizeImageUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return '';
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('/src/assets/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Reject invalid URLs
  }
  return '';
}

function toPublicDeliveryConfig(store: ReturnType<typeof loadStore>): DeliveryConfigPublic {
  const envUrl = (process.env.DELIVERY_WEBHOOK_URL || '').trim();
  const envKey = (process.env.DELIVERY_API_KEY || '').trim();
  const activeKey = envKey || store.deliveryConfig.apiKey || '';
  return {
    adapterMode: store.deliveryConfig.adapterMode,
    webhookUrl: envUrl || store.deliveryConfig.webhookUrl,
    courierName: store.deliveryConfig.courierName,
    hasApiKey: activeKey.length > 0,
    apiKeyHint: activeKey.length >= 4 ? `••••${activeKey.slice(-4)}` : activeKey ? '••••' : '',
    envOverrideActive: Boolean(envUrl || envKey),
  };
}

function generateOrderId(): string {
  const suffix = crypto.randomInt(1100, 9999);
  return `ORD-2026-${suffix}`;
}

function stageNoteFor(stage: FulfillmentStage, order: OrderRecord): string {
  switch (stage) {
    case 'Order Confirmed':
      return 'Order verified and botanical batch allocated.';
    case 'Packed':
      return 'Hand-wrapped in unbleached linen and cushioned in kraft honeycomb.';
    case 'Dispatched to Delivery Partner':
      return `Handed over to ${order.courierPartner} under waybill ${order.waybillNumber}.`;
    case 'Out for Delivery':
      return `Courier partner is en route to ${order.shippingAddress.city} (${order.shippingAddress.postalCode}).`;
    case 'Delivered':
      return `Delivered to ${order.customerName}. Payment status: ${order.paymentStatus}.`;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public Catalog
  app.get('/api/products', (_req, res) => {
    const store = loadStore();
    res.json({ products: store.products });
  });

  // Submit a product review
  app.post('/api/products/:id/reviews', (req, res) => {
    const store = loadStore();
    const product = store.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const { author, city, rating, comment } = req.body ?? {};
    if (typeof author !== 'string' || author.trim().length < 2 || author.trim().length > 60) {
      res.status(400).json({ error: 'Please enter your name (2–60 characters).' });
      return;
    }
    if (typeof city !== 'string' || city.trim().length < 2 || city.trim().length > 60) {
      res.status(400).json({ error: 'Please enter your city.' });
      return;
    }
    const numRating = Number(rating);
    if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5.' });
      return;
    }
    if (typeof comment !== 'string' || comment.trim().length < 5 || comment.trim().length > 500) {
      res.status(400).json({ error: 'Review comment must be 5–500 characters.' });
      return;
    }

    const review: ProductReview = {
      id: `rev-${crypto.randomBytes(4).toString('hex')}`,
      author: author.trim(),
      city: city.trim(),
      rating: numRating,
      comment: comment.trim(),
      createdAt: new Date().toISOString(),
    };

    product.reviews.unshift(review);
    product.reviewCount = product.reviews.length;
    const sum = product.reviews.reduce((acc, r) => acc + r.rating, 0);
    product.rating = Number((sum / product.reviewCount).toFixed(1));
    saveStore(store);

    res.status(201).json({ product, review });
  });

  // Validate promo code
  app.post('/api/promo/validate', (req, res) => {
    const { code, subtotal } = req.body ?? {};
    if (typeof code !== 'string' || !code.trim()) {
      res.status(400).json({ error: 'Enter a promo code.' });
      return;
    }
    const normalized = code.trim().toUpperCase();
    const rule = PROMO_RULES.find((r) => r.code === normalized);
    if (!rule) {
      res.status(404).json({ error: 'Promo code not recognized. Try SHREYA10 or FREESHIP.' });
      return;
    }
    const sub = Number(subtotal) || 0;
    if (sub < rule.minSubtotal) {
      res.status(400).json({
        error: `${rule.code} requires a minimum subtotal of ₹${rule.minSubtotal}.`,
      });
      return;
    }
    res.json({ promo: rule });
  });

  // Place Order + Auto-Dispatch to Delivery Adapter
  app.post('/api/orders', async (req, res) => {
    const store = loadStore();
    const body = req.body ?? {};

    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const customerEmail = typeof body.customerEmail === 'string' ? body.customerEmail.trim() : '';
    const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';

    if (customerName.length < 2 || customerName.length > 80) {
      res.status(400).json({ error: 'Please provide a valid full name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (customerPhone.replace(/\D/g, '').length < 8 || customerPhone.length > 22) {
      res.status(400).json({ error: 'Please provide a valid contact phone number.' });
      return;
    }

    const addr = body.shippingAddress ?? {};
    const street = typeof addr.street === 'string' ? addr.street.trim() : '';
    const city = typeof addr.city === 'string' ? addr.city.trim() : '';
    const state = typeof addr.state === 'string' ? addr.state.trim() : '';
    const postalCode = typeof addr.postalCode === 'string' ? addr.postalCode.trim() : '';
    const landmark = typeof addr.landmark === 'string' ? addr.landmark.trim() : '';

    if (street.length < 5 || city.length < 2 || state.length < 2 || postalCode.length < 4) {
      res.status(400).json({ error: 'Please complete all required shipping address fields.' });
      return;
    }

    const deliverySpeed: DeliverySpeed = body.deliverySpeed === 'express' ? 'express' : 'standard';
    const paymentMethod: PaymentMethod =
      body.paymentMethod === 'card' || body.paymentMethod === 'cod' ? body.paymentMethod : 'upi';
    const paymentStatus = paymentMethod === 'cod' ? 'COD' : 'Prepaid';

    if (!Array.isArray(body.items) || body.items.length === 0) {
      res.status(400).json({ error: 'Your shopping bag is empty.' });
      return;
    }

    // Server-authoritative line item verification & pricing
    const orderItems: OrderItemSnapshot[] = [];
    for (const rawItem of body.items) {
      const productId = typeof rawItem?.productId === 'string' ? rawItem.productId : '';
      const qty = Number(rawItem?.quantity);
      if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
        res.status(400).json({ error: 'Invalid item quantity requested.' });
        return;
      }
      const product = store.products.find((p) => p.id === productId);
      if (!product) {
        res.status(400).json({ error: 'One or more products in your bag are no longer available.' });
        return;
      }
      if (product.stock < qty) {
        res.status(400).json({
          error: `Only ${product.stock} unit(s) of ${product.name} are currently in stock.`,
        });
        return;
      }
      orderItems.push({
        productId: product.id,
        name: product.name,
        weightLabel: product.weightLabel,
        weightGrams: product.weightGrams,
        unitPrice: product.price,
        quantity: qty,
        lineTotal: product.price * qty,
        imageUrl: product.imageUrl,
      });
    }

    const subtotal = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const totalWeightGrams = orderItems.reduce(
      (sum, item) => sum + item.weightGrams * item.quantity,
      0
    );
    const totalItemCount = orderItems.reduce((sum, item) => sum + item.quantity, 0);

    let promoCode: string | undefined;
    let discountAmount = 0;
    let freeStandardShipping = subtotal >= FREE_SHIPPING_THRESHOLD;

    if (typeof body.promoCode === 'string' && body.promoCode.trim()) {
      const normalizedPromo = body.promoCode.trim().toUpperCase();
      const rule = PROMO_RULES.find((r) => r.code === normalizedPromo);
      if (rule && subtotal >= rule.minSubtotal) {
        promoCode = rule.code;
        if (rule.type === 'percent') {
          discountAmount = Math.round((subtotal * rule.value) / 100);
        } else if (rule.type === 'freeship') {
          freeStandardShipping = true;
        }
      }
    }

    const shippingFee =
      deliverySpeed === 'express'
        ? EXPRESS_SHIPPING_FEE
        : freeStandardShipping
          ? 0
          : STANDARD_SHIPPING_FEE;

    const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

    // Generate unique order ID
    let orderId = generateOrderId();
    while (store.orders.some((o) => o.orderId === orderId)) {
      orderId = generateOrderId();
    }

    const createdAt = new Date().toISOString();
    const shippingAddress = {
      street,
      city,
      state,
      postalCode,
      ...(landmark ? { landmark } : {}),
    };

    const payload = buildDeliveryPayload({
      orderId,
      customerName,
      customerPhone,
      customerEmail,
      shippingAddress,
      totalWeightGrams,
      totalItemCount,
      paymentStatus,
      totalAmount,
      deliverySpeed,
      createdAt,
    });

    const dispatchResult = await dispatchToDeliveryPartner(payload, store.deliveryConfig);

    // Decrement product stock cleanly
    for (const item of orderItems) {
      const prod = store.products.find((p) => p.id === item.productId);
      if (prod) {
        prod.stock = Math.max(0, prod.stock - item.quantity);
      }
    }

    const newOrder: OrderRecord = {
      orderId,
      trackingId: dispatchResult.trackingId,
      waybillNumber: dispatchResult.waybillNumber,
      courierPartner: dispatchResult.courierPartner,
      adapterMode: dispatchResult.adapterMode,
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      deliverySpeed,
      paymentMethod,
      paymentStatus,
      promoCode,
      subtotal,
      discountAmount,
      shippingFee,
      totalAmount,
      totalWeightGrams,
      totalItemCount,
      items: orderItems,
      currentStage: 'Order Confirmed',
      estimatedDeliveryWindow: dispatchResult.estimatedWindow,
      trackingHistory: [
        {
          stage: 'Order Confirmed',
          timestamp: createdAt,
          location: 'Shreya Soaps Atelier, Bengaluru',
          note: `Order verified & registered with ${dispatchResult.courierPartner} (${dispatchResult.trackingId}).`,
        },
      ],
      deliveryDispatch: dispatchResult,
      createdAt,
    };

    store.orders.unshift(newOrder);
    saveStore(store);

    res.status(201).json({ order: newOrder });
  });

  // Lookup single order by Order ID or Tracking ID / Waybill
  app.get('/api/orders/:lookup', (req, res) => {
    const store = loadStore();
    const query = req.params.lookup.trim().toUpperCase();
    if (!query || query.length < 4) {
      res.status(400).json({ error: 'Enter a valid Order ID or Tracking ID.' });
      return;
    }

    const order = store.orders.find(
      (o) =>
        o.orderId.toUpperCase() === query ||
        o.trackingId.toUpperCase() === query ||
        o.waybillNumber.toUpperCase() === query
    );

    if (!order) {
      res.status(404).json({
        error: `No shipment found matching "${req.params.lookup}". Try sample order ORD-2026-1042.`,
      });
      return;
    }

    res.json({ order });
  });

  // Sandbox Delivery Simulation (only advances sandbox-adapter orders for testing)
  app.post('/api/orders/:orderId/simulate-delivery', (req, res) => {
    const store = loadStore();
    const order = store.orders.find(
      (o) => o.orderId.toUpperCase() === req.params.orderId.trim().toUpperCase()
    );
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (order.adapterMode !== 'sandbox') {
      res.status(400).json({
        error: 'Simulation is only available for orders dispatched via the Sandbox Logistics Adapter.',
      });
      return;
    }

    const idx = FULFILLMENT_STAGES.indexOf(order.currentStage);
    if (idx >= FULFILLMENT_STAGES.length - 1) {
      res.json({ order, message: 'Shipment has already been delivered.' });
      return;
    }

    const nextStage = FULFILLMENT_STAGES[idx + 1];
    order.currentStage = nextStage;
    order.trackingHistory.push({
      stage: nextStage,
      timestamp: new Date().toISOString(),
      location:
        nextStage === 'Packed'
          ? 'Shreya Soaps Atelier, Bengaluru'
          : nextStage === 'Dispatched to Delivery Partner'
            ? `${order.shippingAddress.city} Regional Sorting Hub`
            : nextStage === 'Out for Delivery'
              ? `${order.shippingAddress.city} Local Dispatch Center`
              : `${order.shippingAddress.street}, ${order.shippingAddress.city}`,
      note: stageNoteFor(nextStage, order),
    });

    saveStore(store);
    res.json({ order });
  });

  // Admin Authentication Status & First-Run Bootstrap
  app.get('/api/admin/auth-status', (_req, res) => {
    const store = loadStore();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode) {
      res.json({ configured: true, mode: 'env' });
      return;
    }
    if (store.adminCredentialHash) {
      res.json({ configured: true, mode: 'claimed' });
      return;
    }
    res.json({ configured: false, mode: 'unclaimed' });
  });

  app.post('/api/admin/claim', (req, res) => {
    const store = loadStore();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode || store.adminCredentialHash) {
      res.status(409).json({ error: 'Admin passcode is already configured. Please sign in.' });
      return;
    }
    const { passcode } = req.body ?? {};
    if (typeof passcode !== 'string' || passcode.trim().length < 4 || passcode.trim().length > 64) {
      res.status(400).json({ error: 'Choose an admin passcode of 4–64 characters.' });
      return;
    }
    store.adminCredentialHash = hashPasscode(passcode.trim());
    saveStore(store);
    const token = signAdminToken();
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req, res) => {
    const store = loadStore();
    const { passcode } = req.body ?? {};
    if (typeof passcode !== 'string' || !passcode.trim()) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }
    const candidate = passcode.trim();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();

    let valid = false;
    if (envPasscode) {
      valid = verifyEnvPasscode(candidate, envPasscode);
    } else if (store.adminCredentialHash) {
      valid = verifyPasscodeHash(candidate, store.adminCredentialHash);
    } else {
      res.status(400).json({ error: 'Admin passcode has not been set up yet.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect admin passcode.' });
      return;
    }

    const token = signAdminToken();
    res.json({ token });
  });

  // Protected Admin Endpoints
  app.get('/api/admin/orders', requireAdminAuth, (_req, res) => {
    const store = loadStore();
    res.json({ orders: store.orders });
  });

  app.patch('/api/admin/orders/:orderId/status', requireAdminAuth, (req, res) => {
    const store = loadStore();
    const order = store.orders.find(
      (o) => o.orderId.toUpperCase() === req.params.orderId.trim().toUpperCase()
    );
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const { stage, note } = req.body ?? {};
    if (!FULFILLMENT_STAGES.includes(stage)) {
      res.status(400).json({ error: 'Invalid fulfillment stage.' });
      return;
    }

    const typedStage = stage as FulfillmentStage;
    order.currentStage = typedStage;
    order.trackingHistory.push({
      stage: typedStage,
      timestamp: new Date().toISOString(),
      location:
        typedStage === 'Order Confirmed' || typedStage === 'Packed'
          ? 'Shreya Soaps Atelier, Bengaluru'
          : `${order.shippingAddress.city} Delivery Hub`,
      note:
        typeof note === 'string' && note.trim()
          ? note.trim().slice(0, 200)
          : stageNoteFor(typedStage, order),
    });

    saveStore(store);
    res.json({ order });
  });

  app.post('/api/admin/products', requireAdminAuth, (req, res) => {
    const store = loadStore();
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const category = body.category as SoapCategory;
    const keyNotes = typeof body.keyNotes === 'string' ? body.keyNotes.trim() : '';
    const shortDescription =
      typeof body.shortDescription === 'string' ? body.shortDescription.trim() : '';
    const weightGrams = Number(body.weightGrams);
    const price = Number(body.price);
    const stock = Number(body.stock);

    if (name.length < 3 || name.length > 80) {
      res.status(400).json({ error: 'Product name must be 3–80 characters.' });
      return;
    }
    if (!SOAP_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Please select a valid soap category.' });
      return;
    }
    if (!Number.isFinite(weightGrams) || weightGrams < 20 || weightGrams > 5000) {
      res.status(400).json({ error: 'Weight must be between 20g and 5000g.' });
      return;
    }
    if (!Number.isFinite(price) || price < 50 || price > 25000) {
      res.status(400).json({ error: 'Price must be between ₹50 and ₹25,000.' });
      return;
    }
    if (!Number.isInteger(stock) || stock < 0 || stock > 10000) {
      res.status(400).json({ error: 'Stock must be a valid non-negative integer.' });
      return;
    }

    const fullIngredients = Array.isArray(body.fullIngredients)
      ? body.fullIngredients.filter((x: unknown) => typeof x === 'string' && x.trim()).slice(0, 20)
      : typeof body.fullIngredients === 'string'
        ? body.fullIngredients
            .split(',')
            .map((s: string) => s.trim())
            .filter(Boolean)
        : ['Saponified Olive Oil', 'Organic Coconut Oil', 'Unrefined Shea Butter'];

    const skinTypes = Array.isArray(body.skinTypes)
      ? body.skinTypes.filter((x: unknown) => typeof x === 'string' && x.trim())
      : ['All Skin Types'];

    const slug = `${name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${crypto.randomBytes(2).toString('hex')}`;

    const newProduct: SoapProduct = {
      id: `soap-${crypto.randomBytes(4).toString('hex')}`,
      slug,
      name,
      category,
      keyNotes: keyNotes || 'Cold-Process Botanical Blend',
      shortDescription:
        shortDescription ||
        'Small-batch botanical soap bar hand-poured and cold-cured for six weeks.',
      fullIngredients,
      skinTypes,
      usageNotes:
        typeof body.usageNotes === 'string' && body.usageNotes.trim()
          ? body.usageNotes.trim()
          : 'Lather gently with warm water and allow bar to dry on a slatted dish between uses.',
      weightGrams: Math.round(weightGrams),
      weightLabel:
        typeof body.weightLabel === 'string' && body.weightLabel.trim()
          ? body.weightLabel.trim()
          : `${Math.round(weightGrams)}g`,
      price: Math.round(price),
      stock,
      rating: 5.0,
      reviewCount: 0,
      imageUrl: sanitizeImageUrl(body.imageUrl),
      swatchColors: ['#5E7565', '#E8E2D5', '#8C6D53'],
      featured: Boolean(body.featured),
      badgeText: typeof body.badgeText === 'string' ? body.badgeText.trim().slice(0, 24) : undefined,
      reviews: [],
    };

    store.products.push(newProduct);
    saveStore(store);
    res.status(201).json({ product: newProduct });
  });

  app.patch('/api/admin/products/:id', requireAdminAuth, (req, res) => {
    const store = loadStore();
    const product = store.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const body = req.body ?? {};
    if (typeof body.name === 'string' && body.name.trim().length >= 3) {
      product.name = body.name.trim().slice(0, 80);
    }
    if (body.category && SOAP_CATEGORIES.includes(body.category)) {
      product.category = body.category;
    }
    if (typeof body.keyNotes === 'string' && body.keyNotes.trim()) {
      product.keyNotes = body.keyNotes.trim().slice(0, 120);
    }
    if (body.price !== undefined) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price < 50 || price > 25000) {
        res.status(400).json({ error: 'Price must be between ₹50 and ₹25,000.' });
        return;
      }
      product.price = Math.round(price);
    }
    if (body.stock !== undefined) {
      const stock = Number(body.stock);
      if (!Number.isInteger(stock) || stock < 0 || stock > 10000) {
        res.status(400).json({ error: 'Stock must be a valid non-negative integer.' });
        return;
      }
      product.stock = stock;
    }
    if (body.featured !== undefined) {
      product.featured = Boolean(body.featured);
    }

    saveStore(store);
    res.json({ product });
  });

  app.get('/api/admin/delivery-config', requireAdminAuth, (_req, res) => {
    const store = loadStore();
    res.json({ config: toPublicDeliveryConfig(store) });
  });

  app.put('/api/admin/delivery-config', requireAdminAuth, async (req, res) => {
    const store = loadStore();
    const body = req.body ?? {};
    const adapterMode = body.adapterMode === 'webhook' ? 'webhook' : 'sandbox';
    const courierName =
      typeof body.courierName === 'string' && body.courierName.trim()
        ? body.courierName.trim().slice(0, 60)
        : 'GreenLeaf Express';
    const rawWebhookUrl = typeof body.webhookUrl === 'string' ? body.webhookUrl.trim() : '';

    if (adapterMode === 'webhook' && rawWebhookUrl) {
      try {
        await validateWebhookUrl(rawWebhookUrl);
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Invalid webhook endpoint URL.',
        });
        return;
      }
    }

    store.deliveryConfig.adapterMode = adapterMode;
    store.deliveryConfig.courierName = courierName;
    if (rawWebhookUrl || adapterMode === 'sandbox') {
      store.deliveryConfig.webhookUrl = rawWebhookUrl;
    }
    if (typeof body.apiKey === 'string' && body.apiKey.trim()) {
      store.deliveryConfig.apiKey = body.apiKey.trim();
    } else if (body.clearApiKey === true) {
      store.deliveryConfig.apiKey = '';
    }

    saveStore(store);
    res.json({ config: toPublicDeliveryConfig(store) });
  });

  app.post('/api/admin/delivery-test', requireAdminAuth, async (_req, res) => {
    const store = loadStore();
    const samplePayload = buildDeliveryPayload({
      orderId: `TEST-${crypto.randomInt(1000, 9999)}`,
      customerName: 'Shreya Soaps Test Dispatch',
      customerPhone: '+91 98000 00000',
      customerEmail: 'dispatch-test@shreyasoaps.example',
      shippingAddress: {
        street: '14, Botanical Avenue, Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038',
      },
      totalWeightGrams: 300,
      totalItemCount: 3,
      paymentStatus: 'Prepaid',
      totalAmount: 980,
      deliverySpeed: 'standard',
      createdAt: new Date().toISOString(),
    });

    const result = await dispatchToDeliveryPartner(samplePayload, store.deliveryConfig);
    res.json({ result });
  });

  // Vite Dev Middleware or Static Production Build
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));
  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Shreya Soaps server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
