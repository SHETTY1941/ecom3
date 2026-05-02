import { Router } from "express";
import { db, categoriesTable, productsTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { CreateCategoryBody } from "@workspace/api-zod";
import { authenticateWithRole, requireAdmin, type AuthRequest } from "../middlewares/auth";

const router = Router();

// GET /api/categories
router.get("/categories", async (req, res) => {
  try {
    const categories = await db.select().from(categoriesTable);
    const withCounts = await Promise.all(
      categories.map(async (cat) => {
        const [result] = await db
          .select({ count: count() })
          .from(productsTable)
          .where(eq(productsTable.categoryId, cat.id));
        return { ...cat, productCount: Number(result?.count ?? 0) };
      })
    );
    res.json(withCounts);
  } catch (err) {
    req.log.error({ err }, "List categories error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/categories
router.post("/categories", authenticateWithRole, requireAdmin, async (req: AuthRequest, res) => {
  const parsed = CreateCategoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }
  const { name, description, imageUrl } = parsed.data;
  const slug = name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
  try {
    const [cat] = await db.insert(categoriesTable).values({ name, slug, description, imageUrl }).returning();
    res.status(201).json({ ...cat, productCount: 0 });
  } catch (err) {
    req.log.error({ err }, "Create category error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/categories/:id
router.get("/categories/:id", async (req, res) => {
  const id = Number(req.params.id);
  try {
    const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, id)).limit(1);
    if (!cat) { res.status(404).json({ error: "Not found" }); return; }
    const [result] = await db.select({ count: count() }).from(productsTable).where(eq(productsTable.categoryId, id));
    res.json({ ...cat, productCount: Number(result?.count ?? 0) });
  } catch (err) {
    req.log.error({ err }, "Get category error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /api/categories/:id
router.put("/categories/:id", authenticateWithRole, requireAdmin, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const parsed = CreateCategoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error" });
    return;
  }
  const { name, description, imageUrl } = parsed.data;
  const slug = name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
  try {
    const [cat] = await db.update(categoriesTable).set({ name, slug, description, imageUrl }).where(eq(categoriesTable.id, id)).returning();
    if (!cat) { res.status(404).json({ error: "Not found" }); return; }
    const [result] = await db.select({ count: count() }).from(productsTable).where(eq(productsTable.categoryId, id));
    res.json({ ...cat, productCount: Number(result?.count ?? 0) });
  } catch (err) {
    req.log.error({ err }, "Update category error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/categories/:id
router.delete("/categories/:id", authenticateWithRole, requireAdmin, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  try {
    await db.delete(categoriesTable).where(eq(categoriesTable.id, id));
    res.json({ message: "Category deleted" });
  } catch (err) {
    req.log.error({ err }, "Delete category error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
