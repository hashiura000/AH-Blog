"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import ArticleContent from "@/components/ArticleContent";
import BackLink from "@/components/BackLink";
import CommentSection from "@/components/CommentSection";
import Icon from "@/components/Icon";
import StatusBadge from "@/components/StatusBadge";
import { fetchJson, HttpError } from "@/lib/fetcher";
import { formatDate } from "@/lib/format";
import type { Article } from "@/types";

export default function ArticleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isLoggedIn } = useAuth();
  const [article, setArticle] = useState<Article | null>(null);
  const [error, setError] = useState("");

  // ログイン状態が変わると下書きの閲覧可否も変わるため再取得する
  useEffect(() => {
    fetchJson<Article>(`/api/articles/${id}`)
      .then((data) => {
        setArticle(data);
        setError("");
      })
      .catch((err) =>
        setError(
          err instanceof HttpError && err.status === 404
            ? "記事が見つかりません"
            : "記事の取得に失敗しました"
        )
      );
  }, [id, isLoggedIn]);

  if (error) return <NotFound message={error} />;
  if (!article) return <ArticleSkeleton />;

  return (
    <article className="max-w-3xl mx-auto">
      <BackLink href="/">記事一覧に戻る</BackLink>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-10">
        <div className="flex items-center gap-3 mb-4">
          <time className="text-sm text-gray-400">{formatDate(article.createdAt)}</time>
          <StatusBadge status={article.status} />
        </div>

        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-800 mb-8 leading-tight">
          {article.title}
        </h1>

        <ArticleContent content={article.content} images={article.images} />

        {isLoggedIn && (
          <div className="mt-8 pt-6 border-t border-gray-100 flex gap-3">
            <Link
              href={`/editor/${article.id}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
            >
              <Icon name="edit" />
              この記事を編集
            </Link>
          </div>
        )}
      </div>

      <CommentSection articleId={article.id} />
    </article>
  );
}

function ArticleSkeleton() {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="skeleton h-10 w-3/4 mb-4" />
      <div className="skeleton h-4 w-32 mb-8" />
      <div className="space-y-3">
        <div className="skeleton h-4 w-full" />
        <div className="skeleton h-4 w-full" />
        <div className="skeleton h-4 w-2/3" />
      </div>
    </div>
  );
}

function NotFound({ message }: { message: string }) {
  return (
    <div className="text-center py-20">
      <div className="text-6xl mb-4">😢</div>
      <p className="text-gray-500 text-lg">{message}</p>
      <Link
        href="/"
        className="inline-block mt-6 px-6 py-3 text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors font-medium"
      >
        ホームに戻る
      </Link>
    </div>
  );
}
