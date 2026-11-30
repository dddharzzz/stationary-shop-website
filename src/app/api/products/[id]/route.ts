import { authErrorResponse, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { productSchema, toPaise } from "@/lib/validation";

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    await requireAdmin();
    const id = Number((await params).id);
    if (!Number.isInteger(id) || id < 1) {
      return Response.json({ error: "Invalid product id." }, { status: 400 });
    }
    const parsed = productSchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ error: "Product details are invalid." }, { status: 400 });
    }
    if (toPaise(parsed.data.price) < 1) {
      return Response.json({ error: "Product details are invalid; price must be at least ₹0.01." }, { status: 400 });
    }

    const { price, ...details } = parsed.data;
    const product = await prisma.product.update({
      where: { id },
      data: { ...details, pricePaise: toPaise(price) },
    });
    return Response.json(product);
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") {
      return Response.json({ error: "Product not found." }, { status: 404 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "A product with this name already exists." }, { status: 409 });
    }
    console.error("Product update failed:", error);
    return Response.json({ error: "Unable to update product." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  try {
    await requireAdmin();
    const id = Number((await params).id);
    if (!Number.isInteger(id) || id < 1) {
      return Response.json({ error: "Invalid product id." }, { status: 400 });
    }

    await prisma.product.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") {
      return Response.json({ error: "Product not found." }, { status: 404 });
    }
    console.error("Product deletion failed:", error);
    return Response.json({ error: "Unable to delete product." }, { status: 500 });
  }
}
