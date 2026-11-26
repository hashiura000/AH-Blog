"use client";

import ArticleForm from "@/components/ArticleForm";
import BackLink from "@/components/BackLink";
import { PageSpinner } from "@/components/Spinner";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { sendJson } from "@/lib/fetcher";
import type { ArticleInput } from "@/types";

export default function NewArticlePage() {
  const isAuthorized = useRequireAuth();

  const createArticle = async (input: ArticleInput, signal: AbortSignal) => {
    const { id } = await sendJson<{ id: string }>("/api/articles", "POST", input, {
      signal,
    });
    return id;
  };

  if (!isAuthorized) return <PageSpinner />;

  return (
    <div className="max-w-3xl mx-auto">
      <BackLink href="/">ホームに戻る</BackLink>
      <ArticleForm mode="create" onSubmit={createArticle} />
    </div>
  );
}
