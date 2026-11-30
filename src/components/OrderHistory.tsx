"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, FileText, LoaderCircle, PackageOpen } from "lucide-react";
import { billId, formatIstDate, formatRupees } from "@/lib/format";
import { Receipt, type OrderRecord } from "@/components/Receipt";

export function OrderHistory() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [selected, setSelected] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadOrders() {
      try {
        const response = await fetch("/api/orders");
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Order history could not be loaded.");
        setOrders(result);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Order history could not be loaded.");
      } finally {
        setLoading(false);
      }
    }
    void loadOrders();
  }, []);

  return (
    <main className="account-page">
      <header className="account-topbar">
        <Link href="/" className="brand-lockup"><span className="brand-mark">P</span><span><strong>PSG iTech</strong><small>Stationary Store</small></span></Link>
        <Link className="back-link" href="/"><ArrowLeft size={16} /> Back to store</Link>
      </header>
      <section className="account-content">
        <span className="eyebrow">Your campus purchases</span>
        <h1 className="account-title">My orders <em>& receipts.</em></h1>
        <p className="account-intro">Every order in one place, with a printable receipt whenever you need it.</p>

        {loading ? <div className="loading-state"><LoaderCircle className="animate-spin" /> Loading your orders…</div> : null}
        {error && <p role="alert" className="error-banner">{error}</p>}
        {!loading && !error && !orders.length && (
          <div className="empty-orders"><PackageOpen size={34} /><h2>No orders just yet</h2><p>Your next study essential is waiting in the store.</p><Link className="button-primary" href="/">Explore the store <ArrowUpRight size={16} /></Link></div>
        )}
        {!loading && orders.length > 0 && (
          <div className="orders-list">
            {orders.map((order) => (
              <article className="order-card" key={order.id}>
                <div className="order-card-head">
                  <div><span className="eyebrow">Order {billId(order.id, order.createdAt)}</span><p className="order-date">{formatIstDate(order.createdAt)}</p></div>
                  <strong>{formatRupees(order.totalPaise)}</strong>
                </div>
                <div className="order-card-items">
                  {order.items.map((item) => <span key={item.id}>{item.productName} <i>× {item.quantity}</i></span>)}
                </div>
                <div className="order-card-foot"><span className="paid-pill"><span /> UPI QR · Paid</span><button className="button-secondary" type="button" onClick={() => setSelected(order)}><FileText size={16} /> View / print bill</button></div>
              </article>
            ))}
          </div>
        )}
      </section>
      {selected && <div className="overlay-layer receipt-overlay no-print" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}><section className="receipt-modal" role="dialog" aria-modal="true" aria-label="Order receipt"><Receipt order={selected} onClose={() => setSelected(null)} /></section></div>}
    </main>
  );
}
