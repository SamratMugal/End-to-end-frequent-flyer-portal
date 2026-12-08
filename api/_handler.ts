import type { IncomingMessage, ServerResponse } from 'node:http'
import { createApp } from '../server/src/app.js'
import { assertServerConfig } from '../server/src/config/env.js'
import { runMigrations } from '../server/src/db/migrate.js'
import { seedDatabase } from '../server/src/db/seed.js'

const app = createApp()
let initPromise: Promise<void> | null = null

function normalizeVercelUrl(req: IncomingMessage): void {
  const rawUrl = req.url || '/api'
  const parsed = new URL(rawUrl, 'http://localhost')
  const pathParam = parsed.searchParams.get('__vercel_path')
  if (pathParam !== null) {
    parsed.searchParams.delete('__vercel_path')
    const qs = parsed.searchParams.toString()
    const cleanSubpath = pathParam.replace(/^\/+/, '')
    req.url = `/api${cleanSubpath ? `/${cleanSubpath}` : ''}${qs ? `?${qs}` : ''}`
  }
}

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
  normalizeVercelUrl(req)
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
