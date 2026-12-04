import { Router } from 'express'
import { z } from 'zod'
import { query } from '../db/pool.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth)

router.get('/', async (req, res) => {
  const memberId = typeof req.query.memberId === 'string' ? req.query.memberId.trim() : ''
  const type = typeof req.query.type === 'string' ? req.query.type.trim() : ''
  const limit = Math.min(200, Math.max(1, Number(req.query.limit || 100)))

  const conditions: string[] = []
  const params: unknown[] = []

  if (memberId) {
    params.push(z.string().uuid().parse(memberId))
    conditions.push(`t.member_id = $${params.length}`)
  }
  if (type && type !== 'All') {
    params.push(type)
    conditions.push(`t.transaction_type = $${params.length}`)
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
  params.push(limit)

  const result = await query<{
    id: string
    transaction_code: string
    member_id: string
    ff_number: string
    member_name: string
    transaction_type: string
    miles_delta: number
    balance_after: number
    reference_id: string | null
    description: string
    processed_by_name: string | null
    transaction_date: string
  }>(
    `SELECT t.id, t.transaction_code, t.member_id, m.ff_number,
            (m.first_name || ' ' || m.last_name) AS member_name,
            t.transaction_type, t.miles_delta, t.balance_after,
            t.reference_id, t.description, s.full_name AS processed_by_name,
            t.transaction_date::text
     FROM miles_transactions t
     JOIN members m ON m.id = t.member_id
     LEFT JOIN staff s ON s.id = t.processed_by
     ${whereClause}
     ORDER BY t.transaction_date DESC
     LIMIT $${params.length}`,
    params
  )

  res.json({
    transactions: result.rows.map((r) => ({
      id: r.id,
      transactionCode: r.transaction_code,
      memberId: r.member_id,
      ffNumber: r.ff_number,
      memberName: r.member_name,
      type: r.transaction_type,
      milesDelta: r.miles_delta,
      balanceAfter: r.balance_after,
      referenceId: r.reference_id,
      description: r.description,
      processedBy: r.processed_by_name,
      date: r.transaction_date,
    })),
  })
})

export default router
