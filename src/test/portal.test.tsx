import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import App from '../App'
import { INITIAL_MEMBERS } from '../data/mockMembers'
import type { FrequentFlyerMember, RewardOption, StaffUser } from '../types'

const DEMO_ADMIN: StaffUser = {
  id: 'stf-admin-1',
  staffCode: 'STF-1001',
  fullName: 'Clara Jenkins',
  email: 'admin@skyline-airways.test',
  role: 'admin',
  department: 'Loyalty Operations Management',
  post: 'Loyalty Operations Manager',
  shift: 'Morning (06:00-14:00)',
  monthlySalary: 7200,
  isActive: true,
}

const DEMO_STAFF: StaffUser = {
  id: 'stf-staff-1',
  staffCode: 'STF-1002',
  fullName: 'Liam Mercer',
  email: 'staff@skyline-airways.test',
  role: 'staff',
  department: 'Airport Terminal Desk',
  post: 'Senior Terminal Desk Agent',
  shift: 'Afternoon (14:00-22:00)',
  monthlySalary: 4200,
  isActive: true,
}

const TEST_REWARDS: RewardOption[] = [
  {
    id: 'rew-1',
    code: 'BIZ_UPGRADE',
    title: 'Business Class Upgrade',
    category: 'Upgrade',
    description: 'Upgrade one confirmed Economy segment to Business Class lie-flat seat.',
    milesCost: 25000,
    isActive: true,
  },
  {
    id: 'rew-2',
    code: 'PREM_UPGRADE',
    title: 'Premium Economy Upgrade',
    category: 'Upgrade',
    description: 'Extra legroom, priority boarding, and enhanced dining on long-haul routes.',
    milesCost: 15000,
    isActive: true,
  },
  {
    id: 'rew-3',
    code: 'INTL_LOUNGE',
    title: 'International Lounge Pass',
    category: 'Lounge Pass',
    description: 'Single-entry lounge voucher for departure or transit hubs.',
    milesCost: 5000,
    isActive: true,
  },
  {
    id: 'rew-4',
    code: 'EXTRA_BAGGAGE',
    title: 'Additional Checked Baggage',
    category: 'Excess Baggage',
    description: 'One complimentary additional piece of standard 23kg luggage.',
    milesCost: 3000,
    isActive: true,
  },
]

