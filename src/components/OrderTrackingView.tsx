import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, MapPin, Package, Search, Truck } from 'lucide-react';
import { FULFILLMENT_STAGES, type OrderRecord } from '../types';

interface OrderTrackingViewProps {
  initialOrderId?: string;
  recentOrderIds: string[];
}

export function OrderTrackingView({ initialOrderId = '', recentOrderIds }: OrderTrackingViewProps) {
  const [query, setQuery] = useState(initialOrderId || 'ORD-2026-1042');
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [simulating, setSimulating] = useState(false);

  const fetchOrder = useCallback(async (lookup: string) => {
    const trimmed = lookup.trim();
    if (!trimmed) return;
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(data.error || 'Order not found.');
      } else {
        setOrder(data.order);
      }
    } catch {
      setError('Could not connect to tracking service.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialOrderId) {
      setQuery(initialOrderId);
      fetchOrder(initialOrderId);
    } else {
      fetchOrder('ORD-2026-1042');
    }
  }, [initialOrderId, fetchOrder]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    fetchOrder(query);
  };

  const handleSimulateNext = async () => {
    if (!order) return;
    setSimulating(true);
    setError('');
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(order.orderId)}/simulate-delivery`,
        { method: 'POST' }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not simulate delivery update.');
      } else if (data.order) {
        setOrder(data.order);
      }
    } catch {
      setError('Network error while updating sandbox shipment.');
    } finally {
      setSimulating(false);
    }
  };

  const currentStageIndex = order ? FULFILLMENT_STAGES.indexOf(order.currentStage) : -1;
  const quickSuggestions = Array.from(new Set(['ORD-2026-1042', ...recentOrderIds]));

  return (
    <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-wide text-[#2D4F3E]">
          Live Shipment & Courier Tracking
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#1F2421] sm:text-4xl">
          Track Your Order
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#5C635E]">
          Enter your Order ID, Tracking Number, or Waybill to view real-time preparation and courier milestones.
        </p>
      </div>

      {/* Search Form */}
      <form
        onSubmit={handleSubmit}
        className="mt-8 flex flex-col gap-3 rounded-xl border border-[#E3E0D8] bg-white p-4 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C635E]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. ORD-2026-1042 or SHY-BLR-904218"
            aria-label="Order ID or Tracking Number"
            className="h-11 w-full rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] pl-10 pr-4 font-mono text-sm text-[#1F2421] focus:border-[#2D4F3E] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="h-11 rounded-lg bg-[#2D4F3E] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#213B2E] disabled:opacity-60 whitespace-nowrap cursor-pointer"
        >
          {loading ? 'Searching...' : 'Track Shipment'}
        </button>
      </form>

      {/* Quick Test Order Chips */}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#5C635E]">
        <span>Quick lookup:</span>
        {quickSuggestions.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setQuery(id);
              fetchOrder(id);
            }}
            className="font-mono text-[#2D4F3E] underline underline-offset-4 hover:text-[#1F2421] cursor-pointer"
          >
            {id}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-[#E4C2BE] bg-[#FBF4F3] p-4 text-sm text-[#9B3B32]">
          {error}
        </div>
      )}

      {/* Tracking Details */}
      {order && (
        <div className="mt-8 space-y-6">
          {/* Summary Header Card */}
          <div className="rounded-xl border border-[#E3E0D8] bg-white p-6">
            <div className="flex flex-col justify-between gap-4 border-b border-[#F1EFE9] pb-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs text-[#5C635E]">Current Fulfillment Stage</p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#1F2421]">
                  {order.currentStage}
                </h2>
                <p className="mt-1 text-xs text-[#5C635E]">
                  Courier: <span className="font-medium text-[#1F2421]">{order.courierPartner}</span> · Estimated window: {order.estimatedDeliveryWindow}
                </p>
              </div>

              {order.adapterMode === 'sandbox' && order.currentStage !== 'Delivered' && (
                <button
                  type="button"
                  onClick={handleSimulateNext}
                  disabled={simulating}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#2D4F3E] bg-[#FAF8F4] px-4 text-xs font-semibold text-[#2D4F3E] transition-colors hover:bg-[#2D4F3E] hover:text-white whitespace-nowrap cursor-pointer"
                >
                  <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{simulating ? 'Updating...' : 'Simulate Next Delivery Milestone'}</span>
                </button>
              )}
            </div>

            {/* 5-Stage Progress Bar */}
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-5">
              {FULFILLMENT_STAGES.map((stage, idx) => {
                const completed = idx <= currentStageIndex;
                const isCurrent = idx === currentStageIndex;
                return (
                  <div key={stage} className="relative flex flex-col">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums ${
                          completed
                            ? 'border-[#2D4F3E] bg-[#2D4F3E] text-white'
                            : 'border-[#D4CFC3] bg-[#FAF8F4] text-[#7B827D]'
                        }`}
                      >
                        {completed ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                      </span>
                      <div className="hidden h-0.5 flex-1 sm:block">
                        {idx < FULFILLMENT_STAGES.length - 1 && (
                          <div
                            className={`h-full w-full ${
                              idx < currentStageIndex ? 'bg-[#2D4F3E]' : 'bg-[#E3E0D8]'
                            }`}
                          />
                        )}
                      </div>
                    </div>
                    <p
                      className={`mt-2 text-xs leading-snug ${
                        isCurrent
                          ? 'font-semibold text-[#2D4F3E]'
                          : completed
                            ? 'font-medium text-[#1F2421]'
                            : 'text-[#7B827D]'
                      }`}
                    >
                      {stage}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Key Shipment Metadata */}
            <div className="mt-8 grid grid-cols-2 gap-4 border-t border-[#F1EFE9] pt-5 sm:grid-cols-4">
              <div>
                <p className="text-xs text-[#5C635E]">Order ID</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-[#1F2421]">
                  {order.orderId}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5C635E]">Tracking ID</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-[#2D4F3E]">
                  {order.trackingId}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5C635E]">Waybill Number</p>
                <p className="mt-0.5 font-mono text-sm text-[#1F2421]">{order.waybillNumber}</p>
              </div>
              <div>
                <p className="text-xs text-[#5C635E]">Payment & Parcel</p>
                <p className="mt-0.5 text-sm font-medium text-[#1F2421] tabular-nums">
                  {order.paymentStatus} · ₹{order.totalAmount} ({order.totalWeightGrams}g)
                </p>
              </div>
            </div>
          </div>

          {/* Timeline + Destination & Items */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-[#E3E0D8] bg-white p-6 lg:col-span-7">
              <h3 className="font-display text-lg font-semibold text-[#1F2421]">
                Fulfillment Activity Log
              </h3>
              <ol className="mt-5 space-y-5">
                {[...order.trackingHistory].reverse().map((ev, index) => (
                  <li key={`${ev.stage}-${ev.timestamp}-${index}`} className="flex gap-3.5">
                    <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F1EFE9] text-[#2D4F3E]">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 text-sm">
                        <span className="font-semibold text-[#1F2421]">{ev.stage}</span>
                        <span className="text-xs text-[#5C635E] tabular-nums">
                          {new Date(ev.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-[#2D4F3E]">{ev.location}</p>
                      <p className="mt-1 text-sm text-[#5C635E]">{ev.note}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-xl border border-[#E3E0D8] bg-white p-6">
                <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-[#1F2421]">
                  <Package className="h-4 w-4 text-[#2D4F3E]" aria-hidden="true" />
                  <span>Parcel Contents</span>
                </h3>
                <ul className="mt-4 divide-y divide-[#F1EFE9] text-sm">
                  {order.items.map((item) => (
                    <li key={item.productId} className="flex justify-between py-2.5 first:pt-0">
                      <div>
                        <p className="font-medium text-[#1F2421]">
                          {item.name} × {item.quantity}
                        </p>
                        <p className="text-xs text-[#5C635E]">{item.weightLabel}</p>
                      </div>
                      <span className="font-semibold text-[#1F2421] tabular-nums">
                        ₹{item.lineTotal}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-[#E3E0D8] bg-white p-6">
                <h3 className="font-display text-lg font-semibold text-[#1F2421]">
                  Delivery Destination
                </h3>
                <p className="mt-3 text-sm font-medium text-[#1F2421]">{order.customerName}</p>
                <p className="text-sm text-[#5C635E]">{order.shippingAddress.street}</p>
                <p className="text-sm text-[#5C635E]">
                  {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                  {order.shippingAddress.postalCode}
                </p>
                {order.shippingAddress.landmark && (
                  <p className="mt-1 text-xs text-[#5C635E]">
                    Landmark: {order.shippingAddress.landmark}
                  </p>
                )}
                <p className="mt-2 text-xs text-[#5C635E] tabular-nums">{order.customerPhone}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
