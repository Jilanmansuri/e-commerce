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

const CATEGORY_COLORS: Record<string, [string, string, string]> = {
  electronics: ["#4F46E5", "#0EA5E9", "#EEF2FF"],
  fashion: ["#DB2777", "#F97316", "#FDF2F8"],
  home: ["#059669", "#14B8A6", "#ECFDF5"],
  accessories: ["#7C3AED", "#EC4899", "#F5F3FF"],
};

function generateCategorySvg(category: string): string {
  const [c1, c2, bg] = CATEGORY_COLORS[category] ?? [
    "#334155",
    "#64748B",
    "#F8FAFC",
  ];

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="600" y2="600" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${bg}" />
      <stop offset="100%" stop-color="#FFFFFF" />
    </linearGradient>
    <linearGradient id="accent" x1="150" y1="120" x2="450" y2="420" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${c1}" />
      <stop offset="100%" stop-color="${c2}" />
    </linearGradient>
  </defs>
  <rect width="600" height="600" rx="32" fill="url(#bg)" />
  <circle cx="480" cy="120" r="140" fill="${c1}" fill-opacity="0.08" />
  <circle cx="110" cy="490" r="160" fill="${c2}" fill-opacity="0.08" />
  <rect x="170" y="130" width="260" height="260" rx="48" fill="url(#accent)" fill-opacity="0.14" stroke="url(#accent)" stroke-width="3" />
  <rect x="220" y="180" width="160" height="160" rx="32" fill="url(#accent)" />
  <path d="M268 260l22 22 44-44" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" />
  <text x="300" y="455" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="800" letter-spacing="2" fill="${c1}">${category.toUpperCase()}</text>
</svg>
`;
}

async function seed() {
  loadEnv();
  await connectToDatabase();

  const jsonPath = path.resolve(process.cwd(), "scripts/product.json");
  const rawProducts = JSON.parse(
    fs.readFileSync(jsonPath, "utf-8")
  ) as RawSeedProduct[];

  const imgDir = path.resolve(process.cwd(), "public/images/products");
  fs.mkdirSync(imgDir, { recursive: true });
  for (const cat of Object.keys(CATEGORY_COLORS)) {
    fs.writeFileSync(
      path.join(imgDir, `${cat}.svg`),
      generateCategorySvg(cat),
      "utf-8"
    );
  }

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
      { upsert: true, new: true }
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
