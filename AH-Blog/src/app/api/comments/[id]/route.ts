import { NextRequest, NextResponse } from "next/server";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { isAuthenticated } from "@/lib/auth";
import { errorResponse, serverError, unauthorized } from "@/lib/api";

type RouteContext = { params: Promise<{ id: string }> };

// コメント編集（ログイン必須）
export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    if (!(await isAuthenticated())) return unauthorized();

    const { content } = await request.json();
    if (typeof content !== "string" || !content.trim()) {
      return errorResponse("コメント内容は必須です", 400);
    }

    const { id } = await params;
    await updateDoc(doc(db, "comments", id), { content });

    return NextResponse.json({ message: "コメントを更新しました" });
  } catch (error) {
    return serverError("コメントの更新に失敗しました", error);
  }
}

// コメント削除（論理削除、ログイン必須）
export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    if (!(await isAuthenticated())) return unauthorized();

    const { id } = await params;
    await updateDoc(doc(db, "comments", id), { deleted: true });

    return NextResponse.json({ message: "コメントを削除しました" });
  } catch (error) {
    return serverError("コメントの削除に失敗しました", error);
  }
}
