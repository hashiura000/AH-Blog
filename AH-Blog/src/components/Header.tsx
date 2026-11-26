"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { fetchJson } from "@/lib/fetcher";
import { SITE_NAME } from "@/lib/site";
import type { PageViewData } from "@/types";
import Icon from "./Icon";
import LoginModal from "./LoginModal";

/** タイトルをこの回数連続クリックするとログインフォームを表示 */
const SECRET_CLICK_COUNT = 5;
/** 連続クリックとみなす間隔(ms)。超えたらホームへ遷移 */
const CLICK_INTERVAL_MS = 600;

export default function Header() {
  const { isLoggedIn, logout } = useAuth();
  const [showLogin, setShowLogin] = useState(false);
  const pageViews = usePageViewCount(isLoggedIn);
  const handleTitleClick = useSecretTitleClick(isLoggedIn, () => setShowLogin(true));

  return (
    <>
      <header className="sticky top-0 z-40 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 shadow-lg">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20">
            <Link href="/" onClick={handleTitleClick} className="flex items-center">
              <h1 className="text-xl sm:text-2xl font-bold text-white cursor-pointer select-none tracking-tight">
                {SITE_NAME}
              </h1>
            </Link>

            {isLoggedIn && (
              <div className="flex items-center gap-2 sm:gap-3">
                {pageViews && <PageViewBadge data={pageViews} />}
                <span className="hidden sm:flex items-center gap-1.5 text-white/90 text-sm bg-white/15 px-3 py-1.5 rounded-full">
                  <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                  管理者モード
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-indigo-600 bg-white rounded-lg hover:bg-gray-100 transition-colors shadow-sm whitespace-nowrap"
                >
                  ログアウト
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <LoginModal isOpen={showLogin} onClose={() => setShowLogin(false)} />
    </>
  );
}

/** 現在のページのアクセス数を取得する（管理者のみ） */
function usePageViewCount(enabled: boolean): PageViewData | null {
  const pathname = usePathname();
  const [data, setData] = useState<PageViewData | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const params = new URLSearchParams({ path: pathname });
    fetchJson<PageViewData>(`/api/pageviews?${params}`)
      .then(setData)
      .catch((error) => console.error("アクセス数の取得に失敗しました:", error));
  }, [pathname, enabled]);

  return enabled ? data : null;
}

/**
 * タイトルクリックの処理。
 * 未ログイン時は素早く5回クリックするとログインフォームを開く（隠しコマンド）。
 * それ以外は少し待ってからホームへ遷移する。
 */
function useSecretTitleClick(isLoggedIn: boolean, onUnlock: () => void) {
  const router = useRouter();
  const clickCount = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (e: React.MouseEvent) => {
    if (isLoggedIn) return; // 通常のリンクとして遷移させる
    e.preventDefault();

    if (timer.current) clearTimeout(timer.current);
    clickCount.current += 1;

    if (clickCount.current >= SECRET_CLICK_COUNT) {
      clickCount.current = 0;
      onUnlock();
      return;
    }

    timer.current = setTimeout(() => {
      clickCount.current = 0;
      router.push("/");
    }, CLICK_INTERVAL_MS);
  };
}

function PageViewBadge({ data }: { data: PageViewData }) {
  return (
    <div className="flex items-center gap-1 sm:gap-1.5 text-white/90 text-xs sm:text-sm bg-white/15 px-2 sm:px-3 py-1.5 rounded-full">
      <Icon name="eye" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
      <span className="font-bold sm:font-medium">{data.count}</span>
      <span className="text-xs">
        <span className="hidden sm:inline"> ビュー </span>/
      </span>
      <span className="text-xs sm:text-sm sm:font-medium">{data.uniqueIpCount}</span>
      <span className="hidden sm:inline text-xs">人</span>
    </div>
  );
}