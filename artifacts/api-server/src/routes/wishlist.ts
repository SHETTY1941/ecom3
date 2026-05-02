import { Router } from "express";
import { db, wishlistTable, productsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { authenticate, type AuthRequest } from "../middlewares/auth";

const router = Router();

// GET /api/wishlist
router.get("/wishlist", authenticate, async (req: AuthRequest, res) => {
  try {
    const items = await db
      .select()
      .from(wishlistTable)
      .where(eq(wishlistTable.userId, req.userId!));

    const products = await Promise.all(
      items.map(async (item) => {
        const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId)).limit(1);
        if (!product) return null;
        return {
          id: product.id,
          name: product.name,
          description: product.description,
          price: Number(product.price),
          comparePrice: product.comparePrice ? Number(product.comparePrice) : undefined,
          stock: product.stock,
          imageUrl: product.imageUrl,
          images: product.images ?? [],
          categoryId: product.categoryId,
          featured: product.featured,
          rating: product.rating ? Number(product.rating) : 0,
          reviewCount: product.reviewCount,
          createdAt: product.createdAt,
        };
      })
    );

    res.json(products.filter(Boolean));
  } catch (err) {
    req.log.error({ err }, "Get wishlist error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/wishlist/:productId
router.post("/wishlist/:productId", authenticate, async (req: AuthRequest, res) => {
  const productId = Number(req.params.productId);
  try {
    const [existing] = await db
      .select()
      .from(wishlistTable)
      .where(and(eq(wishlistTable.userId, req.userId!), eq(wishlistTable.productId, productId)))
      .limit(1);

    if (!existing) {
      await db.insert(wishlistTable).values({ userId: req.userId!, productId });
    }
    res.json({ message: "Added to wishlist" });
  } catch (err) {
    req.log.error({ err }, "Add to wishlist error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/wishlist/:productId
router.delete("/wishlist/:productId", authenticate, async (req: AuthRequest, res) => {
  const productId = Number(req.params.productId);
  try {
    await db
      .delete(wishlistTable)
      .where(and(eq(wishlistTable.userId, req.userId!), eq(wishlistTable.productId, productId)));
    res.json({ message: "Removed from wishlist" });
  } catch (err) {
    req.log.error({ err }, "Remove from wishlist error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
