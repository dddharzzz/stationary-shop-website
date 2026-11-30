"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  BellRing,
  Box,
  Check,
  CirclePlus,
  ClipboardList,
  LoaderCircle,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { formatIstDate, formatRupees } from "@/lib/format";
import { Receipt, type OrderRecord } from "@/components/Receipt";

type Product = {
  id: number;
  name: string;
  description: string;
  category: string;
  pricePaise: number;
  stock: number;
  imageUrl: string;
};

type ProductForm = {
  name: string;
  description: string;
  category: string;
  price: string;
  stock: string;
  imageUrl: string;
};

const emptyForm: ProductForm = {
  name: "",
  description: "",
  category: "Writing",
  price: "",
  stock: "0",
  imageUrl: "",
};

async function fetchDashboardData(): Promise<{ products: Product[]; orders: OrderRecord[] }> {
  const [productsResponse, ordersResponse] = await Promise.all([
    fetch("/api/products"),
    fetch("/api/orders"),
  ]);
  const [productData, orderData] = await Promise.all([productsResponse.json(), ordersResponse.json()]);
  if (!productsResponse.ok) throw new Error(productData.error ?? "Inventory could not be loaded.");
  if (!ordersResponse.ok) throw new Error(orderData.error ?? "Recent orders could not be loaded.");
  return { products: productData, orders: orderData };
}

