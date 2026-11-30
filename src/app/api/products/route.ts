import { authErrorResponse, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { productSchema, toPaise } from "@/lib/validation";

export async function GET() {
  const products = await prisma.product.findMany({ orderBy: { name: "asc" } });
  return Response.json(products);
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const parsed = productSchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ error: "Product details are invalid." }, { status: 400 });
    }
    if (toPaise(parsed.data.price) < 1) {
      return Response.json({ error: "Product details are invalid; price must be at least ₹0.01." }, { status: 400 });
    }

    const { price, ...details } = parsed.data;
    const product = await prisma.product.create({
      data: { ...details, pricePaise: toPaise(price) },
    });
    return Response.json(product, { status: 201 });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "A product with this name already exists." }, { status: 409 });
    }
    console.error("Product creation failed:", error);
    return Response.json({ error: "Unable to create product." }, { status: 500 });
  }
}
