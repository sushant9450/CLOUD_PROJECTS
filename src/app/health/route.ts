import { NextResponse } from "next/server";
import { STUDENT_INFO } from "@/config/cloudwise";

export const dynamic = "force-dynamic";

function resolveCommitSha(): string {
  const sha =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.COMMIT_SHA ||
    process.env.RENDER_GIT_COMMIT ||
    process.env.GITHUB_SHA ||
    "local-dev";
  return sha.length > 7 && sha !== "local-dev" ? sha.slice(0, 7) : sha;
}

/**
 * Mandatory GET /health endpoint required by Cloud Hackathon 2026 evaluators.
 * Format: { "roll_no": "2300320100147", "problem": 2, "commit": "a1b2c3d" }
 */
export async function GET() {
  return NextResponse.json(
    {
      roll_no: STUDENT_INFO.rollNo,
      problem: STUDENT_INFO.problemNumber,
      commit: resolveCommitSha(),
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
