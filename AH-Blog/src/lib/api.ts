import { NextRequest, NextResponse } from "next/server";
import type { DocumentData, DocumentSnapshot } from "firebase/firestore";

export function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  return forwardedFor?.split(",")[0].trim() || realIp || "unknown";
}

/** クエリ文字列のページ番号を1以上の整数として取得する */
export function getPageParam(request: NextRequest): number {
  const page = Number(request.nextUrl.searchParams.get("page"));
  return Number.isInteger(page) && page > 0 ? page : 1;
}

export function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export const unauthorized = () => errorResponse("認証が必要です", 401);

/** エラーをログに出力し、500レスポンスを返す */
export function serverError(message: string, error: unknown) {
  console.error(message, error);
  return errorResponse(message, 500);
}

/** Firestore の Timestamp を ISO 文字列に変換する */
export function toIsoString(value: unknown): string | null {
  if (value && typeof value === "object" && "toDate" in value) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return null;
}

/** Firestore ドキュメントを id 付きのオブジェクトに変換する（日時は ISO 文字列化） */
export function serializeDoc(
  snapshot: DocumentSnapshot<DocumentData>,
  dateFields: string[] = ["createdAt", "updatedAt"]
): DocumentData & { id: string } {
  const data = snapshot.data() ?? {};
  const dates = Object.fromEntries(
    dateFields.map((field) => [field, toIsoString(data[field])])
  );
  return { id: snapshot.id, ...data, ...dates };
}
