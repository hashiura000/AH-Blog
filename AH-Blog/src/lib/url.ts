/** http/https の URL として解釈できれば URL オブジェクトを返す */
export function parseHttpUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

/** YouTube の動画 URL を埋め込み用 URL に変換する。対象外なら null */
export function toYouTubeEmbedUrl(url: URL): string | null {
  const host = url.hostname.replace(/^(www\.|m\.)/, "");
  const videoId =
    host === "youtube.com"
      ? url.searchParams.get("v")
      : host === "youtu.be"
        ? url.pathname.slice(1)
        : null;
  return videoId ? `https://www.youtube.com/embed/${encodeURIComponent(videoId)}` : null;
}
