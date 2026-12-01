import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const registerSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters long"),
  full_name: z.string().min(1, "Full name is required").max(120),
  college: z.string().max(200).optional().default(""),
  degree: z.string().max(60).optional().default("B.Tech"),
  branch: z.string().max(120).optional().default(""),
  semester: z.coerce.number().int().min(1).max(12).optional().default(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details" },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (
      !supabaseUrl ||
      !serviceRoleKey ||
      supabaseUrl.includes("placeholder-project") ||
      serviceRoleKey.includes("placeholder-service-role-key")
    ) {
      return NextResponse.json(
        { error: "Server registration not configured", fallbackToClientSignUp: true },
        { status: 501 }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { email, password, full_name, college, degree, branch, semester } = parsed.data;

    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name,
        college,
        degree,
        branch,
        semester,
      },
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("user not allowed") || msg.includes("not authorized") || msg.includes("invalid api key")) {
        return NextResponse.json(
          { error: "Admin registration unavailable; falling back to standard sign-up.", fallbackToClientSignUp: true },
          { status: 501 }
        );
      }
      if (msg.includes("already") || msg.includes("exists")) {
        return NextResponse.json(
          { error: "An account with this email already exists. Please sign in instead." },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (data.user) {
      // Ensure profile record exists (explicitly enforce student role)
      await supabaseAdmin.from("profiles").upsert({
        id: data.user.id,
        email: data.user.email || email,
        full_name,
        college,
        degree,
        branch,
        semester,
        role: "student",
        updated_at: new Date().toISOString(),
      });
    }

    return NextResponse.json({
      success: true,
      user: data.user ? { id: data.user.id, email: data.user.email } : null,
    });
  } catch (err: unknown) {
    console.error("Register API error:", err);
    return NextResponse.json(
      { error: "Failed to create account. Please try again." },
      { status: 500 }
    );
  }
}
