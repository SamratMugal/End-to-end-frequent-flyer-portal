import { Router } from 'express'
import { z } from 'zod'
import { query, withTransaction } from '../db/pool.js'
import { requireAuth } from '../middleware/auth.js'
import { AppError } from '../middleware/errorHandler.js'
import { generateCode } from '../utils/codes.js'

const router = Router()
router.use(requireAuth)

const redeemSchema = z.object({
  memberId: z.string().uuid('Valid member ID is required'),
  rewardId: z.string().uuid('Valid reward ID is required'),
  notes: z.string().trim().max(300).optional(),
})

const updateRedemptionStatusSchema = z.object({
  status: z.enum(['Pending', 'Approved', 'Completed', 'Cancelled']),
  notes: z.string().trim().max(300).optional(),
})

router.get('/rewards', async (_req, res) => {
  const result = await query<{
    id: string
    code: string
    title: string
    category: string
    description: string
    miles_cost: number
    is_active: boolean
  }>(
    `SELECT id, code, title, category, description, miles_cost, is_active
     FROM rewards
     WHERE is_active = TRUE
     ORDER BY miles_cost DESC`
  )

  res.json({
    rewards: result.rows.map((r) => ({
      id: r.id,
      code: r.code,
      title: r.title,
      category: r.category,
      description: r.description,
      milesCost: r.miles_cost,
      isActive: r.is_active,
    })),
  })
})

