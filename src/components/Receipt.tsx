"use client";

import { Printer } from "lucide-react";
import { billId, formatIstDate, formatRupees } from "@/lib/format";

export type OrderRecord = {
  id: number;
  totalPaise: number;
  createdAt: string;
  user: { email: string };
  items: Array<{
    id: number;
    productName: string;
    unitPricePaise: number;
    quantity: number;
    lineTotalPaise: number;
  }>;
};

type ReceiptProps = {
  order: OrderRecord;
  onClose?: () => void;
};

export function Receipt({ order, onClose }: ReceiptProps) {
  return (
    <div className="receipt-shell">
      <div className="no-print mb-5 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-[#55746c]">Order confirmed</p>
        <div className="flex gap-2">
          {onClose && (
            <button type="button" className="button-secondary" onClick={onClose}>
              Close
            </button>
          )}
          <button type="button" className="button-primary !py-2" onClick={() => window.print()}>
            <Printer size={16} /> Print Bill
          </button>
        </div>
      </div>

      <article className="print-area invoice">
        <header className="border-b border-dashed border-stone-300 pb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e6ede8] text-xl font-black text-[#23483e]">
            P
          </div>
          <h1 className="font-serif text-2xl font-bold tracking-tight text-[#233d35]">
            PSG iTech Stationary Store
          </h1>
          <p className="mt-1 text-sm text-stone-500">PSG iTech Campus</p>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-stone-500">Purchase invoice</p>
          <p className="mt-1 font-mono text-lg font-bold text-stone-800">{billId(order.id, order.createdAt)}</p>
        </header>

        <section className="grid gap-3 border-b border-dashed border-stone-300 py-5 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Billed to</p>
            <p className="mt-1 break-all font-medium text-stone-800">{order.user.email}</p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Date &amp; time (IST)</p>
            <p className="mt-1 font-medium text-stone-800">{formatIstDate(order.createdAt)}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Payment method</p>
            <p className="mt-1 font-medium text-stone-800">UPI QR - Paid <span className="text-xs text-stone-500">(demo confirmation)</span></p>
          </div>
        </section>

        <div className="overflow-x-auto">
          <table className="invoice-table w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-stone-300 text-xs uppercase tracking-wide text-stone-500">
                <th className="py-3 pr-2 font-semibold">S.No</th>
                <th className="py-3 pr-2 font-semibold">Item name</th>
                <th className="py-3 pr-2 text-right font-semibold">Unit price</th>
                <th className="py-3 pr-2 text-right font-semibold">Qty</th>
                <th className="py-3 text-right font-semibold">Line total</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => (
                <tr key={item.id} className="border-b border-stone-100">
                  <td className="py-3 pr-2 text-stone-500">{index + 1}</td>
                  <td className="py-3 pr-2 font-medium text-stone-800">{item.productName}</td>
                  <td className="py-3 pr-2 text-right tabular-nums">{formatRupees(item.unitPricePaise)}</td>
                  <td className="py-3 pr-2 text-right tabular-nums">{item.quantity}</td>
                  <td className="py-3 text-right font-medium tabular-nums">{formatRupees(item.lineTotalPaise)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4} className="py-5 pr-2 text-right text-sm font-bold uppercase tracking-wide">
                  Grand total
                </td>
                <td className="py-5 text-right text-lg font-bold tabular-nums">{formatRupees(order.totalPaise)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <footer className="border-t border-dashed border-stone-300 pt-5 text-center text-sm text-stone-500">
          Thank you for shopping at PSG iTech Stationary Store!
        </footer>
      </article>
    </div>
  );
}
