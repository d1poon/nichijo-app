/** 入力値の検証ユーティリティ */

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * YYYY-MM-DD 形式の日付文字列だけを通す。
 *
 * この値は GitHub Contents API のファイルパス (`${vaultPath}/${date}.md`) に
 * そのまま埋め込まれる。形式を検証しないと `../../CLAUDE` のような値で
 * vault リポジトリの任意のファイルを上書きできてしまう（パストラバーサル）。
 *
 * 形式一致だけでは `2026-13-45` を通してしまうため、
 * 実在する日付かどうかも往復変換で確認する。
 */
export function isValidDateString(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (!DATE_PATTERN.test(value)) return false;

  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;

  // 2026-02-31 のような繰り上がる日付を弾く
  return parsed.toISOString().slice(0, 10) === value;
}

/** HH:MM 形式の時刻だけを通す */
export function isValidTimeString(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return false;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59;
}
