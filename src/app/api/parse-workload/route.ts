import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { parseWorkloadWithAI } from "@/lib/aiParser";

const parseSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(5, "Please describe your workload in at least 5 characters.")
    .max(600, "Description must be 600 characters or fewer."),
});

/**
 * POST /api/parse-workload
 * Optional AI Bonus: turns a plain-English workload description into structured form fields.
 * Uses free Hugging Face Inference API when HF_API_TOKEN is set; otherwise uses a transparent local parser.
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = parseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid prompt." },
      { status: 400 }
    );
  }

  const result = await parseWorkloadWithAI(parsed.data.prompt);
  return NextResponse.json(result, { status: 200 });
}
