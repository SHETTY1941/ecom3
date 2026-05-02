import { Router } from "express";
import { db, cartItemsTable, productsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { AddToCartBody, UpdateCartItemBody } from "@workspace/api-zod";
import { authenticate, type AuthRequest } from "../middlewares/auth";

const router = Router();

async function buildCart(userId: number) {
  const items = await db
    .select()
    .from(cartItemsTable)
    .where(eq(cartItemsTable.userId, userId));

  const cartItems = await Promise.all(
    items.map(async (item) => {
      const [product] = await db
        .select()
        .from(productsTable)
        .where(eq(productsTable.id, item.productId))
        .limit(1);
      if (!product) return null;
      const price = Number(product.price);
      const subtotal = price * item.quantity;
      return {
        productId: item.productId,
        name: product.name,
        price,
        imageUrl: product.imageUrl,
        quantity: item.quantity,
        subtotal,
      };
    })
  );

  const validItems = cartItems.filter(Boolean) as NonNullable<(typeof cartItems)[number]>[];
  const total = validItems.reduce((sum, i) => sum + i.subtotal, 0);
  const itemCount = validItems.reduce((sum, i) => sum + i.quantity, 0);

  return { items: validItems, total, itemCount };
}

// GET /api/cart
router.get("/cart", authenticate, async (req: AuthRequest, res) => {
  try {
    const cart = await buildCart(req.userId!);
    res.json(cart);
  } catch (err) {
    req.log.error({ err }, "Get cart error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/cart
router.delete("/cart", authenticate, async (req: AuthRequest, res) => {
  try {
    await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, req.userId!));
    res.json({ message: "Cart cleared" });
  } catch (err) {
    req.log.error({ err }, "Clear cart error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/cart/items
router.post("/cart/items", authenticate, async (req: AuthRequest, res) => {
  const parsed = AddToCartBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error" });
    return;
  }
  const { productId, quantity = 1 } = parsed.data;
  try {
    const [existing] = await db
      .select()
      .from(cartItemsTable)
      .where(and(eq(cartItemsTable.userId, req.userId!), eq(cartItemsTable.productId, productId)))
      .limit(1);

    if (existing) {
      await db
        .update(cartItemsTable)
        .set({ quantity: existing.quantity + quantity })
        .where(eq(cartItemsTable.id, existing.id));
    } else {
      await db.insert(cartItemsTable).values({ userId: req.userId!, productId, quantity });
    }

    const cart = await buildCart(req.userId!);
    res.json(cart);
  } catch (err) {
    req.log.error({ err }, "Add to cart error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /api/cart/items/:productId
router.put("/cart/items/:productId", authenticate, async (req: AuthRequest, res) => {
  const productId = Number(req.params.productId);
  const parsed = UpdateCartItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error" });
    return;
  }
  const { quantity } = parsed.data;
  try {
    if (quantity <= 0) {
      await db
        .delete(cartItemsTable)
        .where(and(eq(cartItemsTable.userId, req.userId!), eq(cartItemsTable.productId, productId)));
    } else {
      await db
        .update(cartItemsTable)
        .set({ quantity })
        .where(and(eq(cartItemsTable.userId, req.userId!), eq(cartItemsTable.productId, productId)));
    }
    const cart = await buildCart(req.userId!);
    res.json(cart);
  } catch (err) {
    req.log.error({ err }, "Update cart item error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/cart/items/:productId
router.delete("/cart/items/:productId", authenticate, async (req: AuthRequest, res) => {
  const productId = Number(req.params.productId);
  try {
    await db
      .delete(cartItemsTable)
      .where(and(eq(cartItemsTable.userId, req.userId!), eq(cartItemsTable.productId, productId)));
    const cart = await buildCart(req.userId!);
    res.json(cart);
  } catch (err) {
    req.log.error({ err }, "Remove cart item error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
