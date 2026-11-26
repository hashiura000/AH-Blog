"use client";

import { AuthProvider } from "@/contexts/AuthContext";
import { usePageView } from "@/hooks/usePageView";

/** クライアント側で必要な Provider とアクセス計測をまとめたもの */
export default function Providers({ children }: { children: React.ReactNode }) {
  usePageView();
  return <AuthProvider>{children}</AuthProvider>;
}
