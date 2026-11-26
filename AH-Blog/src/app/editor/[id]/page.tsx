"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import ArticleForm from "@/components/ArticleForm";
import BackLink from "@/components/BackLink";
import { PageSpinner } from "@/components/Spinner";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { fetchJson, sendJson } from "@/lib/fetcher";
import type { Article, ArticleInput } from "@/types";

export default function EditArticlePage() {
  const { id } = useParams<{ id: string }>();
  const isAuthorized = useRequireAuth();
  const [article, setArticle] = useState<Article | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isAuthorized) return;
    fetchJson<Article>(`/api/articles/${id}`)
      .then(setArticle)
      .catch(() => setError("記事が見つかりません"));
  }, [isAuthorized, id]);

  const updateArticle = async (input: ArticleInput, signal: AbortSignal) => {
    await sendJson(`/api/articles/${id}`, "PUT", input, { signal });
    return id;
  };

  if (!isAuthorized) return <PageSpinner />;

  return (
    <div className="max-w-3xl mx-auto">
      <BackLink href={`/articles/${id}`}>記事に戻る</BackLink>
      {error ? (
        <p className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm">{error}</p>
      ) : article ? (
        <ArticleForm mode="edit" initialValues={article} onSubmit={updateArticle} />
      ) : (
        <FormSkeleton />
      )}
    </div>
  );
}

function FormSkeleton() {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-10">
      <div className="skeleton h-8 w-48 mb-8" />
      <div className="skeleton h-12 w-full mb-6" />
      <div className="skeleton h-64 w-full" />
    </div>
  );
}
