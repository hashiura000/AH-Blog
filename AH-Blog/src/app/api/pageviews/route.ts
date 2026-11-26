import { NextRequest, NextResponse } from "next/server";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { errorResponse, getClientIp, serverError } from "@/lib/api";

type IpCounts = Record<string, number>;

// カウント対象のパス（ホーム画面と記事詳細画面のみ）
const TRACKED_PATHS = [/^\/$/, /^\/articles\/[^/]+$/];

const isTrackedPath = (path: string) =>
  TRACKED_PATHS.some((pattern) => pattern.test(path));

// パスを URL エンコードしてドキュメント ID として安全に使用
const pageViewRef = (path: string) =>
  doc(db, "pageviews", encodeURIComponent(path));

export async function POST(request: NextRequest) {
  try {
    const { path } = await request.json();
    if (typeof path !== "string" || !path) {
      return errorResponse("パスは必須です", 400);
    }
    if (!isTrackedPath(path)) {
      return NextResponse.json({ success: true });
    }

    const ip = getClientIp(request);
    const ref = pageViewRef(path);
    const snapshot = await getDoc(ref);
    const lastUpdated = new Date().toISOString();

    if (snapshot.exists()) {
      const ips: IpCounts = snapshot.data().ips ?? {};
      ips[ip] = (ips[ip] ?? 0) + 1;
      await updateDoc(ref, { count: increment(1), ips, lastUpdated });
    } else {
      await setDoc(ref, {
        path,
        count: 1,
        ips: { [ip]: 1 },
        uniqueIpCount: 1,
        lastUpdated,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return serverError("アクセス数の記録に失敗しました", error);
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;

    // 全ページのアクセス数合計
    if (searchParams.get("total") === "true") {
      const snapshot = await getDocs(collection(db, "pageviews"));
      let totalCount = 0;
      const uniqueIps = new Set<string>();
      snapshot.forEach((d) => {
        const data = d.data();
        totalCount += data.count ?? 0;
        Object.keys(data.ips ?? {}).forEach((ip) => uniqueIps.add(ip));
      });
      return NextResponse.json({ totalCount, uniqueIpCount: uniqueIps.size });
    }

    // 特定ページのアクセス数
    const path = searchParams.get("path");
    if (!path) return errorResponse("パスは必須です", 400);

    const snapshot = await getDoc(pageViewRef(path));
    const data = snapshot.exists() ? snapshot.data() : {};
    const ips: IpCounts = data.ips ?? {};

    return NextResponse.json({
      path,
      count: data.count ?? 0,
      uniqueIpCount: Object.keys(ips).length,
      ips,
      lastUpdated: data.lastUpdated ?? null,
    });
  } catch (error) {
    return serverError("アクセス数の取得に失敗しました", error);
  }
}
