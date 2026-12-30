/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users, taskerProfiles, userRoles, roles } from "@/db/schema";
import { eq, or, ilike, sql } from "drizzle-orm";
import { verifyPassword } from "@/lib/auth/password";
import crypto from "node:crypto";

const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  process.env.JWT_SECRET ||
  process.env.AUTH_SECRET ||
  "task4cash-super-secure-production-jwt-secret-key-2025";

const ADMIN_EMAIL = "admin@task4cash.com.ng";

function base64url(input: string | Buffer): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf-8") : input;
  return buf
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function createSignedJwt(
  payload: Record<string, unknown>,
  secret: string,
  expiresInSeconds: number = 7 * 24 * 60 * 60,
): string {
  const header = { alg: "HS256", typ: "JWT" };
  const now = Math.floor(Date.now() / 1000);
  const exp = now + expiresInSeconds;

  const encodedHeader = base64url(JSON.stringify(header));
  const encodedPayload = base64url(
    JSON.stringify({
      ...payload,
      iat: now,
      exp,
    }),
  );

  const dataToSign = `${encodedHeader}.${encodedPayload}`;
  const signature = crypto
    .createHmac("sha256", secret)
    .update(dataToSign)
    .digest();

  const encodedSignature = base64url(signature);
  return `${dataToSign}.${encodedSignature}`;
}

function getPhoneVariations(phoneInput: string): string[] {
  const digitsOnly = phoneInput.replace(/\D/g, "");
  const variations = new Set<string>([phoneInput.trim()]);

  if (digitsOnly.length === 11 && digitsOnly.startsWith("0")) {
    const raw9 = digitsOnly.substring(1);
    variations.add(digitsOnly);
    variations.add(`+234${raw9}`);
    variations.add(`234${raw9}`);
    variations.add(raw9);
  } else if (digitsOnly.length === 13 && digitsOnly.startsWith("234")) {
    const raw9 = digitsOnly.substring(3);
    variations.add(`+${digitsOnly}`);
    variations.add(digitsOnly);
    variations.add(`0${raw9}`);
    variations.add(raw9);
  } else if (digitsOnly.length === 10) {
    variations.add(`0${digitsOnly}`);
    variations.add(`+234${digitsOnly}`);
    variations.add(`234${digitsOnly}`);
  }

  return Array.from(variations);
}

