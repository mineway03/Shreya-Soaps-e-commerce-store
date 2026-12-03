import dns from 'node:dns/promises';
import net from 'node:net';
import crypto from 'node:crypto';
import type {
  DeliveryDispatchPayload,
  DeliveryDispatchResult,
  OrderRecord,
} from '../src/types.js';

export interface InternalDeliveryConfig {
  adapterMode: 'sandbox' | 'webhook';
  webhookUrl: string;
  apiKey: string;
  courierName: string;
}

function isPrivateOrBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
    if (lower.startsWith('fe80')) return true;
    if (lower.startsWith('::ffff:')) {
      const mapped = lower.replace('::ffff:', '');
      return isPrivateOrBlockedIp(mapped);
    }
    return false;
  }
  return true;
}

export async function validateWebhookUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Invalid webhook URL format.');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Webhook URL must use http:// or https:// protocol.');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('Webhook URL cannot target local or internal hostnames.');
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrBlockedIp(hostname)) {
      throw new Error('Webhook URL cannot target private or loopback IP addresses.');
    }
    return parsed;
  }

  try {
    const resolved = await dns.lookup(hostname, { all: true });
    if (resolved.length === 0) {
      throw new Error('Webhook hostname could not be resolved.');
    }
    for (const entry of resolved) {
      if (isPrivateOrBlockedIp(entry.address)) {
        throw new Error('Webhook hostname resolves to a restricted private IP address.');
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Webhook')) {
      throw err;
    }
    throw new Error('Could not verify webhook hostname DNS resolution.');
  }

  return parsed;
}

export function buildDeliveryPayload(order: {
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: OrderRecord['shippingAddress'];
  totalWeightGrams: number;
  totalItemCount: number;
  paymentStatus: OrderRecord['paymentStatus'];
  totalAmount: number;
  deliverySpeed: OrderRecord['deliverySpeed'];
  createdAt: string;
}): DeliveryDispatchPayload {
  return {
    merchantOrderId: order.orderId,
    recipientName: order.customerName,
    recipientPhone: order.customerPhone,
    recipientEmail: order.customerEmail,
    shippingAddress: order.shippingAddress,
    parcelWeightGrams: order.totalWeightGrams,
    itemCount: order.totalItemCount,
    paymentStatus: order.paymentStatus,
    codCollectAmount: order.paymentStatus === 'COD' ? order.totalAmount : 0,
    serviceLevel: order.deliverySpeed,
    dispatchedAt: order.createdAt,
  };
}

function generateTrackingCode(city: string): { trackingId: string; waybillNumber: string } {
  const cleanCity = city.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 3) || 'IND';
  const num = crypto.randomInt(100000, 999999);
  const wb = crypto.randomInt(10000000, 99999999);
  return {
    trackingId: `SHY-${cleanCity}-${num}`,
    waybillNumber: `AWB-${wb}`,
  };
}

export async function dispatchToDeliveryPartner(
  payload: DeliveryDispatchPayload,
  config: InternalDeliveryConfig
): Promise<DeliveryDispatchResult> {
  const estimatedWindow =
    payload.serviceLevel === 'express' ? '1–2 business days' : '3–5 business days';
  const generated = generateTrackingCode(payload.shippingAddress.city);
  const nowIso = new Date().toISOString();

  const effectiveWebhookUrl = (process.env.DELIVERY_WEBHOOK_URL || config.webhookUrl || '').trim();
  const effectiveApiKey = (process.env.DELIVERY_API_KEY || config.apiKey || '').trim();
  const shouldUseWebhook = config.adapterMode === 'webhook' && effectiveWebhookUrl.length > 0;

  if (shouldUseWebhook) {
    try {
      const safeUrl = await validateWebhookUrl(effectiveWebhookUrl);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Merchant-Source': 'shreya-soaps-storefront',
      };
      if (effectiveApiKey) {
        headers['Authorization'] = `Bearer ${effectiveApiKey}`;
      }

      const response = await fetch(safeUrl.toString(), {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const text = await response.text().catch(() => '');
      let parsedBody: Record<string, unknown> = {};
      try {
        parsedBody = JSON.parse(text) as Record<string, unknown>;
      } catch {
        parsedBody = {};
      }

      const trackingId =
        typeof parsedBody.trackingId === 'string' && parsedBody.trackingId.trim()
          ? parsedBody.trackingId.trim()
          : generated.trackingId;
      const waybillNumber =
        typeof parsedBody.waybillNumber === 'string' && parsedBody.waybillNumber.trim()
          ? parsedBody.waybillNumber.trim()
          : generated.waybillNumber;

      return {
        adapterMode: 'webhook',
        courierPartner: config.courierName || 'External Logistics Partner',
        trackingId,
        waybillNumber,
        estimatedWindow,
        httpStatus: response.status,
        endpointUsed: safeUrl.origin + safeUrl.pathname,
        payloadSent: payload,
        responseSummary: response.ok
          ? `Webhook accepted (${response.status})`
          : `Webhook returned ${response.status}; fallback waybill assigned`,
        dispatchedAt: nowIso,
      };
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Network error';
      return {
        adapterMode: 'webhook',
        courierPartner: config.courierName || 'External Logistics Partner',
        trackingId: generated.trackingId,
        waybillNumber: generated.waybillNumber,
        estimatedWindow,
        httpStatus: 502,
        endpointUsed: effectiveWebhookUrl,
        payloadSent: payload,
        responseSummary: `Webhook unreachable (${reason}); sandbox waybill issued`,
        dispatchedAt: nowIso,
      };
    }
  }

  return {
    adapterMode: 'sandbox',
    courierPartner: config.courierName || 'GreenLeaf Express (Sandbox)',
    trackingId: generated.trackingId,
    waybillNumber: generated.waybillNumber,
    estimatedWindow,
    httpStatus: 201,
    endpointUsed: 'sandbox://logistics.shreyasoaps.internal/v1/shipments',
    payloadSent: payload,
    responseSummary: '201 Created — Manifest registered in Sandbox Logistics Adapter',
    dispatchedAt: nowIso,
  };
}
