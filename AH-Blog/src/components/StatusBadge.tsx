import type { ArticleStatus } from "@/types";

/** 下書き記事にのみ「下書き」バッジを表示する */
export default function StatusBadge({ status }: { status: ArticleStatus }) {
  if (status !== "draft") return null;
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-semibold bg-amber-100 text-amber-700 rounded-full">
      下書き
    </span>
  );
}
