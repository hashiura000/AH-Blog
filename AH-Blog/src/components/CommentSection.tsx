"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { fetchJson, sendJson } from "@/lib/fetcher";
import { formatDate, truncate } from "@/lib/format";
import type { Comment, CommentsResponse } from "@/types";
import Pagination from "./Pagination";

const MAX_NAME_LENGTH = 50;

const scrollIntoViewSoon = (el: HTMLElement | null, block: ScrollLogicalPosition) =>
  setTimeout(() => el?.scrollIntoView({ behavior: "smooth", block }), 100);

export default function CommentSection({ articleId }: { articleId: string }) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Comment | null>(null);

  const fetchComments = useCallback(
    async (page: number) => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({ articleId, page: String(page) });
        const data = await fetchJson<CommentsResponse>(`/api/comments?${params}`);
        setComments(data.comments);
        setTotalPages(data.totalPages || 1);
        setCurrentPage(data.page);
      } catch (error) {
        console.error("コメントの取得に失敗しました:", error);
        setComments([]);
      } finally {
        setIsLoading(false);
      }
    },
    [articleId]
  );

  useEffect(() => {
    fetchComments(1);
  }, [fetchComments]);

  const handleReply = (comment: Comment) => {
    setReplyingTo(comment);
    scrollIntoViewSoon(formRef.current, "nearest");
  };

  const handlePageChange = (page: number) => {
    fetchComments(page);
    scrollIntoViewSoon(sectionRef.current, "start");
  };

  const handlePosted = () => {
    setReplyingTo(null);
    fetchComments(1);
  };

  return (
    <div ref={sectionRef} className="mt-16 space-y-8">
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/10 to-purple-600/10 rounded-3xl blur-2xl" />
        <div className="relative">
          <h3 className="text-3xl font-bold text-gray-900 mb-2">💬 コメント</h3>
          <div className="h-1 w-24 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full" />
        </div>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto" />
          </div>
        ) : comments.length === 0 ? (
          <div className="text-center py-16 px-6 rounded-3xl bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 border-2 border-dashed border-gray-200 hover:border-indigo-200 transition-colors">
            <span className="text-5xl block mb-4">🗨️</span>
            <p className="text-gray-500 font-medium">
              まだコメントはありません。最初のコメントを残してください！
            </p>
          </div>
        ) : (
          comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              onReply={handleReply}
              onChanged={() => fetchComments(currentPage)}
            />
          ))
        )}
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={handlePageChange}
      />

      <CommentForm
        ref={formRef}
        articleId={articleId}
        replyingTo={replyingTo}
        onCancelReply={() => setReplyingTo(null)}
        onPosted={handlePosted}
      />
    </div>
  );
}

/* ---------- コメント1件 ---------- */

interface CommentItemProps {
  comment: Comment;
  onReply: (comment: Comment) => void;
  /** 編集・削除が完了したときに呼ばれる */
  onChanged: () => void;
}

