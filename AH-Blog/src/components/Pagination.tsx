"use client";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

const ELLIPSIS = "..." as const;
const MAX_FULL_PAGES = 7;

/** 表示するページ番号の列を作る（例: 1 ... 4 5 6 ... 10） */
function buildPageList(current: number, total: number): (number | typeof ELLIPSIS)[] {
  if (total <= MAX_FULL_PAGES) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  const middle = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  return [
    1,
    ...(current > 3 ? [ELLIPSIS] : []),
    ...middle,
    ...(current < total - 2 ? [ELLIPSIS] : []),
    total,
  ];
}

const navButtonClass =
  "p-2 sm:px-3 sm:py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all";

export default function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const isFirst = currentPage === 1;
  const isLast = currentPage === totalPages;

  const navButtons = [
    { label: "⇤ 最初", short: "⇤", page: 1, disabled: isFirst },
    { label: "← 前へ", short: "←", page: currentPage - 1, disabled: isFirst },
  ];
  const trailingButtons = [
    { label: "次へ →", short: "→", page: currentPage + 1, disabled: isLast },
    { label: "最後 ⇥", short: "⇥", page: totalPages, disabled: isLast },
  ];

  const renderNav = (btn: (typeof navButtons)[number]) => (
    <button
      key={btn.label}
      type="button"
      onClick={() => onPageChange(btn.page)}
      disabled={btn.disabled}
      className={navButtonClass}
      aria-label={btn.label}
    >
      <span className="hidden sm:inline">{btn.label}</span>
      <span className="sm:hidden">{btn.short}</span>
    </button>
  );

  return (
    <nav className="flex items-center justify-center gap-1 sm:gap-2 mt-12">
      {navButtons.map(renderNav)}

      {buildPageList(currentPage, totalPages).map((page, i) =>
        page === ELLIPSIS ? (
          <span key={`ellipsis-${i}`} className="px-2 text-gray-400">
            {ELLIPSIS}
          </span>
        ) : (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            aria-current={page === currentPage ? "page" : undefined}
            className={`min-w-[40px] h-10 text-sm font-medium rounded-lg transition-all ${
              page === currentPage
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                : "text-gray-600 bg-white border border-gray-200 hover:bg-gray-50"
            }`}
          >
            {page}
          </button>
        )
      )}

      {trailingButtons.map(renderNav)}
    </nav>
  );
}
