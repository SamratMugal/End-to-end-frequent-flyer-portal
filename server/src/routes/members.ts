import { Router } from 'express'
import { z } from 'zod'
import { query, withTransaction } from '../db/pool.js'
import { requireAuth } from '../middleware/auth.js'
import { AppError } from '../middleware/errorHandler.js'
import { generateCode, generateFFNumber } from '../utils/codes.js'
import { sanitizeText } from '../utils/sanitize.js'
import { calculateTierStatus } from '../utils/tier.js'

const router = Router()
router.use(requireAuth)

const stripHtml = sanitizeText

const enrollMemberSchema = z.object({
  firstName: z.string().transform(stripHtml).pipe(z.string().min(1, 'First Name is required').max(80)),
  lastName: z.string().transform(stripHtml).pipe(z.string().min(1, 'Last Name is required').max(80)),
  email: z.string().trim().email('Valid email is required').max(160),
  phone: z.string().transform(stripHtml).pipe(z.string().min(5, 'Phone Number is required').max(40)),
  passport: z.string().transform(stripHtml).pipe(z.string().min(4, 'Passport Number is required').max(40)),
  homeAirport: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3,4}$/, 'Enter a valid 3-4 letter IATA airport code'),
})

const updateMemberSchema = z.object({
  email: z.string().trim().email().max(160).optional(),
  phone: z.string().transform(stripHtml).pipe(z.string().min(5).max(40)).optional(),
  homeAirport: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3,4}$/)
    .optional(),
  status: z.enum(['Active', 'Flagged', 'Suspended']).optional(),
})

const earnMilesSchema = z.object({
  flightNumber: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, 'Flight number is required')
    .max(20),
  origin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3,4}$/, 'Valid origin airport code is required'),
  destination: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3,4}$/, 'Valid destination airport code is required'),
  flightDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Flight date must be YYYY-MM-DD')
    .optional(),
  cabinClass: z.enum(['Economy', 'Premium Economy', 'Business', 'First']).default('Economy'),
  milesEarned: z.coerce.number().int().min(1, 'Miles must be greater than zero').max(200000),
})

interface MemberRow {
  id: string
  ff_number: string
  first_name: string
  last_name: string
  email: string
  phone: string
  passport: string
  home_airport: string
  tier: 'Silver' | 'Gold' | 'Platinum' | 'Executive Diamond'
  tier_points: number
  tier_points_to_next: number
  available_miles: number
  total_earned_miles: number
  total_redeemed_miles: number
  lifetime_miles: number
  status: 'Active' | 'Flagged' | 'Suspended'
  joined_date: string
  expires_date: string
}

function mapMember(r: MemberRow) {
  return {
    id: r.id,
    ffNumber: r.ff_number,
    firstName: r.first_name,
    lastName: r.last_name,
    email: r.email,
    phone: r.phone,
    passport: r.passport,
    homeAirport: r.home_airport,
    tier: r.tier,
    tierPoints: r.tier_points,
    tierPointsToNext: r.tier_points_to_next,
    availableMiles: r.available_miles,
    totalEarnedMiles: r.total_earned_miles,
    totalRedeemedMiles: r.total_redeemed_miles,
    lifetimeMiles: r.lifetime_miles,
    status: r.status,
    joinedDate: String(r.joined_date).slice(0, 10),
    expiresDate: String(r.expires_date).slice(0, 10),
  }
}

