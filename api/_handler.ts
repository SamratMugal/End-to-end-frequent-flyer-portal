import type { IncomingMessage, ServerResponse } from 'node:http'
import { createApp } from '../server/src/app.js'
import { assertServerConfig } from '../server/src/config/env.js'
import { runMigrations } from '../server/src/db/migrate.js'
import { seedDatabase } from '../server/src/db/seed.js'

const app = createApp()
let initPromise: Promise<void> | null = null

async function ensureInitialized(): Promise<void> {
  assertServerConfig()
  if (!initPromise) {
    initPromise = (async () => {
      await runMigrations()
      await seedDatabase()
    })().catch((err: unknown) => {
      initPromise = null
      throw err
    })
  }
  await initPromise
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    await ensureInitialized()
    await new Promise<void>((resolve, reject) => {
      res.once('finish', resolve)
      res.once('close', resolve)
      res.once('error', reject)
      app(req, res)
    })
  } catch (err: unknown) {
    if (!res.headersSent) {
      const message = err instanceof Error ? err.message : 'Server initialization failed.'
      res.statusCode = 500
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: message, code: 'SERVER_INIT_ERROR' }))
    }
  }
}
