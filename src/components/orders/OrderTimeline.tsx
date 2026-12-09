import { formatDate } from "@/lib/order-status";
import { OrderStatusBadge } from "@/components/store/StoreShell";
import type { OrderStatusHistoryEntry } from "@/types";

export function OrderTimeline({
  history,
}: {
  history: OrderStatusHistoryEntry[];
}) {
  return (
    <ol className="relative border-l-2 border-slate-200 dark:border-slate-700 ml-3 space-y-5 pl-6">
      {history.map((entry, idx) => (
        <li key={`${entry.status}-${idx}`} className="relative">
          <span className="absolute -left-[31px] top-1 h-3.5 w-3.5 rounded-full border-2 border-white dark:border-slate-900 bg-indigo-600 shadow-xs" />
          <div className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={entry.status} />
            <span className="text-xs text-slate-400 dark:text-slate-500">
              {formatDate(entry.changedAt)}
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              by {entry.changedByName || entry.role}
            </span>
          </div>
          {entry.note && (
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {entry.note}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
