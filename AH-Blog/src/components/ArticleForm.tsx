"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ArticleImage, ArticleInput, ArticleStatus } from "@/types";
import {
  findOversizedFiles,
  ImageProcessError,
  processImageFile,
} from "@/lib/image";
import { parseHttpUrl } from "@/lib/url";
import Icon from "./Icon";
import { Spinner } from "./Spinner";

const ERROR_DISPLAY_MS = 5000;
const REDIRECT_DELAY_MS = 800;
const REQUEST_TIMEOUT_MS = 10000;

interface ArticleFormProps {
  mode: "create" | "edit";
  initialValues?: ArticleInput;
  /** 記事を保存し、保存した記事の ID を返す。失敗時は例外を投げる */
  onSubmit: (input: ArticleInput, signal: AbortSignal) => Promise<string>;
}

const EMPTY_ARTICLE: ArticleInput = {
  title: "",
  content: "",
  images: [],
  status: "published",
};

const LABELS = {
  create: {
    heading: "✏️ 新規記事を作成",
    submit: "記事を投稿する",
    submitting: "送信中...",
    done: "投稿完了！記事ページに移動します...",
    failed: "記事の作成に失敗しました",
  },
  edit: {
    heading: "📝 記事を編集",
    submit: "記事を更新する",
    submitting: "更新中...",
    done: "更新完了！記事ページに移動します...",
    failed: "記事の更新に失敗しました",
  },
} as const;

const STATUS_OPTIONS: { value: ArticleStatus; label: string; activeClass: string }[] = [
  { value: "published", label: "公開", activeClass: "bg-indigo-600 text-white" },
  { value: "draft", label: "下書き", activeClass: "bg-amber-500 text-white" },
];

