import { Router } from 'express'
import { z } from 'zod'
import { query, withTransaction } from '../db/pool.js'
import { requireAuth } from '../middleware/auth.js'
import { AppError } from '../middleware/errorHandler.js'
import { generateCode } from '../utils/codes.js'
import { calculateTierStatus } from '../utils/tier.js'

const router = Router()
router.use(requireAuth)

const createClaimSchema = z.object({
  memberId: z.string().uuid('Valid member ID is required'),
  flightNumber: z.string().trim().toUpperCase().min(2).max(20),
  origin: z.string().trim().toUpperCase().regex(/^[A-Z]{3,4}$/, 'Valid origin IATA code is required'),
  destination: z.string().trim().toUpperCase().regex(/^[A-Z]{3,4}$/, 'Valid destination IATA code is required'),
  flightDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Flight date must be YYYY-MM-DD'),
  cabinClass: z.enum(['Economy', 'Premium Economy', 'Business', 'First']).default('Economy'),
  milesRequested: z.coerce.number().int().min(1).max(200000),
  notes: z.string().trim().max(400).optional(),
})

const reviewClaimSchema = z.object({
  decision: z.enum(['Approved', 'Rejected']),
  notes: z.string().trim().max(400).optional(),
})

router.get('/', async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : ''
  const memberId = typeof req.query.memberId === 'string' ? req.query.memberId.trim() : ''

  const conditions: string[] = []
  const params: unknown[] = []

  if (status && status !== 'All') {
    params.push(status)
    conditions.push(`c.status = $${params.length}`)
  }
  if (memberId) {
    params.push(z.string().uuid().parse(memberId))
    conditions.push(`c.member_id = $${params.length}`)
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

  const result = await query<{
    id: string
    claim_code: string
    member_id: string
    ff_number: string
    member_name: string
    flight_number: string
    origin: string
    destination: string
    flight_date: string
    cabin_class: string
    miles_requested: number
    status: string
    notes: string | null
    created_at: string
    reviewed_at: string | null
  }>(
    `SELECT c.id, c.claim_code, c.member_id, m.ff_number,
            (m.first_name || ' ' || m.last_name) AS member_name,
            c.flight_number, c.origin, c.destination, c.flight_date::text,
            c.cabin_class, c.miles_requested, c.status, c.notes,
            c.created_at::text, c.reviewed_at::text
     FROM miles_claims c
     JOIN members m ON m.id = c.member_id
     ${whereClause}
     ORDER BY CASE WHEN c.status = 'Pending' THEN 0 ELSE 1 END, c.created_at DESC`,
    params
  )

  res.json({
    claims: result.rows.map((r) => ({
      id: r.id,
      claimCode: r.claim_code,
      memberId: r.member_id,
      ffNumber: r.ff_number,
      memberName: r.member_name,
      flightNumber: r.flight_number,
      origin: r.origin,
      destination: r.destination,
      flightDate: String(r.flight_date).slice(0, 10),
      cabinClass: r.cabin_class,
      milesRequested: r.miles_requested,
      status: r.status,
      notes: r.notes,
      createdAt: r.created_at,
      reviewedAt: r.reviewed_at,
    })),
  })
})

router.post('/', async (req, res) => {
  const payload = createClaimSchema.parse(req.body)

  if (payload.origin === payload.destination) {
    throw new AppError(400, 'Origin and destination airports cannot be the same.', 'INVALID_ROUTE')
  }

  const created = await withTransaction(async (client) => {
    const memberRes = await client.query<{ id: string; status: string }>(
      'SELECT id, status FROM members WHERE id = $1',
      [payload.memberId]
    )
    if (memberRes.rowCount === 0) {
      throw new AppError(404, 'Member not found.', 'NOT_FOUND')
    }
    if (memberRes.rows[0].status === 'Suspended') {
      throw new AppError(400, 'Suspended accounts cannot submit mileage claims.', 'ACCOUNT_SUSPENDED')
    }

    // Check if flight was already credited
    const flightDup = await client.query(
      'SELECT 1 FROM flights WHERE member_id = $1 AND flight_number = $2 AND flight_date = $3',
      [payload.memberId, payload.flightNumber, payload.flightDate]
    )
    if (flightDup.rowCount && flightDup.rowCount > 0) {
      throw new AppError(
        409,
        `Duplicate claim blocked: Flight ${payload.flightNumber} on ${payload.flightDate} is already credited.`,
        'DUPLICATE_FLIGHT_CLAIM'
      )
    }

    // Check if an active Pending or Approved claim already exists
    const claimDup = await client.query(
      `SELECT 1 FROM miles_claims
       WHERE member_id = $1 AND flight_number = $2 AND flight_date = $3 AND status IN ('Pending', 'Approved')`,
      [payload.memberId, payload.flightNumber, payload.flightDate]
    )
    if (claimDup.rowCount && claimDup.rowCount > 0) {
      throw new AppError(
        409,
        `Duplicate claim blocked: A claim for flight ${payload.flightNumber} on ${payload.flightDate} already exists.`,
        'DUPLICATE_CLAIM'
      )
    }

    const claimRes = await client.query<{
      id: string
      claim_code: string
      status: string
      created_at: string
    }>(
      `INSERT INTO miles_claims (
        claim_code, member_id, flight_number, origin, destination, flight_date,
        cabin_class, miles_requested, status, notes, submitted_by
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'Pending',$9,$10)
      RETURNING id, claim_code, status, created_at::text`,
      [
        generateCode('CLM'),
        payload.memberId,
        payload.flightNumber,
        payload.origin,
        payload.destination,
        payload.flightDate,
        payload.cabinClass,
        payload.milesRequested,
        payload.notes ?? null,
        req.staff?.id ?? null,
      ]
    )

    return claimRes.rows[0]
  })

  res.status(201).json({
    claim: {
      id: created.id,
      claimCode: created.claim_code,
      status: created.status,
      createdAt: created.created_at,
    },
  })
})