function CommentItem({ comment, onReply, onChanged }: CommentItemProps) {
  const { isLoggedIn } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState("");
  // タッチ端末ではホバーできないため、タップで操作ボタンを表示切り替えする
  const [showActions, setShowActions] = useState(false);

  const startEdit = () => {
    setEditContent(comment.content);
    setIsEditing(true);
  };

  const saveEdit = async () => {
    if (!editContent.trim()) return;
    try {
      await sendJson(`/api/comments/${comment.id}`, "PUT", { content: editContent });
      setIsEditing(false);
      onChanged();
    } catch (error) {
      console.error("コメントの更新に失敗しました:", error);
    }
  };

  const handleDelete = async () => {
    if (!confirm("このコメントを削除しますか？")) return;
    try {
      await fetchJson(`/api/comments/${comment.id}`, { method: "DELETE" });
      onChanged();
    } catch (error) {
      console.error("コメントの削除に失敗しました:", error);
    }
  };

  if (isEditing) {
    return (
      <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm space-y-4">
        <textarea
          value={editContent}
          onChange={(e) => setEditContent(e.target.value)}
          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none resize-none text-gray-800 placeholder-gray-400 transition-all"
          rows={4}
        />
        <div className="flex gap-3">
          <button
            type="button"
            onClick={saveEdit}
            className="px-6 py-2 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-purple-600 rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all shadow-md hover:shadow-lg"
          >
            保存
          </button>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="px-6 py-2 text-sm font-semibold text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            キャンセル
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="group bg-white rounded-2xl p-6 border-2 border-gray-100 hover:border-indigo-300 transition-all shadow-sm hover:shadow-lg"
      onClick={() => setShowActions((prev) => !prev)}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
            {comment.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="font-bold text-gray-900">{comment.name}</p>
            <time className="text-xs text-gray-500">
              {formatDate(comment.createdAt, { withTime: true })}
            </time>
          </div>
        </div>
        <div
          className={`flex gap-2 transition-opacity group-hover:opacity-100 ${
            showActions ? "opacity-100" : "opacity-0"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <ActionButton color="green" onClick={() => onReply(comment)}>
            返信
          </ActionButton>
          {isLoggedIn && (
            <>
              <ActionButton color="indigo" onClick={startEdit}>
                編集
              </ActionButton>
              <ActionButton color="red" onClick={handleDelete}>
                削除
              </ActionButton>
            </>
          )}
        </div>
      </div>

      <p className="text-gray-700 whitespace-pre-wrap leading-relaxed text-sm">
        {comment.content}
      </p>

      {comment.replyTo && (
        <div className="mt-4 pt-3 border-t border-gray-200">
          <p className="text-xs text-gray-500 font-semibold mb-2">
            ↳ {comment.replyTo.name} への返信
          </p>
          <div className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3 italic">
            &quot;{truncate(comment.replyTo.content, 80)}&quot;
          </div>
        </div>
      )}
    </div>
  );
}

const ACTION_COLORS = {
  green: "text-green-600 hover:text-green-800 bg-green-50 hover:bg-green-100",
  indigo: "text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100",
  red: "text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100",
} as const;

interface ActionButtonProps {
  color: keyof typeof ACTION_COLORS;
  onClick: () => void;
  children: React.ReactNode;
}

function ActionButton({ color, onClick, children }: ActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-xs px-3 py-1.5 font-semibold rounded-lg transition-colors ${ACTION_COLORS[color]}`}
    >
      {children}
    </button>
  );
}

/* ---------- 投稿フォーム ---------- */

interface CommentFormProps {
  ref: React.Ref<HTMLFormElement>;
  articleId: string;
  replyingTo: Comment | null;
  onCancelReply: () => void;
  onPosted: () => void;
}

function CommentForm({ ref, articleId, replyingTo, onCancelReply, onPosted }: CommentFormProps) {
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canSubmit = !isSubmitting && name.trim() !== "" && content.trim() !== "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setIsSubmitting(true);
    try {
      await sendJson("/api/comments", "POST", {
        articleId,
        name,
        content,
        replyTo: replyingTo && {
          commentId: replyingTo.id,
          name: replyingTo.name,
          content: replyingTo.content,
        },
      });
      setName("");
      setContent("");
      onPosted();
    } catch (error) {
      console.error("コメントの送信に失敗しました:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    "w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-300 outline-none transition-all text-gray-800 placeholder-gray-400";

  return (
    <form ref={ref} onSubmit={handleSubmit} className="relative">
      <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/5 to-purple-600/5 rounded-2xl" />
      <div className="relative bg-white rounded-2xl border-2 border-indigo-200 p-8 shadow-lg">
        <div className="mb-6">
          {replyingTo ? (
            <div className="p-4 bg-green-50 border-l-4 border-green-500 rounded">
              <p className="text-sm font-semibold text-gray-700 mb-2">
                ↳ <span className="text-green-600">{replyingTo.name}</span> に返信中
              </p>
              <p className="text-sm text-gray-600 italic">
                &quot;{truncate(replyingTo.content, 100)}&quot;
              </p>
              <button
                type="button"
                onClick={onCancelReply}
                className="text-xs text-green-600 hover:text-green-800 font-semibold mt-2 underline"
              >
                返信をキャンセル
              </button>
            </div>
          ) : (
            <h4 className="text-lg font-bold text-gray-900">コメントを残す</h4>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <label htmlFor="comment-name" className="block text-sm font-bold text-gray-700 mb-2">
              お名前 <span className="text-red-500">*</span>
            </label>
            <input
              id="comment-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="名前を入力してください"
              maxLength={MAX_NAME_LENGTH}
              className={inputClass}
              required
            />
            <p className="text-xs text-gray-500 mt-2">
              {name.length}/{MAX_NAME_LENGTH}文字
            </p>
          </div>

          <div>
            <label htmlFor="comment-content" className="block text-sm font-bold text-gray-700 mb-2">
              コメント <span className="text-red-500">*</span>
            </label>
            <textarea
              id="comment-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="感想やご質問を記載ください..."
              className={`${inputClass} resize-none`}
              rows={5}
              required
            />
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold rounded-xl hover:from-indigo-700 hover:to-purple-700 focus:ring-4 focus:ring-indigo-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
          >
            {isSubmitting ? (
              <span className="flex items-center justify-center gap-2">
                <span className="animate-spin">⏳</span> 送信中...
              </span>
            ) : (
              "コメントを送信"
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