export function AdminDashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [upiId, setUpiId] = useState("");
  const [upiIdDraft, setUpiIdDraft] = useState("");
  const [savingUpiId, setSavingUpiId] = useState(false);

  async function loadDashboard() {
    try {
      const data = await fetchDashboardData();
      setProducts(data.products);
      setOrders(data.orders);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Dashboard could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void fetchDashboardData()
        .then((data) => {
          if (active) {
            setProducts(data.products);
            setOrders(data.orders);
          }
        })
        .catch((loadError: unknown) => {
          if (active) setError(loadError instanceof Error ? loadError.message : "Dashboard could not be loaded.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };
    const firstRefresh = window.setTimeout(refresh, 0);
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, 20000);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.clearTimeout(firstRefresh);
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/store-settings")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Store settings could not be loaded.");
        if (active) {
          setUpiId(data.upiId);
          setUpiIdDraft(data.upiId);
        }
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Store settings could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, []);

  const lowStock = useMemo(() => products.filter((product) => product.stock < 10), [products]);

  async function saveUpiId(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingUpiId(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/store-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ upiId: upiIdDraft }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "UPI ID could not be saved.");
      setUpiId(result.upiId);
      setUpiIdDraft(result.upiId);
      setNotice("UPI payment ID updated.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "UPI ID could not be saved.");
    } finally {
      setSavingUpiId(false);
    }
  }

  function startCreate() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(true);
    setError("");
  }

  function startEdit(product: Product) {
    setEditing(product);
    setFormOpen(true);
    setForm({
      name: product.name,
      description: product.description,
      category: product.category,
      price: (product.pricePaise / 100).toFixed(2),
      stock: String(product.stock),
      imageUrl: product.imageUrl,
    });
    setError("");
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const body = {
      ...form,
      price: Number(form.price),
      stock: Number(form.stock),
    };
    try {
      const response = await fetch(editing ? `/api/products/${editing.id}` : "/api/products", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Product could not be saved.");
      setNotice(editing ? "Product details updated." : "New product added to the store.");
      setEditing(null);
      setFormOpen(false);
      await loadDashboard();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Product could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product: Product) {
    if (!window.confirm(`Remove "${product.name}" from the catalog? Existing order receipts will be preserved.`)) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/products/${product.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Product could not be removed.");
      setNotice(`${product.name} was removed from the catalog.`);
      await loadDashboard();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Product could not be removed.");
    }
  }

  return (
    <main className="admin-page">
      <header className="account-topbar admin-topbar">
        <Link href="/" className="brand-lockup"><span className="brand-mark">P</span><span><strong>PSG iTech</strong><small>Store administration</small></span></Link>
        <Link className="back-link" href="/"><ArrowLeft size={16} /> View storefront</Link>
      </header>
      <section className="admin-content">
        <div className="admin-title-row">
          <div><span className="eyebrow">Store operations</span><h1 className="account-title">Good morning, <em>admin.</em></h1><p className="account-intro">A clear view of your inventory and the latest campus orders.</p></div>
          <button type="button" className="button-primary" onClick={startCreate}><CirclePlus size={17} /> Add product</button>
        </div>

        {lowStock.length > 0 && (
          <section className="low-stock-banner" aria-live="polite">
            <div className="low-stock-heading"><span className="alert-bell"><BellRing size={18} /></span><div><h2><AlertTriangle size={17} /> Low stock needs attention</h2><p>{lowStock.length} {lowStock.length === 1 ? "item is" : "items are"} below 10 units.</p></div></div>
            <div className="low-stock-items">{lowStock.map((product) => <span key={product.id}>{product.name}<b>{product.stock} left</b></span>)}</div>
          </section>
        )}

        {notice && <p className="notice-banner"><Check size={15} />{notice}<button type="button" onClick={() => setNotice("")} aria-label="Dismiss"><X size={15} /></button></p>}
        {error && <p role="alert" className="error-banner">{error}<button type="button" onClick={() => setError("")} aria-label="Dismiss"><X size={15} /></button></p>}

        <div className="admin-stats">
          <article><span><Box size={18} /></span><small>Catalog products</small><strong>{products.length}</strong></article>
          <article><span className={lowStock.length ? "stat-alert" : ""}><AlertTriangle size={18} /></span><small>Below 10 in stock</small><strong>{lowStock.length}</strong></article>
          <article><span><ClipboardList size={18} /></span><small>Recent orders</small><strong>{orders.length}</strong></article>
        </div>

        <section className="admin-panel">
          <div className="panel-heading"><div><span className="eyebrow">Payment setup</span><h2>UPI payment ID</h2></div></div>
          <form className="product-form" onSubmit={saveUpiId}>
            <label className="form-label">UPI ID used for customer payments
              <input
                className="form-input"
                required
                maxLength={100}
                placeholder="merchant@bank"
                value={upiIdDraft}
                onChange={(event) => setUpiIdDraft(event.target.value)}
              />
            </label>
            <div className="form-actions">
              <span className="secure-note">{upiId ? `Currently used at checkout: ${upiId}` : "Loading payment settings…"}</span>
              <button type="submit" className="button-primary" disabled={savingUpiId || !upiIdDraft.trim()}>
                {savingUpiId ? <LoaderCircle className="animate-spin" size={16} /> : <Check size={16} />}
                Save UPI ID
              </button>
            </div>
          </form>
        </section>

        <section className="admin-panel">
          <div className="panel-heading"><div><span className="eyebrow">Catalog management</span><h2>Inventory <span>({products.length})</span></h2></div><button type="button" className="button-secondary" onClick={startCreate}><Plus size={16} /> Add item</button></div>
          {loading ? <div className="loading-state"><LoaderCircle className="animate-spin" /> Loading inventory…</div> : (
            <div className="table-scroll">
              <table className="inventory-table">
                <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th className="text-right">Actions</th></tr></thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id} className={product.stock < 10 ? "inventory-low" : ""}>
                      <td><div className="inventory-product"><span className="inventory-thumb" style={{ backgroundImage: `url("${product.imageUrl}")` }} /><span><b>{product.name}</b><small>{product.description}</small></span></div></td>
                      <td>{product.category}</td><td>{formatRupees(product.pricePaise)}</td>
                      <td><span className={product.stock < 10 ? "stock-pill is-low" : "stock-pill"}>{product.stock} units</span></td>
                      <td><div className="table-actions"><button type="button" aria-label={`Edit ${product.name}`} onClick={() => startEdit(product)}><Pencil size={15} /></button><button type="button" className="delete-action" aria-label={`Delete ${product.name}`} onClick={() => void deleteProduct(product)}><Trash2 size={15} /></button></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="admin-panel recent-orders-panel">
          <div className="panel-heading"><div><span className="eyebrow">The latest activity</span><h2>Recent orders</h2></div><span className="recent-count">{orders.length} shown</span></div>
          {!orders.length && !loading ? <div className="empty-admin"><ClipboardList size={27} /><p>No orders yet. They’ll appear here after checkout.</p></div> : (
            <div className="recent-orders-list">
              {orders.slice(0, 12).map((order) => (
                <article key={order.id} className="recent-order-row">
                  <div className="order-initials">{order.user.email.charAt(0).toUpperCase()}</div>
                  <div className="recent-order-main"><b>{order.user.email}</b><small>{formatIstDate(order.createdAt)} · {order.items.length} {order.items.length === 1 ? "line item" : "line items"}</small></div>
                  <strong>{formatRupees(order.totalPaise)}</strong>
                  <button type="button" className="button-secondary" onClick={() => setSelectedOrder(order)}>Receipt <ArrowUpRight size={14} /></button>
                </article>
              ))}
            </div>
          )}
        </section>
      </section>

      {formOpen && (
        <div className="overlay-layer no-print" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}>
          <section className="product-form-modal" role="dialog" aria-modal="true" aria-labelledby="product-form-title">
            <div className="modal-heading"><div><span className="eyebrow">{editing ? "Update catalog" : "Grow the collection"}</span><h2 id="product-form-title">{editing ? "Edit product" : "Add a product"}</h2></div><button type="button" className="icon-button" onClick={() => setFormOpen(false)} aria-label="Close form"><X /></button></div>
            <form className="product-form" onSubmit={saveProduct}>
              <label className="form-label">Product name<input className="form-input" required minLength={2} maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
              <label className="form-label">Description<textarea className="form-input form-textarea" required minLength={2} maxLength={1000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
              <div className="form-grid-two">
                <label className="form-label">Category<input className="form-input" required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} /></label>
                <label className="form-label">Price (₹)<input className="form-input" type="number" required min="0.01" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} /></label>
                <label className="form-label">Stock quantity<input className="form-input" type="number" required min="0" step="1" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} /></label>
                <label className="form-label">Image URL<input className="form-input" type="text" required placeholder="/products/item.svg or https://…" value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} /></label>
              </div>
              {error && <p role="alert" className="error-banner">{error}</p>}
              <div className="form-actions"><button type="button" className="button-secondary" onClick={() => setFormOpen(false)}>Cancel</button><button type="submit" className="button-primary" disabled={saving}>{saving ? <LoaderCircle className="animate-spin" size={16} /> : <Check size={16} />}{editing ? "Save changes" : "Add product"}</button></div>
            </form>
          </section>
        </div>
      )}
      {selectedOrder && <div className="overlay-layer receipt-overlay no-print" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedOrder(null); }}><section className="receipt-modal" role="dialog" aria-modal="true" aria-label="Customer order receipt"><Receipt order={selectedOrder} onClose={() => setSelectedOrder(null)} /></section></div>}
    </main>
  );
}