router.get('/redemptions', async (req, res) => {
  const memberId = typeof req.query.memberId === 'string' ? req.query.memberId.trim() : ''
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : ''

  const conditions: string[] = []
  const params: unknown[] = []

  if (memberId) {
    params.push(z.string().uuid().parse(memberId))
    conditions.push(`rr.member_id = $${params.length}`)
  }
  if (status && status !== 'All') {
    params.push(status)
    conditions.push(`rr.status = $${params.length}`)
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

  const result = await query<{
    id: string
    request_code: string
    member_id: string
    ff_number: string
    member_name: string
    reward_id: string
    reward_title: string
    category: string
    miles_deducted: number
    status: string
    notes: string | null
    redeemed_at: string
    updated_at: string
  }>(
    `SELECT rr.id, rr.request_code, rr.member_id, m.ff_number,
            (m.first_name || ' ' || m.last_name) AS member_name,
            rr.reward_id, rr.reward_title, rr.category, rr.miles_deducted,
            rr.status, rr.notes, rr.redeemed_at::text, rr.updated_at::text
     FROM redemption_requests rr
     JOIN members m ON m.id = rr.member_id
     ${whereClause}
     ORDER BY rr.redeemed_at DESC`,
    params
  )

  res.json({
    redemptions: result.rows.map((r) => ({
      id: r.id,
      requestCode: r.request_code,
      memberId: r.member_id,
      ffNumber: r.ff_number,
      memberName: r.member_name,
      rewardId: r.reward_id,
      rewardTitle: r.reward_title,
      category: r.category,
      milesDeducted: r.miles_deducted,
      status: r.status,
      notes: r.notes,
      date: String(r.redeemed_at).slice(0, 10),
      redeemedAt: r.redeemed_at,
      updatedAt: r.updated_at,
    })),
  })
})

router.post('/redemptions', async (req, res) => {
  const payload = redeemSchema.parse(req.body)

  const outcome = await withTransaction(async (client) => {
    const memberRes = await client.query<{
      id: string
      ff_number: string
      available_miles: number
      total_redeemed_miles: number
      status: string
    }>(
      `SELECT id, ff_number, available_miles, total_redeemed_miles, status
       FROM members WHERE id = $1 FOR UPDATE`,
      [payload.memberId]
    )

    if (memberRes.rowCount === 0) {
      throw new AppError(404, 'Member not found.', 'NOT_FOUND')
    }
    const member = memberRes.rows[0]

    if (member.status === 'Suspended') {
      throw new AppError(400, 'Redemptions are blocked for suspended member accounts.', 'ACCOUNT_SUSPENDED')
    }

    const rewardRes = await client.query<{
      id: string
      title: string
      category: string
      miles_cost: number
      is_active: boolean
    }>(
      `SELECT id, title, category, miles_cost, is_active FROM rewards WHERE id = $1`,
      [payload.rewardId]
    )

    if (rewardRes.rowCount === 0 || !rewardRes.rows[0].is_active) {
      throw new AppError(404, 'Selected reward option is unavailable.', 'REWARD_UNAVAILABLE')
    }
    const reward = rewardRes.rows[0]

    if (member.available_miles < reward.miles_cost) {
      throw new AppError(
        400,
        `Insufficient miles balance. Required: ${reward.miles_cost.toLocaleString()}, Available: ${member.available_miles.toLocaleString()}`,
        'INSUFFICIENT_MILES'
      )
    }

    const newAvailable = member.available_miles - reward.miles_cost
    const newRedeemed = member.total_redeemed_miles + reward.miles_cost

    await client.query(
      `UPDATE members
       SET available_miles = $2,
           total_redeemed_miles = $3,
           updated_at = NOW()
       WHERE id = $1`,
      [member.id, newAvailable, newRedeemed]
    )

    const requestCode = generateCode('RED')
    const redRes = await client.query<{
      id: string
      request_code: string
      status: string
      redeemed_at: string
    }>(
      `INSERT INTO redemption_requests (
        request_code, member_id, reward_id, reward_title, category, miles_deducted, status, notes, processed_by
      ) VALUES ($1,$2,$3,$4,$5,$6,'Approved',$7,$8)
      RETURNING id, request_code, status, redeemed_at::text`,
      [
        requestCode,
        member.id,
        reward.id,
        reward.title,
        reward.category,
        reward.miles_cost,
        payload.notes ?? null,
        req.staff?.id ?? null,
      ]
    )

    const txnRes = await client.query<{ transaction_code: string }>(
      `INSERT INTO miles_transactions (
        transaction_code, member_id, transaction_type, miles_delta, balance_after,
        reference_id, description, processed_by
      ) VALUES ($1,$2,'REDEEM',$3,$4,$5,$6,$7)
      RETURNING transaction_code`,
      [
        generateCode('TXN'),
        member.id,
        -reward.miles_cost,
        newAvailable,
        redRes.rows[0].id,
        `Redeemed ${reward.title} (${requestCode})`,
        req.staff?.id ?? null,
      ]
    )

    return {
      redemption: {
        id: redRes.rows[0].id,
        requestCode: redRes.rows[0].request_code,
        memberId: member.id,
        rewardId: reward.id,
        rewardTitle: reward.title,
        category: reward.category,
        milesDeducted: reward.miles_cost,
        status: redRes.rows[0].status,
        date: String(redRes.rows[0].redeemed_at).slice(0, 10),
      },
      availableMiles: newAvailable,
      totalRedeemedMiles: newRedeemed,
      transactionCode: txnRes.rows[0].transaction_code,
    }
  })

  res.status(201).json(outcome)
})

router.patch('/redemptions/:id/status', async (req, res) => {
  const redemptionId = z.string().uuid().parse(req.params.id)
  const { status, notes } = updateRedemptionStatusSchema.parse(req.body)

  const updated = await withTransaction(async (client) => {
    const redRes = await client.query<{
      id: string
      request_code: string
      member_id: string
      reward_title: string
      miles_deducted: number
      status: string
    }>(
      `SELECT id, request_code, member_id, reward_title, miles_deducted, status
       FROM redemption_requests WHERE id = $1 FOR UPDATE`,
      [redemptionId]
    )

    if (redRes.rowCount === 0) {
      throw new AppError(404, 'Redemption request not found.', 'NOT_FOUND')
    }
    const existing = redRes.rows[0]

    if (existing.status === 'Cancelled' && status !== 'Cancelled') {
      throw new AppError(400, 'Cancelled redemptions cannot be reopened.', 'INVALID_STATUS_TRANSITION')
    }
    if (existing.status === 'Completed' && status === 'Cancelled') {
      throw new AppError(400, 'Completed redemptions cannot be cancelled.', 'INVALID_STATUS_TRANSITION')
    }

    // Refund miles atomically when cancelling an Approved or Pending redemption
    if (status === 'Cancelled' && existing.status !== 'Cancelled') {
      const mRes = await client.query<{ available_miles: number; total_redeemed_miles: number }>(
        'SELECT available_miles, total_redeemed_miles FROM members WHERE id = $1 FOR UPDATE',
        [existing.member_id]
      )
      if (mRes.rowCount && mRes.rowCount > 0) {
        const newAvailable = mRes.rows[0].available_miles + existing.miles_deducted
        const newRedeemed = Math.max(0, mRes.rows[0].total_redeemed_miles - existing.miles_deducted)
        await client.query(
          'UPDATE members SET available_miles = $2, total_redeemed_miles = $3, updated_at = NOW() WHERE id = $1',
          [existing.member_id, newAvailable, newRedeemed]
        )
        await client.query(
          `INSERT INTO miles_transactions (
            transaction_code, member_id, transaction_type, miles_delta, balance_after,
            reference_id, description, processed_by
          ) VALUES ($1,$2,'ADJUSTMENT',$3,$4,$5,$6,$7)`,
          [
            generateCode('TXN'),
            existing.member_id,
            existing.miles_deducted,
            newAvailable,
            existing.id,
            `Refund for cancelled redemption ${existing.request_code} (${existing.reward_title})`,
            req.staff?.id ?? null,
          ]
        )
      }
    }

    const updRes = await client.query<{ id: string; status: string; updated_at: string }>(
      `UPDATE redemption_requests
       SET status = $2,
           notes = COALESCE($3, notes),
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, status, updated_at::text`,
      [redemptionId, status, notes ?? null]
    )

    return updRes.rows[0]
  })

  res.json({ redemption: updated })
})

export default router
