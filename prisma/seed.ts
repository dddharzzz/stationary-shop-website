import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const products = [
  {
    name: "A4 Classmate Notebook",
    description: "Ruled, 200-page notebook for lectures and everyday notes.",
    category: "Notebooks",
    pricePaise: 8500,
    stock: 48,
    imageUrl: "/products/notebook.svg",
  },
  {
    name: "Practical Record Book",
    description: "College practical record with ruled pages and durable cover.",
    category: "Lab Essentials",
    pricePaise: 12500,
    stock: 24,
    imageUrl: "/products/record-book.svg",
  },
  {
    name: "Blue Ballpoint Pen",
    description: "Smooth 0.7 mm blue ballpoint pen for daily writing.",
    category: "Writing",
    pricePaise: 1000,
    stock: 120,
    imageUrl: "/products/pen.svg",
  },
  {
    name: "Black Ballpoint Pen",
    description: "Reliable black ink pen with a comfortable grip.",
    category: "Writing",
    pricePaise: 1000,
    stock: 96,
    imageUrl: "/products/pen.svg",
  },
  {
    name: "Scientific Calculator",
    description: "Non-programmable scientific calculator for coursework.",
    category: "Calculators",
    pricePaise: 79500,
    stock: 12,
    imageUrl: "/products/calculator.svg",
  },
  {
    name: "A3 Drawing Sheets (Pack of 10)",
    description: "Smooth white A3 sheets for engineering graphics and sketches.",
    category: "Drawing",
    pricePaise: 9000,
    stock: 36,
    imageUrl: "/products/drawing.svg",
  },
  {
    name: "Cotton Lab Coat",
    description: "Long-sleeve white lab coat with practical front pockets.",
    category: "Lab Essentials",
    pricePaise: 65000,
    stock: 8,
    imageUrl: "/products/lab-coat.svg",
  },
  {
    name: "Engineering Graph Book",
    description: "A4 graph notebook for calculations, plots and diagrams.",
    category: "Notebooks",
    pricePaise: 6500,
    stock: 18,
    imageUrl: "/products/notebook.svg",
  },
  {
    name: "Geometry Set",
    description: "Compact geometry kit with compass, divider, ruler and pencil.",
    category: "Drawing",
    pricePaise: 14500,
    stock: 20,
    imageUrl: "/products/geometry-set.svg",
  },
  {
    name: "Sticky Notes Set",
    description: "Assorted page markers and sticky notes for quick reminders.",
    category: "Accessories",
    pricePaise: 5500,
    stock: 42,
    imageUrl: "/products/sticky-notes.svg",
  },
];

async function main() {
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || adminPassword.length < 8) {
    throw new Error("Set ADMIN_PASSWORD (at least 8 characters) before seeding.");
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);
  await prisma.user.upsert({
    where: { email: "26c156@psgitech.ac.in" },
    update: { passwordHash, role: "ADMIN" },
    create: {
      email: "26c156@psgitech.ac.in",
      passwordHash,
      role: "ADMIN",
    },
  });

  await prisma.storeSetting.upsert({
    where: { id: "store" },
    update: {},
    create: { id: "store" },
  });

  for (const product of products) {
    await prisma.product.upsert({
      where: { name: product.name },
      update: product,
      create: product,
    });
  }

  console.log(`Seeded ${products.length} products and the store administrator.`);
}

main()
  .catch((error: unknown) => {
    console.error("Database seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
