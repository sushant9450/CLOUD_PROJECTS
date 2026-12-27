import { workloadInputSchema } from "@/lib/validation";
import type { WorkloadInput } from "@/lib/types";

export interface ParseResult {
  workload: WorkloadInput;
  source: "huggingface" | "local-heuristic";
  model?: string;
  note: string;
}

/**
 * Generates a realistic 24-hour curve shaped by keywords in plain English.
 */
function generateCurve(text: string, peakHint: number): number[] {
  const lower = text.toLowerCase();
  const basePeak = Math.max(10, Math.min(2000, peakHint));

  if (lower.includes("food") || lower.includes("lunch") || lower.includes("dinner") || lower.includes("delivery")) {
    const shape = [0.06,0.03,0.02,0.02,0.02,0.03,0.06,0.12,0.18,0.16,0.22,0.48,0.86,0.92,0.46,0.25,0.22,0.36,0.65,1.0,0.94,0.68,0.34,0.14];
    return shape.map((f) => Math.round(f * basePeak));
  }

  if (lower.includes("quiz") || lower.includes("exam") || lower.includes("evening") || lower.includes("live") || lower.includes("flash") || lower.includes("sale")) {
    const shape = [0.03,0.02,0.02,0.02,0.02,0.03,0.04,0.07,0.11,0.13,0.14,0.12,0.10,0.12,0.15,0.18,0.28,0.60,0.95,1.0,0.45,0.18,0.08,0.04];
    return shape.map((f) => Math.round(f * basePeak));
  }

  if (lower.includes("erp") || lower.includes("college") || lower.includes("campus") || lower.includes("office") || lower.includes("daytime") || lower.includes("school")) {
    const shape = [0.04,0.03,0.02,0.02,0.02,0.05,0.10,0.25,0.52,0.84,0.94,0.88,0.62,0.78,1.0,0.92,0.72,0.42,0.25,0.18,0.12,0.09,0.06,0.04];
    return shape.map((f) => Math.round(f * basePeak));
  }

  if (lower.includes("steady") || lower.includes("24/7") || lower.includes("constant") || lower.includes("flat")) {
    const shape = [0.75,0.72,0.7,0.7,0.72,0.76,0.82,0.88,0.94,0.98,1.0,0.98,0.94,0.96,1.0,0.97,0.92,0.88,0.85,0.82,0.8,0.78,0.76,0.75];
    return shape.map((f) => Math.round(f * basePeak));
  }

  // Default gentle business curve
  const shape = [0.12,0.1,0.08,0.08,0.1,0.14,0.24,0.4,0.62,0.8,0.9,0.88,0.72,0.82,1.0,0.95,0.84,0.64,0.48,0.38,0.3,0.24,0.18,0.14];
  return shape.map((f) => Math.round(f * basePeak));
}

/**
 * Deterministic fallback parser so the feature always works cleanly without API keys.
 */
