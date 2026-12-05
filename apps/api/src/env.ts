import { z } from "zod";

const envSchema = z.object({
  PORT: z.string().optional(),
  CLIENT_URL: z.string(),
  DATABASE_URL: z.string().describe("DB URL"),
  REDIS_HOST: z.string().describe("Redis host").default("localhost"),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .optional()
    .default("development"),
  GOOGLE_CLIENT_ID: z.string(),
  GOOGLE_CALLBACK_URL: z.string(),
  GOOGLE_CLIENT_SECRET: z.string(),
  ENCRYPTION_SECRET: z.string(),
  OPENAI_API_KEY: z.string(),
  RESEND_API_KEY: z.string(),
  API_BASE_URL: z.string(),
  CLOUDINARY_CLOUD_NAME: z.string(),
  CLOUDINARY_API_KEY: z.string(),
  CLOUDINARY_API_SECRET: z.string(),
  QDRANT_URL: z.string(),
  COMPOSIO_WEBHOOK_SECRET: z.string().optional(),
  COMPOSIO_WEBHOOK_SUBSCRIPTION_ID: z.string().optional(),
  JWT_ACCESS_TOKEN_SERECT: z.string(),
  JWT_REFRESH_TOKEN_SERECT: z.string(),
  JWT_ACCESS_TOKEN_EXPIRY: z.string(),
  JWT_REFRESH_TOKEN_EXPIRY: z.string(),
  MCP_SERVER_URL: z.string().default("http://localhost:9000/mcp"),
  RAZORPAY_KEY_ID: z.string(),
  RAZORPAY_KEY_SECRET: z.string(),
  RAZORPAY_WEBHOOK_SECRET: z.string(),
  INNGEST_BASE_URL: z.string().optional(),
  INNGEST_SERVE_ORIGIN: z.string().default("http://api:8000"),
  INNGEST_SIGNING_KEY: z.string().optional(),
  INNGEST_EVENT_KEY: z.string().optional(),
});

function createEnv(env: NodeJS.ProcessEnv) {
  const safeParseResult = envSchema.safeParse(env);
  if (!safeParseResult.success) throw new Error(safeParseResult.error.message);
  return safeParseResult.data;
}

export const env = createEnv(process.env);
