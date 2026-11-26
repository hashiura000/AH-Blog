import { NextRequest, NextResponse } from "next/server";
import {
  deleteDoc,
  doc,
  getDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { isAuthenticated } from "@/lib/auth";
import { errorResponse, serverError, unauthorized } from "@/lib/api";
import { parseArticleInput, toArticle } from "../shared";

type RouteContext = { params: Promise<{ id: string }> };

const notFound = () => errorResponse("記事が見つかりません", 404);

// 記事詳細取得
export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params;
    const snapshot = await getDoc(doc(db, "articles", id));
    if (!snapshot.exists()) return notFound();

    const article = toArticle(snapshot);

    // 下書きは認証済みの場合のみ表示
    if (article.status === "draft" && !(await isAuthenticated())) {
      return notFound();
    }

    return NextResponse.json(article);
  } catch (error) {
    return serverError("記事の取得に失敗しました", error);
  }
}

// 記事更新
export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    if (!(await isAuthenticated())) return unauthorized();

    const input = parseArticleInput(await request.json());
    if (!input) return errorResponse("タイトルと内容は必須です", 400);

    const { id } = await params;
    await updateDoc(doc(db, "articles", id), {
      ...input,
      updatedAt: Timestamp.now(),
    });

    return NextResponse.json({ message: "記事を更新しました" });
  } catch (error) {
    return serverError("記事の更新に失敗しました", error);
  }
}

// 記事削除（物理削除）
export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    if (!(await isAuthenticated())) return unauthorized();

    const { id } = await params;
    await deleteDoc(doc(db, "articles", id));

    return NextResponse.json({ message: "記事を削除しました" });
  } catch (error) {
    return serverError("記事の削除に失敗しました", error);
  }
}
