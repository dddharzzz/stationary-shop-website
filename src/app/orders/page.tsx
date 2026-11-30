import { redirect } from "next/navigation";
import { OrderHistory } from "@/components/OrderHistory";
import { getSession } from "@/lib/auth";

export const instant = false;

export default async function OrdersPage() {
  const user = await getSession();
  if (!user) redirect("/login?next=%2Forders");
  if (user.role === "ADMIN") redirect("/admin");
  return <OrderHistory />;
}
