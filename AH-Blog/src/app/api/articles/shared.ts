import type { DocumentData, DocumentSnapshot } from "firebase/firestore";
import { toIsoString } from "@/lib/api";
import type { Article, ArticleImage, ArticleInput } from "@/types";

/** Firestore の記事ドキュメントを API レスポンス用に変換する（古いデータの欠損値も補う） */
export function toArticle(snapshot: DocumentSnapshot<DocumentData>): Article {
  const data = snapshot.data() ?? {};
  return {
    id: snapshot.id,
    title: data.title ?? "",
    content: data.content ?? "",
    images: data.images ?? [],
    status: data.status === "draft" ? "draft" : "published",
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function isArticleImage(value: unknown): value is ArticleImage {
  if (!value || typeof value !== "object") return false;
  const { id, url, alt } = value as Record<string, unknown>;
  return (
    typeof id === "string" && typeof url === "string" && typeof alt === "string"
  );
}

/** リクエストボディを記事データとして検証する。不正なら null */
export function parseArticleInput(body: unknown): ArticleInput | null {
  if (!body || typeof body !== "object") return null;
  const { title, content, images, status } = body as Record<string, unknown>;

  if (typeof title !== "string" || !title.trim()) return null;
  if (typeof content !== "string" || !content.trim()) return null;

  return {
    title,
    content,
    images: Array.isArray(images) ? images.filter(isArticleImage) : [],
    status: status === "draft" ? "draft" : "published",
  };
}
