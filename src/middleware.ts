import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, getPassphrase, verifySessionToken } from "@/lib/auth";

/**
 * 全ページ・全 API をセッション Cookie で保護する。
 *
 * APP_PASSPHRASE が未設定のときは「全拒否」に倒す（fail-closed）。
 * 「設定されていれば検証する」という書き方にすると、
 * 環境変数が消えた瞬間に無認証で全公開されてしまう。
 */
export const config = {
  // 静的アセットとアイコン生成だけ除外する
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon|apple-icon|manifest.webmanifest).*)"],
};

/** 認証なしでアクセスできるパス */
const PUBLIC_PATHS = ["/login", "/api/login"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return NextResponse.next();
  }

  const passphrase = getPassphrase();
  if (!passphrase) {
    // 設定漏れを「誰でも入れる」ではなく「誰も入れない」として扱う
    return respondUnauthorized(request, "APP_PASSPHRASE が設定されていません");
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (await verifySessionToken(token, passphrase)) {
    return NextResponse.next();
  }

  return respondUnauthorized(request, "Unauthorized");
}

function respondUnauthorized(request: NextRequest, message: string) {
  // API はリダイレクトせず 401 を返す（fetch 側で扱いやすくするため）
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: message }, { status: 401 });
  }

  const loginUrl = new URL("/login", request.url);
  return NextResponse.redirect(loginUrl);
}
