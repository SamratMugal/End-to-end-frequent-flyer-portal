import { Router } from 'express'
import { z } from 'zod'
import { query } from '../db/pool.js'
import { requireAuth, requireRole } from '../middleware/auth.js'

const router = Router()

const domainSchema = z.object({
  domain: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9.-]+\.[a-z]{2,}$/, 'Enter a valid domain hostname (e.g. loyalty.airline.com)'),
})

router.get('/domain', requireAuth, async (_req, res) => {
  const result = await query<{ setting_value: { domain: string; sslStatus: string }; updated_at: string }>(
    `SELECT setting_value, updated_at::text
     FROM portal_settings
     WHERE setting_key = 'custom_domain'`
  )

  if (result.rowCount === 0) {
    res.json({
      domain: 'loyalty.skyline-airways.com',
      sslStatus: 'TLS 1.3 Active',
      updatedAt: null,
    })
    return
  }

  res.json({
    ...result.rows[0].setting_value,
    updatedAt: result.rows[0].updated_at,
  })
})

router.put('/domain', requireAuth, requireRole('admin'), async (req, res) => {
  const { domain } = domainSchema.parse(req.body)
  const value = { domain, sslStatus: 'TLS 1.3 Active' }

  const result = await query<{ setting_value: typeof value; updated_at: string }>(
    `INSERT INTO portal_settings (setting_key, setting_value, updated_by, updated_at)
     VALUES ('custom_domain', $1::jsonb, $2, NOW())
     ON CONFLICT (setting_key) DO UPDATE SET
       setting_value = EXCLUDED.setting_value,
       updated_by = EXCLUDED.updated_by,
       updated_at = NOW()
     RETURNING setting_value, updated_at::text`,
    [JSON.stringify(value), req.staff?.id ?? null]
  )

  res.json({
    ...result.rows[0].setting_value,
    updatedAt: result.rows[0].updated_at,
    message: `Custom domain updated to ${domain}`,
  })
})

export default router
