import { NextRequest, NextResponse } from "next/server";
import {
  addDoc,
  collection,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  QueryConstraint,
  startAfter,
  Timestamp,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { isAuthenticated } from "@/lib/auth";
import {
  errorResponse,
  getPageParam,
  serverError,
  unauthorized,
} from "@/lib/api";
import { parseArticleInput, toArticle } from "./shared";

const PAGE_SIZE = 10;

// 記事一覧取得（ページネーション付き、最新順）
export async function GET(request: NextRequest) {
  try {
    const page = getPageParam(request);
    const wantsDrafts =
      request.nextUrl.searchParams.get("includeDrafts") === "true";
    // 下書き表示は認証済みの場合のみ
    const showDrafts = wantsDrafts && (await isAuthenticated());

    const articlesRef = collection(db, "articles");
    const filters: QueryConstraint[] = showDrafts
      ? []
      : [where("status", "==", "published")];
    const ordered = [...filters, orderBy("createdAt", "desc")];

    const countSnapshot = await getCountFromServer(
      query(articlesRef, ...filters)
    );
    const total = countSnapshot.data().count;

    // 前ページまでの最後のドキュメントをカーソルにする
    const cursor: QueryConstraint[] = [];
    if (page > 1) {
      const prev = await getDocs(
        query(articlesRef, ...ordered, limit((page - 1) * PAGE_SIZE))
      );
      const lastDoc = prev.docs.at(-1);
      if (lastDoc) cursor.push(startAfter(lastDoc));
    }

    const snapshot = await getDocs(
      query(articlesRef, ...ordered, ...cursor, limit(PAGE_SIZE))
    );

    return NextResponse.json({
      articles: snapshot.docs.map(toArticle),
      total,
      page,
      totalPages: Math.ceil(total / PAGE_SIZE),
    });
  } catch (error) {
    return serverError("記事一覧の取得に失敗しました", error);
  }
}

// 記事追加
export async function POST(request: NextRequest) {
  try {
    if (!(await isAuthenticated())) return unauthorized();

    const input = parseArticleInput(await request.json());
    if (!input) return errorResponse("タイトルと内容は必須です", 400);

    const now = Timestamp.now();
    const docRef = await addDoc(collection(db, "articles"), {
      ...input,
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json(
      { id: docRef.id, message: "記事を作成しました" },
      { status: 201 }
    );
  } catch (error) {
    return serverError("記事の作成に失敗しました", error);
  }
}
