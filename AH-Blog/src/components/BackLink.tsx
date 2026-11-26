import Link from "next/link";
import Icon from "./Icon";

interface BackLinkProps {
  href: string;
  children: React.ReactNode;
}

/** ページ上部の「〜に戻る」リンク */
export default function BackLink({ href, children }: BackLinkProps) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-600 transition-colors mb-6"
    >
      <Icon name="arrowLeft" />
      {children}
    </Link>
  );
}
