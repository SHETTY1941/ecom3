import { Router } from "express";
import { db, ordersTable, productsTable, usersTable } from "@workspace/db";
import { desc, sql, count } from "drizzle-orm";
import { authenticateWithRole, requireAdmin, type AuthRequest } from "../middlewares/auth";
import { AdminListUsersQueryParams } from "@workspace/api-zod";

const router = Router();

// GET /api/admin/stats
router.get("/admin/stats", authenticateWithRole, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const [revenueResult, totalOrdersResult, totalProductsResult, totalUsersResult] = await Promise.all([
      db.select({ total: sql<number>`COALESCE(SUM(total::numeric), 0)` }).from(ordersTable),
      db.select({ count: count() }).from(ordersTable),
      db.select({ count: count() }).from(productsTable),
      db.select({ count: count() }).from(usersTable),
    ]);

    const recentOrders = await db
      .select()
      .from(ordersTable)
      .orderBy(desc(ordersTable.createdAt))
      .limit(5);

    const ordersByStatus = await db
      .select({ status: ordersTable.status, count: count() })
      .from(ordersTable)
      .groupBy(ordersTable.status);

    const revenueByMonth = await db.execute(
      sql`SELECT TO_CHAR(created_at, 'Mon YYYY') as month, COALESCE(SUM(total::numeric), 0) as revenue
          FROM orders
          WHERE created_at >= NOW() - INTERVAL '6 months'
          GROUP BY TO_CHAR(created_at, 'Mon YYYY'), DATE_TRUNC('month', created_at)
          ORDER BY DATE_TRUNC('month', created_at) ASC`
    );

    res.json({
      totalRevenue: Number(revenueResult[0]?.total ?? 0),
      totalOrders: Number(totalOrdersResult[0]?.count ?? 0),
      totalProducts: Number(totalProductsResult[0]?.count ?? 0),
      totalUsers: Number(totalUsersResult[0]?.count ?? 0),
      recentOrders: recentOrders.map((o) => ({
        id: o.id,
        userId: o.userId,
        status: o.status,
        paymentMethod: o.paymentMethod,
        total: Number(o.total),
        shippingAddress: o.shippingAddress,
        items: o.items,
        createdAt: o.createdAt,
        updatedAt: o.updatedAt,
      })),
      ordersByStatus: ordersByStatus.map((o) => ({ status: o.status, count: Number(o.count) })),
      revenueByMonth: (revenueByMonth.rows as any[]).map((r) => ({ month: r.month, revenue: Number(r.revenue) })),
    });
  } catch (err) {
    req.log.error({ err }, "Admin stats error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/admin/users
router.get("/admin/users", authenticateWithRole, requireAdmin, async (req: AuthRequest, res) => {
  const parsed = AdminListUsersQueryParams.safeParse(req.query);
  const page = parsed.data?.page ?? 1;
  const limit = parsed.data?.limit ?? 20;
  const offset = (page - 1) * limit;

  try {
    const [users, totalResult] = await Promise.all([
      db.select({ id: usersTable.id, name: usersTable.name, email: usersTable.email, role: usersTable.role, createdAt: usersTable.createdAt })
        .from(usersTable)
        .orderBy(desc(usersTable.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: count() }).from(usersTable),
    ]);

    const total = Number(totalResult[0]?.count ?? 0);
    res.json({ users, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    req.log.error({ err }, "Admin list users error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
