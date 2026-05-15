import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  DATABASE_URL: z.string().url(),
  NEXTAUTH_SECRET: z.string().min(32, 'NEXTAUTH_SECRET must be ≥32 chars'),
  NEXTAUTH_URL: z.string().url(),

  EMAIL_SERVER_HOST: z.string().optional(),
  EMAIL_SERVER_PORT: z.coerce.number().int().optional(),
  EMAIL_SERVER_USER: z.string().optional(),
  EMAIL_SERVER_PASSWORD: z.string().optional(),
  EMAIL_FROM: z.string().email().default('no-reply@dongy.local'),

  TRACE_SIGNING_KEY: z.string().min(1),
  TRACE_SIGNING_KEY_ID: z.string().min(1).default('k1'),
  TRACE_VERIFYING_KEYS: z.string().min(2),

  S3_ENDPOINT: z.string().url(),
  S3_REGION: z.string().default('ap-southeast-1'),
  S3_BUCKET: z.string().min(1),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  S3_FORCE_PATH_STYLE: z
    .string()
    .transform((v) => v === 'true')
    .default('true'),

  APP_BASE_URL: z.string().url(),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error']).default('info'),

  RATE_LIMIT_PUBLIC: z.coerce.number().int().positive().default(120),
  RATE_LIMIT_AUTH: z.coerce.number().int().positive().default(600),
});

export type Env = z.infer<typeof EnvSchema>;

let cached: Env | undefined;

export function env(): Env {
  if (!cached) {
    const parsed = EnvSchema.safeParse(process.env);
    if (!parsed.success) {
      const issues = parsed.error.issues
        .map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`)
        .join('\n');
      throw new Error(`Invalid environment configuration:\n${issues}`);
    }
    cached = parsed.data;
  }
  return cached;
}

export function verifyingKeys(): Record<string, string> {
  const raw = env().TRACE_VERIFYING_KEYS;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('TRACE_VERIFYING_KEYS must be a JSON object');
    }
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v !== 'string') {
        throw new Error(`TRACE_VERIFYING_KEYS[${k}] must be a base64 string`);
      }
      out[k] = v;
    }
    return out;
  } catch (err) {
    throw new Error(
      `TRACE_VERIFYING_KEYS is not valid JSON: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}
