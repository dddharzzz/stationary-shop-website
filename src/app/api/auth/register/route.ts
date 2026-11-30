import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { createSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { credentialsSchema, isCollegeEmail, normalizeEmail } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const parsed = credentialsSchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ error: "Enter a valid college email and password (8+ characters)." }, { status: 400 });
    }

    const email = normalizeEmail(parsed.data.email);
    if (!isCollegeEmail(email)) {
      return Response.json({ error: "Registration is limited to @psgitech.ac.in email addresses." }, { status: 400 });
    }
    if (email === "26c156@psgitech.ac.in") {
      return Response.json({ error: "This account is reserved for the store administrator." }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await prisma.user.create({
      data: { email, passwordHash, role: "CUSTOMER" },
      select: { id: true, email: true, role: true },
    });
    await createSession({
      id: user.id,
      email: user.email,
      role: "CUSTOMER",
    });
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "An account with this email already exists." }, { status: 409 });
    }
    console.error("Registration failed:", error);
    return Response.json({ error: "Unable to create your account right now." }, { status: 500 });
  }
}
