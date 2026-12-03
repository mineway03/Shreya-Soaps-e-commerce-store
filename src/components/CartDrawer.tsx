import { useState, type FormEvent } from 'react';
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import {
  FREE_SHIPPING_THRESHOLD,
  type CartItem,
  type PromoRule,
  type SoapProduct,
} from '../types';
import { SoapVisual } from './SoapVisual';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: SoapProduct[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  appliedPromo: PromoRule | null;
  onApplyPromo: (promo: PromoRule | null) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  onClose,
  cart,
  products,
  onUpdateQuantity,
  onRemoveItem,
  appliedPromo,
  onApplyPromo,
  onCheckout,
}: CartDrawerProps) {
  const [promoInput, setPromoInput] = useState(appliedPromo?.code || '');
  const [promoError, setPromoError] = useState('');
  const [validatingPromo, setValidatingPromo] = useState(false);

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

  const freeShippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progressPercent = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));

  const discountAmount =
    appliedPromo && subtotal >= appliedPromo.minSubtotal && appliedPromo.type === 'percent'
      ? Math.round((subtotal * appliedPromo.value) / 100)
      : 0;

  const estimatedTotal = Math.max(0, subtotal - discountAmount);

  const handlePromoSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPromoError('');
    if (!promoInput.trim()) {
      onApplyPromo(null);
      return;
    }

    setValidatingPromo(true);
    try {
      const res = await fetch('/api/promo/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: promoInput.trim(), subtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPromoError(data.error || 'Invalid promo code.');
      } else {
        onApplyPromo(data.promo);
      }
    } catch {
      setPromoError('Could not validate promo code.');
    } finally {
      setValidatingPromo(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-[#E3E0D8] bg-[#FAF8F4] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E3E0D8] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-[#2D4F3E]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#1F2421]">
              Your Shopping Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E3E0D8] bg-white text-[#1F2421] hover:border-[#2D4F3E] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Free Shipping Progress Bar */}
        <div className="border-b border-[#E3E0D8] bg-white px-6 py-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#1F2421]">
              {freeShippingRemaining === 0
                ? 'Free standard shipping unlocked'
                : `Add ₹${freeShippingRemaining} more for free standard shipping`}
            </span>
            <span className="text-[#5C635E] tabular-nums">{progressPercent}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EAE7DF]">
            <div
              className="h-full rounded-full bg-[#2D4F3E] transition-[width] duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {lineItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-display text-xl font-semibold text-[#1F2421]">
                Your bag is empty
              </p>
              <p className="mt-2 max-w-xs text-sm text-[#5C635E]">
                Explore our cold-cured botanical bars and linen-wrapped gift boxes to begin.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 h-10 rounded-lg bg-[#2D4F3E] px-5 text-xs font-semibold text-white hover:bg-[#213B2E] cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E3E0D8]">
              {lineItems.map(({ product, quantity }) => (
                <li key={product.id} className="flex gap-4 py-4 first:pt-0">
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg border border-[#E3E0D8]">
                    <SoapVisual product={product} className="h-full w-full" />
                  </div>
                  <div className="flex flex-1 flex-col justify-between min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-[#1F2421]">
                          {product.name}
                        </h3>
                        <p className="text-xs text-[#5C635E] tabular-nums">
                          {product.weightLabel} · ₹{product.price} each
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(product.id)}
                        aria-label={`Remove ${product.name}`}
                        className="p-1 text-[#7B827D] hover:text-[#9B3B32] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex h-8 items-center rounded-md border border-[#E3E0D8] bg-white">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${product.name}`}
                          onClick={() => onUpdateQuantity(product.id, quantity - 1)}
                          className="inline-flex h-8 w-8 items-center justify-center text-[#1F2421] hover:bg-[#F1EFE9] cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-semibold tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${product.name}`}
                          onClick={() =>
                            onUpdateQuantity(product.id, Math.min(product.stock, quantity + 1))
                          }
                          className="inline-flex h-8 w-8 items-center justify-center text-[#1F2421] hover:bg-[#F1EFE9] cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-[#1F2421] tabular-nums">
                        ₹{product.price * quantity}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Promo & Totals Footer */}
        {lineItems.length > 0 && (
          <div className="border-t border-[#E3E0D8] bg-white px-6 py-5">
            <form onSubmit={handlePromoSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Tag
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C635E]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo code (e.g. SHREYA10)"
                  aria-label="Promo code"
                  className="h-10 w-full rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] pl-8 pr-3 text-xs uppercase text-[#1F2421] placeholder:normal-case placeholder:text-[#7B827D] focus:border-[#2D4F3E] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={validatingPromo}
                className="h-10 rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-4 text-xs font-semibold text-[#1F2421] hover:border-[#2D4F3E] cursor-pointer"
              >
                {validatingPromo ? '...' : 'Apply'}
              </button>
            </form>

            {promoError && <p className="mt-1.5 text-xs text-[#9B3B32]">{promoError}</p>}
            {appliedPromo && (
              <div className="mt-2 flex items-center justify-between text-xs text-[#2D4F3E]">
                <span>
                  Applied <span className="font-semibold">{appliedPromo.code}</span> —{' '}
                  {appliedPromo.description}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onApplyPromo(null);
                    setPromoInput('');
                  }}
                  className="underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}

            <div className="mt-4 space-y-1.5 border-t border-[#F1EFE9] pt-4 text-sm">
              <div className="flex justify-between text-[#5C635E]">
                <span>Parcel Weight</span>
                <span className="tabular-nums">{totalWeight}g</span>
              </div>
              <div className="flex justify-between text-[#5C635E]">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-[#1F2421]">₹{subtotal}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#2D4F3E]">
                  <span>Discount ({appliedPromo?.code})</span>
                  <span className="tabular-nums">-₹{discountAmount}</span>
                </div>
              )}
              <div className="flex justify-between pt-1 text-base font-semibold text-[#1F2421]">
                <span>Estimated Total</span>
                <span className="tabular-nums">₹{estimatedTotal}</span>
              </div>
              <p className="text-[11px] text-[#5C635E]">
                Shipping speed and payment method selected at next step.
              </p>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              className="mt-4 h-12 w-full rounded-lg bg-[#2D4F3E] text-sm font-semibold text-white transition-colors hover:bg-[#213B2E] cursor-pointer"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
