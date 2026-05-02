import { Router } from "express";
import { db, ordersTable, cartItemsTable, productsTable, usersTable } from "@workspace/db";
import { eq, desc, sql, and } from "drizzle-orm";
import { CreateOrderBody, ListMyOrdersQueryParams, UpdateOrderStatusBody, AdminListOrdersQueryParams } from "@workspace/api-zod";
import { authenticate, authenticateWithRole, requireAdmin, type AuthRequest } from "../middlewares/auth";

const router = Router();

function formatOrder(order: any, user?: any) {
  return {
    id: order.id,
    userId: order.userId,
    userName: user?.name,
    userEmail: user?.email,
    status: order.status,
    paymentMethod: order.paymentMethod,
    total: Number(order.total),
    shippingAddress: order.shippingAddress,
    items: order.items,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

// GET /api/orders
router.get("/orders", authenticate, async (req: AuthRequest, res) => {
  const parsed = ListMyOrdersQueryParams.safeParse(req.query);
  const page = parsed.data?.page ?? 1;
  const limit = parsed.data?.limit ?? 10;
  const offset = (page - 1) * limit;

  try {
    const [orders, totalResult] = await Promise.all([
      db.select().from(ordersTable).where(eq(ordersTable.userId, req.userId!)).orderBy(desc(ordersTable.createdAt)).limit(limit).offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(ordersTable).where(eq(ordersTable.userId, req.userId!)),
    ]);

    const total = Number(totalResult[0]?.count ?? 0);
    res.json({
      orders: orders.map((o) => formatOrder(o)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    req.log.error({ err }, "List orders error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/orders
router.post("/orders", authenticate, async (req: AuthRequest, res) => {
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  try {
    const cartItems = await db
      .select()
      .from(cartItemsTable)
      .where(eq(cartItemsTable.userId, req.userId!));

    if (cartItems.length === 0) {
      res.status(400).json({ error: "Cart is empty" });
      return;
    }

    const orderItems = await Promise.all(
      cartItems.map(async (item) => {
        const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId)).limit(1);
        if (!product) throw new Error(`Product ${item.productId} not found`);
        const price = Number(product.price);
        return {
          productId: item.productId,
          name: product.name,
          price,
          imageUrl: product.imageUrl,
          quantity: item.quantity,
          subtotal: price * item.quantity,
        };
      })
    );

    const total = orderItems.reduce((sum, i) => sum + i.subtotal, 0);

    const [order] = await db.insert(ordersTable).values({
      userId: req.userId!,
      shippingAddress: parsed.data.shippingAddress as any,
      paymentMethod: parsed.data.paymentMethod ?? "cod",
      total: String(total),
      items: orderItems as any,
    }).returning();

    await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, req.userId!));

    res.status(201).json(formatOrder(order));
  } catch (err) {
    req.log.error({ err }, "Create order error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/orders/:id
router.get("/orders/:id", authenticate, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  try {
    const [order] = await db.select().from(ordersTable).where(and(eq(ordersTable.id, id), eq(ordersTable.userId, req.userId!))).limit(1);
    if (!order) { res.status(404).json({ error: "Order not found" }); return; }
    res.json(formatOrder(order));
  } catch (err) {
    req.log.error({ err }, "Get order error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/admin/orders
router.get("/admin/orders", authenticateWithRole, requireAdmin, async (req: AuthRequest, res) => {
  const parsed = AdminListOrdersQueryParams.safeParse(req.query);
  const page = parsed.data?.page ?? 1;
  const limit = parsed.data?.limit ?? 20;
  const offset = (page - 1) * limit;
  const status = parsed.data?.status;

  try {
    const where = status ? eq(ordersTable.status, status) : undefined;
    const [orders, totalResult] = await Promise.all([
      db.select().from(ordersTable).where(where).orderBy(desc(ordersTable.createdAt)).limit(limit).offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(ordersTable).where(where),
    ]);

    const userIds = [...new Set(orders.map((o) => o.userId))];
    const users = userIds.length > 0
      ? await db.select().from(usersTable).where(sql`${usersTable.id} = ANY(${userIds})`)
      : [];
    const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

    const total = Number(totalResult[0]?.count ?? 0);
    res.json({
      orders: orders.map((o) => formatOrder(o, userMap[o.userId])),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    req.log.error({ err }, "Admin list orders error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /api/admin/orders/:id/status
router.put("/admin/orders/:id/status", authenticateWithRole, requireAdmin, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const parsed = UpdateOrderStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error" });
    return;
  }
  try {
    const [order] = await db
      .update(ordersTable)
      .set({ status: parsed.data.status, updatedAt: new Date() })
      .where(eq(ordersTable.id, id))
      .returning();
    if (!order) { res.status(404).json({ error: "Not found" }); return; }
    res.json(formatOrder(order));
  } catch (err) {
    req.log.error({ err }, "Update order status error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
