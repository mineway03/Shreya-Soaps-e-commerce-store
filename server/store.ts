import fs from 'node:fs';
import path from 'node:path';
import type {
  OrderRecord,
  SoapProduct,
} from '../src/types.js';
import type { InternalDeliveryConfig } from './deliveryAdapter.js';

export interface StoreDatabase {
  products: SoapProduct[];
  orders: OrderRecord[];
  deliveryConfig: InternalDeliveryConfig;
  adminCredentialHash: string | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid store path configuration');
}

const SEED_PRODUCTS: SoapProduct[] = [
  {
    id: 'soap-tulsi-neem',
    slug: 'tulsi-wild-neem-bar',
    name: 'Tulsi & Wild Neem Bar',
    category: 'Herbal & Botanical',
    keyNotes: 'Holy Basil · Cold-Pressed Neem · Rosemary',
    shortDescription:
      'Clarifying herbal bar steeped with sun-dried tulsi leaves and unrefined neem oil to rebalance blemish-prone skin without stripping moisture.',
    fullIngredients: [
      'Saponified Extra Virgin Olive Oil',
      'Organic Coconut Oil',
      'Cold-Pressed Wild Neem Seed Oil',
      'Unrefined Shea Butter',
      'Crushed Sacred Tulsi Leaf',
      'Steam-Distilled Rosemary & Tea Tree Essential Oils',
      'French Green Illite Clay',
    ],
    skinTypes: ['Oily', 'Combination', 'Blemish-Prone'],
    usageNotes:
      'Lather gently between damp palms for 20 seconds. Rest the bar on a slatted wooden soap dish away from standing water to extend its 6-week cure longevity.',
    weightGrams: 100,
    weightLabel: '100g',
    price: 340,
    stock: 28,
    rating: 4.9,
    reviewCount: 2,
    imageUrl: '/src/assets/images/soap_tulsi_neem_1796300492741.jpg',
    featured: true,
    badgeText: 'Bestseller',
    reviews: [
      {
        id: 'rev-1',
        author: 'Ananya Deshmukh',
        city: 'Pune',
        rating: 5,
        comment:
          'Earthy, crisp herbal aroma and zero tight feeling afterward. Cleared my humid-weather breakouts in two weeks.',
        createdAt: '2026-11-12T09:30:00.000Z',
      },
      {
        id: 'rev-2',
        author: 'Rohan Kulkarni',
        city: 'Bengaluru',
        rating: 5,
        comment:
          'Rich creamy lather that lasts surprisingly long. Feels like stepping into a botanical greenhouse.',
        createdAt: '2026-11-24T14:15:00.000Z',
      },
    ],
  },
  {
    id: 'soap-shea-oat',
    slug: 'raw-shea-honey-oat-bar',
    name: 'Raw Shea & Honey Oat Bar',
    category: 'Moisturizing & Shea',
    keyNotes: 'Unrefined Shea · Colloidal Oats · Wild Honey',
    shortDescription:
      'Ultra-creamy barrier-repair bar formulated with 32% raw West African shea butter, soothing colloidal oatmeal, and raw forest honey.',
    fullIngredients: [
      'Unrefined Raw Shea Butter (32%)',
      'Cold-Pressed Sweet Almond Oil',
      'Saponified Olive Pomace & Castor Oils',
      'Finely Milled Colloidal Oatmeal',
      'Raw Multiflora Forest Honey',
      'Warm Vanilla Bean Infusion',
    ],
    skinTypes: ['Dry', 'Dehydrated', 'Normal'],
    usageNotes:
      'Ideal for daily morning and winter showers. Gently massage directly onto damp skin for light oat-silk conditioning.',
    weightGrams: 120,
    weightLabel: '120g',
    price: 380,
    stock: 34,
    rating: 4.8,
    reviewCount: 2,
    imageUrl: '/src/assets/images/soap_shea_oat_1796300492986.jpg',
    featured: true,
    badgeText: 'Winter Favorite',
    reviews: [
      {
        id: 'rev-3',
        author: 'Meera Iyer',
        city: 'Chennai',
        rating: 5,
        comment:
          'My dry winter skin usually flakes after showering, but this bar leaves a soft satin finish.',
        createdAt: '2026-11-18T11:20:00.000Z',
      },
      {
        id: 'rev-4',
        author: 'Kabir Malhotra',
        city: 'New Delhi',
        rating: 5,
        comment:
          'Subtle warm honey scent, never overpowering. Even my kids love how creamy the lather is.',
        createdAt: '2026-11-27T17:45:00.000Z',
      },
    ],
  },
  {
    id: 'soap-coffee-clay',
    slug: 'roasted-arabica-french-clay-scrub',
    name: 'Roasted Arabica & French Clay Scrub',
    category: 'Exfoliating & Scrub',
    keyNotes: 'Coorg Arabica · Red Illite Clay · Sweet Orange',
    shortDescription:
      'Invigorating polish bar blending micro-ground Coorg roasted coffee beans and mineral-rich French clay to smooth rough patches and awaken tired skin.',
    fullIngredients: [
      'Saponified Coconut & Rice Bran Oils',
      'Unrefined Cocoa Butter',
      'Micro-Ground Coorg Arabica Coffee',
      'French Red & Kaolin Clays',
      'Cold-Pressed Sweet Orange Peel Oil',
      'Ceylon Cinnamon Leaf Essential Oil',
    ],
    skinTypes: ['Normal', 'Oily', 'Rough Texture'],
    usageNotes:
      'Use 2–3 times weekly on body, elbows, and heels in gentle circular motions. Avoid delicate facial areas.',
    weightGrams: 110,
    weightLabel: '110g',
    price: 360,
    stock: 22,
    rating: 4.9,
    reviewCount: 1,
    imageUrl: '/src/assets/images/soap_coffee_clay_1796300493394.jpg',
    featured: true,
    reviews: [
      {
        id: 'rev-5',
        author: 'Devika Nair',
        city: 'Kochi',
        rating: 5,
        comment:
          'Smells like fresh morning espresso with a hint of orange peel. Exfoliates evenly without scratching.',
        createdAt: '2026-11-20T07:50:00.000Z',
      },
    ],
  },
  {
    id: 'soap-chamomile-milk',
    slug: 'chamomile-almond-milk-bar',
    name: 'Chamomile & Almond Milk Bar',
    category: 'Sensitive Skin',
    keyNotes: 'Roman Chamomile · Almond Milk · Shea Butter',
    shortDescription:
      'Essential-oil-light botanical bar steeped in organic chamomile tea and fresh pressed almond milk for reactive, delicate, or eczema-prone skin.',
    fullIngredients: [
      'Steeped Roman Chamomile Hydrosol',
      'Fresh Cold-Pressed Sweet Almond Milk',
      'Saponified Extra Virgin Olive Oil',
      'Organic Shea & Kokum Butters',
      'Calendula Petal Infusion',
      'White Kaolin Clay',
    ],
    skinTypes: ['Sensitive', 'Reactive', 'Dry'],
    usageNotes:
      'Ultra-mild pH-balanced cure suitable for facial cleansing and sensitive skin routines. Fragrance-free except for natural chamomile blossoms.',
    weightGrams: 100,
    weightLabel: '100g',
    price: 390,
    stock: 19,
    rating: 4.9,
    reviewCount: 1,
    imageUrl: '/src/assets/images/soap_chamomile_milk_1796300493215.jpg',
    featured: false,
    badgeText: 'Fragrance-Light',
    reviews: [
      {
        id: 'rev-6',
        author: 'Priya Sengupta',
        city: 'Kolkata',
        rating: 5,
        comment:
          'Finally an artisanal bar that does not irritate my rosacea-prone cheeks. Calming and silky.',
        createdAt: '2026-11-29T10:10:00.000Z',
      },
    ],
  },
  {
    id: 'soap-botanical-trio',
    slug: 'botanical-trio-pack-of-3',
    name: 'The Botanical Trio (Pack of 3)',
    category: 'Gift Bundles',
    keyNotes: 'Lavender & Oat · Rosemary & Mint · Bergamot & Sage',
    shortDescription:
      'Three signature 100g seasonal cold-process bars wrapped in unbleached cotton linen bands, tied with jute twine inside a recyclable kraft keepsake box.',
    fullIngredients: [
      'Bar 1: Lavender & Oat (Olive Oil, Shea Butter, French Lavender, Colloidal Oats)',
      'Bar 2: Rosemary & Mint (Coconut Oil, Kokum Butter, Garden Rosemary, Peppermint)',
      'Bar 3: Bergamot & Sage (Sweet Almond Oil, Castor Oil, Calabrian Bergamot, Clary Sage)',
    ],
    skinTypes: ['All Skin Types', 'Gifting'],
    usageNotes:
      'Presented gift-ready with a handwritten-style botanical care card and zero single-use plastics.',
    weightGrams: 300,
    weightLabel: '3 × 100g (300g)',
    price: 980,
    stock: 16,
    rating: 5.0,
    reviewCount: 2,
    imageUrl: '/src/assets/images/soap_gift_bundle_1796300496099.jpg',
    featured: true,
    badgeText: 'Save 12%',
    reviews: [
      {
        id: 'rev-7',
        author: 'Siddharth Rao',
        city: 'Hyderabad',
        rating: 5,
        comment:
          'Ordered three boxes for family Diwali gifting. The linen wrapping and eucalyptus sprig looked thoughtful straight out of the parcel.',
        createdAt: '2026-11-15T16:40:00.000Z',
      },
      {
        id: 'rev-8',
        author: 'Nandini Verma',
        city: 'Jaipur',
        rating: 5,
        comment:
          'Bergamot & Sage is my new favorite morning scent. Box arrived intact with zero plastic.',
        createdAt: '2026-12-01T08:05:00.000Z',
      },
    ],
  },
  {
    id: 'soap-apothecary-six',
    slug: 'grand-apothecary-pack-of-6',
    name: 'The Grand Apothecary Box (Pack of 6)',
    category: 'Gift Bundles',
    keyNotes: '6 Artisanal Bars · Cedar Soap Deck Included',
    shortDescription:
      'Our complete six-bar pantry collection featuring Tulsi & Neem, Raw Shea & Oat, Roasted Arabica, Chamomile Milk, Lavender & Oat, and Bergamot & Sage plus a slatted cedar soap tray.',
    fullIngredients: [
      '1× Tulsi & Wild Neem Bar (100g)',
      '1× Raw Shea & Honey Oat Bar (120g)',
      '1× Roasted Arabica & French Clay Scrub (110g)',
      '1× Chamomile & Almond Milk Bar (100g)',
      '1× Lavender & Oat Calming Bar (100g)',
      '1× Bergamot & Clary Sage Bar (100g)',
      '1× Hand-Oiled Cedar Wood Draining Soap Dish',
    ],
    skinTypes: ['All Skin Types', 'Household & Gifting'],
    usageNotes:
      'Store unused bars in a cool, dry linen drawer; their natural botanical aroma deepens gently over time.',
    weightGrams: 630,
    weightLabel: '6 Bars (630g)',
    price: 1850,
    stock: 11,
    rating: 5.0,
    reviewCount: 1,
    imageUrl: '',
    swatchColors: ['#6E846C', '#EAE1CE', '#7B5843', '#F2EDE2', '#A89F91', '#486051'],
    featured: false,
    badgeText: 'Best Value · Pack of 6',
    reviews: [
      {
        id: 'rev-9',
        author: 'Aarti Menon',
        city: 'Mumbai',
        rating: 5,
        comment:
          'Stocked up for the whole quarter. Having the wooden draining tray included kept every bar firm till the last sliver.',
        createdAt: '2026-11-30T19:15:00.000Z',
      },
    ],
  },
];

