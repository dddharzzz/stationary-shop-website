import { authErrorResponse, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStoreSettings } from "@/lib/store-settings";
import { cartItemsSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    await requireUser();
    const parsed = cartItemsSchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ error: "Cart items are invalid." }, { status: 400 });
    }

    const quantities = new Map<number, number>();
    for (const item of parsed.data.items) {
      quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
    }
    const products = await prisma.product.findMany({
      where: { id: { in: [...quantities.keys()] } },
    });
    if (products.length !== quantities.size) {
      return Response.json({ error: "An item is no longer available." }, { status: 409 });
    }

    const items = products.map((product) => {
      const quantity = quantities.get(product.id)!;
      return {
        productId: product.id,
        productName: product.name,
        unitPricePaise: product.pricePaise,
        quantity,
        stock: product.stock,
        lineTotalPaise: product.pricePaise * quantity,
      };
    });
    const unavailable = items.find((item) => item.quantity > item.stock);
    if (unavailable) {
      return Response.json(
        { error: `${unavailable.productName} has only ${unavailable.stock} left in stock.` },
        { status: 409 },
      );
    }
    const settings = await getStoreSettings();
    return Response.json({
      items,
      totalPaise: items.reduce((sum, item) => sum + item.lineTotalPaise, 0),
      upiId: settings.upiId,
    });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("Checkout quote failed:", error);
    return Response.json({ error: "Unable to prepare checkout." }, { status: 500 });
  }
}
