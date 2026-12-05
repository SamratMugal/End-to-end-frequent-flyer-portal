import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { query } from './db/pool.js'
import { errorHandler } from './middleware/errorHandler.js'
import authRoutes from './routes/auth.js'
import claimRoutes from './routes/claims.js'
import memberRoutes from './routes/members.js'
import reportRoutes from './routes/reports.js'
import rewardRoutes from './routes/rewards.js'
import settingRoutes from './routes/settings.js'
import staffRoutes from './routes/staff.js'
import transactionRoutes from './routes/transactions.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const clientDistDir = path.resolve(__dirname, '../../dist')

export function createApp() {
  const app = express()

  app.use(helmet())
  const allowedOrigins = env.CORS_ORIGIN.split(',').map((s) => s.trim())
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true)
          return
        }
        if (allowedOrigins.includes(origin)) {
          callback(null, true)
          return
        }
        if (env.IS_VERCEL && !env.IS_CORS_EXPLICIT) {
          callback(null, true)
          return
        }
        callback(new Error('Origin not allowed by CORS policy'))
      },
      credentials: true,
    })
  )
  app.use(express.json({ limit: '100kb' }))

  app.get('/api/health', async (_req, res) => {
    await query('SELECT 1')
    res.json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    })
  })

  app.use('/api/auth', authRoutes)
  app.use('/api/staff', staffRoutes)
  app.use('/api/members', memberRoutes)
  app.use('/api/claims', claimRoutes)
  app.use('/api', rewardRoutes)
  app.use('/api/transactions', transactionRoutes)
  app.use('/api/reports', reportRoutes)
  app.use('/api/settings', settingRoutes)

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found', code: 'NOT_FOUND' })
  })

  if (fs.existsSync(path.join(clientDistDir, 'index.html'))) {
    app.use(express.static(clientDistDir))
    app.get('{*splat}', (_req, res) => {
      res.sendFile(path.join(clientDistDir, 'index.html'))
    })
  } else {
    app.use((_req, res) => {
      res.status(404).json({ error: 'Endpoint not found', code: 'NOT_FOUND' })
    })
  }

  app.use(errorHandler)

  return app
}
