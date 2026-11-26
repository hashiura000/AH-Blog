"use client";

import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { formatDate } from "@/lib/format";
import type { Article } from "@/types";
import { stripEmbedTags } from "./ArticleContent";
import Icon from "./Icon";
import StatusBadge from "./StatusBadge";

interface ArticleCardProps {
  article: Article;
  onDelete: (id: string) => void;
}

export default function ArticleCard({ article, onDelete }: ArticleCardProps) {
  const { isLoggedIn } = useAuth();
  const thumbnail = article.images[0];

  const handleDelete = () => {
    if (confirm("この記事を完全に削除しますか？元に戻すことはできません。")) {
      onDelete(article.id);
    }
  };

  return (
    <article className="group bg-white rounded-2xl shadow-sm hover:shadow-md border border-gray-100 transition-all duration-300 overflow-hidden">
      <Link href={`/articles/${article.id}`} className="flex flex-col-reverse sm:flex-row">
        <div className="p-6 sm:p-8 flex-grow">
          <div className="flex items-center gap-2 mb-3">
            <span className="inline-block w-1 h-4 bg-gradient-to-b from-indigo-500 to-purple-500 rounded-full" />
            <time className="text-sm text-gray-400 font-medium">
              {formatDate(article.createdAt)}
            </time>
            <StatusBadge status={article.status} />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-800 group-hover:text-indigo-600 transition-colors mb-3 line-clamp-2">
            {article.title}
          </h2>
          <p className="text-gray-500 line-clamp-3 leading-relaxed">
            {stripEmbedTags(article.content)}
          </p>
          <div className="mt-4 inline-flex items-center text-sm text-indigo-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
            続きを読む
            <Icon name="arrowRight" className="w-4 h-4 ml-1" />
          </div>
        </div>

        {thumbnail && (
          <div className="flex-shrink-0 w-full sm:w-48 h-40 sm:h-auto overflow-hidden bg-gray-100">
            {/* eslint-disable-next-line @next/next/no-img-element -- Data URL のため next/image は使わない */}
            <img
              src={thumbnail.url}
              alt={thumbnail.alt}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          </div>
        )}
      </Link>

      {isLoggedIn && (
        <div className="flex items-center gap-2 px-6 sm:px-8 pb-6 pt-0">
          <Link
            href={`/editor/${article.id}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
          >
            <Icon name="edit" />
            編集
          </Link>
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
          >
            <Icon name="trash" />
            削除
          </button>
        </div>
      )}
    </article>
  );
}