const SEED_ORDERS: OrderRecord[] = [
  {
    orderId: 'ORD-2026-1042',
    trackingId: 'SHY-BLR-904218',
    waybillNumber: 'AWB-77419023',
    courierPartner: 'GreenLeaf Express (Sandbox)',
    adapterMode: 'sandbox',
    customerName: 'Aarav Sharma',
    customerEmail: 'aarav.sharma@example.com',
    customerPhone: '+91 98450 11234',
    shippingAddress: {
      street: '42, 12th Main Road, HAL 2nd Stage, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560038',
      landmark: 'Near Botanical Park Gate',
    },
    deliverySpeed: 'express',
    paymentMethod: 'upi',
    paymentStatus: 'Prepaid',
    promoCode: 'SHREYA10',
    subtotal: 1360,
    discountAmount: 136,
    shippingFee: 149,
    totalAmount: 1373,
    totalWeightGrams: 420,
    totalItemCount: 2,
    items: [
      {
        productId: 'soap-botanical-trio',
        name: 'The Botanical Trio (Pack of 3)',
        weightLabel: '3 × 100g (300g)',
        weightGrams: 300,
        unitPrice: 980,
        quantity: 1,
        lineTotal: 980,
        imageUrl: '/src/assets/images/soap_gift_bundle_1796300496099.jpg',
      },
      {
        productId: 'soap-shea-oat',
        name: 'Raw Shea & Honey Oat Bar',
        weightLabel: '120g',
        weightGrams: 120,
        unitPrice: 380,
        quantity: 1,
        lineTotal: 380,
        imageUrl: '/src/assets/images/soap_shea_oat_1796300492986.jpg',
      },
    ],
    currentStage: 'Dispatched to Delivery Partner',
    estimatedDeliveryWindow: '1–2 business days',
    trackingHistory: [
      {
        stage: 'Order Confirmed',
        timestamp: '2026-12-02T09:15:00.000Z',
        location: 'Shreya Soaps Atelier, Bengaluru',
        note: 'Order verified and botanical batch allocated.',
      },
      {
        stage: 'Packed',
        timestamp: '2026-12-02T13:40:00.000Z',
        location: 'Shreya Soaps Atelier, Bengaluru',
        note: 'Hand-wrapped in unbleached linen and cushioned in kraft honeycomb.',
      },
      {
        stage: 'Dispatched to Delivery Partner',
        timestamp: '2026-12-03T07:30:00.000Z',
        location: 'Bengaluru South Sorting Hub',
        note: 'Handed over to GreenLeaf Express under waybill AWB-77419023.',
      },
    ],
    deliveryDispatch: {
      adapterMode: 'sandbox',
      courierPartner: 'GreenLeaf Express (Sandbox)',
      trackingId: 'SHY-BLR-904218',
      waybillNumber: 'AWB-77419023',
      estimatedWindow: '1–2 business days',
      httpStatus: 201,
      endpointUsed: 'sandbox://logistics.shreyasoaps.internal/v1/shipments',
      payloadSent: {
        merchantOrderId: 'ORD-2026-1042',
        recipientName: 'Aarav Sharma',
        recipientPhone: '+91 98450 11234',
        recipientEmail: 'aarav.sharma@example.com',
        shippingAddress: {
          street: '42, 12th Main Road, HAL 2nd Stage, Indiranagar',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
          landmark: 'Near Botanical Park Gate',
        },
        parcelWeightGrams: 420,
        itemCount: 2,
        paymentStatus: 'Prepaid',
        codCollectAmount: 0,
        serviceLevel: 'express',
        dispatchedAt: '2026-12-02T09:15:00.000Z',
      },
      responseSummary: '201 Created — Manifest registered in Sandbox Logistics Adapter',
      dispatchedAt: '2026-12-02T09:15:05.000Z',
    },
    createdAt: '2026-12-02T09:15:00.000Z',
  },
];

function createDefaultStore(): StoreDatabase {
  return {
    products: SEED_PRODUCTS,
    orders: SEED_ORDERS,
    deliveryConfig: {
      adapterMode: process.env.DELIVERY_WEBHOOK_URL ? 'webhook' : 'sandbox',
      webhookUrl: process.env.DELIVERY_WEBHOOK_URL || '',
      apiKey: '',
      courierName: 'GreenLeaf Express',
    },
    adminCredentialHash: null,
  };
}

let cachedStore: StoreDatabase | null = null;

export function loadStore(): StoreDatabase {
  if (cachedStore) return cachedStore;

  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as StoreDatabase;
      if (Array.isArray(parsed.products) && Array.isArray(parsed.orders)) {
        cachedStore = parsed;
        return cachedStore;
      }
    }
  } catch {
    // Fall back to fresh seed store if file is unreadable
  }

  cachedStore = createDefaultStore();
  saveStore(cachedStore);
  return cachedStore;
}

export function saveStore(store: StoreDatabase): void {
  cachedStore = store;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, `store.${process.pid}.tmp.json`);
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}
