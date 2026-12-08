import crypto from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Load .env from project root (parent of server/) when present locally
dotenv.config({ path: path.resolve(__dirname, '../../../.env') })

const nodeEnv = process.env.NODE_ENV || 'development'

function normalizeDatabaseUrl(raw: string): string {
  const cleaned = raw.trim().replace(/^DATABASE_URL\s*=\s*/i, '').trim()
  // Extract postgres:// or postgresql:// URI even if pasted inside a "psql '...'" snippet or quotes
  const uriMatch = cleaned.match(/postgres(?:ql)?:\/\/[^\s'"]+/i)
  if (uriMatch) {
    return uriMatch[0]
  }
  return cleaned.replace(/^['"]|['"]$/g, '').trim()
}

function resolveJwtSecret(): { secret: string; missingInProd: boolean } {
  const configured = process.env.JWT_SECRET?.trim()
  if (configured && configured.length >= 16) {
    return { secret: configured, missingInProd: false }
  }
  if (nodeEnv === 'production') {
    return { secret: '', missingInProd: true }
  }
  return { secret: crypto.randomBytes(32).toString('hex'), missingInProd: false }
}

const jwtInfo = resolveJwtSecret()

export const env = {
  NODE_ENV: nodeEnv,
  PORT: Number(process.env.PORT || 4000),
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
  IS_CORS_EXPLICIT: Boolean(process.env.CORS_ORIGIN?.trim()),
  IS_VERCEL: Boolean(process.env.VERCEL),
  DATABASE_URL: normalizeDatabaseUrl(process.env.DATABASE_URL || ''),
  JWT_SECRET: jwtInfo.secret,
  JWT_MISSING_IN_PROD: jwtInfo.missingInProd,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '8h',
}

export function assertDatabaseConfigured(): void {
  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL environment variable is not configured.')
  }
  if (!/^postgres(?:ql)?:\/\//i.test(env.DATABASE_URL)) {
    throw new Error(
      'Invalid DATABASE_URL format. Expected a postgresql:// connection URI.'
    )
  }
}

export function assertServerConfig(): void {
  assertDatabaseConfigured()
  if (env.JWT_MISSING_IN_PROD || !env.JWT_SECRET) {
    throw new Error(
      'JWT_SECRET environment variable must be set (minimum 16 characters) in production.'
    )
  }
}
