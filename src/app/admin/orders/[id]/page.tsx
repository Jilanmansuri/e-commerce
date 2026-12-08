import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, MapPin, User } from "lucide-react";
import { requireAdminPage } from "@/lib/helpers";
import { formatCurrency, formatDate } from "@/lib/order-status";
import { getOrderByIdForActor } from "@/lib/services/order.service";
import { OrderStatusBadge } from "@/components/store/StoreShell";
import { OrderTimeline } from "@/components/orders/OrderTimeline";
import { OrderStatusActions } from "@/components/account/AccountClient";

export const metadata: Metadata = {
  title: "Admin Order Details",
};

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [admin, { id }] = await Promise.all([requireAdminPage(), params]);
  const order = await getOrderByIdForActor(id, {
    id: admin.id,
    role: admin.role,
  });

  if (!order) {
    notFound();
  }

  const customer =
    typeof order.user === "object"
      ? order.user
      : { name: "Customer", email: "N/A" };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </Link>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {order.orderNumber}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Placed on {formatDate(order.createdAt)} • Cash on Delivery
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500">Order Total</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {formatCurrency(order.total)}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Allowed Status Transitions
          </h2>
          <OrderStatusActions
            orderId={order._id}
            currentStatus={order.status}
            role="ADMIN"
          />
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <div className="md:col-span-7 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Line Items
            </h2>
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100">
              {order.items.map((item, idx) => (
                <li
                  key={`${item.product}-${idx}`}
                  className="flex items-center justify-between gap-3 p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-slate-50">
                      <Image
                        src={item.image || "/images/logo.svg"}
                        alt={item.name}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.variant} × {item.quantity} ({formatCurrency(item.price)})
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-slate-900">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-5 space-y-4">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-1.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-indigo-600" />
                Customer
              </h2>
              <p className="text-sm font-bold text-slate-900">{customer.name}</p>
              <p className="text-xs text-slate-600">{customer.email}</p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-1.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-indigo-600" />
                Shipping Address
              </h2>
              <p className="text-sm font-semibold text-slate-900">
                {order.shippingAddress.fullName}
              </p>
              <p className="text-xs text-slate-600">
                {order.shippingAddress.addressLine}
              </p>
              <p className="text-xs text-slate-600">
                {order.shippingAddress.city}, {order.shippingAddress.state} —{" "}
                {order.shippingAddress.pincode}
              </p>
              <p className="text-xs text-slate-500">
                Phone: {order.shippingAddress.phone}
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatCurrency(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span>
                  {order.shippingFee === 0
                    ? "FREE"
                    : formatCurrency(order.shippingFee)}
                </span>
              </div>
              <div className="border-t border-slate-200 pt-1.5 flex justify-between font-extrabold text-slate-900">
                <span>Total</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-6 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Audit Timeline
          </h2>
          <OrderTimeline history={order.statusHistory} />
        </div>
      </div>
    </div>
  );
}
