import { authErrorResponse, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const user = await requireUser();
    const id = Number((await params).id);
    if (!Number.isInteger(id) || id < 1) {
      return Response.json({ error: "Invalid order id." }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        user: { select: { email: true } },
        items: true,
      },
    });
    if (!order) return Response.json({ error: "Order not found." }, { status: 404 });
    if (user.role !== "ADMIN" && order.userId !== user.id) {
      return Response.json({ error: "You cannot access this order." }, { status: 403 });
    }
    return Response.json(order);
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("Order lookup failed:", error);
    return Response.json({ error: "Unable to load order." }, { status: 500 });
  }
}
