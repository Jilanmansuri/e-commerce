import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "../src/lib/mongodb";
import { User, Product, Order, Review, RevenueEntry } from "../src/models";

function loadEnv() {
  const candidates = [".env.local", ".env"];
  for (const file of candidates) {
    const fullPath = path.resolve(process.cwd(), file);
    if (!fs.existsSync(fullPath)) continue;
    const lines = fs.readFileSync(fullPath, "utf-8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

interface RawSeedProduct {
  name: string;
  slug: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  subCategory: string;
  brand: string;
  images: string[];
  variants: string[];
  isFeatured: boolean;
  isActive: boolean;
}

async function seed() {
  loadEnv();
  await connectToDatabase();

  const jsonPath = path.resolve(process.cwd(), "scripts/product.json");
  const rawProducts = JSON.parse(
    fs.readFileSync(jsonPath, "utf-8")
  ) as RawSeedProduct[];

  console.log(`Seeding ${rawProducts.length} products...`);
  const seededProducts = [];
  for (const item of rawProducts) {

    const doc = await Product.findOneAndUpdate(
      { slug: item.slug },
      {
        $set: {
          name: item.name,
          description: item.description,
          price: item.price,
          stock: item.stock,
          category: item.category.toLowerCase(),
          subCategory: item.subCategory.toLowerCase(),
          brand: item.brand,
          images: item.images,
          variants: item.variants,
          isFeatured: item.isFeatured,
          isActive: item.isActive,
        },
        $setOnInsert: {
          rating: 0,
          numReviews: 0,
        },
      },
      { upsert: true, returnDocument: "after" }
    );
    seededProducts.push(doc);
  }

  console.log("Seeding admin & demo customer accounts...");
  const adminPasswordHash = await bcrypt.hash("Admin@123", 10);
  const userPasswordHash = await bcrypt.hash("User@123", 10);

  const adminUser = await User.findOneAndUpdate(
    { email: "admin@novacart.com" },
    {
      $setOnInsert: {
        name: "Store Admin",
        email: "admin@novacart.com",
        password: adminPasswordHash,
        role: "ADMIN",
      },
    },
    { upsert: true, new: true }
  );

  const demoUser = await User.findOneAndUpdate(
    { email: "user@novacart.com" },
    {
      $setOnInsert: {
        name: "Aarav Sharma",
        email: "user@novacart.com",
        password: userPasswordHash,
        role: "USER",
      },
    },
    { upsert: true, new: true }
  );

  // Seed one historical delivered order (10 days ago) and one pending order if none exist yet
  const existingOrders = await Order.countDocuments();
  if (existingOrders === 0 && seededProducts.length >= 2) {
    const p1 = seededProducts[0];
    const p2 = seededProducts[4];
    const tenDaysAgo = new Date();
    tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);
    const eightDaysAgo = new Date();
    eightDaysAgo.setDate(eightDaysAgo.getDate() - 8);

    const deliveredOrder = await Order.create({
      orderNumber: "NC-SEED-1001",
      user: demoUser._id,
      items: [
        {
          product: p1._id,
          name: p1.name,
          image: p1.images[0],
          price: p1.price,
          variant: p1.variants[0] ?? "Standard",
          quantity: 1,
        },
      ],
      shippingAddress: {
        fullName: "Aarav Sharma",
        phone: "9876543210",
        addressLine: "42 Indiranagar 100 Feet Road",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560038",
      },
      subtotal: p1.price,
      shippingFee: 0,
      total: p1.price,
      paymentMethod: "COD",
      status: "DELIVERED",
      deliveredAt: eightDaysAgo,
      createdAt: tenDaysAgo,
      updatedAt: eightDaysAgo,
      statusHistory: [
        {
          status: "PENDING",
          changedBy: demoUser._id,
          role: "USER",
          note: "Order placed (Cash on Delivery)",
          changedAt: tenDaysAgo,
        },
        {
          status: "CONFIRMED",
          changedBy: adminUser._id,
          role: "ADMIN",
          note: "Confirmed by store admin",
          changedAt: tenDaysAgo,
        },
        {
          status: "SHIPPED",
          changedBy: adminUser._id,
          role: "ADMIN",
          note: "Handed over to courier",
          changedAt: tenDaysAgo,
        },
        {
          status: "DELIVERED",
          changedBy: adminUser._id,
          role: "ADMIN",
          note: "Delivered to customer",
          changedAt: eightDaysAgo,
        },
      ],
    });

    await RevenueEntry.findOneAndUpdate(
      { order: deliveredOrder._id, type: "SALE" },
      {
        $setOnInsert: {
          order: deliveredOrder._id,
          type: "SALE",
          amount: deliveredOrder.total,
          createdAt: eightDaysAgo,
        },
      },
      { upsert: true }
    );

    // Also add one verified review on p1
    await Review.findOneAndUpdate(
      { product: p1._id, user: demoUser._id },
      {
        $setOnInsert: {
          product: p1._id,
          user: demoUser._id,
          rating: 5,
          comment:
            "Super crisp OLED display and fantastic battery life. Delivery was smooth and packaging was secure.",
        },
      },
      { upsert: true }
    );
    await Product.findByIdAndUpdate(p1._id, {
      $set: { rating: 5, numReviews: 1 },
    });

    // Seed a pending order for admin review queue
    await Order.create({
      orderNumber: "NC-SEED-1002",
      user: demoUser._id,
      items: [
        {
          product: p2._id,
          name: p2.name,
          image: p2.images[0],
          price: p2.price,
          variant: p2.variants[0] ?? "Standard",
          quantity: 1,
        },
      ],
      shippingAddress: {
        fullName: "Aarav Sharma",
        phone: "9876543210",
        addressLine: "42 Indiranagar 100 Feet Road",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560038",
      },
      subtotal: p2.price,
      shippingFee: 0,
      total: p2.price,
      paymentMethod: "COD",
      status: "PENDING",
      statusHistory: [
        {
          status: "PENDING",
          changedBy: demoUser._id,
          role: "USER",
          note: "Order placed (Cash on Delivery)",
          changedAt: new Date(),
        },
      ],
    });
  }

  console.log("Seed completed successfully!");
  console.log("Admin Login: admin@novacart.com / Admin@123");
  console.log("Demo User Login: user@novacart.com / User@123");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
