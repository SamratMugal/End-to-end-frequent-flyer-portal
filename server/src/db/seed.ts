import path from 'node:path'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'
import { pool, withTransaction } from './pool.js'
import { runMigrations } from './migrate.js'

const __filename = fileURLToPath(import.meta.url)

export async function seedDatabase(): Promise<void> {
  await runMigrations()

  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'AdminDemo#2026'
  const staffPassword = process.env.SEED_STAFF_PASSWORD || 'StaffDemo#2026'

  const adminHash = await bcrypt.hash(adminPassword, 10)
  const staffHash = await bcrypt.hash(staffPassword, 10)

  await withTransaction(async (client) => {
    // 1. Seed Staff & Admin test accounts (idempotent)
    const adminRes = await client.query<{ id: string }>(
      `INSERT INTO staff (staff_code, full_name, email, password_hash, role, department, post, shift, monthly_salary)
       VALUES ($1, $2, $3, $4, 'admin', 'Loyalty Operations Management', 'Loyalty Operations Manager', 'Morning (06:00-14:00)', 7200)
       ON CONFLICT (email) DO UPDATE SET
         full_name = EXCLUDED.full_name,
         post = CASE WHEN staff.post = 'Terminal Operations Agent' THEN EXCLUDED.post ELSE staff.post END,
         monthly_salary = CASE WHEN staff.monthly_salary = 0 THEN EXCLUDED.monthly_salary ELSE staff.monthly_salary END
       RETURNING id`,
      ['STF-1001', 'Clara Jenkins', 'admin@skyline-airways.test', adminHash]
    )
    const adminId = adminRes.rows[0].id

    const staffRes = await client.query<{ id: string }>(
      `INSERT INTO staff (staff_code, full_name, email, password_hash, role, department, post, shift, monthly_salary)
       VALUES ($1, $2, $3, $4, 'staff', 'Airport Terminal Desk', 'Senior Terminal Desk Agent', 'Afternoon (14:00-22:00)', 4200)
       ON CONFLICT (email) DO UPDATE SET
         full_name = EXCLUDED.full_name,
         post = CASE WHEN staff.post = 'Terminal Operations Agent' THEN EXCLUDED.post ELSE staff.post END,
         shift = CASE WHEN staff.shift = 'Morning (06:00-14:00)' THEN EXCLUDED.shift ELSE staff.shift END,
         monthly_salary = CASE WHEN staff.monthly_salary = 0 THEN EXCLUDED.monthly_salary ELSE staff.monthly_salary END
       RETURNING id`,
      ['STF-1002', 'Liam Mercer', 'staff@skyline-airways.test', staffHash]
    )
    const staffId = staffRes.rows[0].id

    // 2. Seed Rewards Catalog (exact project reward options)
    const rewards = [
      {
        code: 'BIZ_UPGRADE',
        title: 'Business Class Upgrade',
        category: 'Upgrade',
        description: 'Upgrade one confirmed Economy segment to Business Class lie-flat seat.',
        milesCost: 25000,
      },
      {
        code: 'PREM_UPGRADE',
        title: 'Premium Economy Upgrade',
        category: 'Upgrade',
        description: 'Extra legroom, priority boarding, and enhanced dining on long-haul routes.',
        milesCost: 15000,
      },
      {
        code: 'INTL_LOUNGE',
        title: 'International Lounge Pass',
        category: 'Lounge Pass',
        description: 'Single-entry lounge voucher for departure or transit hubs.',
        milesCost: 5000,
      },
      {
        code: 'EXTRA_BAGGAGE',
        title: 'Additional Checked Baggage',
        category: 'Excess Baggage',
        description: 'One complimentary additional piece of standard 23kg luggage.',
        milesCost: 3000,
      },
    ]

    const rewardMap = new Map<string, string>()
    for (const reward of rewards) {
      const rRes = await client.query<{ id: string }>(
        `INSERT INTO rewards (code, title, category, description, miles_cost, is_active)
         VALUES ($1, $2, $3, $4, $5, TRUE)
         ON CONFLICT (code) DO UPDATE SET
           title = EXCLUDED.title,
           category = EXCLUDED.category,
           description = EXCLUDED.description,
           miles_cost = EXCLUDED.miles_cost
         RETURNING id`,
        [reward.code, reward.title, reward.category, reward.description, reward.milesCost]
      )
      rewardMap.set(reward.code, rRes.rows[0].id)
    }

    // 3. Seed Members only if empty so user edits are preserved across runs
    const existingMembers = await client.query<{ count: string }>('SELECT COUNT(*) AS count FROM members')
    if (Number(existingMembers.rows[0].count) === 0) {
      const seedMembers = [
        {
          ffNumber: 'FF-890214',
          firstName: 'Eleanor',
          lastName: 'Vance',
          email: 'eleanor.vance@aerocorp.internal',
          phone: '+1-555-014-9921',
          passport: 'P48190244',
          homeAirport: 'JFK',
          tier: 'Platinum',
          tierPoints: 78500,
          tierPointsToNext: 21500,
          availableMiles: 142800,
          totalEarnedMiles: 172800,
          totalRedeemedMiles: 30000,
          lifetimeMiles: 485000,
          status: 'Active',
          joinedDate: '2021-03-15',
          expiresDate: '2027-12-31',
        },
        {
          ffNumber: 'FF-340192',
          firstName: 'Marcus',
          lastName: 'Sterling',
          email: 'marcus.sterling@corpfinance.net',
          phone: '+1-555-018-4432',
          passport: 'P78239012',
          homeAirport: 'ORD',
          tier: 'Gold',
          tierPoints: 44200,
          tierPointsToNext: 5800,
          availableMiles: 68500,
          totalEarnedMiles: 68500,
          totalRedeemedMiles: 0,
          lifetimeMiles: 210000,
          status: 'Active',
          joinedDate: '2022-08-10',
          expiresDate: '2027-12-31',
        },
        {
          ffNumber: 'FF-772901',
          firstName: 'Samantha',
          lastName: 'Reed',
          email: 's.reed@globaltech.org',
          phone: '+44-20-7946-0912',
          passport: 'GB9823410',
          homeAirport: 'LHR',
          tier: 'Silver',
          tierPoints: 22100,
          tierPointsToNext: 2900,
          availableMiles: 31400,
          totalEarnedMiles: 31400,
          totalRedeemedMiles: 0,
          lifetimeMiles: 94000,
          status: 'Active',
          joinedDate: '2023-01-20',
          expiresDate: '2027-12-31',
        },
        {
          ffNumber: 'FF-901824',
          firstName: 'David',
          lastName: 'Chen',
          email: 'david.chen@pacificlogistics.hk',
          phone: '+852-9123-4567',
          passport: 'HK4891024',
          homeAirport: 'HKG',
          tier: 'Executive Diamond',
          tierPoints: 125000,
          tierPointsToNext: 0,
          availableMiles: 298400,
          totalEarnedMiles: 298400,
          totalRedeemedMiles: 0,
          lifetimeMiles: 920000,
          status: 'Active',
          joinedDate: '2019-11-04',
          expiresDate: '2028-12-31',
        },
      ]

      const memberIds = new Map<string, string>()
      for (const m of seedMembers) {
        const mRes = await client.query<{ id: string }>(
          `INSERT INTO members (
            ff_number, first_name, last_name, email, phone, passport, home_airport,
            tier, tier_points, tier_points_to_next, available_miles,
            total_earned_miles, total_redeemed_miles, lifetime_miles,
            status, joined_date, expires_date, created_by
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
          RETURNING id`,
          [
            m.ffNumber, m.firstName, m.lastName, m.email, m.phone, m.passport, m.homeAirport,
            m.tier, m.tierPoints, m.tierPointsToNext, m.availableMiles,
            m.totalEarnedMiles, m.totalRedeemedMiles, m.lifetimeMiles,
            m.status, m.joinedDate, m.expiresDate, adminId,
          ]
        )
        memberIds.set(m.ffNumber, mRes.rows[0].id)
      }

      const eleanorId = memberIds.get('FF-890214')!
      const marcusId = memberIds.get('FF-340192')!
      const samanthaId = memberIds.get('FF-772901')!
      const davidId = memberIds.get('FF-901824')!

      // Seed flights
      const seedFlights = [
        { memberId: eleanorId, flightNumber: 'AF-084', origin: 'CDG', destination: 'JFK', date: '2026-09-12', cabin: 'Business', miles: 3850 },
        { memberId: eleanorId, flightNumber: 'BA-178', origin: 'LHR', destination: 'JFK', date: '2026-07-04', cabin: 'Business', miles: 3450 },
        { memberId: eleanorId, flightNumber: 'DL-405', origin: 'JFK', destination: 'SFO', date: '2026-05-18', cabin: 'Economy', miles: 2580 },
        { memberId: marcusId, flightNumber: 'AA-2210', origin: 'ORD', destination: 'MIA', date: '2026-08-22', cabin: 'First', miles: 1650 },
        { memberId: marcusId, flightNumber: 'UA-890', origin: 'ORD', destination: 'FRA', date: '2026-04-11', cabin: 'Economy', miles: 4320 },
        { memberId: samanthaId, flightNumber: 'BA-295', origin: 'LHR', destination: 'ORD', date: '2026-06-03', cabin: 'Premium Economy', miles: 3950 },
        { memberId: davidId, flightNumber: 'CX-888', origin: 'HKG', destination: 'YVR', date: '2026-09-01', cabin: 'First', miles: 6400 },
      ]

      for (let i = 0; i < seedFlights.length; i++) {
        const f = seedFlights[i]
        const fRes = await client.query<{ id: string }>(
          `INSERT INTO flights (member_id, flight_number, origin, destination, flight_date, cabin_class, miles_earned, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,'Credited')
           RETURNING id`,
          [f.memberId, f.flightNumber, f.origin, f.destination, f.date, f.cabin, f.miles]
        )
        await client.query(
          `INSERT INTO miles_transactions (
            transaction_code, member_id, transaction_type, miles_delta, balance_after,
            reference_id, description, processed_by, transaction_date
          ) VALUES ($1,$2,'EARN',$3,$4,$5,$6,$7,$8::timestamptz)`,
          [
            `TXN-SEED-FLT-${i + 1}`,
            f.memberId,
            f.miles,
            f.memberId === eleanorId ? 142800 : f.memberId === marcusId ? 68500 : f.memberId === samanthaId ? 31400 : 298400,
            fRes.rows[0].id,
            `Flight ${f.flightNumber} (${f.origin} to ${f.destination}, ${f.cabin})`,
            staffId,
            `${f.date}T12:00:00Z`,
          ]
        )
      }

      // Seed historical redemptions for Eleanor
      const bizId = rewardMap.get('BIZ_UPGRADE')!
      const loungeId = rewardMap.get('INTL_LOUNGE')!

      const red1 = await client.query<{ id: string }>(
        `INSERT INTO redemption_requests (
          request_code, member_id, reward_id, reward_title, category, miles_deducted, status, processed_by, redeemed_at
        ) VALUES ($1,$2,$3,'Business Class Upgrade','Upgrade',25000,'Completed',$4,'2026-08-01T14:30:00Z')
        RETURNING id`,
        ['RED-SEED-201', eleanorId, bizId, staffId]
      )
      await client.query(
        `INSERT INTO miles_transactions (
          transaction_code, member_id, transaction_type, miles_delta, balance_after,
          reference_id, description, processed_by, transaction_date
        ) VALUES ('TXN-SEED-RED-1',$1,'REDEEM',-25000,142800,$2,'Redeemed Business Class Upgrade',$3,'2026-08-01T14:30:00Z')`,
        [eleanorId, red1.rows[0].id, staffId]
      )

      const red2 = await client.query<{ id: string }>(
        `INSERT INTO redemption_requests (
          request_code, member_id, reward_id, reward_title, category, miles_deducted, status, processed_by, redeemed_at
        ) VALUES ($1,$2,$3,'International Lounge Pass','Lounge Pass',5000,'Completed',$4,'2026-06-10T09:15:00Z')
        RETURNING id`,
        ['RED-SEED-202', eleanorId, loungeId, staffId]
      )
      await client.query(
        `INSERT INTO miles_transactions (
          transaction_code, member_id, transaction_type, miles_delta, balance_after,
          reference_id, description, processed_by, transaction_date
        ) VALUES ('TXN-SEED-RED-2',$1,'REDEEM',-5000,167800,$2,'Redeemed International Lounge Pass',$3,'2026-06-10T09:15:00Z')`,
        [eleanorId, red2.rows[0].id, staffId]
      )

      // Seed one Pending missing miles claim for review workflow demonstration
      await client.query(
        `INSERT INTO miles_claims (
          claim_code, member_id, flight_number, origin, destination, flight_date, cabin_class, miles_requested, status, notes, submitted_by
        ) VALUES ('CLM-SEED-101',$1,'LH-401','JFK','FRA','2026-10-14','Business',3860,'Pending','Passenger submitted boarding pass at JFK desk',$2)`,
        [marcusId, staffId]
      )
    }

    // 4. Default domain setting
    await client.query(
      `INSERT INTO portal_settings (setting_key, setting_value, updated_by)
       VALUES ('custom_domain', $1::jsonb, $2)
       ON CONFLICT (setting_key) DO NOTHING`,
      [JSON.stringify({ domain: 'loyalty.skyline-airways.com', sslStatus: 'TLS 1.3 Active' }), adminId]
    )
  })
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename

if (isDirectRun) {
  seedDatabase()
    .then(async () => {
      console.log('Database seeded successfully.')
      await pool.end()
    })
    .catch(async (err: unknown) => {
      console.error('Database seed failed:', err instanceof Error ? err.message : err)
      await pool.end()
      process.exit(1)
    })
}
