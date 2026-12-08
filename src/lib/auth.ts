/**
 * 共有パスフレーズ方式の認証。
 *
 * このアプリは private vault リポジトリへの書き込み（/api/save）と
 * 日報内容の読み出し（/api/weekly）を行うため、無認証で公開してはいけない。
 * 単一ユーザー用なのでユーザー管理は持たず、環境変数 APP_PASSPHRASE を
 * 知っていることだけを認証条件にする。
 *
 * セッションは `有効期限.署名` の形式の署名付きトークンを HttpOnly Cookie に入れる。
 * サーバ側の保存領域が要らず、middleware（Edge ランタイム）でも検証できる。
 *
 * Edge ランタイムでは node:crypto が使えないため Web Crypto API を使う。
 */

export const SESSION_COOKIE = "nichijo_session";

/** セッションの有効期間（90 日）。毎日使う端末からの再入力を避けるため長めにする */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 90;

/** BOM（U+FEFF）を除去して環境変数を取得する（vercel env add 経由で混入するケースに対処） */
export function getEnvClean(key: string): string | undefined {
  const val = process.env[key];
  if (!val) return undefined;
  return val.charCodeAt(0) === 0xfeff ? val.slice(1) : val;
}

/**
 * 設定されたパスフレーズを返す。
 * 未設定なら undefined を返し、呼び出し側は「全拒否」に倒すこと（fail-closed）。
 */
export function getPassphrase(): string | undefined {
  return getEnvClean("APP_PASSPHRASE");
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** 長さと内容を一定時間で比較する（早期 return による情報漏れを避ける） */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/** 有効期限付きのセッショントークンを発行する */
export async function createSessionToken(secret: string): Promise<string> {
  const expiresAt = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
  const signature = await hmacHex(secret, String(expiresAt));
  return `${expiresAt}.${signature}`;
}

/** セッショントークンの署名と有効期限を検証する */
export async function verifySessionToken(
  token: string | undefined,
  secret: string
): Promise<boolean> {
  if (!token) return false;

  const separator = token.lastIndexOf(".");
  if (separator <= 0) return false;

  const expiresAtRaw = token.slice(0, separator);
  const signature = token.slice(separator + 1);

  const expiresAt = Number(expiresAtRaw);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return false;

  const expected = await hmacHex(secret, expiresAtRaw);
  return timingSafeEqual(expected, signature);
}
