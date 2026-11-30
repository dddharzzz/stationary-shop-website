import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

const localEnv = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => {
      const separator = line.indexOf("=");
      return [line.slice(0, separator), line.slice(separator + 1).replace(/^"|"$/g, "")];
    }),
);
process.env.DATABASE_URL = localEnv.DATABASE_URL;
const prisma = new PrismaClient();
const baseUrl = "http://127.0.0.1:3000";
const suffix = Date.now();
const studentEmail = `integration-${suffix}@psgitech.ac.in`;
const otherEmail = `other-${suffix}@psgitech.ac.in`;
let temporaryProductId;
let completed = false;

async function request(path, method = "GET", body, cookie) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
    signal: AbortSignal.timeout(10000),
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return {
    status: response.status,
    data,
    cookie: response.headers.get("set-cookie")?.split(";")[0],
    location: response.headers.get("location"),
  };
}

function redirectedTo(response, destination) {
  return (
    (response.status === 307 && response.location?.startsWith(destination)) ||
    (response.status === 200 &&
      typeof response.data === "string" &&
      response.data.includes(`T_REDIRECT;replace;${destination}`))
  );
}

try {
  assert.equal((await fetch(baseUrl, { signal: AbortSignal.timeout(10000) })).status, 200);
  const catalog = await request("/api/products");
  assert.equal(catalog.status, 200);
  assert.equal(catalog.data.length, 10);
  console.log("PASS storefront and seeded catalog");

  const invalidDomain = await request("/api/auth/register", "POST", {
    email: "student@example.com",
    password: "password123",
  });
  assert.equal(invalidDomain.status, 400);
  assert.ok(redirectedTo(await request("/orders"), "/login?next=%2Forders"));
  assert.ok(redirectedTo(await request("/admin"), "/login?next=%2Fadmin"));
  const registered = await request("/api/auth/register", "POST", {
    email: studentEmail,
    password: "password123",
  });
  assert.equal(registered.status, 201);
  const studentCookie = registered.cookie;
  assert.ok(studentCookie);
  assert.equal((await request("/orders", "GET", undefined, studentCookie)).status, 200);
  assert.ok(redirectedTo(await request("/admin", "GET", undefined, studentCookie), "/"));
  assert.equal((await request("/api/orders")).status, 401);
  assert.equal(
    (
      await request(
        "/api/products",
        "POST",
        {
          name: "Blocked product",
          description: "Customer cannot create products",
          category: "Writing",
          price: 2,
          stock: 5,
          imageUrl: "https://example.com/blocked.jpg",
        },
        studentCookie,
      )
    ).status,
    403,
  );
  console.log("PASS domain validation, student session, and customer permissions");

  const notebook = catalog.data.find((product) => product.id === 1);
  const quote = await request(
    "/api/checkout/quote",
    "POST",
    { items: [{ productId: notebook.id, quantity: 2 }] },
    studentCookie,
  );
  assert.equal(quote.status, 200);
  assert.equal(quote.data.totalPaise, notebook.pricePaise * 2);
  const placed = await request(
    "/api/orders",
    "POST",
    {
      expectedTotalPaise: quote.data.totalPaise,
      items: [{ productId: notebook.id, quantity: 2 }],
    },
    studentCookie,
  );
  assert.equal(placed.status, 201);
  assert.equal(placed.data.totalPaise, quote.data.totalPaise);
  assert.equal(placed.data.items[0].lineTotalPaise, notebook.pricePaise * 2);
  assert.equal(
    (await request("/api/products")).data.find((product) => product.id === notebook.id).stock,
    notebook.stock - 2,
  );
  assert.equal(
    (
      await request(
        "/api/orders",
        "POST",
        {
          expectedTotalPaise: quote.data.totalPaise,
          items: [{ productId: notebook.id, quantity: 100 }],
        },
        studentCookie,
      )
    ).status,
    409,
  );
  assert.equal((await request(`/api/orders/${placed.data.id}`, "GET", undefined, studentCookie)).status, 200);

  const other = await request("/api/auth/register", "POST", {
    email: otherEmail,
    password: "password123",
  });
  assert.equal(other.status, 201);
  assert.equal((await request(`/api/orders/${placed.data.id}`, "GET", undefined, other.cookie)).status, 403);
  console.log("PASS exact quote, order snapshots, inventory deduction/conflict, and receipt ownership");

  const adminPassword = localEnv.ADMIN_PASSWORD;
  assert.ok(adminPassword);
  const admin = await request("/api/auth/login", "POST", {
    email: "26c156@psgitech.ac.in",
    password: adminPassword,
  });
  assert.equal(admin.status, 200);
  assert.equal(admin.data.user.role, "ADMIN");
  assert.equal((await request("/admin", "GET", undefined, admin.cookie)).status, 200);
  assert.ok((await request("/api/orders", "GET", undefined, admin.cookie)).data.some((order) => order.id === placed.data.id));

  const created = await request(
    "/api/products",
    "POST",
    {
      name: `Integration Test ${suffix}`,
      description: "Temporary CRUD verification item",
      category: "Testing",
      price: 12.34,
      stock: 11,
      imageUrl: "https://example.com/test.jpg",
    },
    admin.cookie,
  );
  assert.equal(created.status, 201);
  temporaryProductId = created.data.id;
  const updated = await request(
    `/api/products/${temporaryProductId}`,
    "PATCH",
    {
      name: `Integration Test ${suffix}`,
      description: "Temporary CRUD verification item",
      category: "Testing",
      price: 13.45,
      stock: 9,
      imageUrl: "https://example.com/test.jpg",
    },
    admin.cookie,
  );
  assert.equal(updated.status, 200);
  assert.equal(updated.data.pricePaise, 1345);
  assert.equal(updated.data.stock, 9);
  assert.equal((await request(`/api/products/${temporaryProductId}`, "DELETE", undefined, admin.cookie)).status, 200);
  temporaryProductId = undefined;
  console.log("PASS administrator authentication, order access, and product CRUD");
  completed = true;
} finally {
  await prisma.$transaction(async (transaction) => {
    const users = await transaction.user.findMany({
      where: { email: { in: [studentEmail, otherEmail] } },
      select: { id: true },
    });
    const orders = await transaction.order.findMany({
      where: { userId: { in: users.map((user) => user.id) } },
      include: { items: true },
    });
    for (const order of orders) {
      for (const item of order.items) {
        if (item.productId !== null) {
          await transaction.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
    }
    await transaction.order.deleteMany({ where: { id: { in: orders.map((order) => order.id) } } });
    await transaction.user.deleteMany({ where: { id: { in: users.map((user) => user.id) } } });
    if (temporaryProductId) await transaction.product.deleteMany({ where: { id: temporaryProductId } });
  });
  await prisma.$disconnect();
  if (!completed) process.exitCode = 1;
}
