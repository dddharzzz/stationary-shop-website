import { authErrorResponse, requireAdmin } from "@/lib/auth";
import { getStoreSettings } from "@/lib/store-settings";
import { prisma } from "@/lib/prisma";
import { storeSettingsSchema } from "@/lib/validation";

export async function GET() {
  try {
    const settings = await getStoreSettings();
    return Response.json(settings);
  } catch (error) {
    console.error("Store settings lookup failed:", error);
    return Response.json({ error: "Unable to load store settings." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    const parsed = storeSettingsSchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ error: "Enter a valid UPI ID." }, { status: 400 });
    }

    const settings = await prisma.storeSetting.upsert({
      where: { id: "store" },
      update: parsed.data,
      create: { id: "store", ...parsed.data },
    });
    return Response.json(settings);
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("Store settings update failed:", error);
    return Response.json({ error: "Unable to save store settings." }, { status: 500 });
  }
}
