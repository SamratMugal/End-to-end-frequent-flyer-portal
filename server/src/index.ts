import { createApp } from './app.js'
import { assertServerConfig, env } from './config/env.js'
import { runMigrations } from './db/migrate.js'
import { seedDatabase } from './db/seed.js'

async function startServer(): Promise<void> {
  assertServerConfig()
  await runMigrations()
  await seedDatabase()

  const app = createApp()
  app.listen(env.PORT, () => {
    console.log(`Frequent Flyer Portal API listening on http://localhost:${env.PORT}`)
  })
}

startServer().catch((err: unknown) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : err)
  process.exit(1)
})