export async function POST(req: NextRequest) {
  try {
    let emailOrPhone = "";
    let password = "";
    let returnTo = "";

    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const body = await req.json();
      emailOrPhone = (
        body.emailOrPhone ||
        body.email ||
        body.phone ||
        body.identifier ||
        ""
      ).trim();
      password = String(body.password || "").trim();
      returnTo = String(body.returnTo || body.redirect || "").trim();
    } else if (
      contentType.includes("multipart/form-data") ||
      contentType.includes("application/x-www-form-urlencoded")
    ) {
      const formData = await req.formData();
      emailOrPhone = String(
        formData.get("emailOrPhone") ||
          formData.get("email") ||
          formData.get("phone") ||
          formData.get("identifier") ||
          "",
      ).trim();
      password = String(formData.get("password") || "").trim();
      returnTo = String(formData.get("returnTo") || formData.get("redirect") || "").trim();
    } else {
      return NextResponse.json(
        { success: false, message: "Unsupported Content-Type header." },
        { status: 400 },
      );
    }

    if (!emailOrPhone || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "Please enter your email/phone number and password.",
        },
        { status: 400 },
      );
    }

    const cleanIdentifier = emailOrPhone.toLowerCase();
    const phoneVariants = getPhoneVariations(emailOrPhone);

    // 1. Locate user by email OR any phone variant
    const matchedUsers = await db
      .select()
      .from(users)
      .where(
        or(
          ilike(users.email, cleanIdentifier),
          sql`lower(${users.email}) = ${cleanIdentifier}`,
          eq(users.phone, emailOrPhone),
          ...phoneVariants.map((variant) => eq(users.phone, variant)),
        ),
      )
      .limit(1);

    const user = matchedUsers[0];

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message:
            "No account found with this email or phone number. Please check your credentials.",
        },
        { status: 401 },
      );
    }

    // 2. Verify password
    const storedHash =
      (user as any).passwordHash ||
      (user as any).password_hash ||
      (user as any).hashedPassword ||
      (user as any).password ||
      "";

    if (!storedHash) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This account was created via social login. Please sign in with Google.",
        },
        { status: 401 },
      );
    }

    const isPasswordValid = await verifyPassword(password, storedHash);

    if (!isPasswordValid) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Incorrect password. Please check your credentials and try again.",
        },
        { status: 401 },
      );
    }

    // 3. Determine User Roles (Super Admin vs Tasker vs Customer)
    const isSuperAdmin =
      user.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();

    let isAdmin = isSuperAdmin;
    if (!isAdmin) {
      try {
        const userRoleRows = await db
          .select({ name: roles.name })
          .from(userRoles)
          .innerJoin(roles, eq(userRoles.roleId, roles.id))
          .where(eq(userRoles.userId, user.id));

        if (userRoleRows.some((r) => r.name === "admin")) {
          isAdmin = true;
        }
      } catch {}
    }

    let isTasker = false;
    if (!isAdmin) {
      const taskerRecord = await db
        .select({ id: taskerProfiles.id })
        .from(taskerProfiles)
        .where(eq(taskerProfiles.userId, user.id))
        .limit(1);

      isTasker = taskerRecord.length > 0;
    }

    let role = "customer";
    let redirectUrl = "/dashboard";

    if (isAdmin) {
      role = "admin";
      redirectUrl = returnTo && returnTo.startsWith("/admin") ? returnTo : "/admin";
    } else if (isTasker) {
      role = "tasker";
      redirectUrl = returnTo || "/tasker/dashboard";
    } else if (returnTo && !returnTo.includes("/login")) {
      redirectUrl = returnTo;
    }

    const isVerified = Boolean(user.emailVerified || (user as any).phoneVerified);

    // 4. Create signed JWT session token
    const sessionPayload = {
      sub: user.id,
      userId: user.id,
      id: user.id,
      email: user.email,
      name: user.name,
      role: role,
      isTasker: isTasker,
    };

    const token = createSignedJwt(
      sessionPayload,
      SESSION_SECRET,
      7 * 24 * 60 * 60,
    );

    // 5. Build response and set synchronized session cookies
    const response = NextResponse.json(
      {
        success: true,
        message: "Login successful",
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: role,
          isTasker: isTasker,
          isVerified: isVerified,
          image: user.image ?? null,
        },
        role: role,
        redirectUrl: redirectUrl,
        redirectTo: redirectUrl,
        token: token,
      },
      { status: 200 },
    );

    const isProduction = process.env.NODE_ENV === "production";
    const cookieAge = 7 * 24 * 60 * 60; // 7 days

    const authCookieOptions = {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax" as const,
      path: "/",
      maxAge: cookieAge,
    };

    // Set user ID & role cookies
    response.cookies.set("session_user_id", user.id, authCookieOptions);
    response.cookies.set("user_id", user.id, authCookieOptions);
    response.cookies.set("userId", user.id, authCookieOptions);
    response.cookies.set("session_user_role", role, authCookieOptions);

    // Set JWT tokens
    response.cookies.set("session_token", token, authCookieOptions);
    response.cookies.set("session", token, authCookieOptions);
    response.cookies.set("auth_token", token, authCookieOptions);

    // Set role cookie
    response.cookies.set("task4cash_role", role, {
      httpOnly: false,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: cookieAge,
    });

    return response;
  } catch (error) {
    console.error("[LOGIN_ROUTE_ERROR]:", error);
    return NextResponse.json(
      {
        success: false,
        message: "An unexpected error occurred during login. Please try again.",
      },
      { status: 500 },
    );
  }
}