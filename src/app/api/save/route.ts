import { NextRequest, NextResponse } from "next/server";
import { saveReportToGitHub } from "@/lib/github";
import { isValidDateString, isValidTimeString } from "@/lib/validation";
import type { DailyReport } from "@/types/report";

export async function POST(request: NextRequest) {
  try {
    const report = (await request.json()) as DailyReport;

    // date は GitHub のファイルパスに埋め込まれるため、形式を厳格に検証する
    if (!isValidDateString(report.date)) {
      return NextResponse.json(
        { error: "日付の形式が不正です（YYYY-MM-DD）" },
        { status: 400 }
      );
    }
    if (
      !isValidTimeString(report.startTime) ||
      !isValidTimeString(report.endTime)
    ) {
      return NextResponse.json(
        { error: "勤務時間の形式が不正です（HH:MM）" },
        { status: 400 }
      );
    }
    // 全休でない場合のみ作業内容を必須チェック
    if (
      !report.isDayOff &&
      (!report.amCategories || report.amCategories.length === 0) &&
      (!report.pmCategories || report.pmCategories.length === 0)
    ) {
      return NextResponse.json(
        { error: "午前または午後の作業内容を選択してください" },
        { status: 400 }
      );
    }

    await saveReportToGitHub(report);
    return NextResponse.json({ success: true });
  } catch (error) {
    // 例外の中身（GitHub API レスポンス等）はクライアントに返さず、ログにだけ出す
    console.error("[/api/save]", error);
    return NextResponse.json(
      { error: "保存に失敗しました。もう一度お試しください。" },
      { status: 500 }
    );
  }
}
