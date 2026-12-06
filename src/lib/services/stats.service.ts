import { connectToDatabase } from "@/lib/mongodb";
import { Order, Product, RevenueEntry, User } from "@/models";
import { getDashboardDateRanges } from "@/lib/date-ranges";
import { serializeOrder } from "@/lib/services/order.service";
import { serializeProduct } from "@/lib/services/product.service";

export async function getAdminDashboardStats() {
  await connectToDatabase();
  const ranges = getDashboardDateRanges();

  const [
    orderCountsAgg,
    revenueSummaryAgg,
    dailyRevenueAgg,
    totalProducts,
    totalCustomers,
    lowStockDocs,
    recentOrderDocs,
  ] = await Promise.all([
    Order.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]),
    RevenueEntry.aggregate([
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$amount" },
          todayRevenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gte: ["$createdAt", ranges.today.start] },
                    { $lte: ["$createdAt", ranges.today.end] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },
          yesterdayRevenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gte: ["$createdAt", ranges.yesterday.start] },
                    { $lt: ["$createdAt", ranges.yesterday.end] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },
          thisWeekRevenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gte: ["$createdAt", ranges.thisWeek.start] },
                    { $lte: ["$createdAt", ranges.thisWeek.end] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },
          lastWeekRevenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gte: ["$createdAt", ranges.lastWeek.start] },
                    { $lt: ["$createdAt", ranges.lastWeek.end] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },
          thisMonthRevenue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gte: ["$createdAt", ranges.thisMonth.start] },
                    { $lte: ["$createdAt", ranges.thisMonth.end] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },
        },
      },
    ]),
    RevenueEntry.aggregate([
      {
        $match: {
          createdAt: {
            $gte: ranges.last7Days.start,
            $lte: ranges.last7Days.end,
          },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          amount: { $sum: "$amount" },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Product.countDocuments({ isActive: true }),
    User.countDocuments({ role: "USER" }),
    Product.find({ isActive: true, stock: { $lte: 5 } })
      .sort({ stock: 1 })
      .limit(8)
      .lean(),
    Order.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
  ]);

  const statusCountMap = new Map<string, number>();
  let totalOrders = 0;
  for (const row of orderCountsAgg) {
    const count = Number(row.count);
    statusCountMap.set(String(row._id), count);
    totalOrders += count;
  }

  const rev = revenueSummaryAgg[0] ?? {
    totalRevenue: 0,
    todayRevenue: 0,
    yesterdayRevenue: 0,
    thisWeekRevenue: 0,
    lastWeekRevenue: 0,
    thisMonthRevenue: 0,
  };

  // Fill 7-day chart series for every calendar day
  const dailyMap = new Map(
    dailyRevenueAgg.map((d) => [String(d._id), Number(d.amount)])
  );
  const last7DaysChart: Array<{ date: string; label: string; amount: number }> = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(ranges.last7Days.start);
    d.setDate(d.getDate() + i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(d.getDate()).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
    });
    last7DaysChart.push({
      date: key,
      label,
      amount: dailyMap.get(key) ?? 0,
    });
  }

  return {
    orders: {
      total: totalOrders,
      pending: statusCountMap.get("PENDING") ?? 0,
      inProgress:
        (statusCountMap.get("CONFIRMED") ?? 0) +
        (statusCountMap.get("SHIPPED") ?? 0),
      delivered: statusCountMap.get("DELIVERED") ?? 0,
      cancelledOrRejected:
        (statusCountMap.get("CANCELLED") ?? 0) +
        (statusCountMap.get("REJECTED") ?? 0),
      returnRequests: statusCountMap.get("RETURN_REQUESTED") ?? 0,
    },
    revenue: {
      today: Number(rev.todayRevenue ?? 0),
      yesterday: Number(rev.yesterdayRevenue ?? 0),
      thisWeek: Number(rev.thisWeekRevenue ?? 0),
      lastWeek: Number(rev.lastWeekRevenue ?? 0),
      thisMonth: Number(rev.thisMonthRevenue ?? 0),
      total: Number(rev.totalRevenue ?? 0),
    },
    last7DaysChart,
    catalog: {
      totalProducts,
      totalCustomers,
      lowStockProducts: lowStockDocs.map(serializeProduct),
    },
    recentOrders: recentOrderDocs.map(serializeOrder),
  };
}
