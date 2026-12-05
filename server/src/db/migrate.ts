import fs from 'node:fs/promises'
import fsSync from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client } from 'pg'
import { assertDatabaseConfigured, env } from '../config/env.js'
import { pool } from './pool.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

function resolveSchemaPath(): string {
  const localPath = path.join(__dirname, 'schema.sql')
  if (fsSync.existsSync(localPath)) {
    return localPath
  }
  return path.resolve(__dirname, '../../src/db/schema.sql')
}

export async function ensureDatabaseExists(): Promise<void> {
  assertDatabaseConfigured()
  try {
    await pool.query('SELECT 1')
  } catch (err: unknown) {
    const pgCode =
      typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: unknown }).code) : ''
    if (pgCode !== '3D000') {
      throw err
    }

    const targetUrl = new URL(env.DATABASE_URL)
    const dbName = targetUrl.pathname.replace(/^\//, '')
    if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
      throw new Error(`Refusing to create database with unsafe name "${dbName}".`)
    }

    targetUrl.pathname = '/postgres'
    const adminClient = new Client({ connectionString: targetUrl.toString() })
    try {
      await adminClient.connect()
      const existsRes = await adminClient.query(
        'SELECT 1 FROM pg_database WHERE datname = $1',
        [dbName]
      )
      if (existsRes.rowCount === 0) {
        await adminClient.query(`CREATE DATABASE "${dbName}"`)
        console.log(`Created PostgreSQL database "${dbName}".`)
      }
    } finally {
      await adminClient.end()
    }
  }
}

export async function runMigrations(): Promise<void> {
  await ensureDatabaseExists()
  const schemaPath = resolveSchemaPath()
  const sql = await fs.readFile(schemaPath, 'utf-8')
  await pool.query(sql)
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename

if (isDirectRun) {
  runMigrations()
    .then(async () => {
      console.log('Database schema migration completed successfully.')
      await pool.end()
    })
    .catch(async (err: unknown) => {
      console.error('Database migration failed:', err instanceof Error ? err.message : err)
      await pool.end()
      process.exit(1)
    })
}
