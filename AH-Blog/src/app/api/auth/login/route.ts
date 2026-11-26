import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, authCookieOptions, generateToken } from "@/lib/auth";
import { errorResponse, getClientIp, serverError } from "@/lib/api";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15分

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

/** 試行回数の上限内なら true を返し、カウントを進める */
function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = loginAttempts.get(ip);
  if (!record || now > record.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (record.count >= MAX_ATTEMPTS) return false;
  record.count++;
  return true;
}

export async function POST(request: NextRequest) {
  if (!checkRateLimit(getClientIp(request))) {
    return errorResponse(
      "試行回数が多すぎます。しばらくしてから再試行してください。",
      429
    );
  }

  try {
    const { username, password } = await request.json();
    const isValid =
      username === process.env.ADMIN_USERNAME &&
      password === process.env.ADMIN_PASSWORD;

    if (!isValid) return errorResponse("認証に失敗しました", 401);

    const response = NextResponse.json({ success: true });
    response.cookies.set(AUTH_COOKIE, generateToken(), authCookieOptions);
    return response;
  } catch (error) {
    return serverError("サーバーエラー", error);
  }
}
