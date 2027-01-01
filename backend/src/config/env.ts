import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const emptyToUndefined = (value: unknown) => {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined;
  }
  return value;
};

const optionalUrlSchema = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .url('Must be a valid URL (e.g. https://example.com)')
    .optional()
);

const optionalStringSchema = z.preprocess(
  emptyToUndefined,
  z.string().min(1).optional()
);

const envSchema = z.object({
  PORT: z.preprocess(
    (val) => (val === undefined || String(val).trim() === '' ? '5000' : val),
    z
      .string()
      .regex(/^\d+$/, 'PORT must be a positive integer between 1 and 65535')
      .transform((val) => Number(val))
      .refine((port) => Number.isInteger(port) && port >= 1 && port <= 65535, {
        message: 'PORT must be a valid TCP port between 1 and 65535',
      })
  ),
  NODE_ENV: z.preprocess(
    (val) => (val === undefined || String(val).trim() === '' ? 'development' : val),
    z.enum(['development', 'test', 'production'])
  ),
  SUPABASE_URL: optionalUrlSchema,
  SUPABASE_ANON_KEY: optionalStringSchema,
  SUPABASE_SERVICE_ROLE_KEY: optionalStringSchema,
  FRONTEND_URL: optionalUrlSchema,
  ADMIN_URL: optionalUrlSchema,
  TALLYPRIME_URL: optionalUrlSchema,
  TALLY_COMPANY_NAME: optionalStringSchema,
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => {
      const field = issue.path.length > 0 ? issue.path.join('.') : 'ENV';
      return `- ${field}: ${issue.message}`;
    })
    .join('\n');

  console.error(`Invalid environment configuration:\n${details}`);
  process.exit(1);
}

export const env = {
  PORT: parsed.data.PORT,
  NODE_ENV: parsed.data.NODE_ENV,
  SUPABASE_URL: parsed.data.SUPABASE_URL,
  SUPABASE_ANON_KEY: parsed.data.SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: parsed.data.SUPABASE_SERVICE_ROLE_KEY,
  FRONTEND_URL: parsed.data.FRONTEND_URL,
  ADMIN_URL: parsed.data.ADMIN_URL,
  TALLYPRIME_URL: parsed.data.TALLYPRIME_URL,
  TALLY_COMPANY_NAME: parsed.data.TALLY_COMPANY_NAME ?? 'Diya Boutique Vellore',
} as const;

export type EnvConfig = typeof env;