router.get('/', async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
  const tier = typeof req.query.tier === 'string' ? req.query.tier.trim() : ''
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : ''
  const airport = typeof req.query.airport === 'string' ? req.query.airport.trim().toUpperCase() : ''

  const conditions: string[] = []
  const params: unknown[] = []

  if (search) {
    params.push(`%${search}%`)
    const idx = params.length
    conditions.push(
      `(first_name || ' ' || last_name ILIKE $${idx} OR ff_number ILIKE $${idx} OR passport ILIKE $${idx} OR email ILIKE $${idx} OR home_airport ILIKE $${idx})`
    )
  }
  if (tier && tier !== 'All') {
    params.push(tier)
    conditions.push(`tier = $${params.length}`)
  }
  if (status && status !== 'All') {
    params.push(status)
    conditions.push(`status = $${params.length}`)
  }
  if (airport && airport !== 'ALL') {
    params.push(airport)
    conditions.push(`home_airport = $${params.length}`)
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

  const result = await query<MemberRow>(
    `SELECT id, ff_number, first_name, last_name, email, phone, passport, home_airport,
            tier, tier_points, tier_points_to_next, available_miles,
            total_earned_miles, total_redeemed_miles, lifetime_miles,
            status, joined_date::text, expires_date::text
     FROM members
     ${whereClause}
     ORDER BY created_at DESC`,
    params
  )

  res.json({ members: result.rows.map(mapMember) })
})

router.get('/:id', async (req, res) => {
  const memberId = z.string().uuid().parse(req.params.id)

  const memberRes = await query<MemberRow>(
    `SELECT id, ff_number, first_name, last_name, email, phone, passport, home_airport,
            tier, tier_points, tier_points_to_next, available_miles,
            total_earned_miles, total_redeemed_miles, lifetime_miles,
            status, joined_date::text, expires_date::text
     FROM members WHERE id = $1`,
    [memberId]
  )
  if (memberRes.rowCount === 0) {
    throw new AppError(404, 'Member not found.', 'NOT_FOUND')
  }

  const [flightsRes, redemptionsRes, transactionsRes, claimsRes] = await Promise.all([
    query<{
      id: string
      flight_number: string
      origin: string
      destination: string
      flight_date: string
      cabin_class: string
      miles_earned: number
      status: string
    }>(
      `SELECT id, flight_number, origin, destination, flight_date::text, cabin_class, miles_earned, status
       FROM flights WHERE member_id = $1 ORDER BY flight_date DESC, created_at DESC`,
      [memberId]
    ),
    query<{
      id: string
      request_code: string
      redeemed_at: string
      category: string
      reward_title: string
      miles_deducted: number
      status: string
    }>(
      `SELECT id, request_code, redeemed_at::text, category, reward_title, miles_deducted, status
       FROM redemption_requests WHERE member_id = $1 ORDER BY redeemed_at DESC`,
      [memberId]
    ),
    query<{
      id: string
      transaction_code: string
      transaction_type: string
      miles_delta: number
      balance_after: number
      reference_id: string | null
      description: string
      transaction_date: string
    }>(
      `SELECT id, transaction_code, transaction_type, miles_delta, balance_after, reference_id, description, transaction_date::text
       FROM miles_transactions WHERE member_id = $1 ORDER BY transaction_date DESC`,
      [memberId]
    ),
    query<{
      id: string
      claim_code: string
      flight_number: string
      origin: string
      destination: string
      flight_date: string
      cabin_class: string
      miles_requested: number
      status: string
      notes: string | null
      created_at: string
    }>(
      `SELECT id, claim_code, flight_number, origin, destination, flight_date::text, cabin_class, miles_requested, status, notes, created_at::text
       FROM miles_claims WHERE member_id = $1 ORDER BY created_at DESC`,
      [memberId]
    ),
  ])

  res.json({
    member: {
      ...mapMember(memberRes.rows[0]),
      flightHistory: flightsRes.rows.map((f) => ({
        id: f.id,
        flightNumber: f.flight_number,
        origin: f.origin,
        destination: f.destination,
        date: String(f.flight_date).slice(0, 10),
        cabinClass: f.cabin_class,
        milesEarned: f.miles_earned,
        status: f.status,
      })),
      redemptionHistory: redemptionsRes.rows.map((r) => ({
        id: r.id,
        requestCode: r.request_code,
        date: String(r.redeemed_at).slice(0, 10),
        type: r.category,
        description: r.reward_title,
        milesDeducted: r.miles_deducted,
        status: r.status,
      })),
      transactionHistory: transactionsRes.rows.map((t) => ({
        id: t.id,
        transactionCode: t.transaction_code,
        memberId,
        type: t.transaction_type,
        milesDelta: t.miles_delta,
        balanceAfter: t.balance_after,
        referenceId: t.reference_id,
        description: t.description,
        date: t.transaction_date,
      })),
      claimsHistory: claimsRes.rows.map((c) => ({
        id: c.id,
        claimCode: c.claim_code,
        flightNumber: c.flight_number,
        origin: c.origin,
        destination: c.destination,
        flightDate: String(c.flight_date).slice(0, 10),
        cabinClass: c.cabin_class,
        milesRequested: c.miles_requested,
        status: c.status,
        notes: c.notes,
        createdAt: c.created_at,
      })),
    },
  })
})

