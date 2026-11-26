import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

/**
 * 管理者専用ページ用。未ログインならトップへリダイレクトする。
 * 認証確認が済みログイン済みの場合のみ true を返す。
 */
export function useRequireAuth(): boolean {
  const router = useRouter();
  const { isLoggedIn, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !isLoggedIn) router.push("/");
  }, [isLoading, isLoggedIn, router]);

  return !isLoading && isLoggedIn;
}
