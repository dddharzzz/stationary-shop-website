import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { createSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { credentialsSchema, isCollegeEmail, normalizeEmail } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const parsed = credentialsSchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ error: "Enter a valid college email and password." }, { status: 400 });
    }

    const email = normalizeEmail(parsed.data.email);
    if (!isCollegeEmail(email)) {
      return Response.json({ error: "Only @psgitech.ac.in accounts can sign in." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      return Response.json({ error: "Email or password is incorrect." }, { status: 401 });
    }
    if (user.role !== "ADMIN" && user.role !== "CUSTOMER") {
      return Response.json({ error: "This account does not have a valid store role." }, { status: 403 });
    }

    await createSession({ id: user.id, email: user.email, role: user.role });
    return NextResponse.json({
      user: { id: user.id, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error("Login failed:", error);
    return Response.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
