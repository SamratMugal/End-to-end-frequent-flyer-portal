import { Router } from 'express'
import { query } from '../db/pool.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth)

router.get('/overview', async (req, res) => {
  const isAdmin = req.staff?.role === 'admin'
  const [summaryRes, staffRes, shiftRes, claimsRes, redemptionsRes, monthlyRes, tierRes, activityRes] =
    await Promise.all([
      query<{
        total_members: string
        active_members: string
        total_miles_issued: string
        total_miles_redeemed: string
        total_available_miles: string
      }>(
        `SELECT
           COUNT(*)::text AS total_members,
           COUNT(*) FILTER (WHERE status = 'Active')::text AS active_members,
           COALESCE(SUM(total_earned_miles), 0)::text AS total_miles_issued,
           COALESCE(SUM(total_redeemed_miles), 0)::text AS total_miles_redeemed,
           COALESCE(SUM(available_miles), 0)::text AS total_available_miles
         FROM members`
      ),
      query<{ total_staff: string; active_staff: string; total_monthly_payroll: string }>(
        `SELECT
           COUNT(*)::text AS total_staff,
           COUNT(*) FILTER (WHERE is_active = TRUE)::text AS active_staff,
           COALESCE(SUM(monthly_salary) FILTER (WHERE is_active = TRUE), 0)::text AS total_monthly_payroll
         FROM staff`
      ),
      query<{ shift: string; active_count: string }>(
        `SELECT shift, COUNT(*)::text AS active_count
         FROM staff
         WHERE is_active = TRUE
         GROUP BY shift
         ORDER BY active_count DESC`
      ),
      query<{ pending_claims: string; total_claims: string }>(
        `SELECT
           COUNT(*) FILTER (WHERE status = 'Pending')::text AS pending_claims,
           COUNT(*)::text AS total_claims
         FROM miles_claims`
      ),
      query<{ total_redemptions: string }>(
        `SELECT COUNT(*) FILTER (WHERE status != 'Cancelled')::text AS total_redemptions
         FROM redemption_requests`
      ),
      query<{
        month_key: string
        month_label: string
        miles_issued: string
        miles_redeemed: string
        transaction_count: string
      }>(
        `SELECT
           TO_CHAR(DATE_TRUNC('month', transaction_date), 'YYYY-MM') AS month_key,
           TO_CHAR(DATE_TRUNC('month', transaction_date), 'Mon YYYY') AS month_label,
           COALESCE(SUM(miles_delta) FILTER (WHERE miles_delta > 0), 0)::text AS miles_issued,
           COALESCE(SUM(ABS(miles_delta)) FILTER (WHERE miles_delta < 0), 0)::text AS miles_redeemed,
           COUNT(*)::text AS transaction_count
         FROM miles_transactions
         GROUP BY DATE_TRUNC('month', transaction_date)
         ORDER BY DATE_TRUNC('month', transaction_date) ASC
         LIMIT 12`
      ),
      query<{ tier: string; member_count: string }>(
        `SELECT tier, COUNT(*)::text AS member_count
         FROM members
         GROUP BY tier
         ORDER BY member_count DESC`
      ),
      query<{
        member_id: string
        ff_number: string
        member_name: string
        tier: string
        available_miles: number
        flight_count: string
        redemption_count: string
        last_activity: string | null
      }>(
        `SELECT
           m.id AS member_id,
           m.ff_number,
           (m.first_name || ' ' || m.last_name) AS member_name,
           m.tier,
           m.available_miles,
           (SELECT COUNT(*) FROM flights f WHERE f.member_id = m.id)::text AS flight_count,
           (SELECT COUNT(*) FROM redemption_requests rr WHERE rr.member_id = m.id AND rr.status != 'Cancelled')::text AS redemption_count,
           (SELECT MAX(t.transaction_date)::text FROM miles_transactions t WHERE t.member_id = m.id) AS last_activity
         FROM members m
         ORDER BY m.lifetime_miles DESC
         LIMIT 10`
      ),
    ])

  const s = summaryRes.rows[0]
  const st = staffRes.rows[0]
  const cl = claimsRes.rows[0]
  const rd = redemptionsRes.rows[0]

  res.json({
    summary: {
      totalMembers: Number(s.total_members),
      activeMembers: Number(s.active_members),
      totalStaff: Number(st.total_staff),
      activeStaff: Number(st.active_staff),
      totalMilesIssued: Number(s.total_miles_issued),
      totalMilesRedeemed: Number(s.total_miles_redeemed),
      totalAvailableMiles: Number(s.total_available_miles),
      pendingClaims: Number(cl.pending_claims),
      totalClaims: Number(cl.total_claims),
      totalRedemptions: Number(rd.total_redemptions),
      ...(isAdmin ? { totalMonthlyPayroll: Number(st.total_monthly_payroll) } : {}),
    },
    shiftCoverage: shiftRes.rows.map((r) => ({
      shift: r.shift,
      count: Number(r.active_count),
    })),
    monthlyTransactions: monthlyRes.rows.map((r) => ({
      monthKey: r.month_key,
      monthLabel: r.month_label,
      milesIssued: Number(r.miles_issued),
      milesRedeemed: Number(r.miles_redeemed),
      transactionCount: Number(r.transaction_count),
    })),
    tierDistribution: tierRes.rows.map((r) => ({
      tier: r.tier,
      count: Number(r.member_count),
    })),
    memberActivity: activityRes.rows.map((r) => ({
      memberId: r.member_id,
      ffNumber: r.ff_number,
      memberName: r.member_name,
      tier: r.tier,
      availableMiles: r.available_miles,
      flightCount: Number(r.flight_count),
      redemptionCount: Number(r.redemption_count),
      lastActivity: r.last_activity,
    })),
  })
})

export default router
