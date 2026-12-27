import { NextRequest, NextResponse } from "next/server";
import { estimateWorkload } from "@/lib/estimator";
import { workloadInputSchema } from "@/lib/validation";

/**
 * POST /api/estimate
 * Accepts a workload JSON payload and returns the complete ABES Cloud cost breakdown,
 * recommendation, elasticity simulation, optimal mixed plan, and break-even analysis.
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

  const parsed = workloadInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Workload validation failed.",
        details: parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  const estimate = estimateWorkload(parsed.data);
  return NextResponse.json(estimate, { status: 200 });
}
