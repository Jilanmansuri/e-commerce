import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms & Return Policy",
  description: "NovaCart terms of service, Cash on Delivery policy, and 7-day return guidelines.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs space-y-6">
        <h1 className="text-3xl font-extrabold text-slate-900">
          Terms of Service & Returns Policy
        </h1>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">
            1. Orders & Cash on Delivery (COD)
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            All orders placed on NovaCart use Cash on Delivery. Payment is
            collected upon doorstep delivery. Orders begin in Pending status and
            proceed through Confirmed, Shipped, and Delivered.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">
            2. Order Cancellation
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Customers may cancel an order while it is in Pending or Confirmed
            status. Once an order has been Shipped, cancellation is no longer
            available. Cancelled orders automatically restore product inventory.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">
            3. 7-Day Return Window
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Delivered orders are eligible for a return request within 7 calendar
            days of delivery. Once an administrator approves the return request
            and the item is received back, inventory is restored and the refund
            is recorded in our ledger.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">
            4. Verified Reviews
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Product reviews are restricted to customers with a delivered order
            containing that item, with one editable review per customer per
            product.
          </p>
        </section>
      </div>
    </div>
  );
}
