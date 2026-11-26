export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** JSON API を呼び出し、レスポンスを返す。2xx 以外は HttpError を投げる */
export async function fetchJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init.body
      ? { "Content-Type": "application/json", ...init.headers }
      : init.headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new HttpError(res.status, data.error ?? res.statusText);
  return data as T;
}

/** JSON ボディ付きリクエスト用のショートハンド */
export const sendJson = <T>(
  url: string,
  method: "POST" | "PUT",
  body: unknown,
  init: RequestInit = {}
) => fetchJson<T>(url, { ...init, method, body: JSON.stringify(body) });
