import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/AdminDashboard";
import { getSession } from "@/lib/auth";

export const instant = false;

export default async function AdminPage() {
  const user = await getSession();
  if (!user) redirect("/login?next=%2Fadmin");
  if (user.role !== "ADMIN") redirect("/");
  return <AdminDashboard />;
}