router.post('/', async (req, res) => {
  const data = enrollMemberSchema.parse(req.body)
  const welcomeBonus = 2500

  const created = await withTransaction(async (client) => {
    let ffNumber = generateFFNumber()
    // Ensure unique FF number
    const dupCheck = await client.query('SELECT 1 FROM members WHERE ff_number = $1', [ffNumber])
    if (dupCheck.rowCount && dupCheck.rowCount > 0) {
      ffNumber = generateFFNumber()
    }

    const memberRes = await client.query<MemberRow>(
      `INSERT INTO members (
        ff_number, first_name, last_name, email, phone, passport, home_airport,
        tier, tier_points, tier_points_to_next, available_miles,
        total_earned_miles, total_redeemed_miles, lifetime_miles, status, created_by
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,'Silver',0,25000,$8,$8,0,$8,'Active',$9)
      RETURNING id, ff_number, first_name, last_name, email, phone, passport, home_airport,
                tier, tier_points, tier_points_to_next, available_miles,
                total_earned_miles, total_redeemed_miles, lifetime_miles,
                status, joined_date::text, expires_date::text`,
      [
        ffNumber,
        data.firstName,
        data.lastName,
        data.email.toLowerCase(),
        data.phone,
        data.passport.toUpperCase(),
        data.homeAirport,
        welcomeBonus,
        req.staff?.id ?? null,
      ]
    )

    const member = memberRes.rows[0]

    await client.query(
      `INSERT INTO miles_transactions (
        transaction_code, member_id, transaction_type, miles_delta, balance_after,
        reference_id, description, processed_by
      ) VALUES ($1,$2,'WELCOME_BONUS',$3,$3,$4,$5,$6)`,
      [
        generateCode('TXN'),
        member.id,
        welcomeBonus,
        member.ff_number,
        'New member enrollment welcome bonus',
        req.staff?.id ?? null,
      ]
    )

    return member
  })

  res.status(201).json({ member: mapMember(created) })
})

router.patch('/:id', async (req, res) => {
  const memberId = z.string().uuid().parse(req.params.id)
  const updates = updateMemberSchema.parse(req.body)

  const result = await query<MemberRow>(
    `UPDATE members
     SET
       email = COALESCE($2, email),
       phone = COALESCE($3, phone),
       home_airport = COALESCE($4, home_airport),
       status = COALESCE($5, status),
       updated_at = NOW()
     WHERE id = $1
     RETURNING id, ff_number, first_name, last_name, email, phone, passport, home_airport,
               tier, tier_points, tier_points_to_next, available_miles,
               total_earned_miles, total_redeemed_miles, lifetime_miles,
               status, joined_date::text, expires_date::text`,
    [
      memberId,
      updates.email?.toLowerCase() ?? null,
      updates.phone ?? null,
      updates.homeAirport ?? null,
      updates.status ?? null,
    ]
  )

  if (result.rowCount === 0) {
    throw new AppError(404, 'Member not found.', 'NOT_FOUND')
  }

  res.json({ member: mapMember(result.rows[0]) })
})

