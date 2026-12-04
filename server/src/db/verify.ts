import { Client } from 'pg'
import { assertDatabaseConfigured, env } from '../config/env.js'
import { pool } from './pool.js'

async function verifyConnection(): Promise<void> {
  assertDatabaseConfigured()
  try {
    const res = await pool.query<{
      db_name: string
      pg_version: string
      server_time: string
    }>(
      `SELECT
        current_database() AS db_name,
        split_part(version(), ' on ', 1) AS pg_version,
        NOW()::text AS server_time`
    )
    const row = res.rows[0]
    console.log(
      `PostgreSQL connection verified: database="${row.db_name}", version="${row.pg_version}", time="${row.server_time}"`
    )
    const counts = await pool.query<{ tbl: string; cnt: string }>(
      `SELECT 'staff' AS tbl, COUNT(*)::text AS cnt FROM staff
       UNION ALL SELECT 'members', COUNT(*)::text FROM members
       UNION ALL SELECT 'rewards', COUNT(*)::text FROM rewards
       UNION ALL SELECT 'flights', COUNT(*)::text FROM flights
       UNION ALL SELECT 'miles_transactions', COUNT(*)::text FROM miles_transactions`
    ).catch(() => null)
    if (counts) {
      console.log('Table row counts:', counts.rows.map((c) => `${c.tbl}=${c.cnt}`).join(', '))
    }
  } catch (err: unknown) {
    const pgCode =
      typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: unknown }).code) : ''
    if (pgCode === '3D000') {
      const targetUrl = new URL(env.DATABASE_URL)
      const targetDb = targetUrl.pathname.replace(/^\//, '')
      targetUrl.pathname = '/postgres'
      const adminClient = new Client({ connectionString: targetUrl.toString() })
      try {
        await adminClient.connect()
        const dbs = await adminClient.query<{ datname: string }>(
          'SELECT datname FROM pg_database WHERE datistemplate = false ORDER BY datname'
        )
        console.error(
          `Target database "${targetDb}" was not found. Available databases on server: ${dbs.rows.map((r) => r.datname).join(', ')}`
        )
      } finally {
        await adminClient.end()
      }
    }
    throw err
  } finally {
    await pool.end()
  }
}

verifyConnection().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : 'Unknown connection error'
  console.error('PostgreSQL connection verification failed:', message)
  process.exit(1)
})