export function parseWorkloadLocally(text: string): WorkloadInput {
  const lower = text.toLowerCase();

  const usersMatch = lower.match(/(\d[\d,]*)\s*(?:users?|students?|people|employees?|staff|members?|customers?)/);
  const users = usersMatch ? Math.max(1, parseInt(usersMatch[1].replace(/,/g, ""), 10)) : 250;

  const rpsMatch = lower.match(/(\d[\d,]*)\s*(?:req\/s|rps|requests?\s*(?:per|\/)\s*s(?:ec(?:ond)?)?)/);
  let peakRps = rpsMatch ? parseInt(rpsMatch[1].replace(/,/g, ""), 10) : Math.max(25, Math.round(users * 0.6));
  if (lower.includes("spike") || lower.includes("burst") || lower.includes("flash") || lower.includes("exam")) {
    peakRps = Math.max(peakRps, Math.round(users * 0.9));
  }
  if (lower.includes("small") || lower.includes("light") || lower.includes("low traffic")) {
    peakRps = Math.min(peakRps, 20);
  }

  const storageMatch = lower.match(/(\d[\d,]*)\s*(?:gb|gigabytes?)\s*(?:of\s*)?(?:storage|disk|db|database|files?)?/);
  let storageGB = storageMatch ? parseInt(storageMatch[1].replace(/,/g, ""), 10) : 120;
  const tbStorageMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:tb|terabytes?)\s*(?:of\s*)?(?:storage|disk|db|database|files?)?/);
  if (tbStorageMatch) {
    storageGB = Math.round(parseFloat(tbStorageMatch[1]) * 1000);
  }

  const egressMatch = lower.match(/(\d[\d,]*)\s*(?:gb|gigabytes?)\s*(?:of\s*)?(?:egress|transfer|bandwidth|data[\s-]*out|traffic)/);
  const dataOutGB = egressMatch ? parseInt(egressMatch[1].replace(/,/g, ""), 10) : Math.max(30, Math.round(users * 0.5));

  const osControlNeeded =
    lower.includes("os control") ||
    lower.includes("os-level") ||
    lower.includes("root") ||
    lower.includes("kernel") ||
    lower.includes("custom linux") ||
    lower.includes("docker") ||
    lower.includes("self-host") ||
    lower.includes("full control");

  const dataOnCampus =
    lower.includes("on campus") ||
    lower.includes("on-campus") ||
    lower.includes("stay on campus") ||
    lower.includes("campus only") ||
    lower.includes("in-house") ||
    lower.includes("local data") ||
    lower.includes("private") ||
    lower.includes("compliance") ||
    lower.includes("student records") ||
    lower.includes("sensitive");

  const shortTitle =
    text
      .trim()
      .replace(/\s+/g, " ")
      .split(/[.!?]/)[0]
      .slice(0, 56) || "Parsed Workload";

  return {
    name: shortTitle.length >= 2 ? shortTitle : "Parsed Workload",
    description: text.trim().slice(0, 350),
    users: Math.min(1000000, users),
    trafficCurve: generateCurve(text, peakRps),
    storageGB: Math.min(1000000, storageGB),
    dataOutGB: Math.min(1000000, dataOutGB),
    osControlNeeded,
    dataOnCampus,
    iaasSize: "auto",
  };
}

/**
 * Optional AI Bonus: Uses free Hugging Face Inference API (card-free) when HF_API_TOKEN is set.
 * Falls back cleanly and transparently to the deterministic heuristic parser if unset or unavailable.
 */
export async function parseWorkloadWithAI(promptText: string): Promise<ParseResult> {
  const token = process.env.HF_API_TOKEN?.trim();
  const model = process.env.HF_MODEL?.trim() || "mistralai/Mistral-7B-Instruct-v0.3";

  if (!token) {
    return {
      workload: parseWorkloadLocally(promptText),
      source: "local-heuristic",
      note: "Parsed locally because HF_API_TOKEN is not configured. Add a free card-free Hugging Face token in env vars to enable LLM parsing.",
    };
  }

  try {
    const systemPrompt = `Convert the user's cloud workload description into STRICT JSON only (no markdown, no explanation) matching:
{
  "name": "short title max 50 chars",
  "users": integer >= 1,
  "trafficCurve": [24 non-negative integers representing req/s for hours 00 to 23],
  "storageGB": non-negative integer,
  "dataOutGB": non-negative integer,
  "osControlNeeded": boolean,
  "dataOnCampus": boolean,
  "iaasSize": "auto"
}
Description: ${promptText}`;

    const response = await fetch(
      `https://api-inference.huggingface.co/models/${encodeURIComponent(model)}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputs: systemPrompt,
          parameters: {
            max_new_tokens: 450,
            temperature: 0.1,
            return_full_text: false,
          },
        }),
        signal: AbortSignal.timeout(12000),
      }
    );

    if (!response.ok) {
      throw new Error(`Hugging Face API returned HTTP ${response.status}`);
    }

    const data = await response.json();
    const rawText: string = Array.isArray(data)
      ? data[0]?.generated_text ?? ""
      : data?.generated_text ?? "";

    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Model output did not contain JSON");
    }

    const parsedJson = JSON.parse(jsonMatch[0]);
    const validated = workloadInputSchema.safeParse({
      ...parsedJson,
      description: promptText.trim().slice(0, 350),
      iaasSize: "auto",
    });

    if (!validated.success) {
      throw new Error("Model JSON failed schema validation");
    }

    return {
      workload: validated.data,
      source: "huggingface",
      model,
      note: `Parsed via Hugging Face (${model}). Review values before estimating.`,
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : "unknown error";
    return {
      workload: parseWorkloadLocally(promptText),
      source: "local-heuristic",
      note: `Hugging Face call fell back to local parser (${reason}).`,
    };
  }
}