export default function ArticleForm({
  mode,
  initialValues = EMPTY_ARTICLE,
  onSubmit,
}: ArticleFormProps) {
  const router = useRouter();
  const labels = LABELS[mode];
  const contentRef = useRef<HTMLTextAreaElement>(null);

  const [title, setTitle] = useState(initialValues.title);
  const [content, setContent] = useState(initialValues.content);
  const [images, setImages] = useState<ArticleImage[]>(initialValues.images);
  const [status, setStatus] = useState<ArticleStatus>(initialValues.status);
  const [isProcessingImages, setIsProcessingImages] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [error, setError] = useState("");

  const canSubmit = !isSubmitting && title.trim() !== "" && content.trim() !== "";

  const showError = (message: string) => {
    setError(message);
    setTimeout(() => setError(""), ERROR_DISPLAY_MS);
  };

  /** 本文のカーソル位置にタグを挿入する */
  const insertAtCursor = (tag: string) => {
    const textarea = contentRef.current;
    if (!textarea) return;

    const { selectionStart: start, selectionEnd: end } = textarea;
    setContent((prev) => prev.slice(0, start) + tag + prev.slice(end));
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + tag.length, start + tag.length);
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ""; // 同じファイルを再選択できるようにする
    if (files.length === 0) return;

    const oversized = findOversizedFiles(files);
    if (oversized.length > 0) {
      showError(`ファイルサイズが大きすぎます（最大10MB）: ${oversized.join(", ")}`);
      return;
    }

    setIsProcessingImages(true);
    for (const file of files) {
      try {
        const image = await processImageFile(file);
        if (image) setImages((prev) => [...prev, image]);
      } catch (err) {
        showError(
          err instanceof ImageProcessError ? err.message : "画像の処理に失敗しました"
        );
      }
    }
    setIsProcessingImages(false);
  };

  const updateImageAlt = (id: string, alt: string) => {
    setImages((prev) => prev.map((img) => (img.id === id ? { ...img, alt } : img)));
  };

  const removeImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const insertVideoTag = () => {
    const input = window.prompt("埋め込みたい動画URLを入力してください（YouTube URLなど）");
    if (!input) return;

    const url = input.trim();
    if (!parseHttpUrl(url)) {
      alert("http/https の有効なURLを入力してください");
      return;
    }
    insertAtCursor(`[video:${url}]`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setIsSubmitting(true);
    setError("");
    try {
      const id = await onSubmit(
        { title, content, images, status },
        AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      );
      setIsDone(true);
      setTimeout(() => router.push(`/articles/${id}`), REDIRECT_DELAY_MS);
    } catch (err) {
      const isTimeout = err instanceof DOMException && err.name === "TimeoutError";
      setError(isTimeout ? "接続がタイムアウトしました。" : labels.failed);
      setIsSubmitting(false);
    }
  };

  const submitLabel = isDone
    ? "✓ 完了"
    : status === "draft"
      ? "下書きとして保存"
      : labels.submit;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-10">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-8">
        {labels.heading}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="title" className="block text-sm font-semibold text-gray-700 mb-2">
            題名
          </label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-gray-800 text-lg"
            placeholder="記事のタイトルを入力"
            required
          />
        </div>

        <div>
          <span className="block text-sm font-semibold text-gray-700 mb-2">
            記事の画像
          </span>
          <label className="flex items-center justify-center w-full px-4 py-8 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-indigo-500 transition-colors">
            <div className="text-center">
              <Icon name="image" className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600">
                {isProcessingImages
                  ? "画像を処理中..."
                  : "画像をドラッグ＆ドロップ、またはクリックして選択"}
              </p>
            </div>
            <input
              type="file"
              multiple
              accept="image/*,.heic,.heif"
              onChange={handleImageUpload}
              disabled={isProcessingImages}
              className="hidden"
            />
          </label>
        </div>

        {images.length > 0 && (
          <ImageList
            images={images}
            onAltChange={updateImageAlt}
            onInsert={(id) => insertAtCursor(`[image:${id}]`)}
            onRemove={removeImage}
          />
        )}

        <div>
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="content" className="block text-sm font-semibold text-gray-700">
              内容
            </label>
            <button
              type="button"
              onClick={insertVideoTag}
              className="text-xs px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors font-semibold"
            >
              動画URLを挿入
            </button>
          </div>
          <textarea
            id="content"
            ref={contentRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all resize-none text-gray-800 leading-relaxed"
            rows={15}
            placeholder="記事の内容を入力（[image:ID] と [video:URL] が使用可能）"
            required
          />
          <p className="text-xs text-gray-400 mt-2">
            💡 ヒント：画像の「挿入」または「動画URLを挿入」で、カーソル位置にタグが入ります
          </p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm">{error}</div>
        )}

        {isDone && (
          <div className="bg-green-50 text-green-700 px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2">
            <Icon name="check" className="w-5 h-5" />
            {labels.done}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <span className="block text-sm font-semibold text-gray-700 mb-2">公開設定</span>
            <div className="flex gap-2">
              {STATUS_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setStatus(option.value)}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    status === option.value
                      ? option.activeClass
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!canSubmit}
              className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 focus:ring-4 focus:ring-indigo-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-indigo-200"
            >
              {isSubmitting && !isDone ? (
                <span className="flex items-center gap-2">
                  <Spinner />
                  {labels.submitting}
                </span>
              ) : (
                submitLabel
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

interface ImageListProps {
  images: ArticleImage[];
  onAltChange: (id: string, alt: string) => void;
  onInsert: (id: string) => void;
  onRemove: (id: string) => void;
}

function ImageList({ images, onAltChange, onInsert, onRemove }: ImageListProps) {
  return (
    <div>
      <span className="block text-sm font-semibold text-gray-700 mb-3">
        アップロード済みの画像 ({images.length}枚)
      </span>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {images.map((image) => (
          <div key={image.id} className="relative group">
            {/* eslint-disable-next-line @next/next/no-img-element -- Data URL のため next/image は使わない */}
            <img src={image.url} alt={image.alt} className="w-full h-32 object-cover rounded-lg" />
            <input
              type="text"
              value={image.alt}
              onChange={(e) => onAltChange(image.id, e.target.value)}
              className="text-xs mt-2 w-full px-2 py-1 border border-gray-200 rounded text-gray-800"
              placeholder="alt説明"
            />
            <div className="flex gap-2 mt-1">
              <button
                type="button"
                onClick={() => onInsert(image.id)}
                className="flex-1 text-xs px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
              >
                挿入
              </button>
              <button
                type="button"
                onClick={() => onRemove(image.id)}
                className="flex-1 text-xs px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
              >
                削除
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
