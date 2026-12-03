export type SoapCategory =
  | 'Herbal & Botanical'
  | 'Moisturizing & Shea'
  | 'Exfoliating & Scrub'
  | 'Sensitive Skin'
  | 'Gift Bundles';

export const SOAP_CATEGORIES: SoapCategory[] = [
  'Herbal & Botanical',
  'Moisturizing & Shea',
  'Exfoliating & Scrub',
  'Sensitive Skin',
  'Gift Bundles',
];

export type FulfillmentStage =
  | 'Order Confirmed'
  | 'Packed'
  | 'Dispatched to Delivery Partner'
  | 'Out for Delivery'
  | 'Delivered';

export const FULFILLMENT_STAGES: FulfillmentStage[] = [
  'Order Confirmed',
  'Packed',
  'Dispatched to Delivery Partner',
  'Out for Delivery',
  'Delivered',
];

export type DeliverySpeed = 'standard' | 'express';
export type PaymentMethod = 'upi' | 'card' | 'cod';
export type PaymentStatus = 'Prepaid' | 'COD';

export interface ProductReview {
  id: string;
  author: string;
  city: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface SoapProduct {
  id: string;
  slug: string;
  name: string;
  category: SoapCategory;
  keyNotes: string;
  shortDescription: string;
  fullIngredients: string[];
  skinTypes: string[];
  usageNotes: string;
  weightGrams: number;
  weightLabel: string;
  price: number;
  stock: number;
  rating: number;
  reviewCount: number;
  imageUrl: string;
  featured: boolean;
  badgeText?: string;
  swatchColors?: string[];
  reviews: ProductReview[];
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface ShippingAddress {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  landmark?: string;
}

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  weightLabel: string;
  weightGrams: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  imageUrl: string;
}

export interface TrackingEvent {
  stage: FulfillmentStage;
  timestamp: string;
  location: string;
  note: string;
}

export interface DeliveryDispatchPayload {
  merchantOrderId: string;
  recipientName: string;
  recipientPhone: string;
  recipientEmail: string;
  shippingAddress: ShippingAddress;
  parcelWeightGrams: number;
  itemCount: number;
  paymentStatus: PaymentStatus;
  codCollectAmount: number;
  serviceLevel: DeliverySpeed;
  dispatchedAt: string;
}

export interface DeliveryDispatchResult {
  adapterMode: 'sandbox' | 'webhook';
  courierPartner: string;
  trackingId: string;
  waybillNumber: string;
  estimatedWindow: string;
  httpStatus: number;
  endpointUsed: string;
  payloadSent: DeliveryDispatchPayload;
  responseSummary: string;
  dispatchedAt: string;
}

export interface OrderRecord {
  orderId: string;
  trackingId: string;
  waybillNumber: string;
  courierPartner: string;
  adapterMode: 'sandbox' | 'webhook';
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: ShippingAddress;
  deliverySpeed: DeliverySpeed;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  promoCode?: string;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  totalWeightGrams: number;
  totalItemCount: number;
  items: OrderItemSnapshot[];
  currentStage: FulfillmentStage;
  estimatedDeliveryWindow: string;
  trackingHistory: TrackingEvent[];
  deliveryDispatch: DeliveryDispatchResult;
  createdAt: string;
}

export interface DeliveryConfigPublic {
  adapterMode: 'sandbox' | 'webhook';
  webhookUrl: string;
  courierName: string;
  hasApiKey: boolean;
  apiKeyHint: string;
  envOverrideActive: boolean;
}

export const FREE_SHIPPING_THRESHOLD = 799;
export const STANDARD_SHIPPING_FEE = 69;
export const EXPRESS_SHIPPING_FEE = 149;

export interface PromoRule {
  code: string;
  description: string;
  type: 'percent' | 'freeship';
  value: number;
  minSubtotal: number;
}

export const PROMO_RULES: PromoRule[] = [
  {
    code: 'SHREYA10',
    description: '10% off your entire botanical soap order',
    type: 'percent',
    value: 10,
    minSubtotal: 0,
  },
  {
    code: 'BOTANICAL15',
    description: '15% off orders ₹999 or above',
    type: 'percent',
    value: 15,
    minSubtotal: 999,
  },
  {
    code: 'FREESHIP',
    description: 'Complimentary standard shipping on any order',
    type: 'freeship',
    value: 0,
    minSubtotal: 0,
  },
];
