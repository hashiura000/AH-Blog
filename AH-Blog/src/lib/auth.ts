import { cookies } from "next/headers";
import crypto from "crypto";

export const AUTH_COOKIE = "auth-token";
const TOKEN_TTL_SECONDS = 60 * 60 * 24; // 24時間

export const authCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
  maxAge: TOKEN_TTL_SECONDS,
} as const;

if (!process.env.AUTH_SECRET) {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET 環境変数が設定されていません。本番環境では必須です。"
    );
  }
  console.warn(
    "[auth] AUTH_SECRET が未設定です。開発用の一時シークレットを使用します。.env.local に AUTH_SECRET を設定してください。"
  );
}

// 未設定の場合は起動ごとにランダムな値を使う（開発環境のみ）
const SECRET =
  process.env.AUTH_SECRET || crypto.randomBytes(32).toString("hex");

const sign = (payload: string) =>
  crypto.createHmac("sha256", SECRET).update(payload).digest("hex");

/** 「発行時刻.ランダム値.署名」形式のトークンを生成する */
export function generateToken(): string {
  const payload = `${Date.now()}.${crypto.randomBytes(16).toString("hex")}`;
  return `${payload}.${sign(payload)}`;
}

function verifyToken(token: string): boolean {
  const [timestamp, random, signature, ...rest] = token.split(".");
  if (!timestamp || !random || !signature || rest.length > 0) return false;

  const expected = sign(`${timestamp}.${random}`);
  if (
    signature.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  ) {
    return false;
  }

  const age = Date.now() - Number(timestamp);
  return age >= 0 && age <= TOKEN_TTL_SECONDS * 1000;
}

export async function isAuthenticated(): Promise<boolean> {
  try {
    const token = (await cookies()).get(AUTH_COOKIE)?.value;
    return token ? verifyToken(token) : false;
  } catch {
    return false;
  }
}
