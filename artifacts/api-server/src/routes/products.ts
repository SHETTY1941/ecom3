import { Router } from "express";
import { db, productsTable, categoriesTable } from "@workspace/db";
import { eq, ilike, and, gte, lte, desc, asc, sql } from "drizzle-orm";
import { CreateProductBody, ListProductsQueryParams } from "@workspace/api-zod";
import { authenticateWithRole, requireAdmin, type AuthRequest } from "../middlewares/auth";

const router = Router();

function formatProduct(p: any, categoryName?: string | null) {
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    price: Number(p.price),
    comparePrice: p.comparePrice ? Number(p.comparePrice) : undefined,
    stock: p.stock,
    imageUrl: p.imageUrl,
    images: p.images ?? [],
    categoryId: p.categoryId,
    categoryName: categoryName ?? undefined,
    featured: p.featured,
    rating: p.rating ? Number(p.rating) : 0,
    reviewCount: p.reviewCount,
    createdAt: p.createdAt,
  };
}

// GET /api/products/featured
router.get("/products/featured", async (req, res) => {
  try {
    const products = await db
      .select()
      .from(productsTable)
      .where(eq(productsTable.featured, true))
      .limit(8);

    const categories = await db.select().from(categoriesTable);
    const catMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));

    res.json(products.map((p) => formatProduct(p, p.categoryId ? catMap[p.categoryId] : null)));
  } catch (err) {
    req.log.error({ err }, "Get featured products error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/products
router.get("/products", async (req, res) => {
  const parsed = ListProductsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }

  const { page = 1, limit = 12, search, categoryId, minPrice, maxPrice, sortBy } = parsed.data;
  const offset = (page - 1) * limit;

  try {
    const conditions: any[] = [];
    if (search) conditions.push(ilike(productsTable.name, `%${search}%`));
    if (categoryId) conditions.push(eq(productsTable.categoryId, categoryId));
    if (minPrice !== undefined) conditions.push(gte(sql`${productsTable.price}::numeric`, minPrice));
    if (maxPrice !== undefined) conditions.push(lte(sql`${productsTable.price}::numeric`, maxPrice));

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    let orderBy: any;
    switch (sortBy) {
      case "price_asc": orderBy = asc(productsTable.price); break;
      case "price_desc": orderBy = desc(productsTable.price); break;
      case "name_asc": orderBy = asc(productsTable.name); break;
      default: orderBy = desc(productsTable.createdAt);
    }

    const [products, totalResult] = await Promise.all([
      db.select().from(productsTable).where(where).orderBy(orderBy).limit(limit).offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(productsTable).where(where),
    ]);

    const total = Number(totalResult[0]?.count ?? 0);
    const categories = await db.select().from(categoriesTable);
    const catMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));

    res.json({
      products: products.map((p) => formatProduct(p, p.categoryId ? catMap[p.categoryId] : null)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    req.log.error({ err }, "List products error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/products
router.post("/products", authenticateWithRole, requireAdmin, async (req: AuthRequest, res) => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }
  try {
    const data = parsed.data;
    const [product] = await db.insert(productsTable).values({
      name: data.name,
      description: data.description,
      price: String(data.price),
      comparePrice: data.comparePrice ? String(data.comparePrice) : undefined,
      stock: data.stock,
      imageUrl: data.imageUrl,
      images: data.images ?? [],
      categoryId: data.categoryId,
      featured: data.featured ?? false,
    }).returning();
    res.status(201).json(formatProduct(product));
  } catch (err) {
    req.log.error({ err }, "Create product error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/products/:id
router.get("/products/:id", async (req, res) => {
  const id = Number(req.params.id);
  try {
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, id)).limit(1);
    if (!product) { res.status(404).json({ error: "Product not found" }); return; }
    let categoryName: string | null = null;
    if (product.categoryId) {
      const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, product.categoryId)).limit(1);
      categoryName = cat?.name ?? null;
    }
    res.json(formatProduct(product, categoryName));
  } catch (err) {
    req.log.error({ err }, "Get product error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /api/products/:id
router.put("/products/:id", authenticateWithRole, requireAdmin, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error" });
    return;
  }
  try {
    const data = parsed.data;
    const [product] = await db.update(productsTable).set({
      name: data.name,
      description: data.description,
      price: String(data.price),
      comparePrice: data.comparePrice ? String(data.comparePrice) : null,
      stock: data.stock,
      imageUrl: data.imageUrl,
      images: data.images ?? [],
      categoryId: data.categoryId,
      featured: data.featured ?? false,
    }).where(eq(productsTable.id, id)).returning();
    if (!product) { res.status(404).json({ error: "Not found" }); return; }
    res.json(formatProduct(product));
  } catch (err) {
    req.log.error({ err }, "Update product error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/products/:id
router.delete("/products/:id", authenticateWithRole, requireAdmin, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  try {
    await db.delete(productsTable).where(eq(productsTable.id, id));
    res.json({ message: "Product deleted" });
  } catch (err) {
    req.log.error({ err }, "Delete product error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
