import { authErrorResponse, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { orderSchema } from "@/lib/validation";

class StockConflict extends Error {}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const parsed = orderSchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ error: "Cart items are invalid." }, { status: 400 });
    }

    const quantities = new Map<number, number>();
    for (const item of parsed.data.items) {
      quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
    }

    const order = await prisma.$transaction(async (transaction) => {
      const products = await transaction.product.findMany({
        where: { id: { in: [...quantities.keys()] } },
      });
      if (products.length !== quantities.size) throw new StockConflict("An item is no longer available.");

      const orderItems = products.map((product) => {
        const quantity = quantities.get(product.id)!;
        if (product.stock < quantity) {
          throw new StockConflict(`${product.name} has only ${product.stock} left in stock.`);
        }
        return {
          productId: product.id,
          productName: product.name,
          unitPricePaise: product.pricePaise,
          quantity,
          lineTotalPaise: product.pricePaise * quantity,
        };
      });
      const totalPaise = orderItems.reduce((sum, item) => sum + item.lineTotalPaise, 0);
      if (totalPaise !== parsed.data.expectedTotalPaise) {
        throw new StockConflict("Prices changed since checkout. Please refresh your cart and scan the updated QR.");
      }

      for (const item of orderItems) {
        const update = await transaction.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (update.count !== 1) throw new StockConflict(`${item.productName} stock changed. Please review your cart.`);
      }

      return transaction.order.create({
        data: {
          userId: user.id,
          totalPaise,
          items: { create: orderItems },
        },
        include: {
          user: { select: { email: true } },
          items: true,
        },
      });
    });

    return Response.json(order, { status: 201 });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof StockConflict) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    console.error("Order placement failed:", error);
    return Response.json({ error: "Unable to place order right now." }, { status: 500 });
  }
}

export async function GET() {
  try {
    const user = await requireUser();
    const orders = await prisma.order.findMany({
      where: user.role === "ADMIN" ? undefined : { userId: user.id },
      include: {
        user: { select: { email: true } },
        items: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return Response.json(orders);
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("Order history lookup failed:", error);
    return Response.json({ error: "Unable to load orders." }, { status: 500 });
  }
}
