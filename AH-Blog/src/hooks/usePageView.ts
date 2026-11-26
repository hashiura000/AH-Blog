import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** ページ遷移ごとにアクセス数を記録する */
export function usePageView() {
  const pathname = usePathname();

  useEffect(() => {
    fetch("/api/pageviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname }),
    }).catch((error) => console.error("Error tracking page view:", error));
  }, [pathname]);
}
