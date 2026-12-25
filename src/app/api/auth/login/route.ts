// src/app/api/auth/login/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users, taskerProfiles } from "@/db/schema";
import { eq, or } from "drizzle-orm";
import { verifyPassword } from "@/lib/auth/password";
import crypto from "crypto";

const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  process.env.JWT_SECRET ||
  process.env.AUTH_SECRET ||
  "task4cash-super-secure-production-jwt-secret-key-2025";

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
  expiresInSeconds: number = 7 * 24 * 60 * 60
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
    })
  );

  const dataToSign = `${encodedHeader}.${encodedPayload}`;
  const signature = crypto
    .createHmac("sha256", secret)
    .update(dataToSign)
    .digest();

  const encodedSignature = base64url(signature);
  return `${dataToSign}.${encodedSignature}`;
}

export async function POST(req: NextRequest) {
  try {
    let emailOrPhone = "";
    let password = "";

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
      password = body.password || "";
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
          ""
      ).trim();
      password = String(formData.get("password") || "");
    } else {
      return NextResponse.json(
        { success: false, message: "Unsupported Content-Type header." },
        { status: 400 }
      );
    }

    if (!emailOrPhone || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "Please enter your email/phone number and password.",
        },
        { status: 400 }
      );
    }

    const cleanIdentifier = emailOrPhone.toLowerCase();

    // 1. Locate user by email OR phone number
    const matchedUsers = await db
      .select()
      .from(users)
      .where(
        or(
          eq(users.email, cleanIdentifier),
          eq(users.phone, emailOrPhone),
          eq(users.phone, cleanIdentifier)
        )
      )
      .limit(1);

    const user = matchedUsers[0];

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid credentials. Please check your email/phone and password.",
        },
        { status: 401 }
      );
    }

    // 2. Verify password hash
    const storedHash = user.passwordHash || (user as { password?: string }).password || "";
    const isPasswordValid = await verifyPassword(password, storedHash);

    if (!isPasswordValid) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid credentials. Please check your email/phone and password.",
        },
        { status: 401 }
      );
    }

    // 3. Determine if user has a tasker profile for role-based routing
    const taskerRecord = await db
      .select()
      .from(taskerProfiles)
      .where(eq(taskerProfiles.userId, user.id))
      .limit(1);

    const isTasker = taskerRecord.length > 0;
    const role = isTasker ? "tasker" : "customer";
    const redirectUrl = isTasker ? "/tasker/dashboard" : "/dashboard";
    const isVerified = Boolean(user.emailVerified || user.phoneVerified);

    // 4. Create secure JWT session token
    const sessionPayload = {
      sub: user.id,
      userId: user.id,
      id: user.id,
      email: user.email,
      name: user.name,
      role: role,
      isTasker: isTasker,
    };

    const token = createSignedJwt(sessionPayload, SESSION_SECRET, 7 * 24 * 60 * 60);

    // 5. Build response and set all matching session cookies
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
        redirectUrl: redirectUrl,
        token: token,
      },
      { status: 200 }
    );

    const isProduction = process.env.NODE_ENV === "production";
    const cookieAge = 7 * 24 * 60 * 60; // 7 days in seconds

    const authCookieOptions = {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax" as const,
      path: "/",
      maxAge: cookieAge,
    };

    // Set user id cookie expected by your middleware & getCurrentUser
    response.cookies.set("session_user_id", user.id, authCookieOptions);
    response.cookies.set("user_id", user.id, authCookieOptions);
    response.cookies.set("userId", user.id, authCookieOptions);

    // Set user role cookie
    response.cookies.set("session_user_role", role, authCookieOptions);
    response.cookies.set("task4cash_role", role, {
      httpOnly: false,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
      maxAge: cookieAge,
    });

    // Set standard JWT session cookies
    response.cookies.set("session_token", token, authCookieOptions);
    response.cookies.set("session", token, authCookieOptions);
    response.cookies.set("auth_token", token, authCookieOptions);

    return response;
  } catch (error) {
    console.error("[LOGIN_ROUTE_ERROR]:", error);
    return NextResponse.json(
      {
        success: false,
        message: "An unexpected error occurred during login. Please try again.",
      },
      { status: 500 }
    );
  }
}