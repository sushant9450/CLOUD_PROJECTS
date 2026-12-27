import { NextRequest, NextResponse } from "next/server";
import {
  DatabaseNotConfiguredError,
  deleteScenarioById,
  getScenarioById,
} from "@/lib/db";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/scenarios/:id
 */
export async function GET(_req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ scenario }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: "DATABASE_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    const message = err instanceof Error ? err.message : "Database error";
    return NextResponse.json(
      { error: `Failed to load scenario: ${message}` },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/scenarios/:id
 */
export async function DELETE(_req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  try {
    const deleted = await deleteScenarioById(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: "DATABASE_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    const message = err instanceof Error ? err.message : "Database error";
    return NextResponse.json(
      { error: `Failed to delete scenario: ${message}` },
      { status: 500 }
    );
  }
}
