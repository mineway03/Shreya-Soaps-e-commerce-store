import { useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, CreditCard, PackageCheck, ShieldCheck, Truck, X } from 'lucide-react';
import {
  EXPRESS_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
  type CartItem,
  type DeliverySpeed,
  type OrderRecord,
  type PaymentMethod,
  type PromoRule,
  type SoapProduct,
} from '../types';

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: SoapProduct[];
  appliedPromo: PromoRule | null;
  onOrderPlaced: (order: OrderRecord) => void;
  onTrackOrder: (orderId: string) => void;
}

type CheckoutStep = 'address' | 'payment' | 'confirmed';

export function CheckoutModal({
  open,
  onClose,
  cart,
  products,
  appliedPromo,
  onOrderPlaced,
  onTrackOrder,
}: CheckoutModalProps) {
  const [step, setStep] = useState<CheckoutStep>('address');

  // Step 1: Customer & Address
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateRegion, setStateRegion] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [landmark, setLandmark] = useState('');

  // Step 2: Delivery & Payment
  const [deliverySpeed, setDeliverySpeed] = useState<DeliverySpeed>('standard');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [upiId, setUpiId] = useState('customer@okaxis');
  const [cardLast4, setCardLast4] = useState('4242');

  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  if (!open) return null;

  const lineItems = cart
    .map((ci) => {
      const product = products.find((p) => p.id === ci.productId);
      return product ? { ...ci, product } : null;
    })
    .filter((item): item is { productId: string; quantity: number; product: SoapProduct } =>
      Boolean(item)
    );

  const subtotal = lineItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const totalWeight = lineItems.reduce(
    (sum, item) => sum + item.product.weightGrams * item.quantity,
    0
  );

  const discountAmount =
    appliedPromo && subtotal >= appliedPromo.minSubtotal && appliedPromo.type === 'percent'
      ? Math.round((subtotal * appliedPromo.value) / 100)
      : 0;

  const freeStandard =
    subtotal >= FREE_SHIPPING_THRESHOLD || appliedPromo?.type === 'freeship';

  const shippingFee =
    deliverySpeed === 'express'
      ? EXPRESS_SHIPPING_FEE
      : freeStandard
        ? 0
        : STANDARD_SHIPPING_FEE;

  const grandTotal = Math.max(0, subtotal - discountAmount + shippingFee);

  const handleAddressContinue = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (customerName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (customerPhone.replace(/\D/g, '').length < 8) {
      setFormError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (street.trim().length < 5 || city.trim().length < 2 || stateRegion.trim().length < 2) {
      setFormError('Please enter your complete street address, city, and state.');
      return;
    }
    if (postalCode.trim().length < 4) {
      setFormError('Please enter a valid postal or PIN code.');
      return;
    }

    setStep('payment');
  };

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          shippingAddress: {
            street: street.trim(),
            city: city.trim(),
            state: stateRegion.trim(),
            postalCode: postalCode.trim(),
            landmark: landmark.trim(),
          },
          deliverySpeed,
          paymentMethod,
          promoCode: appliedPromo?.code,
          items: lineItems.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Could not place order. Please review your details.');
      } else if (data.order) {
        setConfirmedOrder(data.order);
        setStep('confirmed');
        onOrderPlaced(data.order);
      }
    } catch {
      setFormError('Network error while connecting to checkout & delivery server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Checkout"
    >
      <div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#E3E0D8] bg-[#FAF8F4] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E3E0D8] bg-white px-6 py-4 sm:px-8">
          <div>
            <p className="text-xs font-medium text-[#2D4F3E]">Shreya Soaps Checkout</p>
            <h2 className="font-display text-xl font-semibold text-[#1F2421]">
              {step === 'address' && '1. Contact & Delivery Address'}
              {step === 'payment' && '2. Courier Speed & Payment'}
              {step === 'confirmed' && 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] text-[#1F2421] hover:border-[#2D4F3E] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === 'confirmed' && confirmedOrder ? (
          <div className="p-6 sm:p-8">
            <div className="rounded-xl border border-[#C9D6CE] bg-white p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#2D4F3E]" />
                  <div>
                    <h3 className="font-display text-2xl font-semibold text-[#1F2421]">
                      Thank you, {confirmedOrder.customerName}
                    </h3>
                    <p className="mt-1 text-sm text-[#5C635E]">
                      Your parcel has been logged with{' '}
                      <span className="font-medium text-[#1F2421]">
                        {confirmedOrder.courierPartner}
                      </span>{' '}
                      for {confirmedOrder.estimatedDeliveryWindow}.
                    </p>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs text-[#5C635E]">Order ID</p>
                  <p className="font-mono text-sm font-semibold text-[#1F2421]">
                    {confirmedOrder.orderId}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 border-y border-[#F1EFE9] py-4 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-[#5C635E]">Tracking Number</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-[#2D4F3E]">
                    {confirmedOrder.trackingId}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#5C635E]">Waybill</p>
                  <p className="mt-0.5 font-mono text-sm font-medium text-[#1F2421]">
                    {confirmedOrder.waybillNumber}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#5C635E]">Payment Status</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#1F2421]">
                    {confirmedOrder.paymentStatus} ·{' '}
                    <span className="tabular-nums">₹{confirmedOrder.totalAmount}</span>
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#5C635E]">Estimated Window</p>
                  <p className="mt-0.5 text-sm font-medium text-[#1F2421]">
                    {confirmedOrder.estimatedDeliveryWindow}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-[#5C635E]">
                    Shipping To
                  </h4>
                  <p className="mt-2 text-sm text-[#1F2421]">{confirmedOrder.customerName}</p>
                  <p className="text-sm text-[#5C635E]">{confirmedOrder.shippingAddress.street}</p>
                  <p className="text-sm text-[#5C635E]">
                    {confirmedOrder.shippingAddress.city}, {confirmedOrder.shippingAddress.state}{' '}
                    {confirmedOrder.shippingAddress.postalCode}
                  </p>
                  {confirmedOrder.shippingAddress.landmark && (
                    <p className="mt-1 text-xs text-[#5C635E]">
                      Landmark: {confirmedOrder.shippingAddress.landmark}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-[#5C635E]">
                    {confirmedOrder.customerPhone} · {confirmedOrder.customerEmail}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-[#5C635E]">
                    Itemized Summary ({confirmedOrder.totalWeightGrams}g)
                  </h4>
                  <ul className="mt-2 space-y-1.5 text-sm">
                    {confirmedOrder.items.map((item) => (
                      <li key={item.productId} className="flex justify-between text-[#1F2421]">
                        <span>
                          {item.name} × {item.quantity}
                        </span>
                        <span className="tabular-nums font-medium">₹{item.lineTotal}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 space-y-1 border-t border-[#F1EFE9] pt-2 text-xs text-[#5C635E]">
                    {confirmedOrder.discountAmount > 0 && (
                      <div className="flex justify-between text-[#2D4F3E]">
                        <span>Discount ({confirmedOrder.promoCode})</span>
                        <span className="tabular-nums">-₹{confirmedOrder.discountAmount}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Shipping ({confirmedOrder.deliverySpeed})</span>
                      <span className="tabular-nums">
                        {confirmedOrder.shippingFee === 0 ? 'Free' : `₹${confirmedOrder.shippingFee}`}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-semibold text-[#1F2421]">
                      <span>Total</span>
                      <span className="tabular-nums">₹{confirmedOrder.totalAmount}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1EFE9] pt-5">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-5 text-xs font-semibold text-[#1F2421] hover:border-[#2D4F3E] cursor-pointer"
                >
                  Continue Shopping
                </button>
                <button
                  type="button"
                  onClick={() => onTrackOrder(confirmedOrder.orderId)}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#2D4F3E] px-6 text-xs font-semibold text-white hover:bg-[#213B2E] cursor-pointer"
                >
                  <PackageCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Track This Shipment</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-12">
            {/* Left Form Column */}
            <div className="lg:col-span-7">
              {step === 'address' ? (
                <form onSubmit={handleAddressContinue} className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#1F2421]">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="e.g. Meera Iyer"
                        className="mt-1.5 h-11 w-full rounded-lg border border-[#E3E0D8] bg-white px-3.5 text-sm text-[#1F2421] focus:border-[#2D4F3E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1F2421]">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="meera@example.com"
                        className="mt-1.5 h-11 w-full rounded-lg border border-[#E3E0D8] bg-white px-3.5 text-sm text-[#1F2421] focus:border-[#2D4F3E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1F2421]">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+91 98450 12345"
                        className="mt-1.5 h-11 w-full rounded-lg border border-[#E3E0D8] bg-white px-3.5 text-sm text-[#1F2421] focus:border-[#2D4F3E] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="border-t border-[#E3E0D8] pt-4">
                    <label className="block text-xs font-semibold text-[#1F2421]">
                      Street Address / Apartment *
                    </label>
                    <input
                      type="text"
                      required
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      placeholder="House/Flat No., Street, Locality"
                      className="mt-1.5 h-11 w-full rounded-lg border border-[#E3E0D8] bg-white px-3.5 text-sm text-[#1F2421] focus:border-[#2D4F3E] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#1F2421]">City *</label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Bengaluru"
                        className="mt-1.5 h-11 w-full rounded-lg border border-[#E3E0D8] bg-white px-3.5 text-sm text-[#1F2421] focus:border-[#2D4F3E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1F2421]">
                        State / Region *
                      </label>
                      <input
                        type="text"
                        required
                        value={stateRegion}
                        onChange={(e) => setStateRegion(e.target.value)}
                        placeholder="Karnataka"
                        className="mt-1.5 h-11 w-full rounded-lg border border-[#E3E0D8] bg-white px-3.5 text-sm text-[#1F2421] focus:border-[#2D4F3E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1F2421]">
                        PIN / Postal Code *
                      </label>
                      <input
                        type="text"
                        required
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="560038"
                        className="mt-1.5 h-11 w-full rounded-lg border border-[#E3E0D8] bg-white px-3.5 text-sm text-[#1F2421] tabular-nums focus:border-[#2D4F3E] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1F2421]">
                      Delivery Landmark / Instructions (Optional)
                    </label>
                    <input
                      type="text"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      placeholder="Near park gate, leave with security if away"
                      className="mt-1.5 h-11 w-full rounded-lg border border-[#E3E0D8] bg-white px-3.5 text-sm text-[#1F2421] focus:border-[#2D4F3E] focus:outline-none"
                    />
                  </div>

                  {formError && <p className="text-xs font-medium text-[#9B3B32]">{formError}</p>}

                  <button
                    type="submit"
                    className="h-12 w-full rounded-lg bg-[#2D4F3E] text-sm font-semibold text-white transition-colors hover:bg-[#213B2E] cursor-pointer"
                  >
                    Continue to Delivery & Payment
                  </button>
                </form>
              ) : (
                <form onSubmit={handlePlaceOrder} className="space-y-6">
                  <div>
                    <button
                      type="button"
                      onClick={() => setStep('address')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2D4F3E] hover:underline cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Edit Shipping Address</span>
                    </button>
                  </div>

                  {/* Delivery Speed */}
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-[#1F2421]">
                      <Truck className="h-4 w-4 text-[#2D4F3E]" aria-hidden="true" />
                      <span>Select Delivery Speed</span>
                    </h3>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setDeliverySpeed('standard')}
                        className={`rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                          deliverySpeed === 'standard'
                            ? 'border-[#2D4F3E] bg-white ring-1 ring-[#2D4F3E]'
                            : 'border-[#E3E0D8] bg-white/60 hover:border-[#2D4F3E]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between text-sm font-semibold text-[#1F2421]">
                          <span>Standard Delivery</span>
                          <span className="tabular-nums">
                            {freeStandard ? 'Free' : `₹${STANDARD_SHIPPING_FEE}`}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#5C635E]">3–5 business days · Tracked</p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeliverySpeed('express')}
                        className={`rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                          deliverySpeed === 'express'
                            ? 'border-[#2D4F3E] bg-white ring-1 ring-[#2D4F3E]'
                            : 'border-[#E3E0D8] bg-white/60 hover:border-[#2D4F3E]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between text-sm font-semibold text-[#1F2421]">
                          <span>Express Air Courier</span>
                          <span className="tabular-nums">₹{EXPRESS_SHIPPING_FEE}</span>
                        </div>
                        <p className="mt-1 text-xs text-[#5C635E]">1–2 business days · Priority</p>
                      </button>
                    </div>
                  </div>

                  {/* Payment Method (Sandbox) */}
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-[#1F2421]">
                      <CreditCard className="h-4 w-4 text-[#2D4F3E]" aria-hidden="true" />
                      <span>Payment Method (Sandbox)</span>
                    </h3>
                    <div className="mt-3 space-y-2.5">
                      <label
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                          paymentMethod === 'upi'
                            ? 'border-[#2D4F3E] bg-white ring-1 ring-[#2D4F3E]'
                            : 'border-[#E3E0D8] bg-white/60'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === 'upi'}
                          onChange={() => setPaymentMethod('upi')}
                          className="mt-1 accent-[#2D4F3E]"
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-[#1F2421]">
                              UPI / Digital Wallet (Instant Prepaid)
                            </span>
                            <span className="text-xs font-medium text-[#2D4F3E]">Prepaid</span>
                          </div>
                          {paymentMethod === 'upi' && (
                            <input
                              type="text"
                              value={upiId}
                              onChange={(e) => setUpiId(e.target.value)}
                              placeholder="Enter UPI ID (sandbox)"
                              aria-label="Sandbox UPI ID"
                              className="mt-2.5 h-9 w-full rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-3 text-xs text-[#1F2421]"
                            />
                          )}
                        </div>
                      </label>

                      <label
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                          paymentMethod === 'card'
                            ? 'border-[#2D4F3E] bg-white ring-1 ring-[#2D4F3E]'
                            : 'border-[#E3E0D8] bg-white/60'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === 'card'}
                          onChange={() => setPaymentMethod('card')}
                          className="mt-1 accent-[#2D4F3E]"
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-[#1F2421]">
                              Credit / Debit Card (Sandbox)
                            </span>
                            <span className="text-xs font-medium text-[#2D4F3E]">Prepaid</span>
                          </div>
                          {paymentMethod === 'card' && (
                            <div className="mt-2.5 grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={`•••• •••• •••• ${cardLast4}`}
                                onChange={(e) =>
                                  setCardLast4(e.target.value.replace(/\D/g, '').slice(-4) || '4242')
                                }
                                aria-label="Sandbox card preview"
                                className="h-9 rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-3 text-xs tabular-nums text-[#1F2421]"
                              />
                              <input
                                type="text"
                                defaultValue="08/29"
                                aria-label="Sandbox card expiry"
                                className="h-9 rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-3 text-xs tabular-nums text-[#1F2421]"
                              />
                            </div>
                          )}
                        </div>
                      </label>

                      <label
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                          paymentMethod === 'cod'
                            ? 'border-[#2D4F3E] bg-white ring-1 ring-[#2D4F3E]'
                            : 'border-[#E3E0D8] bg-white/60'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === 'cod'}
                          onChange={() => setPaymentMethod('cod')}
                          className="mt-1 accent-[#2D4F3E]"
                        />
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-[#1F2421]">
                              Cash on Delivery (COD)
                            </span>
                            <span className="text-xs font-medium text-[#5C635E]">Pay at Doorstep</span>
                          </div>
                          <p className="mt-1 text-xs text-[#5C635E]">
                            Pay ₹{grandTotal} via cash or courier QR upon delivery to{' '}
                            {city || 'your address'}.
                          </p>
                        </div>
                      </label>
                    </div>
                  </div>

                  {formError && <p className="text-xs font-medium text-[#9B3B32]">{formError}</p>}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-12 w-full rounded-lg bg-[#2D4F3E] text-sm font-semibold text-white transition-colors hover:bg-[#213B2E] disabled:opacity-60 cursor-pointer"
                  >
                    {submitting
                      ? 'Confirming & Dispatching to Courier...'
                      : `Place Order · ₹${grandTotal}`}
                  </button>
                </form>
              )}
            </div>

            {/* Right Summary Column */}
            <aside className="rounded-xl border border-[#E3E0D8] bg-white p-5 lg:col-span-5 h-fit">
              <h3 className="font-display text-lg font-semibold text-[#1F2421]">Order Summary</h3>
              <ul className="mt-4 divide-y divide-[#F1EFE9] text-sm">
                {lineItems.map(({ product, quantity }) => (
                  <li key={product.id} className="flex justify-between py-2.5 first:pt-0">
                    <div className="pr-3">
                      <p className="font-medium text-[#1F2421]">
                        {product.name} × {quantity}
                      </p>
                      <p className="text-xs text-[#5C635E]">{product.weightLabel}</p>
                    </div>
                    <span className="font-semibold text-[#1F2421] tabular-nums">
                      ₹{product.price * quantity}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 space-y-2 border-t border-[#E3E0D8] pt-4 text-sm">
                <div className="flex justify-between text-[#5C635E]">
                  <span>Parcel Weight</span>
                  <span className="tabular-nums">{totalWeight}g</span>
                </div>
                <div className="flex justify-between text-[#5C635E]">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-[#1F2421]">₹{subtotal}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#2D4F3E]">
                    <span>Promo ({appliedPromo?.code})</span>
                    <span className="tabular-nums">-₹{discountAmount}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#5C635E]">
                  <span>Shipping</span>
                  <span className="tabular-nums text-[#1F2421]">
                    {shippingFee === 0 ? 'Free' : `₹${shippingFee}`}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#F1EFE9] pt-2.5 text-base font-semibold text-[#1F2421]">
                  <span>Total Payable</span>
                  <span className="tabular-nums">₹{grandTotal}</span>
                </div>
              </div>

              <div className="mt-5 flex items-start gap-2.5 rounded-lg bg-[#FAF8F4] p-3 text-xs text-[#5C635E]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2D4F3E]" />
                <span>
                  Automatic courier manifest & live tracking ID are generated immediately upon order confirmation.
                </span>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
