"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [passphrase, setPassphrase] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!passphrase) return;

    setSubmitting(true);
    setError(null);

    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passphrase }),
    });

    setSubmitting(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({ error: "ログインに失敗しました" }));
      setError(data.error ?? "ログインに失敗しました");
      return;
    }

    // middleware が Cookie を見るので、サーバ側から再取得させる
    router.replace("/");
    router.refresh();
  }

  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <h1 className="mb-6 text-2xl font-bold">日報</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="passphrase" className="mb-1 block text-sm text-gray-600">
            パスフレーズ
          </label>
          <input
            id="passphrase"
            type="password"
            autoComplete="current-password"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            className="w-full rounded-xl border border-gray-200 px-3 py-3 text-base"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={submitting || !passphrase}
          className="w-full rounded-xl bg-blue-600 px-4 py-3 text-base font-bold text-white disabled:bg-gray-300"
        >
          {submitting ? "確認中..." : "ログイン"}
        </button>
      </form>
    </main>
  );
}
