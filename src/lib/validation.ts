import { z } from "zod";

export const workloadInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Scenario name must be at least 2 characters.")
    .max(100, "Scenario name must be 100 characters or fewer."),
  description: z.string().trim().max(400).optional().default(""),
  users: z.coerce
    .number({ invalid_type_error: "Users must be a number." })
    .int("Users must be a whole number.")
    .min(1, "Users must be at least 1.")
    .max(1000000, "Users cannot exceed 1,000,000."),
  trafficCurve: z
    .array(
      z.coerce
        .number({ invalid_type_error: "Each hourly traffic value must be a number." })
        .finite("Traffic values must be finite numbers.")
        .min(0, "Traffic req/s cannot be negative.")
        .max(100000, "Hourly traffic cannot exceed 100,000 req/s.")
    )
    .length(24, "Traffic curve must contain exactly 24 hourly values (00:00–23:00)."),
  storageGB: z.coerce
    .number({ invalid_type_error: "Storage must be a number." })
    .finite()
    .min(0, "Storage cannot be negative.")
    .max(1000000, "Storage cannot exceed 1,000,000 GB."),
  dataOutGB: z.coerce
    .number({ invalid_type_error: "Data transfer out must be a number." })
    .finite()
    .min(0, "Data transfer out cannot be negative.")
    .max(1000000, "Data transfer out cannot exceed 1,000,000 GB."),
  osControlNeeded: z.coerce.boolean().default(false),
  dataOnCampus: z.coerce.boolean().default(false),
  iaasSize: z.enum(["auto", "small", "medium", "large"]).default("auto"),
});

export type ValidatedWorkloadInput = z.infer<typeof workloadInputSchema>;
