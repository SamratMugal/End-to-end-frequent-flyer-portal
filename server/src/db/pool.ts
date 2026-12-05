import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from 'pg'
import { assertDatabaseConfigured, env } from '../config/env.js'

let poolInstance: Pool | null = null

function createPool(): Pool {
  assertDatabaseConfigured()
  const isLocalDb =
    env.DATABASE_URL.includes('localhost') ||
    env.DATABASE_URL.includes('127.0.0.1')

  const created = new Pool({
    connectionString: env.DATABASE_URL,
    max: env.IS_VERCEL ? 3 : 15,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
    ssl: isLocalDb ? undefined : { rejectUnauthorized: false },
  })

  created.on('error', (err) => {
    console.error('[DB Pool Error]', err.message)
  })

  return created
}

export function getPool(): Pool {
  if (!poolInstance) {
    poolInstance = createPool()
  }
  return poolInstance
}

export const pool = new Proxy({} as Pool, {
  get(_target, prop) {
    const instance = getPool()
    const value = Reflect.get(instance, prop, instance)
    return typeof value === 'function' ? value.bind(instance) : value
  },
})

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params)
}

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}
