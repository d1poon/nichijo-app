import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  getPassphrase,
  timingSafeEqual,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  const passphrase = getPassphrase();
  if (!passphrase) {
    console.error("[/api/login] APP_PASSPHRASE が未設定です");
    return NextResponse.json({ error: "サーバ設定エラー" }, { status: 500 });
  }

  let input: unknown;
  try {
    const body = (await request.json()) as Record<string, unknown>;
    input = body?.passphrase;
  } catch {
    return NextResponse.json({ error: "不正なリクエスト" }, { status: 400 });
  }

  if (typeof input !== "string" || !timingSafeEqual(input, passphrase)) {
    // 試行回数の抑制は Vercel 側（Firewall / Rate Limit）で行う
    return NextResponse.json({ error: "パスフレーズが違います" }, { status: 401 });
  }

  const token = await createSessionToken(passphrase);
  const response = NextResponse.json({ success: true });
  response.cookies.set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}
