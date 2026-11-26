const DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "long",
  day: "numeric",
};

const DATE_TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
};

/** ISO文字列を日本語の日付表記に変換する。値がなければ「日付不明」 */
export function formatDate(
  isoString: string | null | undefined,
  { withTime = false } = {}
): string {
  if (!isoString) return "日付不明";
  return new Date(isoString).toLocaleDateString(
    "ja-JP",
    withTime ? DATE_TIME_OPTIONS : DATE_OPTIONS
  );
}

/** 指定文字数を超える場合に末尾を「...」で省略する */
export function truncate(text: string, maxLength: number): string {
  return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text;
}
