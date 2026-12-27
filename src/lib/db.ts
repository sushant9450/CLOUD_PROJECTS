import { Pool } from "pg";
import type { EstimateResult, SavedScenario, WorkloadInput } from "@/lib/types";

declare global {
  // Reuse connection pool across serverless warm invocations / dev HMR
  // eslint-disable-next-line no-var
  var __cloudwisePgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __cloudwiseSchemaReady: Promise<void> | undefined;
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "Cloud database is not configured. Set DATABASE_URL to your Neon or Supabase Postgres connection string."
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new DatabaseNotConfiguredError();
  }

  if (!global.__cloudwisePgPool) {
    const needsSsl =
      connectionString.includes("neon.tech") ||
      connectionString.includes("supabase.") ||
      connectionString.includes("sslmode=require") ||
      process.env.NODE_ENV === "production";

    global.__cloudwisePgPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 15000,
      connectionTimeoutMillis: 10000,
      ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
    });
  }

  return global.__cloudwisePgPool;
}

async function ensureSchema(): Promise<void> {
  if (!global.__cloudwiseSchemaReady) {
    const pool = getPool();
    global.__cloudwiseSchemaReady = pool
      .query(`
        CREATE TABLE IF NOT EXISTS scenarios (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          input_json JSONB NOT NULL,
          estimate_json JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
          ON scenarios (created_at DESC);
      `)
      .then(() => undefined)
      .catch((err) => {
        global.__cloudwiseSchemaReady = undefined;
        throw err;
      });
  }
  return global.__cloudwiseSchemaReady;
}

function generateScenarioId(): string {
  // Compact, URL-safe, collision-resistant ID
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

interface ScenarioRow {
  id: string;
  name: string;
  description: string | null;
  input_json: WorkloadInput;
  estimate_json: EstimateResult;
  created_at: Date | string;
}

function mapRow(row: ScenarioRow): SavedScenario {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    input: row.input_json,
    estimate: row.estimate_json,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function createScenario(
  input: WorkloadInput,
  estimate: EstimateResult
): Promise<SavedScenario> {
  await ensureSchema();
  const pool = getPool();
  const id = generateScenarioId();

  const { rows } = await pool.query<ScenarioRow>(
    `
      INSERT INTO scenarios (id, name, description, input_json, estimate_json)
      VALUES ($1, $2, $3, $4::jsonb, $5::jsonb)
      RETURNING id, name, description, input_json, estimate_json, created_at
    `,
    [
      id,
      input.name,
      input.description || null,
      JSON.stringify(input),
      JSON.stringify(estimate),
    ]
  );

  return mapRow(rows[0]);
}

export async function listScenarios(limit = 50): Promise<SavedScenario[]> {
  await ensureSchema();
  const pool = getPool();

  const { rows } = await pool.query<ScenarioRow>(
    `
      SELECT id, name, description, input_json, estimate_json, created_at
      FROM scenarios
      ORDER BY created_at DESC
      LIMIT $1
    `,
    [Math.max(1, Math.min(200, limit))]
  );

  return rows.map(mapRow);
}

export async function getScenarioById(id: string): Promise<SavedScenario | null> {
  if (!id || id.length > 64) return null;
  await ensureSchema();
  const pool = getPool();

  const { rows } = await pool.query<ScenarioRow>(
    `
      SELECT id, name, description, input_json, estimate_json, created_at
      FROM scenarios
      WHERE id = $1
      LIMIT 1
    `,
    [id]
  );

  return rows.length > 0 ? mapRow(rows[0]) : null;
}

export async function deleteScenarioById(id: string): Promise<boolean> {
  if (!id || id.length > 64) return false;
  await ensureSchema();
  const pool = getPool();

  const result = await pool.query(
    `DELETE FROM scenarios WHERE id = $1`,
    [id]
  );

  return (result.rowCount ?? 0) > 0;
}
