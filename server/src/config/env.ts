import crypto from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Load .env from project root (parent of server/)
dotenv.config({ path: path.resolve(__dirname, '../../../.env') })

const nodeEnv = process.env.NODE_ENV || 'development'

function resolveJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim()
  if (configured && configured.length >= 16) {
    return configured
  }
  if (nodeEnv === 'production') {
    throw new Error('JWT_SECRET environment variable must be set (minimum 16 characters) in production.')
  }
  // Ephemeral runtime secret for local dev/test when JWT_SECRET is omitted in .env
  return crypto.randomBytes(32).toString('hex')
}

export const env = {
  NODE_ENV: nodeEnv,
  PORT: Number(process.env.PORT || 4000),
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
  DATABASE_URL: process.env.DATABASE_URL || '',
  JWT_SECRET: resolveJwtSecret(),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '8h',
}

export function assertDatabaseConfigured(): void {
  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured. Check your .env file.')
  }
}