router.post('/:id/miles/earn', async (req, res) => {
  const memberId = z.string().uuid().parse(req.params.id)
  const payload = earnMilesSchema.parse(req.body)
  const flightDate = payload.flightDate || new Date().toISOString().slice(0, 10)

  if (payload.origin === payload.destination) {
    throw new AppError(400, 'Origin and destination airports cannot be the same.', 'INVALID_ROUTE')
  }

  const outcome = await withTransaction(async (client) => {
    const mRes = await client.query<MemberRow>(
      `SELECT id, ff_number, first_name, last_name, email, phone, passport, home_airport,
              tier, tier_points, tier_points_to_next, available_miles,
              total_earned_miles, total_redeemed_miles, lifetime_miles,
              status, joined_date::text, expires_date::text
       FROM members WHERE id = $1 FOR UPDATE`,
      [memberId]
    )

    if (mRes.rowCount === 0) {
      throw new AppError(404, 'Member not found.', 'NOT_FOUND')
    }
    const member = mRes.rows[0]

    if (member.status === 'Suspended') {
      throw new AppError(400, 'Cannot credit miles to a suspended member account.', 'ACCOUNT_SUSPENDED')
    }

    const existingFlight = await client.query(
      `SELECT 1 FROM flights WHERE member_id = $1 AND flight_number = $2 AND flight_date = $3`,
      [memberId, payload.flightNumber, flightDate]
    )
    if (existingFlight.rowCount && existingFlight.rowCount > 0) {
      throw new AppError(
        409,
        `Flight ${payload.flightNumber} on ${flightDate} has already been credited to this member.`,
        'DUPLICATE_FLIGHT_CREDIT'
      )
    }

    const flightRes = await client.query<{ id: string }>(
      `INSERT INTO flights (member_id, flight_number, origin, destination, flight_date, cabin_class, miles_earned, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'Credited')
       RETURNING id`,
      [memberId, payload.flightNumber, payload.origin, payload.destination, flightDate, payload.cabinClass, payload.milesEarned]
    )

    const newAvailable = member.available_miles + payload.milesEarned
    const newEarned = member.total_earned_miles + payload.milesEarned
    const newLifetime = member.lifetime_miles + payload.milesEarned
    const newTierPoints = member.tier_points + Math.floor(payload.milesEarned * 0.75)
    const tierInfo = calculateTierStatus(newTierPoints)

    const updatedMemberRes = await client.query<MemberRow>(
      `UPDATE members
       SET available_miles = $2,
           total_earned_miles = $3,
           lifetime_miles = $4,
           tier_points = $5,
           tier = $6,
           tier_points_to_next = $7,
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, ff_number, first_name, last_name, email, phone, passport, home_airport,
                 tier, tier_points, tier_points_to_next, available_miles,
                 total_earned_miles, total_redeemed_miles, lifetime_miles,
                 status, joined_date::text, expires_date::text`,
      [memberId, newAvailable, newEarned, newLifetime, newTierPoints, tierInfo.tier, tierInfo.tierPointsToNext]
    )

    const txnRes = await client.query<{ id: string; transaction_code: string }>(
      `INSERT INTO miles_transactions (
        transaction_code, member_id, transaction_type, miles_delta, balance_after,
        reference_id, description, processed_by
      ) VALUES ($1,$2,'EARN',$3,$4,$5,$6,$7)
      RETURNING id, transaction_code`,
      [
        generateCode('TXN'),
        memberId,
        payload.milesEarned,
        newAvailable,
        flightRes.rows[0].id,
        `Flight ${payload.flightNumber} (${payload.origin} to ${payload.destination}, ${payload.cabinClass})`,
        req.staff?.id ?? null,
      ]
    )

    return {
      member: mapMember(updatedMemberRes.rows[0]),
      transactionCode: txnRes.rows[0].transaction_code,
    }
  })

  res.status(201).json(outcome)
})

export default router
