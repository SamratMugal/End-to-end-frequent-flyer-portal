import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { pool, query } from '../src/db/pool.js'
import { runMigrations } from '../src/db/migrate.js'
import { seedDatabase } from '../src/db/seed.js'

const app = createApp()

const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'AdminDemo#2026'
const staffPassword = process.env.SEED_STAFF_PASSWORD || 'StaffDemo#2026'

describe('Frequent Flyer Portal Backend API (PostgreSQL)', () => {
  let adminToken = ''
  let staffToken = ''
  const createdMemberIds: string[] = []
  const createdStaffIds: string[] = []

  before(async () => {
    await runMigrations()
    await seedDatabase()

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@skyline-airways.test', password: adminPassword })
    assert.equal(adminLogin.status, 200)
    adminToken = adminLogin.body.token

    const staffLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'staff@skyline-airways.test', password: staffPassword })
    assert.equal(staffLogin.status, 200)
    staffToken = staffLogin.body.token
  })

  after(async () => {
    for (const id of createdMemberIds) {
      await query('DELETE FROM members WHERE id = $1', [id])
    }
    await query('DELETE FROM members WHERE passport = $1', ['P55667788'])
    for (const id of createdStaffIds) {
      await query('DELETE FROM staff WHERE id = $1', [id])
    }
    await pool.end()
  })

  it('GET /api/health confirms PostgreSQL connectivity', async () => {
    const res = await request(app).get('/api/health')
    assert.equal(res.status, 200)
    assert.equal(res.body.status, 'ok')
    assert.equal(res.body.database, 'connected')
  })

  it('rejects unauthenticated access and invalid login credentials', async () => {
    const unauth = await request(app).get('/api/members')
    assert.equal(unauth.status, 401)

    const badLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@skyline-airways.test', password: 'WrongPassword123' })
    assert.equal(badLogin.status, 401)
  })

  it('returns current authenticated staff profile on GET /api/auth/me', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${staffToken}`)
    assert.equal(res.status, 200)
    assert.equal(res.body.staff.role, 'staff')
    assert.equal(res.body.staff.email, 'staff@skyline-airways.test')
  })

  it('enforces RBAC: blocks staff from admin endpoints and allows admin to manage staff', async () => {
    const forbidden = await request(app)
      .get('/api/staff')
      .set('Authorization', `Bearer ${staffToken}`)
    assert.equal(forbidden.status, 403)

    const uniqueEmail = `agent.${Date.now()}@skyline-airways.test`
    const createRes = await request(app)
      .post('/api/staff')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        fullName: 'Test Gate Agent',
        email: uniqueEmail,
        password: 'TestAgent#2026',
        role: 'staff',
        department: 'Gate B12',
        post: 'Senior Gate Coordinator',
        shift: 'Night (22:00-06:00)',
        monthlySalary: 4600,
      })
    assert.equal(createRes.status, 201)
    assert.equal(createRes.body.staff.post, 'Senior Gate Coordinator')
    assert.equal(createRes.body.staff.shift, 'Night (22:00-06:00)')
    assert.equal(createRes.body.staff.monthlySalary, 4600)
    const newStaffId = createRes.body.staff.id as string
    createdStaffIds.push(newStaffId)

    const patchRes = await request(app)
      .patch(`/api/staff/${newStaffId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        isActive: false,
        post: 'Lead Gate Supervisor',
        shift: 'Rotational',
        monthlySalary: 5100,
      })
    assert.equal(patchRes.status, 200)
    assert.equal(patchRes.body.staff.isActive, false)
    assert.equal(patchRes.body.staff.post, 'Lead Gate Supervisor')
    assert.equal(patchRes.body.staff.shift, 'Rotational')
    assert.equal(patchRes.body.staff.monthlySalary, 5100)

    const disabledLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: uniqueEmail, password: 'TestAgent#2026' })
    assert.equal(disabledLogin.status, 403)
  })

  it('enrolls a member with welcome bonus, sanitizes XSS, and prevents duplicate claims', async () => {
    const uniqueEmail = `flyer.${Date.now()}@example.com`
    const enrollRes = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        firstName: '<script>alert(1)</script>Nina',
        lastName: 'Patel',
        email: uniqueEmail,
        phone: '+1-555-019-9988',
        passport: 'P55667788',
        homeAirport: 'jfk',
      })

    assert.equal(enrollRes.status, 201)
    const member = enrollRes.body.member
    createdMemberIds.push(member.id)

    assert.equal(member.firstName, 'Nina')
    assert.equal(member.homeAirport, 'JFK')
    assert.equal(member.availableMiles, 2500)
    assert.equal(member.totalEarnedMiles, 2500)

    const earnRes = await request(app)
      .post(`/api/members/${member.id}/miles/earn`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        flightNumber: 'SQ-025',
        origin: 'JFK',
        destination: 'SIN',
        flightDate: '2026-10-05',
        cabinClass: 'Business',
        milesEarned: 9500,
      })
    assert.equal(earnRes.status, 201)
    assert.equal(earnRes.body.member.availableMiles, 12000)

    const dupEarn = await request(app)
      .post(`/api/members/${member.id}/miles/earn`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        flightNumber: 'SQ-025',
        origin: 'JFK',
        destination: 'SIN',
        flightDate: '2026-10-05',
        cabinClass: 'Business',
        milesEarned: 9500,
      })
    assert.equal(dupEarn.status, 409)

    const claimRes = await request(app)
      .post('/api/claims')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        memberId: member.id,
        flightNumber: 'EK-202',
        origin: 'JFK',
        destination: 'DXB',
        flightDate: '2026-10-12',
        cabinClass: 'Economy',
        milesRequested: 6800,
      })
    assert.equal(claimRes.status, 201)
    const claimId = claimRes.body.claim.id as string

    const dupClaim = await request(app)
      .post('/api/claims')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        memberId: member.id,
        flightNumber: 'EK-202',
        origin: 'JFK',
        destination: 'DXB',
        flightDate: '2026-10-12',
        cabinClass: 'Economy',
        milesRequested: 6800,
      })
    assert.equal(dupClaim.status, 409)

    const approveRes = await request(app)
      .patch(`/api/claims/${claimId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'Approved', notes: 'Verified against boarding manifest' })
    assert.equal(approveRes.status, 200)
    assert.equal(approveRes.body.status, 'Approved')
    assert.equal(approveRes.body.availableMiles, 18800)

    const reApprove = await request(app)
      .patch(`/api/claims/${claimId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'Rejected' })
    assert.equal(reApprove.status, 409)
  })

  it('validates reward redemptions, prevents insufficient balance, and supports atomic cancellation refund', async () => {
    const uniqueEmail = `redeem.${Date.now()}@example.com`
    const enrollRes = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        firstName: 'Carlos',
        lastName: 'Mendez',
        email: uniqueEmail,
        phone: '+1-555-012-3456',
        passport: 'MX11223344',
        homeAirport: 'LAX',
      })
    assert.equal(enrollRes.status, 201)
    const member = enrollRes.body.member
    createdMemberIds.push(member.id)

    const rewardsRes = await request(app)
      .get('/api/rewards')
      .set('Authorization', `Bearer ${staffToken}`)
    assert.equal(rewardsRes.status, 200)
    assert.equal(rewardsRes.body.rewards.length, 4)

    const bizUpgrade = rewardsRes.body.rewards.find((r: { code: string }) => r.code === 'BIZ_UPGRADE')
    const loungePass = rewardsRes.body.rewards.find((r: { code: string }) => r.code === 'INTL_LOUNGE')

    const insufficientRes = await request(app)
      .post('/api/redemptions')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ memberId: member.id, rewardId: bizUpgrade.id })
    assert.equal(insufficientRes.status, 400)
    assert.equal(insufficientRes.body.code, 'INSUFFICIENT_MILES')

    await request(app)
      .post(`/api/members/${member.id}/miles/earn`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({
        flightNumber: 'NH-105',
        origin: 'LAX',
        destination: 'HND',
        flightDate: '2026-10-20',
        cabinClass: 'Premium Economy',
        milesEarned: 4000,
      })

    const redeemRes = await request(app)
      .post('/api/redemptions')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ memberId: member.id, rewardId: loungePass.id })
    assert.equal(redeemRes.status, 201)
    assert.equal(redeemRes.body.availableMiles, 1500)
    assert.equal(redeemRes.body.totalRedeemedMiles, 5000)

    const redemptionId = redeemRes.body.redemption.id as string

    const cancelRes = await request(app)
      .patch(`/api/redemptions/${redemptionId}/status`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ status: 'Cancelled', notes: 'Passenger flight rescheduled' })
    assert.equal(cancelRes.status, 200)
    assert.equal(cancelRes.body.redemption.status, 'Cancelled')

    const detailRes = await request(app)
      .get(`/api/members/${member.id}`)
      .set('Authorization', `Bearer ${staffToken}`)
    assert.equal(detailRes.status, 200)
    assert.equal(detailRes.body.member.availableMiles, 6500)
    assert.equal(detailRes.body.member.totalRedeemedMiles, 0)
    assert.ok(detailRes.body.member.transactionHistory.length >= 4)
  })

  it('returns real PostgreSQL analytics on GET /api/reports/overview and persists domain settings', async () => {
    const reportsRes = await request(app)
      .get('/api/reports/overview')
      .set('Authorization', `Bearer ${adminToken}`)
    assert.equal(reportsRes.status, 200)
    assert.ok(reportsRes.body.summary.totalMembers >= 4)
    assert.ok(reportsRes.body.summary.totalStaff >= 2)
    assert.equal(typeof reportsRes.body.summary.totalMonthlyPayroll, 'number')
    assert.equal(Array.isArray(reportsRes.body.shiftCoverage), true)
    assert.equal(Array.isArray(reportsRes.body.monthlyTransactions), true)
    assert.equal(Array.isArray(reportsRes.body.memberActivity), true)

    const staffReportRes = await request(app)
      .get('/api/reports/overview')
      .set('Authorization', `Bearer ${staffToken}`)
    assert.equal(staffReportRes.status, 200)
    assert.equal(staffReportRes.body.summary.totalMonthlyPayroll, undefined)

    const domainRes = await request(app)
      .put('/api/settings/domain')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ domain: 'loyalty.skyline-airways.com' })
    assert.equal(domainRes.status, 200)
    assert.equal(domainRes.body.domain, 'loyalty.skyline-airways.com')
  })
})