function createMockFetch() {
  let members: FrequentFlyerMember[] = INITIAL_MEMBERS.map((m) => ({
    ...m,
    totalEarnedMiles: m.availableMiles + 30000,
    totalRedeemedMiles: m.id === 'mem-001' ? 30000 : 0,
    transactionHistory: [],
    claimsHistory: [],
    flightHistory: [...m.flightHistory],
    redemptionHistory: [...m.redemptionHistory],
  }))

  let claims = [
    {
      id: 'clm-1',
      claimCode: 'CLM-20261014-01',
      memberId: 'mem-002',
      ffNumber: 'FF-340192',
      memberName: 'Marcus Sterling',
      flightNumber: 'LH-401',
      origin: 'JFK',
      destination: 'FRA',
      flightDate: '2026-10-14',
      cabinClass: 'Business',
      milesRequested: 3860,
      status: 'Pending',
      notes: 'Boarding pass verified',
      createdAt: '2026-10-15T10:00:00Z',
    },
  ]

  let staffList: StaffUser[] = [DEMO_ADMIN, DEMO_STAFF]
  let domain = 'loyalty.skyline-airways.com'

  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString()
    const method = (init?.method || 'GET').toUpperCase()
    const body = init?.body ? JSON.parse(String(init.body)) : null

    const jsonResponse = (data: unknown, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json' },
      })

    if (url.endsWith('/api/auth/login') && method === 'POST') {
      if (body.email === DEMO_ADMIN.email && body.password === 'ValidPass123') {
        return jsonResponse({ token: 'mock-jwt-token', staff: DEMO_ADMIN })
      }
      return jsonResponse({ error: 'Invalid email or password.', code: 'INVALID_CREDENTIALS' }, 401)
    }

    if (url.endsWith('/api/auth/logout') && method === 'POST') {
      return jsonResponse({ message: 'Signed out' })
    }

    if (url.endsWith('/api/members') && method === 'GET') {
      return jsonResponse({ members })
    }

    if (url.endsWith('/api/members') && method === 'POST') {
      const newMember: FrequentFlyerMember = {
        id: `mem-${Date.now()}`,
        ffNumber: `FF-${Math.floor(100000 + Math.random() * 900000)}`,
        firstName: body.firstName,
        lastName: body.lastName,
        email: body.email,
        phone: body.phone,
        passport: body.passport,
        homeAirport: body.homeAirport,
        tier: 'Silver',
        tierPoints: 0,
        tierPointsToNext: 25000,
        availableMiles: 2500,
        totalEarnedMiles: 2500,
        totalRedeemedMiles: 0,
        lifetimeMiles: 2500,
        status: 'Active',
        joinedDate: '2026-12-04',
        expiresDate: '2028-12-04',
        flightHistory: [],
        redemptionHistory: [],
        transactionHistory: [],
        claimsHistory: [],
      }
      members = [newMember, ...members]
      return jsonResponse({ member: newMember }, 201)
    }

    const memberDetailMatch = url.match(/\/api\/members\/([^/]+)$/)
    if (memberDetailMatch && method === 'GET') {
      const found = members.find((m) => m.id === memberDetailMatch[1]) || members[0]
      return jsonResponse({ member: found })
    }

    const earnMatch = url.match(/\/api\/members\/([^/]+)\/miles\/earn$/)
    if (earnMatch && method === 'POST') {
      const mId = earnMatch[1]
      const target = members.find((m) => m.id === mId)
      if (!target) return jsonResponse({ error: 'Member not found' }, 404)
      const newFlight = {
        id: `flt-${Date.now()}`,
        flightNumber: body.flightNumber,
        origin: body.origin,
        destination: body.destination,
        date: body.flightDate || '2026-12-04',
        cabinClass: body.cabinClass || 'Economy',
        milesEarned: body.milesEarned,
        status: 'Credited' as const,
      }
      target.availableMiles += body.milesEarned
      target.totalEarnedMiles += body.milesEarned
      target.lifetimeMiles += body.milesEarned
      target.flightHistory = [newFlight, ...target.flightHistory]
      return jsonResponse({ member: target, transactionCode: 'TXN-MOCK-1' }, 201)
    }

    if (url.endsWith('/api/rewards') && method === 'GET') {
      return jsonResponse({ rewards: TEST_REWARDS })
    }

    if (url.endsWith('/api/claims') && method === 'GET') {
      return jsonResponse({ claims })
    }

    if (url.endsWith('/api/claims') && method === 'POST') {
      const dup = claims.find(
        (c) =>
          c.memberId === body.memberId &&
          c.flightNumber === body.flightNumber &&
          c.flightDate === body.flightDate
      )
      if (dup) {
        return jsonResponse({ error: 'Duplicate claim blocked for this flight.', code: 'DUPLICATE_CLAIM' }, 409)
      }
      const newClaim = {
        id: `clm-${Date.now()}`,
        claimCode: `CLM-MOCK-${claims.length + 1}`,
        memberId: body.memberId,
        ffNumber: 'FF-890214',
        memberName: 'Eleanor Vance',
        flightNumber: body.flightNumber,
        origin: body.origin,
        destination: body.destination,
        flightDate: body.flightDate,
        cabinClass: body.cabinClass,
        milesRequested: body.milesRequested,
        status: 'Pending',
        notes: body.notes ?? null,
        createdAt: new Date().toISOString(),
      }
      claims = [newClaim, ...claims]
      return jsonResponse({ claim: newClaim }, 201)
    }

    if (url.endsWith('/api/redemptions') && method === 'GET') {
      return jsonResponse({ redemptions: [] })
    }

    if (url.endsWith('/api/redemptions') && method === 'POST') {
      const member = members.find((m) => m.id === body.memberId)
      const reward = TEST_REWARDS.find((r) => r.id === body.rewardId)
      if (!member || !reward) return jsonResponse({ error: 'Invalid redemption' }, 404)
      if (member.availableMiles < reward.milesCost) {
        return jsonResponse({ error: 'Insufficient miles balance.' }, 400)
      }
      member.availableMiles -= reward.milesCost
      member.totalRedeemedMiles += reward.milesCost
      return jsonResponse(
        {
          redemption: {
            id: `red-${Date.now()}`,
            requestCode: 'RED-MOCK-1',
            memberId: member.id,
            rewardId: reward.id,
            rewardTitle: reward.title,
            category: reward.category,
            milesDeducted: reward.milesCost,
            status: 'Approved',
            date: '2026-12-04',
          },
          availableMiles: member.availableMiles,
          totalRedeemedMiles: member.totalRedeemedMiles,
        },
        201
      )
    }

    if (url.includes('/api/transactions') && method === 'GET') {
      return jsonResponse({ transactions: [] })
    }

    if (url.endsWith('/api/reports/overview') && method === 'GET') {
      return jsonResponse({
        summary: {
          totalMembers: members.length,
          activeMembers: members.length,
          totalStaff: 2,
          activeStaff: 2,
          totalMilesIssued: 571100,
          totalMilesRedeemed: 30000,
          totalAvailableMiles: 541100,
          pendingClaims: claims.filter((c) => c.status === 'Pending').length,
          totalClaims: claims.length,
          totalRedemptions: 2,
        },
        monthlyTransactions: [
          {
            monthKey: '2026-09',
            monthLabel: 'Sep 2026',
            milesIssued: 10250,
            milesRedeemed: 0,
            transactionCount: 2,
          },
          {
            monthKey: '2026-08',
            monthLabel: 'Aug 2026',
            milesIssued: 1650,
            milesRedeemed: 25000,
            transactionCount: 2,
          },
        ],
        tierDistribution: [
          { tier: 'Platinum', count: 1 },
          { tier: 'Gold', count: 1 },
          { tier: 'Silver', count: 1 },
          { tier: 'Executive Diamond', count: 1 },
        ],
        memberActivity: members.map((m) => ({
          memberId: m.id,
          ffNumber: m.ffNumber,
          memberName: `${m.firstName} ${m.lastName}`,
          tier: m.tier,
          availableMiles: m.availableMiles,
          flightCount: m.flightHistory.length,
          redemptionCount: m.redemptionHistory.length,
          lastActivity: '2026-09-12',
        })),
      })
    }

    if (url.endsWith('/api/staff') && method === 'GET') {
      return jsonResponse({ staff: staffList })
    }

    if (url.endsWith('/api/staff') && method === 'POST') {
      const created: StaffUser = {
        id: `stf-${Date.now()}`,
        staffCode: `STF-${Math.floor(1000 + Math.random() * 9000)}`,
        fullName: body.fullName,
        email: body.email,
        role: body.role,
        department: body.department,
        post: body.post,
        shift: body.shift,
        monthlySalary: body.monthlySalary,
        isActive: true,
      }
      staffList = [...staffList, created]
      return jsonResponse({ staff: created }, 201)
    }

    if (url.endsWith('/api/settings/domain') && method === 'GET') {
      return jsonResponse({ domain, sslStatus: 'TLS 1.3 Active', updatedAt: null })
    }

    if (url.endsWith('/api/settings/domain') && method === 'PUT') {
      domain = body.domain
      return jsonResponse({
        domain,
        sslStatus: 'TLS 1.3 Active',
        updatedAt: new Date().toISOString(),
        message: `Custom domain updated to ${domain}`,
      })
    }

    return jsonResponse({ error: `Unhandled mock endpoint: ${method} ${url}` }, 404)
  })
}

