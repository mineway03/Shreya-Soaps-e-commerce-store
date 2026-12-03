import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Lock, Plus, RefreshCw, Send, ShieldCheck, Truck } from 'lucide-react';
import {
  FULFILLMENT_STAGES,
  SOAP_CATEGORIES,
  type DeliveryConfigPublic,
  type DeliveryDispatchResult,
  type FulfillmentStage,
  type OrderRecord,
  type SoapCategory,
  type SoapProduct,
} from '../types';

interface AdminDashboardViewProps {
  products: SoapProduct[];
  onProductsChanged: (products: SoapProduct[]) => void;
}

type AdminTab = 'orders' | 'catalog' | 'delivery';

export function AdminDashboardView({ products, onProductsChanged }: AdminDashboardViewProps) {
  const [authStatus, setAuthStatus] = useState<'loading' | 'unclaimed' | 'locked' | 'unlocked'>(
    'loading'
  );
  const [authModeLabel, setAuthModeLabel] = useState<'env' | 'claimed' | 'unclaimed'>('unclaimed');
  const [token, setToken] = useState<string>('');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Product Add Form
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<SoapCategory>('Herbal & Botanical');
  const [newNotes, setNewNotes] = useState('');
  const [newWeight, setNewWeight] = useState('100');
  const [newPrice, setNewPrice] = useState('350');
  const [newStock, setNewStock] = useState('25');
  const [newIngredients, setNewIngredients] = useState(
    'Saponified Olive Oil, Organic Coconut Oil, Unrefined Shea Butter'
  );
  const [savingProduct, setSavingProduct] = useState(false);

  // Delivery Config
  const [deliveryConfig, setDeliveryConfig] = useState<DeliveryConfigPublic | null>(null);
  const [adapterMode, setAdapterMode] = useState<'sandbox' | 'webhook'>('sandbox');
  const [courierName, setCourierName] = useState('GreenLeaf Express');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [testResult, setTestResult] = useState<DeliveryDispatchResult | null>(null);
  const [testingDispatch, setTestingDispatch] = useState(false);

  const loadAdminData = useCallback(async (authToken: string) => {
    try {
      const [ordersRes, configRes, prodRes] = await Promise.all([
        fetch('/api/admin/orders', {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
        fetch('/api/admin/delivery-config', {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
        fetch('/api/products'),
      ]);

      if (ordersRes.status === 401 || configRes.status === 401) {
        setToken('');
        setAuthStatus('locked');
        return;
      }

      const ordersData = await ordersRes.json();
      const configData = await configRes.json();
      const prodData = await prodRes.json();

      if (ordersData.orders) setOrders(ordersData.orders);
      if (configData.config) {
        setDeliveryConfig(configData.config);
        setAdapterMode(configData.config.adapterMode);
        setCourierName(configData.config.courierName);
        setWebhookUrl(configData.config.webhookUrl);
      }
      if (prodData.products) onProductsChanged(prodData.products);
    } catch {
      setErrorMessage('Failed to load store management data.');
    }
  }, [onProductsChanged]);

  useEffect(() => {
    fetch('/api/admin/auth-status')
      .then((r) => r.json())
      .then((data) => {
        setAuthModeLabel(data.mode);
        if (token) {
          setAuthStatus('unlocked');
          loadAdminData(token);
        } else {
          setAuthStatus(data.configured ? 'locked' : 'unclaimed');
        }
      })
      .catch(() => {
        setAuthStatus('locked');
      });
  }, [token, loadAdminData]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = authStatus === 'unclaimed' ? '/api/admin/claim' : '/api/admin/login';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
      } else if (data.token) {
        setToken(data.token);
        setPasscodeInput('');
        setAuthStatus('unlocked');
        loadAdminData(data.token);
      }
    } catch {
      setAuthError('Network error during authentication.');
    }
  };

  const handleUpdateOrderStage = async (orderId: string, stage: FulfillmentStage) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ stage }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Could not update order stage.');
      } else if (data.order) {
        setOrders((prev) => prev.map((o) => (o.orderId === orderId ? data.order : o)));
        setStatusMessage(`Updated ${orderId} to "${stage}".`);
      }
    } catch {
      setErrorMessage('Network error updating order stage.');
    }
  };

  const handleUpdateProductInline = async (
    product: SoapProduct,
    nextPrice: number,
    nextStock: number
  ) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ price: nextPrice, stock: nextStock }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Could not update product.');
      } else if (data.product) {
        onProductsChanged(products.map((p) => (p.id === product.id ? data.product : p)));
        setStatusMessage(`Saved price & stock for ${product.name}.`);
      }
    } catch {
      setErrorMessage('Network error saving product.');
    }
  };

  const handleAddProduct = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newName,
          category: newCategory,
          keyNotes: newNotes,
          weightGrams: Number(newWeight),
          price: Number(newPrice),
          stock: Number(newStock),
          fullIngredients: newIngredients,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Could not create soap product.');
      } else if (data.product) {
        onProductsChanged([...products, data.product]);
        setNewName('');
        setNewNotes('');
        setStatusMessage(`Added "${data.product.name}" to the live storefront.`);
      }
    } catch {
      setErrorMessage('Network error creating product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleSaveDeliveryConfig = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await fetch('/api/admin/delivery-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          adapterMode,
          courierName,
          webhookUrl,
          apiKey: apiKeyInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Could not update delivery settings.');
      } else if (data.config) {
        setDeliveryConfig(data.config);
        setApiKeyInput('');
        setStatusMessage('Delivery partner integration settings saved.');
      }
    } catch {
      setErrorMessage('Network error saving delivery config.');
    }
  };

  const handleTestDispatch = async () => {
    setTestingDispatch(true);
    setErrorMessage('');
    try {
      const res = await fetch('/api/admin/delivery-test', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Test dispatch failed.');
      } else {
        setTestResult(data.result);
      }
    } catch {
      setErrorMessage('Network error testing delivery adapter.');
    } finally {
      setTestingDispatch(false);
    }
  };

  if (authStatus === 'loading') {
    return (
      <section className="mx-auto max-w-xl px-4 py-20 text-center text-sm text-[#5C635E]">
        Checking store admin access...
      </section>
    );
  }

  if (authStatus === 'unclaimed' || authStatus === 'locked') {
    return (
      <section className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-[#E3E0D8] bg-white p-7 shadow-sm">
          <div className="flex items-center gap-2.5 text-[#2D4F3E]">
            <Lock className="h-5 w-5" aria-hidden="true" />
            <p className="text-xs font-semibold uppercase tracking-wide">Store Admin Access</p>
          </div>
          <h1 className="mt-3 font-display text-2xl font-semibold text-[#1F2421]">
            {authStatus === 'unclaimed'
              ? 'Set Your Store Admin Passcode'
              : 'Sign In to Store Admin'}
          </h1>
          <p className="mt-2 text-sm text-[#5C635E]">
            {authStatus === 'unclaimed'
              ? 'Create an initial passcode (4+ characters) to protect catalog editing, order fulfillment, and delivery API keys.'
              : authModeLabel === 'env'
                ? 'Enter the configured ADMIN_PASSCODE from your server environment.'
                : 'Enter your store admin passcode to manage products, orders, and logistics.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#1F2421]">
                {authStatus === 'unclaimed' ? 'New Admin Passcode' : 'Admin Passcode'}
              </label>
              <input
                type="password"
                required
                minLength={4}
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Enter passcode"
                className="mt-1.5 h-11 w-full rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-3.5 text-sm text-[#1F2421] focus:border-[#2D4F3E] focus:outline-none"
              />
            </div>

            {authError && <p className="text-xs font-medium text-[#9B3B32]">{authError}</p>}

            <button
              type="submit"
              className="h-11 w-full rounded-lg bg-[#2D4F3E] text-sm font-semibold text-white hover:bg-[#213B2E] cursor-pointer"
            >
              {authStatus === 'unclaimed' ? 'Claim Admin & Unlock' : 'Unlock Dashboard'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E3E0D8] pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#2D4F3E]">
            Shreya Soaps Operations
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#1F2421]">
            Store Admin & Logistics
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-[#F1EFE9] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`h-9 rounded-md px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-white text-[#1F2421] shadow-sm'
                  : 'text-[#5C635E] hover:text-[#1F2421]'
              }`}
            >
              Orders & Payloads ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`h-9 rounded-md px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'catalog'
                  ? 'bg-white text-[#1F2421] shadow-sm'
                  : 'text-[#5C635E] hover:text-[#1F2421]'
              }`}
            >
              Soap Catalog ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('delivery')}
              className={`h-9 rounded-md px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'delivery'
                  ? 'bg-white text-[#1F2421] shadow-sm'
                  : 'text-[#5C635E] hover:text-[#1F2421]'
              }`}
            >
              Delivery API
            </button>
          </div>

          <button
            type="button"
            onClick={() => loadAdminData(token)}
            aria-label="Refresh admin data"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E3E0D8] bg-white px-3 text-xs font-semibold text-[#1F2421] hover:border-[#2D4F3E] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setToken('');
              setAuthStatus('locked');
            }}
            className="h-10 rounded-lg border border-[#E3E0D8] bg-white px-3 text-xs font-semibold text-[#5C635E] hover:text-[#1F2421] cursor-pointer"
          >
            Lock
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="mt-5 rounded-lg border border-[#C9D6CE] bg-white px-4 py-3 text-xs font-medium text-[#2D4F3E]">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="mt-5 rounded-lg border border-[#E4C2BE] bg-[#FBF4F3] px-4 py-3 text-xs font-medium text-[#9B3B32]">
          {errorMessage}
        </div>
      )}

      {/* Orders Tab */}
      {activeTab === 'orders' && (
        <div className="mt-8 space-y-4">
          {orders.map((ord) => {
            const isExpanded = expandedOrderId === ord.orderId;
            return (
              <div
                key={ord.orderId}
                className="rounded-xl border border-[#E3E0D8] bg-white p-5"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-mono text-sm font-semibold text-[#1F2421]">
                        {ord.orderId}
                      </span>
                      <span className="font-mono text-xs text-[#2D4F3E]">{ord.trackingId}</span>
                      <span className="text-xs text-[#5C635E]">
                        {ord.paymentStatus} ·{' '}
                        <span className="tabular-nums font-medium text-[#1F2421]">
                          ₹{ord.totalAmount}
                        </span>
                      </span>
                      <span className="text-xs text-[#5C635E] tabular-nums">
                        {ord.totalItemCount} items · {ord.totalWeightGrams}g
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-[#1F2421]">
                      {ord.customerName} ({ord.customerPhone}) — {ord.shippingAddress.city},{' '}
                      {ord.shippingAddress.state} {ord.shippingAddress.postalCode}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      value={ord.currentStage}
                      onChange={(e) =>
                        handleUpdateOrderStage(ord.orderId, e.target.value as FulfillmentStage)
                      }
                      aria-label={`Update fulfillment status for ${ord.orderId}`}
                      className="h-10 rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-3 text-xs font-semibold text-[#1F2421] cursor-pointer"
                    >
                      {FULFILLMENT_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedOrderId(isExpanded ? null : ord.orderId)
                      }
                      className="h-10 rounded-lg border border-[#E3E0D8] bg-white px-3.5 text-xs font-semibold text-[#1F2421] hover:border-[#2D4F3E] whitespace-nowrap cursor-pointer"
                    >
                      {isExpanded ? 'Hide Delivery Payload' : 'Inspect Delivery Payload'}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-5 border-t border-[#F1EFE9] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C635E]">
                      <span>
                        Adapter: <strong className="text-[#1F2421]">{ord.deliveryDispatch.adapterMode}</strong> · Endpoint:{' '}
                        <span className="font-mono">{ord.deliveryDispatch.endpointUsed}</span>
                      </span>
                      <span className="font-mono text-[#2D4F3E]">
                        HTTP {ord.deliveryDispatch.httpStatus} — {ord.deliveryDispatch.responseSummary}
                      </span>
                    </div>
                    <pre className="mt-3 overflow-x-auto rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] p-4 font-mono text-xs leading-relaxed text-[#1F2421]">
                      {JSON.stringify(ord.deliveryDispatch.payloadSent, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Catalog Tab */}
      {activeTab === 'catalog' && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-display text-xl font-semibold text-[#1F2421]">
              Existing Soap Products
            </h2>
            {products.map((product) => (
              <ProductPriceStockRow
                key={product.id}
                product={product}
                onSave={handleUpdateProductInline}
              />
            ))}
          </div>

          <form
            onSubmit={handleAddProduct}
            className="h-fit rounded-xl border border-[#E3E0D8] bg-white p-6 lg:col-span-5"
          >
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-[#1F2421]">
              <Plus className="h-4 w-4 text-[#2D4F3E]" />
              <span>Add New Soap Product</span>
            </h2>
            <div className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#1F2421]">Soap Name *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Wild Vetiver & Charcoal Bar"
                  className="mt-1 h-10 w-full rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1F2421]">Category *</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as SoapCategory)}
                  className="mt-1 h-10 w-full rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-3 text-sm"
                >
                  {SOAP_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1F2421]">
                  Key Ingredients / Scent Notes
                </label>
                <input
                  type="text"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Khus Root · Bamboo Charcoal · Cedarwood"
                  className="mt-1 h-10 w-full rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1F2421]">Weight (g)</label>
                  <input
                    type="number"
                    min={20}
                    required
                    value={newWeight}
                    onChange={(e) => setNewWeight(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1F2421]">Price (₹)</label>
                  <input
                    type="number"
                    min={50}
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1F2421]">Stock</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newStock}
                    onChange={(e) => setNewStock(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-3 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1F2421]">
                  Full Ingredients (comma-separated)
                </label>
                <textarea
                  rows={2}
                  value={newIngredients}
                  onChange={(e) => setNewIngredients(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] p-3 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={savingProduct}
                className="h-11 w-full rounded-lg bg-[#2D4F3E] text-xs font-semibold text-white hover:bg-[#213B2E] disabled:opacity-60 cursor-pointer"
              >
                {savingProduct ? 'Saving...' : 'Publish Soap to Storefront'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delivery API Tab */}
      {activeTab === 'delivery' && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSaveDeliveryConfig}
            className="rounded-xl border border-[#E3E0D8] bg-white p-6 lg:col-span-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-[#2D4F3E]">
              <Truck className="h-4 w-4" />
              <h2 className="font-display text-xl font-semibold text-[#1F2421]">
                Shipping & Logistics Adapter
              </h2>
            </div>

            {deliveryConfig?.envOverrideActive && (
              <div className="flex items-start gap-2 rounded-lg bg-[#FAF8F4] p-3 text-xs text-[#2D4F3E]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Server environment variables (`DELIVERY_WEBHOOK_URL` / `DELIVERY_API_KEY`) take priority when set.
                </span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#1F2421]">Adapter Mode</label>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setAdapterMode('sandbox')}
                  className={`h-10 rounded-lg border text-xs font-semibold cursor-pointer ${
                    adapterMode === 'sandbox'
                      ? 'border-[#2D4F3E] bg-[#2D4F3E] text-white'
                      : 'border-[#E3E0D8] bg-[#FAF8F4] text-[#1F2421]'
                  }`}
                >
                  Built-in Sandbox Adapter
                </button>
                <button
                  type="button"
                  onClick={() => setAdapterMode('webhook')}
                  className={`h-10 rounded-lg border text-xs font-semibold cursor-pointer ${
                    adapterMode === 'webhook'
                      ? 'border-[#2D4F3E] bg-[#2D4F3E] text-white'
                      : 'border-[#E3E0D8] bg-[#FAF8F4] text-[#1F2421]'
                  }`}
                >
                  External Webhook / API
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F2421]">
                Courier Partner Name
              </label>
              <input
                type="text"
                value={courierName}
                onChange={(e) => setCourierName(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F2421]">
                External Logistics Webhook URL (HTTPS)
              </label>
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://api.courier-partner.example/v1/shipments"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-3 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F2421]">
                Bearer / API Key {deliveryConfig?.hasApiKey ? `(Saved: ${deliveryConfig.apiKeyHint})` : ''}
              </label>
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="Enter new API key (stored server-side)"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-3 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                className="h-11 rounded-lg bg-[#2D4F3E] px-5 text-xs font-semibold text-white hover:bg-[#213B2E] cursor-pointer"
              >
                Save Delivery Settings
              </button>
              <button
                type="button"
                onClick={handleTestDispatch}
                disabled={testingDispatch}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#E3E0D8] bg-white px-4 text-xs font-semibold text-[#1F2421] hover:border-[#2D4F3E] cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{testingDispatch ? 'Dispatching...' : 'Send Test Dispatch'}</span>
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-[#E3E0D8] bg-white p-6 lg:col-span-6">
            <h3 className="font-display text-lg font-semibold text-[#1F2421]">
              Dispatch Verification Console
            </h3>
            <p className="mt-1 text-xs text-[#5C635E]">
              Every customer checkout automatically posts recipient contact, full shipping address, parcel weight, item count, and COD/Prepaid status to the configured adapter.
            </p>
            {testResult ? (
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-[#2D4F3E]">
                    Tracking: {testResult.trackingId} · {testResult.waybillNumber}
                  </span>
                  <span className="font-mono text-[#5C635E]">HTTP {testResult.httpStatus}</span>
                </div>
                <p className="text-xs text-[#1F2421]">{testResult.responseSummary}</p>
                <pre className="overflow-x-auto rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] p-4 font-mono text-xs leading-relaxed text-[#1F2421]">
                  {JSON.stringify(testResult.payloadSent, null, 2)}
                </pre>
              </div>
            ) : (
              <div className="mt-6 rounded-lg border border-dashed border-[#D4CFC3] bg-[#FAF8F4] p-6 text-center text-xs text-[#5C635E]">
                Click “Send Test Dispatch” to verify the current logistics adapter payload and returned waybill ID.
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function ProductPriceStockRow({
  product,
  onSave,
}: {
  product: SoapProduct;
  onSave: (product: SoapProduct, price: number, stock: number) => Promise<void>;
}) {
  const [price, setPrice] = useState(String(product.price));
  const [stock, setStock] = useState(String(product.stock));
  const [saving, setSaving] = useState(false);

  const dirty = Number(price) !== product.price || Number(stock) !== product.stock;

  return (
    <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E3E0D8] bg-white p-4 sm:flex-row sm:items-center">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-[#1F2421]">{product.name}</p>
        <p className="text-xs text-[#5C635E]">
          {product.category} · {product.weightLabel}
        </p>
      </div>
      <div className="flex items-center gap-2.5 shrink-0">
        <label className="flex items-center gap-1 text-xs text-[#5C635E]">
          <span>₹</span>
          <input
            type="number"
            min={50}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            aria-label={`Price for ${product.name}`}
            className="h-9 w-20 rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-2 text-xs font-semibold tabular-nums text-[#1F2421]"
          />
        </label>
        <label className="flex items-center gap-1 text-xs text-[#5C635E]">
          <span>Qty</span>
          <input
            type="number"
            min={0}
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            aria-label={`Stock for ${product.name}`}
            className="h-9 w-16 rounded-lg border border-[#E3E0D8] bg-[#FAF8F4] px-2 text-xs font-semibold tabular-nums text-[#1F2421]"
          />
        </label>
        <button
          type="button"
          disabled={!dirty || saving}
          onClick={async () => {
            setSaving(true);
            await onSave(product, Number(price), Number(stock));
            setSaving(false);
          }}
          className="h-9 rounded-lg bg-[#2D4F3E] px-3 text-xs font-semibold text-white disabled:bg-[#E3E0D8] disabled:text-[#7B827D] cursor-pointer"
        >
          {saving ? '...' : 'Save'}
        </button>
      </div>
    </div>
  );
}