router.patch('/:id/review', async (req, res) => {
  const claimId = z.string().uuid().parse(req.params.id)
  const { decision, notes } = reviewClaimSchema.parse(req.body)

  const outcome = await withTransaction(async (client) => {
    const claimRes = await client.query<{
      id: string
      claim_code: string
      member_id: string
      flight_number: string
      origin: string
      destination: string
      flight_date: string
      cabin_class: string
      miles_requested: number
      status: string
    }>(
      `SELECT id, claim_code, member_id, flight_number, origin, destination,
              flight_date::text, cabin_class, miles_requested, status
       FROM miles_claims WHERE id = $1 FOR UPDATE`,
      [claimId]
    )

    if (claimRes.rowCount === 0) {
      throw new AppError(404, 'Mileage claim not found.', 'NOT_FOUND')
    }
    const claim = claimRes.rows[0]

    if (claim.status !== 'Pending') {
      throw new AppError(409, `Claim ${claim.claim_code} has already been ${claim.status.toLowerCase()}.`, 'CLAIM_ALREADY_PROCESSED')
    }

    if (decision === 'Rejected') {
      const rejRes = await client.query<{ status: string; reviewed_at: string }>(
        `UPDATE miles_claims
         SET status = 'Rejected',
             notes = COALESCE($2, notes),
             reviewed_by = $3,
             reviewed_at = NOW()
         WHERE id = $1
         RETURNING status, reviewed_at::text`,
        [claimId, notes ?? null, req.staff?.id ?? null]
      )
      return {
        claimId,
        claimCode: claim.claim_code,
        status: rejRes.rows[0].status,
        reviewedAt: rejRes.rows[0].reviewed_at,
      }
    }

    // Decision === 'Approved': Lock member row and credit miles atomically
    const memberRes = await client.query<{
      id: string
      available_miles: number
      total_earned_miles: number
      lifetime_miles: number
      tier_points: number
      status: string
    }>(
      `SELECT id, available_miles, total_earned_miles, lifetime_miles, tier_points, status
       FROM members WHERE id = $1 FOR UPDATE`,
      [claim.member_id]
    )

    if (memberRes.rowCount === 0) {
      throw new AppError(404, 'Member account not found.', 'NOT_FOUND')
    }
    const member = memberRes.rows[0]

    if (member.status === 'Suspended') {
      throw new AppError(400, 'Cannot approve claim for a suspended member account.', 'ACCOUNT_SUSPENDED')
    }

    const flightDup = await client.query(
      'SELECT 1 FROM flights WHERE member_id = $1 AND flight_number = $2 AND flight_date = $3',
      [claim.member_id, claim.flight_number, String(claim.flight_date).slice(0, 10)]
    )
    if (flightDup.rowCount && flightDup.rowCount > 0) {
      throw new AppError(409, 'This flight has already been credited to the member.', 'DUPLICATE_FLIGHT_CREDIT')
    }

    await client.query(
      `INSERT INTO flights (member_id, flight_number, origin, destination, flight_date, cabin_class, miles_earned, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'Credited')`,
      [
        claim.member_id,
        claim.flight_number,
        claim.origin,
        claim.destination,
        String(claim.flight_date).slice(0, 10),
        claim.cabin_class,
        claim.miles_requested,
      ]
    )

    const newAvailable = member.available_miles + claim.miles_requested
    const newEarned = member.total_earned_miles + claim.miles_requested
    const newLifetime = member.lifetime_miles + claim.miles_requested
    const newTierPoints = member.tier_points + Math.floor(claim.miles_requested * 0.75)
    const tierInfo = calculateTierStatus(newTierPoints)

    await client.query(
      `UPDATE members
       SET available_miles = $2,
           total_earned_miles = $3,
           lifetime_miles = $4,
           tier_points = $5,
           tier = $6,
           tier_points_to_next = $7,
           updated_at = NOW()
       WHERE id = $1`,
      [claim.member_id, newAvailable, newEarned, newLifetime, newTierPoints, tierInfo.tier, tierInfo.tierPointsToNext]
    )

    await client.query(
      `INSERT INTO miles_transactions (
        transaction_code, member_id, transaction_type, miles_delta, balance_after,
        reference_id, description, processed_by
      ) VALUES ($1,$2,'CLAIM',$3,$4,$5,$6,$7)`,
      [
        generateCode('TXN'),
        claim.member_id,
        claim.miles_requested,
        newAvailable,
        claim.claim_code,
        `Approved missing miles claim ${claim.claim_code}: ${claim.flight_number} (${claim.origin} to ${claim.destination})`,
        req.staff?.id ?? null,
      ]
    )

    const appRes = await client.query<{ status: string; reviewed_at: string }>(
      `UPDATE miles_claims
       SET status = 'Approved',
           notes = COALESCE($2, notes),
           reviewed_by = $3,
           reviewed_at = NOW()
       WHERE id = $1
       RETURNING status, reviewed_at::text`,
      [claimId, notes ?? null, req.staff?.id ?? null]
    )

    return {
      claimId,
      claimCode: claim.claim_code,
      status: appRes.rows[0].status,
      reviewedAt: appRes.rows[0].reviewed_at,
      availableMiles: newAvailable,
    }
  })

  res.json(outcome)
})

export default router