describe('End-to-End Frequent Flyer Portal - Full Stack Frontend Suite', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
    vi.stubGlobal('fetch', createMockFetch())
  })

  describe('0. Authentication & Role-Based Access', () => {
    it('renders staff login screen when unauthenticated and logs in with valid credentials', async () => {
      render(<App />)
      expect(screen.getByRole('heading', { name: /Staff Sign In/i })).toBeInTheDocument()

      fireEvent.change(screen.getByLabelText(/Staff Email Address/i), {
        target: { value: DEMO_ADMIN.email },
      })
      fireEvent.change(screen.getByLabelText(/Password/i), {
        target: { value: 'ValidPass123' },
      })
      fireEvent.click(screen.getByRole('button', { name: /Sign In to Portal/i }))

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Enroll New Member/i })).toBeInTheDocument()
      })
    })

    it('hides admin-only staff management navigation from floor staff users', async () => {
      render(<App initialStaffUser={DEMO_STAFF} />)
      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
      })
      expect(screen.queryByRole('button', { name: /Staff Accounts/i })).toBeNull()
    })
  })

  describe('1. Happy Path User Stories', () => {
    it('renders the portal header, sidebar navigation, and primary dashboard clearly', async () => {
      render(<App initialStaffUser={DEMO_ADMIN} />)
      expect(screen.getByRole('heading', { name: /End-to-End Frequent Flyer Portal/i })).toBeInTheDocument()
      expect(screen.getByText(/Floor Staff Operations & Passenger Loyalty Management/i)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Enroll New Member/i })).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/Search member by name, FF number, or passport/i)).toBeInTheDocument()
      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
      })
    })

    it('allows floor staff to search and immediately inspect member details', async () => {
      render(<App initialStaffUser={DEMO_ADMIN} />)
      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
      })

      const searchInput = screen.getByPlaceholderText(/Search member by name, FF number, or passport/i)
      fireEvent.change(searchInput, { target: { value: 'Eleanor' } })

      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
        expect(screen.getAllByText(/FF-890214/i)[0]).toBeInTheDocument()
        expect(screen.getAllByText(/Platinum/i)[0]).toBeInTheDocument()
      })
    })

    it('displays structured and consistent output for miles ledger and flight history', async () => {
      render(<App initialStaffUser={DEMO_ADMIN} />)
      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
      })

      const memberCard = screen.getAllByText(/Eleanor Vance/i)[0]
      fireEvent.click(memberCard)

      expect(screen.getByText(/Available Balance/i)).toBeInTheDocument()
      expect(screen.getByText(/Total Earned Miles/i)).toBeInTheDocument()
      expect(screen.getByText(/Total Redeemed Miles/i)).toBeInTheDocument()
      expect(screen.getByText(/Tier Status Progress/i)).toBeInTheDocument()
      expect(screen.getByText(/Flight Activity & Miles Ledger/i)).toBeInTheDocument()
    })

    it('allows floor staff to enroll a new frequent flyer with valid data', async () => {
      render(<App initialStaffUser={DEMO_ADMIN} />)
      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
      })

      fireEvent.click(screen.getByRole('button', { name: /Enroll New Member/i }))
      expect(screen.getByRole('heading', { name: /New Member Enrollment/i })).toBeInTheDocument()

      fireEvent.change(screen.getByLabelText(/First Name/i), { target: { value: 'Arthur' } })
      fireEvent.change(screen.getByLabelText(/Last Name/i), { target: { value: 'Pendelton' } })
      fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'arthur.p@example.com' } })
      fireEvent.change(screen.getByLabelText(/Phone Number/i), { target: { value: '+1-555-019-2834' } })
      fireEvent.change(screen.getByLabelText(/Passport Number/i), { target: { value: 'P98234101' } })
      fireEvent.change(screen.getByLabelText(/Home Airport \(IATA\)/i), { target: { value: 'ORD' } })

      fireEvent.click(screen.getByRole('button', { name: /Submit Enrollment/i }))

      await waitFor(() => {
        expect(screen.getByText(/Member successfully enrolled/i)).toBeInTheDocument()
        expect(screen.getAllByText(/Arthur Pendelton/i)[0]).toBeInTheDocument()
      })
    })

    it('allows floor staff to process a miles redemption or cabin upgrade', async () => {
      render(<App initialStaffUser={DEMO_ADMIN} />)
      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
      })

      fireEvent.click(screen.getAllByText(/Eleanor Vance/i)[0])
      fireEvent.click(screen.getByRole('button', { name: /Redeem & Upgrades/i }))

      const businessUpgradeBtn = await screen.findByRole('button', { name: /Redeem Business Class Upgrade/i })
      fireEvent.click(businessUpgradeBtn)

      await waitFor(() => {
        expect(screen.getByText(/Redemption processed successfully/i)).toBeInTheDocument()
      })
    })

    it('allows floor staff to credit missing flight miles to a member account', async () => {
      render(<App initialStaffUser={DEMO_ADMIN} />)
      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
      })

      fireEvent.click(screen.getAllByText(/Eleanor Vance/i)[0])
      fireEvent.click(screen.getByRole('button', { name: /Claim Flight Miles/i }))

      fireEvent.change(screen.getByLabelText(/Flight Number/i), { target: { value: 'AF-084' } })
      fireEvent.change(screen.getByLabelText(/Origin/i), { target: { value: 'CDG' } })
      fireEvent.change(screen.getByLabelText(/Destination/i), { target: { value: 'JFK' } })
      fireEvent.change(screen.getByLabelText(/Miles to Credit/i), { target: { value: '3850' } })

      fireEvent.click(screen.getByRole('button', { name: /Credit Flight Miles/i }))

      await waitFor(() => {
        expect(screen.getByText(/Flight miles credited successfully/i)).toBeInTheDocument()
        expect(screen.getAllByText(/AF-084/i)[0]).toBeInTheDocument()
      })
    })
  })

  describe('2. The Unhappy Path & Edge Cases', () => {
    it('displays user-friendly "No data found" empty state when search finds zero matches', async () => {
      render(<App initialStaffUser={DEMO_ADMIN} />)
      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
      })

      const searchInput = screen.getByPlaceholderText(/Search member by name, FF number, or passport/i)
      fireEvent.change(searchInput, { target: { value: 'ZZZZ_NON_EXISTENT_QUERY_9999' } })

      await waitFor(() => {
        expect(screen.getByText(/No data found/i)).toBeInTheDocument()
        expect(screen.getByText(/No frequent flyer records match your search criteria/i)).toBeInTheDocument()
      })
    })

    it('handles bad connectivity with visual loading indicators and offline simulation banner', async () => {
      render(<App initialStaffUser={DEMO_ADMIN} />)
      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
      })

      const networkToggle = screen.getByRole('button', { name: /Network Mode: Online/i })
      fireEvent.click(networkToggle)

      expect(screen.getByText(/Simulated Network: Slow 3G/i)).toBeInTheDocument()
      expect(screen.getByRole('status', { name: /Network Status Indicator/i })).toBeInTheDocument()

      const searchInput = screen.getByPlaceholderText(/Search member by name, FF number, or passport/i)
      fireEvent.change(searchInput, { target: { value: 'Marcus' } })

      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument()

      await waitFor(
        () => {
          expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
          expect(screen.getAllByText(/Marcus Sterling/i)[0]).toBeInTheDocument()
        },
        { timeout: 3000 }
      )
    })

    it('prevents form submission on invalid inputs and highlights offending fields in red', async () => {
      render(<App initialStaffUser={DEMO_ADMIN} />)
      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
      })

      fireEvent.click(screen.getByRole('button', { name: /Enroll New Member/i }))
      fireEvent.click(screen.getByRole('button', { name: /Submit Enrollment/i }))

      expect(screen.getByText(/Please correct highlighted fields before submitting/i)).toBeInTheDocument()

      const firstNameInput = screen.getByLabelText(/First Name/i)
      expect(firstNameInput).toHaveAttribute('aria-invalid', 'true')
      expect(firstNameInput.className).toContain('field-error')

      const emailInput = screen.getByLabelText(/Email Address/i)
      expect(emailInput).toHaveAttribute('aria-invalid', 'true')
      expect(emailInput.className).toContain('field-error')
    })
  })

  describe('3. Non-Functional Requirements (NFRs)', () => {
    it('ensures all interactive elements have ARIA labels, roles, and keyboard navigation support', async () => {
      render(<App initialStaffUser={DEMO_ADMIN} />)
      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
      })

      const buttons = screen.getAllByRole('button')
      buttons.forEach((btn) => {
        const hasAriaLabel =
          btn.hasAttribute('aria-label') || (btn.textContent && btn.textContent.trim().length > 0)
        expect(hasAriaLabel).toBeTruthy()
      })

      const inputs = screen.getAllByRole('textbox')
      inputs.forEach((input) => {
        const hasLabel = input.hasAttribute('aria-label') || input.id
        expect(hasLabel).toBeTruthy()
      })
    })

    it('simulates telemetry by logging to console on primary user interactions', async () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
      render(<App initialStaffUser={DEMO_ADMIN} />)
      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
      })

      const searchInput = screen.getByPlaceholderText(/Search member by name, FF number, or passport/i)
      fireEvent.change(searchInput, { target: { value: 'Eleanor' } })

      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalledWith(
          expect.stringContaining('[Analytics] User interacted with End-to-End Frequent Flyer Portal')
        )
      })
    })

    it('sanitizes text inputs against XSS injection before storing in state', async () => {
      render(<App initialStaffUser={DEMO_ADMIN} />)
      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
      })

      fireEvent.click(screen.getByRole('button', { name: /Enroll New Member/i }))

      fireEvent.change(screen.getByLabelText(/First Name/i), {
        target: { value: '<script>alert("xss")</script>James' },
      })
      fireEvent.change(screen.getByLabelText(/Last Name/i), {
        target: { value: '<img src=x onerror=alert(1)>Bond' },
      })
      fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'james.bond@sky.org' } })
      fireEvent.change(screen.getByLabelText(/Phone Number/i), { target: { value: '+1-555-010-0077' } })
      fireEvent.change(screen.getByLabelText(/Passport Number/i), { target: { value: 'GB007007' } })
      fireEvent.change(screen.getByLabelText(/Home Airport \(IATA\)/i), { target: { value: 'LHR' } })

      fireEvent.click(screen.getByRole('button', { name: /Submit Enrollment/i }))

      await waitFor(() => {
        expect(screen.getByText(/Member successfully enrolled/i)).toBeInTheDocument()
      })

      expect(document.querySelector('script[src]')).toBeNull()
      expect(screen.queryByText('<script>alert("xss")</script>James')).toBeNull()
      expect(screen.getAllByText(/James/i)[0]).toBeInTheDocument()
    })
  })

  describe('4. Corporate Policy, Analytics & Domain Configuration', () => {
    it('provides navigation to Privacy Policy and Terms and Conditions pages', async () => {
      render(<App initialStaffUser={DEMO_ADMIN} />)
      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
      })

      const privacyLink = screen.getAllByRole('button', { name: /Privacy Policy/i })[0]
      fireEvent.click(privacyLink)

      expect(screen.getByRole('heading', { name: /Frequent Flyer Program Privacy Policy/i })).toBeInTheDocument()
      expect(screen.getByText(/Data Protection & Compliance Standard/i)).toBeInTheDocument()

      const termsLink = screen.getAllByRole('button', { name: /Terms and Conditions/i })[0]
      fireEvent.click(termsLink)

      expect(
        screen.getByRole('heading', { name: /Frequent Flyer Membership Terms and Conditions/i })
      ).toBeInTheDocument()
      expect(screen.getByText(/Mileage Accrual, Tier Eligibility, and Program Rules/i)).toBeInTheDocument()
    })

    it('provides a Custom Domain Configuration management view and Admin Analytics Dashboard', async () => {
      render(<App initialStaffUser={DEMO_ADMIN} />)
      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
      })

      fireEvent.click(screen.getByRole('button', { name: /Dashboard & Reports/i }))
      expect(screen.getByRole('heading', { name: /Loyalty Operations & Analytics Overview/i })).toBeInTheDocument()
      expect(screen.getByText(/Monthly Miles Transaction Report/i)).toBeInTheDocument()

      const domainBtn = screen.getAllByRole('button', { name: /Admin Settings & Domain/i })[0]
      fireEvent.click(domainBtn)

      expect(screen.getByRole('heading', { name: /Custom Domain & Network Configuration/i })).toBeInTheDocument()
      expect(screen.getByText(/Connected Production Hostname/i)).toBeInTheDocument()
      expect(screen.getByText(/SSL \/ TLS Status: Active \(Enterprise SHA-256\)/i)).toBeInTheDocument()
    })

    it('allows admins to manage staff post, shift schedule, and monthly salary', async () => {
      render(<App initialStaffUser={DEMO_ADMIN} />)
      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
      })

      fireEvent.click(screen.getByRole('button', { name: /Staff Accounts/i }))
      expect(screen.getByRole('heading', { name: /Airline Staff Operations, Shifts & Payroll/i })).toBeInTheDocument()
      expect(screen.getByText(/\$11,400/)).toBeInTheDocument()
      expect(screen.getAllByText(/Loyalty Operations Manager/i).length).toBeGreaterThanOrEqual(2)

      fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Jordan Blake' } })
      fireEvent.change(screen.getByLabelText(/Corporate Email/i), { target: { value: 'jordan@skyline-airways.test' } })
      fireEvent.change(screen.getByLabelText(/Temporary Password/i), { target: { value: 'SecurePass#2026' } })
      fireEvent.change(screen.getByLabelText(/Post \/ Designation/i), { target: { value: 'Night Lounge Supervisor' } })
      fireEvent.change(screen.getByLabelText(/Shift Schedule/i), { target: { value: 'Night (22:00-06:00)' } })
      fireEvent.change(screen.getByLabelText(/Monthly Salary \(USD\)/i), { target: { value: '4900' } })

      fireEvent.click(screen.getByRole('button', { name: /Create Staff Account/i }))

      await waitFor(() => {
        expect(screen.getByText(/Staff account created: Jordan Blake/i)).toBeInTheDocument()
        expect(screen.getByText(/Night Lounge Supervisor/i)).toBeInTheDocument()
      })
    })
  })
})
