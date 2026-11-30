import { prisma } from "@/lib/prisma";

export async function getStoreSettings() {
  return prisma.storeSetting.upsert({
    where: { id: "store" },
    update: {},
    create: { id: "store" },
  });
}
