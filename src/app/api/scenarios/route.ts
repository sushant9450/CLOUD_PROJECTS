import { NextRequest, NextResponse } from "next/server";
import {
  createScenario,
  DatabaseNotConfiguredError,
  isDatabaseConfigured,
  listScenarios,
} from "@/lib/db";
import { estimateWorkload } from "@/lib/estimator";
import { workloadInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * GET /api/scenarios
 * Lists saved scenarios from the stateless cloud Postgres database.
 */
export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        scenarios: [],
        databaseConfigured: false,
        message:
          "DATABASE_URL is not set. Configure Neon or Supabase Postgres to persist scenarios.",
      },
      { status: 200 }
    );
  }

  try {
    const scenarios = await listScenarios(100);
    return NextResponse.json(
      {
        scenarios,
        databaseConfigured: true,
      },
      { status: 200 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database error";
    return NextResponse.json(
      { error: `Failed to fetch scenarios: ${message}` },
      { status: 500 }
    );
  }
}

/**
 * POST /api/scenarios
 * Validates workload, runs the deterministic estimator server-side, and persists to Postgres.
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

  try {
    const estimate = estimateWorkload(parsed.data);
    const saved = await createScenario(parsed.data, estimate);
    return NextResponse.json(
      {
        scenario: saved,
        shareUrl: `/scenario/${saved.id}`,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: "DATABASE_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    const message = err instanceof Error ? err.message : "Database error";
    return NextResponse.json(
      { error: `Failed to save scenario: ${message}` },
      { status: 500 }
    );
  }
}
