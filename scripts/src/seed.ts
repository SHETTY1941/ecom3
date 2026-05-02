import { db, usersTable, categoriesTable, productsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import crypto from "crypto";

const SESSION_SECRET = process.env.SESSION_SECRET ?? "default_secret";

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + SESSION_SECRET).digest("hex");
}

async function seed() {
  console.log("Seeding database...");

  // Admin user
  const adminEmail = "admin@shopflow.com";
  const [existingAdmin] = await db.select().from(usersTable).where(eq(usersTable.email, adminEmail)).limit(1);
  if (!existingAdmin) {
    await db.insert(usersTable).values({
      name: "Admin User",
      email: adminEmail,
      passwordHash: hashPassword("admin123"),
      role: "admin",
    });
    console.log("Created admin user: admin@shopflow.com / admin123");
  } else {
    console.log("Admin user already exists");
  }

  // Categories
  const categoryData = [
    { name: "Electronics", slug: "electronics", description: "Gadgets, devices, and tech accessories", imageUrl: "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400&q=80" },
    { name: "Clothing", slug: "clothing", description: "Fashion for every occasion", imageUrl: "https://images.unsplash.com/photo-1445205170230-053b83016050?w=400&q=80" },
    { name: "Home & Living", slug: "home-living", description: "Furniture, decor, and home essentials", imageUrl: "https://images.unsplash.com/photo-1484101403633-562f891dc89a?w=400&q=80" },
    { name: "Books", slug: "books", description: "Bestsellers, classics, and educational titles", imageUrl: "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=400&q=80" },
    { name: "Sports", slug: "sports", description: "Equipment and apparel for active lifestyles", imageUrl: "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=400&q=80" },
  ];

  const insertedCategories: Record<string, number> = {};
  for (const cat of categoryData) {
    const [existing] = await db.select().from(categoriesTable).where(eq(categoriesTable.slug, cat.slug)).limit(1);
    if (!existing) {
      const [created] = await db.insert(categoriesTable).values(cat).returning();
      insertedCategories[cat.slug] = created.id;
      console.log(`Created category: ${cat.name}`);
    } else {
      insertedCategories[cat.slug] = existing.id;
      console.log(`Category already exists: ${cat.name}`);
    }
  }

  // Products
  const products = [
    // Electronics
    {
      name: "Wireless Noise-Canceling Headphones",
      description: "Premium over-ear headphones with active noise cancellation, 30-hour battery life, and exceptional sound quality.",
      price: "149.99", comparePrice: "199.99", stock: 45, featured: true,
      imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&q=80",
      categoryId: insertedCategories["electronics"],
    },
    {
      name: "4K Smart TV 55\"",
      description: "Crystal clear 4K display with smart features, HDR support, and built-in streaming apps.",
      price: "549.99", comparePrice: "699.99", stock: 12, featured: true,
      imageUrl: "https://images.unsplash.com/photo-1593359677879-a4bb92f829e1?w=500&q=80",
      categoryId: insertedCategories["electronics"],
    },
    {
      name: "Mechanical Gaming Keyboard",
      description: "RGB backlit mechanical keyboard with tactile switches, anti-ghosting, and durable construction.",
      price: "89.99", stock: 78, featured: false,
      imageUrl: "https://images.unsplash.com/photo-1541140532154-b024d705b90a?w=500&q=80",
      categoryId: insertedCategories["electronics"],
    },
    {
      name: "Wireless Charging Pad",
      description: "Fast 15W wireless charging for all Qi-compatible devices. Sleek, minimal design.",
      price: "29.99", comparePrice: "49.99", stock: 120, featured: false,
      imageUrl: "https://images.unsplash.com/photo-1583394838336-acd977736f90?w=500&q=80",
      categoryId: insertedCategories["electronics"],
    },
    {
      name: "Portable Bluetooth Speaker",
      description: "Waterproof speaker with 360° sound, 20-hour battery, and rich bass.",
      price: "59.99", stock: 65, featured: true,
      imageUrl: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=500&q=80",
      categoryId: insertedCategories["electronics"],
    },
    // Clothing
    {
      name: "Classic Cotton T-Shirt",
      description: "Premium 100% organic cotton t-shirt available in multiple colors. Comfortable, durable, and timeless.",
      price: "24.99", comparePrice: "34.99", stock: 200, featured: false,
      imageUrl: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500&q=80",
      categoryId: insertedCategories["clothing"],
    },
    {
      name: "Slim Fit Denim Jeans",
      description: "Modern slim-fit jeans crafted from stretch denim for all-day comfort and style.",
      price: "59.99", comparePrice: "79.99", stock: 85, featured: true,
      imageUrl: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=500&q=80",
      categoryId: insertedCategories["clothing"],
    },
    {
      name: "Lightweight Running Jacket",
      description: "Windproof, water-resistant running jacket with reflective details. Perfect for all conditions.",
      price: "89.99", stock: 40, featured: true,
      imageUrl: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=500&q=80",
      categoryId: insertedCategories["clothing"],
    },
    // Home & Living
    {
      name: "Ceramic Coffee Mug Set",
      description: "Set of 4 handcrafted ceramic mugs with minimalist design. Microwave and dishwasher safe.",
      price: "34.99", comparePrice: "44.99", stock: 95, featured: false,
      imageUrl: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=500&q=80",
      categoryId: insertedCategories["home-living"],
    },
    {
      name: "Scented Soy Candle Collection",
      description: "Set of 3 hand-poured soy candles in calming lavender, vanilla, and cedarwood scents.",
      price: "39.99", stock: 150, featured: true,
      imageUrl: "https://images.unsplash.com/photo-1602523961358-f9f03dd557db?w=500&q=80",
      categoryId: insertedCategories["home-living"],
    },
    {
      name: "Bamboo Cutting Board",
      description: "Eco-friendly bamboo cutting board with juice groove and non-slip feet.",
      price: "24.99", comparePrice: "34.99", stock: 80, featured: false,
      imageUrl: "https://images.unsplash.com/photo-1599599810769-bcde5a160d32?w=500&q=80",
      categoryId: insertedCategories["home-living"],
    },
    // Books
    {
      name: "The Art of Clean Code",
      description: "A comprehensive guide to writing maintainable, efficient, and elegant software.",
      price: "34.99", stock: 60, featured: false,
      imageUrl: "https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?w=500&q=80",
      categoryId: insertedCategories["books"],
    },
    // Sports
    {
      name: "Yoga Mat Premium",
      description: "6mm thick non-slip yoga mat with alignment lines. Eco-friendly and easy to clean.",
      price: "44.99", comparePrice: "59.99", stock: 110, featured: true,
      imageUrl: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=500&q=80",
      categoryId: insertedCategories["sports"],
    },
    {
      name: "Adjustable Dumbbell Set",
      description: "Space-saving adjustable dumbbells from 5-52.5 lbs. Perfect for home workouts.",
      price: "249.99", comparePrice: "349.99", stock: 25, featured: true,
      imageUrl: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=500&q=80",
      categoryId: insertedCategories["sports"],
    },
    {
      name: "Running Shoes Pro",
      description: "Lightweight, cushioned running shoes with responsive foam midsole and breathable upper.",
      price: "119.99", comparePrice: "149.99", stock: 55, featured: false,
      imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&q=80",
      categoryId: insertedCategories["sports"],
    },
  ];

  let created = 0;
  for (const product of products) {
    const [existing] = await db.select().from(productsTable).where(eq(productsTable.name, product.name)).limit(1);
    if (!existing) {
      await db.insert(productsTable).values({
        ...product,
        rating: String((3.5 + Math.random() * 1.5).toFixed(1)),
        reviewCount: Math.floor(Math.random() * 200) + 5,
      });
      created++;
    }
  }
  console.log(`Created ${created} products (${products.length - created} already existed)`);
  console.log("Seeding complete!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
