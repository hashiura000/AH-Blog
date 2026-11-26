import { NextRequest, NextResponse } from "next/server";
import {
  addDoc,
  collection,
  getDocs,
  query,
  Timestamp,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  errorResponse,
  getPageParam,
  serializeDoc,
  serverError,
} from "@/lib/api";
import type { Comment, CommentReply } from "@/types";

const PAGE_SIZE = 5;
const MAX_NAME_LENGTH = 50;
const MAX_CONTENT_LENGTH = 2000;
const MAX_REPLY_QUOTE_LENGTH = 200;

function parseReplyTo(value: unknown): CommentReply | undefined {
  if (!value || typeof value !== "object") return undefined;
  const { commentId, name, content } = value as Record<string, unknown>;
  return {
    commentId: String(commentId).slice(0, 128),
    name: String(name).trim().slice(0, MAX_NAME_LENGTH),
    content: String(content).trim().slice(0, MAX_REPLY_QUOTE_LENGTH),
  };
}

// コメント追加（未ログインでも可能）
export async function POST(request: NextRequest) {
  try {
    const { articleId, name, content, replyTo } = await request.json();

    if (
      typeof articleId !== "string" ||
      typeof name !== "string" ||
      typeof content !== "string" ||
      !articleId ||
      !name.trim() ||
      !content.trim()
    ) {
      return errorResponse("記事ID、名前、コメント内容は必須です", 400);
    }

    const reply = parseReplyTo(replyTo);
    const docRef = await addDoc(collection(db, "comments"), {
      articleId,
      name: name.trim().slice(0, MAX_NAME_LENGTH),
      content: content.trim().slice(0, MAX_CONTENT_LENGTH),
      createdAt: Timestamp.now(),
      deleted: false,
      ...(reply && { replyTo: reply }),
    });

    return NextResponse.json(
      { id: docRef.id, message: "コメントを追加しました" },
      { status: 201 }
    );
  } catch (error) {
    return serverError("コメントの追加に失敗しました", error);
  }
}

// コメント一覧取得（ページネーション付き、最新順）
export async function GET(request: NextRequest) {
  try {
    const articleId = request.nextUrl.searchParams.get("articleId");
    if (!articleId) return errorResponse("記事IDは必須です", 400);

    const page = getPageParam(request);

    // 複合インデックス不要にするため articleId のみで絞り込み、残りはコード側で処理
    const snapshot = await getDocs(
      query(collection(db, "comments"), where("articleId", "==", articleId))
    );
    const allComments = snapshot.docs
      .map((d) => serializeDoc(d, ["createdAt"]) as Comment)
      .filter((comment) => !comment.deleted)
      .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));

    const start = (page - 1) * PAGE_SIZE;

    return NextResponse.json({
      comments: allComments.slice(start, start + PAGE_SIZE),
      total: allComments.length,
      page,
      totalPages: Math.ceil(allComments.length / PAGE_SIZE),
    });
  } catch (error) {
    return serverError("コメント一覧の取得に失敗しました", error);
  }
}
