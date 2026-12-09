import type { OrderStatus, UserRole } from "@/types";

export const SHIPPING_FEE = 49;
export const FREE_SHIPPING_THRESHOLD = 999;

export function calculateShippingFee(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatDate(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export const ORDER_STATUSES: readonly OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REJECTED",
  "RETURN_REQUESTED",
  "RETURNED",
  "RETURN_REJECTED",
] as const;

export const TERMINAL_ORDER_STATUSES: readonly OrderStatus[] = [
  "CANCELLED",
  "REJECTED",
  "RETURNED",
  "RETURN_REJECTED",
] as const;

export const REQUIRES_REASON_STATUSES: readonly OrderStatus[] = [
  "CANCELLED",
  "REJECTED",
  "RETURN_REQUESTED",
  "RETURNED",
  "RETURN_REJECTED",
] as const;

export const RESTORES_STOCK_STATUSES: readonly OrderStatus[] = [
  "CANCELLED",
  "REJECTED",
  "RETURNED",
] as const;

export const RETURN_WINDOW_DAYS = 7;

export interface TransitionRule {
  to: OrderStatus;
  roles: UserRole[];
  label: string;
  requiresReason: boolean;
  tone: "primary" | "success" | "danger" | "warning";
}

export const ALLOWED_TRANSITIONS: Record<OrderStatus, TransitionRule[]> = {
  PENDING: [
    {
      to: "CONFIRMED",
      roles: ["ADMIN"],
      label: "Confirm Order",
      requiresReason: false,
      tone: "primary",
    },
    {
      to: "REJECTED",
      roles: ["ADMIN"],
      label: "Reject Order",
      requiresReason: true,
      tone: "danger",
    },
    {
      to: "CANCELLED",
      roles: ["USER", "ADMIN"],
      label: "Cancel Order",
      requiresReason: true,
      tone: "danger",
    },
  ],
  CONFIRMED: [
    {
      to: "SHIPPED",
      roles: ["ADMIN"],
      label: "Mark Shipped",
      requiresReason: false,
      tone: "primary",
    },
    {
      to: "REJECTED",
      roles: ["ADMIN"],
      label: "Reject Order",
      requiresReason: true,
      tone: "danger",
    },
    {
      to: "CANCELLED",
      roles: ["USER", "ADMIN"],
      label: "Cancel Order",
      requiresReason: true,
      tone: "danger",
    },
  ],
  SHIPPED: [
    {
      to: "DELIVERED",
      roles: ["ADMIN"],
      label: "Mark Delivered",
      requiresReason: false,
      tone: "success",
    },
  ],
  DELIVERED: [
    {
      to: "RETURN_REQUESTED",
      roles: ["USER"],
      label: "Request Return",
      requiresReason: true,
      tone: "warning",
    },
  ],
  RETURN_REQUESTED: [
    {
      to: "RETURNED",
      roles: ["ADMIN"],
      label: "Approve Return",
      requiresReason: true,
      tone: "success",
    },
    {
      to: "RETURN_REJECTED",
      roles: ["ADMIN"],
      label: "Reject Return",
      requiresReason: true,
      tone: "danger",
    },
  ],
  CANCELLED: [],
  REJECTED: [],
  RETURNED: [],
  RETURN_REJECTED: [],
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string; description: string }
> = {
  PENDING: {
    label: "Pending",
    badgeClass:
      "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60",
    description: "Order placed, waiting for admin confirmation.",
  },
  CONFIRMED: {
    label: "Confirmed",
    badgeClass:
      "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/60",
    description: "Order accepted and being prepared for dispatch.",
  },
  SHIPPED: {
    label: "Shipped",
    badgeClass:
      "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60",
    description: "Order handed over to the courier.",
  },
  DELIVERED: {
    label: "Delivered",
    badgeClass:
      "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60",
    description: "Order delivered to the customer.",
  },
  CANCELLED: {
    label: "Cancelled",
    badgeClass:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    description: "Order cancelled before shipping.",
  },
  REJECTED: {
    label: "Rejected",
    badgeClass:
      "bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60",
    description: "Order rejected by store administrator.",
  },
  RETURN_REQUESTED: {
    label: "Return Requested",
    badgeClass:
      "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/60",
    description: "Customer requested a return; awaiting admin review.",
  },
  RETURNED: {
    label: "Returned",
    badgeClass:
      "bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/60",
    description: "Return approved and item received back.",
  },
  RETURN_REJECTED: {
    label: "Return Rejected",
    badgeClass:
      "bg-red-100 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/60",
    description: "Return request was declined by administrator.",
  },
};

export function isWithinReturnWindow(
  deliveredAt: Date | string | null | undefined,
  now: Date = new Date()
): boolean {
  if (!deliveredAt) return false;
  const deliveredDate =
    typeof deliveredAt === "string" ? new Date(deliveredAt) : deliveredAt;
  if (Number.isNaN(deliveredDate.getTime())) return false;
  const diffMs = now.getTime() - deliveredDate.getTime();
  const maxMs = RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000;
  return diffMs >= 0 && diffMs <= maxMs;
}

export function getAllowedTransitionsForRole(
  currentStatus: OrderStatus,
  role: UserRole,
  deliveredAt?: Date | string | null
): TransitionRule[] {
  const rules = ALLOWED_TRANSITIONS[currentStatus] ?? [];
  return rules.filter((rule) => {
    if (!rule.roles.includes(role)) return false;
    if (rule.to === "RETURN_REQUESTED") {
      return isWithinReturnWindow(deliveredAt);
    }
    return true;
  });
}

export function canTransitionOrder(params: {
  currentStatus: OrderStatus;
  nextStatus: OrderStatus;
  role: UserRole;
  deliveredAt?: Date | string | null;
  note?: string;
}): { allowed: boolean; error?: string; rule?: TransitionRule } {
  const { currentStatus, nextStatus, role, deliveredAt, note } = params;

  if (TERMINAL_ORDER_STATUSES.includes(currentStatus)) {
    return {
      allowed: false,
      error: `Order is already in terminal status ${currentStatus} and cannot be changed.`,
    };
  }

  const rules = ALLOWED_TRANSITIONS[currentStatus] ?? [];
  const matchingRule = rules.find((r) => r.to === nextStatus);

  if (!matchingRule) {
    return {
      allowed: false,
      error: `Invalid status transition from ${currentStatus} to ${nextStatus}.`,
    };
  }

  if (!matchingRule.roles.includes(role)) {
    return {
      allowed: false,
      error: `Role ${role} is not permitted to transition an order from ${currentStatus} to ${nextStatus}.`,
    };
  }

  if (nextStatus === "RETURN_REQUESTED" && !isWithinReturnWindow(deliveredAt)) {
    return {
      allowed: false,
      error: `Return window of ${RETURN_WINDOW_DAYS} days after delivery has expired.`,
    };
  }

  if (matchingRule.requiresReason && (!note || note.trim().length < 3)) {
    return {
      allowed: false,
      error: `A short reason (at least 3 characters) is required when setting status to ${nextStatus}.`,
    };
  }

  return { allowed: true, rule: matchingRule };
}
