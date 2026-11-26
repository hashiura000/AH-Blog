"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import ArticleCard from "@/components/ArticleCard";
import Icon from "@/components/Icon";
import Pagination from "@/components/Pagination";
import { fetchJson } from "@/lib/fetcher";
import { SITE_DESCRIPTION } from "@/lib/site";
import type { Article, ArticlesResponse } from "@/types";

const REQUEST_TIMEOUT_MS = 10000;

export default function Home() {
  const { isLoggedIn } = useAuth();
  const [articles, setArticles] = useState<Article[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const fetchArticles = useCallback(
    async (page: number) => {
      setIsLoading(true);
      const params = new URLSearchParams({ page: String(page) });
      if (isLoggedIn) params.set("includeDrafts", "true");

      try {
        const data = await fetchJson<ArticlesResponse>(`/api/articles?${params}`, {
          cache: "no-store",
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        setArticles(data.articles);
        setTotalPages(data.totalPages || 1);
        setCurrentPage(data.page);
      } catch (error) {
        console.error("記事の取得に失敗しました:", error);
        setArticles([]);
      } finally {
        setIsLoading(false);
      }
    },
    [isLoggedIn]
  );

  useEffect(() => {
    fetchArticles(1);
  }, [fetchArticles]);

  const handlePageChange = (page: number) => {
    fetchArticles(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: string) => {
    try {
      await fetchJson(`/api/articles/${id}`, { method: "DELETE" });
      fetchArticles(currentPage);
    } catch (error) {
      console.error("記事の削除に失敗しました:", error);
    }
  };

  return (
    <div>
      <div className="mb-8 sm:mb-12">
        <h2 className="text-3xl sm:text-4xl font-bold text-gray-800 tracking-tight">
          最新の記事
        </h2>
        <p className="mt-2 text-gray-500">{SITE_DESCRIPTION}</p>
      </div>

      {isLoading ? (
        <ArticleListSkeleton />
      ) : articles.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">📭</div>
          <p className="text-gray-500 text-lg">まだ記事がありません</p>
        </div>
      ) : (
        <div className="space-y-6">
          {articles.map((article, i) => (
            <div
              key={article.id}
              className="animate-fade-in"
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              <ArticleCard article={article} onDelete={handleDelete} />
            </div>
          ))}
        </div>
      )}

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={handlePageChange}
      />

      {isLoggedIn && (
        <div className="fixed bottom-8 right-8 z-30">
          <Link
            href="/editor"
            className="flex items-center gap-2 px-6 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-full shadow-lg shadow-indigo-300 hover:shadow-xl hover:scale-105 transition-all"
          >
            <Icon name="plus" className="w-5 h-5" />
            新規投稿
          </Link>
        </div>
      )}
    </div>
  );
}

function ArticleListSkeleton() {
  return (
    <div className="space-y-6">
      {[0, 1, 2].map((i) => (
        <div key={i} className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
          <div className="skeleton h-4 w-24 mb-4" />
          <div className="skeleton h-7 w-3/4 mb-3" />
          <div className="skeleton h-4 w-full mb-2" />
          <div className="skeleton h-4 w-2/3" />
        </div>
      ))}
    </div>
  );
}