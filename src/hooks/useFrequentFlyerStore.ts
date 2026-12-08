import { useState, useEffect, useMemo, useCallback } from 'react'
import { apiRequest, ApiError } from '../api/client'
import type {
  AccountStatus,
  CabinClass,
  DomainConfig,
  FrequentFlyerMember,
  MilesClaimRecord,
  MilesTransactionRecord,
  NetworkMode,
  RedemptionRecord,
  ReportsOverview,
  RewardOption,
  StaffRole,
  StaffShift,
  StaffUser,
} from '../types'
import { sanitizeInput } from '../utils/sanitize'
import { trackTelemetry } from '../utils/telemetry'

export interface EnrollmentPayload {
  firstName: string
  lastName: string
  email: string
  phone: string
  passport: string
  homeAirport: string
}

export interface CreditFlightPayload {
  flightNumber: string
  origin: string
  destination: string
  flightDate?: string
  milesEarned: number
  cabinClass?: CabinClass
  notes?: string
}

export interface CreateStaffPayload {
  fullName: string
  email: string
  password: string
  role: StaffRole
  department: string
  post: string
  shift: StaffShift
  monthlySalary: number
}

export function useFrequentFlyerStore(isAuthenticated: boolean, userRole?: StaffRole) {
  const [members, setMembers] = useState<FrequentFlyerMember[]>([])
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null)
  const [selectedMemberDetail, setSelectedMemberDetail] = useState<FrequentFlyerMember | null>(null)
  const [rewards, setRewards] = useState<RewardOption[]>([])
  const [claims, setClaims] = useState<MilesClaimRecord[]>([])
  const [redemptions, setRedemptions] = useState<RedemptionRecord[]>([])
  const [transactions, setTransactions] = useState<MilesTransactionRecord[]>([])
  const [reports, setReports] = useState<ReportsOverview | null>(null)
  const [staffList, setStaffList] = useState<StaffUser[]>([])
  const [domainConfig, setDomainConfig] = useState<DomainConfig>({
    domain: 'loyalty.skyline-airways.com',
    sslStatus: 'TLS 1.3 Active',
    updatedAt: null,
  })

  const [searchQuery, setSearchQuery] = useState('')
  const [tierFilter, setTierFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [airportFilter, setAirportFilter] = useState('ALL')

  const [networkMode, setNetworkModeState] = useState<NetworkMode>('Online')
  const [isLoading, setIsLoading] = useState(false)
  const [isDetailLoading, setIsDetailLoading] = useState(false)
  const [successNotification, setSuccessNotification] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Auto-clear notifications after 5 seconds
  useEffect(() => {
    if (!successNotification) return
    const timer = setTimeout(() => setSuccessNotification(null), 5000)
    return () => clearTimeout(timer)
  }, [successNotification])

  useEffect(() => {
    if (!errorMessage) return
    const timer = setTimeout(() => setErrorMessage(null), 5000)
    return () => clearTimeout(timer)
  }, [errorMessage])

  const loadMemberDetail = useCallback(
    async (memberId: string, modeOverride?: NetworkMode) => {
      const mode = modeOverride ?? networkMode
      if (mode === 'Offline') return
      setIsDetailLoading(true)
      try {
        const res = await apiRequest<{ member: FrequentFlyerMember }>(`/api/members/${memberId}`, {
          networkMode: mode,
        })
        setSelectedMemberDetail(res.member)
      } catch (err) {
        if (err instanceof ApiError && err.code !== 'NETWORK_OFFLINE') {
          setErrorMessage(err.message)
        }
      } finally {
        setIsDetailLoading(false)
      }
    },
    [networkMode]
  )

  const refreshOperationalData = useCallback(async () => {
    if (!isAuthenticated || networkMode === 'Offline') return
    setIsLoading(true)
    try {
      const [
        membersRes,
        rewardsRes,
        claimsRes,
        redemptionsRes,
        transactionsRes,
        reportsRes,
        domainRes,
      ] = await Promise.all([
        apiRequest<{ members: FrequentFlyerMember[] }>('/api/members'),
        apiRequest<{ rewards: RewardOption[] }>('/api/rewards'),
        apiRequest<{ claims: MilesClaimRecord[] }>('/api/claims'),
        apiRequest<{ redemptions: RedemptionRecord[] }>('/api/redemptions'),
        apiRequest<{ transactions: MilesTransactionRecord[] }>('/api/transactions?limit=100'),
        apiRequest<ReportsOverview>('/api/reports/overview'),
        apiRequest<DomainConfig>('/api/settings/domain'),
      ])

      const normalizedMembers = membersRes.members.map((m) => ({
        ...m,
        flightHistory: m.flightHistory ?? [],
        redemptionHistory: m.redemptionHistory ?? [],
        transactionHistory: m.transactionHistory ?? [],
        claimsHistory: m.claimsHistory ?? [],
      }))

      setMembers(normalizedMembers)
      setRewards(rewardsRes.rewards)
      setClaims(claimsRes.claims)
      setRedemptions(redemptionsRes.redemptions)
      setTransactions(transactionsRes.transactions)
      setReports(reportsRes)
      setDomainConfig(domainRes)

      if (userRole === 'admin') {
        const staffRes = await apiRequest<{ staff: StaffUser[] }>('/api/staff')
        setStaffList(staffRes.staff)
      } else {
        setStaffList([])
      }

      const targetId =
        selectedMemberId && normalizedMembers.some((m) => m.id === selectedMemberId)
          ? selectedMemberId
          : normalizedMembers[0]?.id ?? null

      if (targetId) {
        setSelectedMemberId(targetId)
        await loadMemberDetail(targetId, 'Online')
      } else {
        setSelectedMemberId(null)
        setSelectedMemberDetail(null)
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to load loyalty portal data.'
      setErrorMessage(msg)
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated, networkMode, userRole, selectedMemberId, loadMemberDetail])

  // Initial load on sign-in
  useEffect(() => {
    if (!isAuthenticated) {
      setMembers([])
      setSelectedMemberId(null)
      setSelectedMemberDetail(null)
      setClaims([])
      setRedemptions([])
      setTransactions([])
      setReports(null)
      setStaffList([])
      return
    }
    void refreshOperationalData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, userRole])

  const setNetworkMode = useCallback((mode: NetworkMode) => {
    setNetworkModeState(mode)
    trackTelemetry('TOGGLE_NETWORK_MODE', { newMode: mode })
  }, [])

  const handleSearchChange = useCallback(
    (query: string) => {
      setSearchQuery(query)
      trackTelemetry('SEARCH_QUERY_CHANGE', { query })

      if (networkMode === 'Slow 3G') {
        setIsLoading(true)
        const delay = setTimeout(() => {
          setIsLoading(false)
        }, 500)
        return () => clearTimeout(delay)
      }
      setIsLoading(false)
    },
    [networkMode]
  )

  const resetFilters = useCallback(() => {
    setSearchQuery('')
    setTierFilter('All')
    setStatusFilter('All')
    setAirportFilter('ALL')
  }, [])

  const availableAirports = useMemo(() => {
    const set = new Set<string>()
    members.forEach((m) => {
      if (m.homeAirport) set.add(m.homeAirport)
    })
    return Array.from(set).sort()
  }, [members])

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return members.filter((member) => {
      if (tierFilter !== 'All' && member.tier !== tierFilter) return false
      if (statusFilter !== 'All' && member.status !== statusFilter) return false
      if (airportFilter !== 'ALL' && member.homeAirport !== airportFilter) return false
      if (!q) return true

      const fullName = `${member.firstName} ${member.lastName}`.toLowerCase()
      return (
        fullName.includes(q) ||
        member.ffNumber.toLowerCase().includes(q) ||
        member.passport.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q) ||
        member.homeAirport.toLowerCase().includes(q)
      )
    })
  }, [members, searchQuery, tierFilter, statusFilter, airportFilter])

  const selectedMember = useMemo(() => {
    if (selectedMemberDetail && selectedMemberDetail.id === selectedMemberId) {
      return selectedMemberDetail
    }
    if (!selectedMemberId) return filteredMembers[0] || members[0] || null
    return members.find((m) => m.id === selectedMemberId) || filteredMembers[0] || null
  }, [selectedMemberDetail, selectedMemberId, filteredMembers, members])

  const selectMember = useCallback(
    (id: string) => {
      setSelectedMemberId(id)
      trackTelemetry('SELECT_MEMBER', { memberId: id })
      void loadMemberDetail(id)
    },
    [loadMemberDetail]
  )

  const enrollMember = useCallback(
    async (payload: EnrollmentPayload): Promise<{ success: boolean; member?: FrequentFlyerMember; error?: string }> => {
      const cleanPayload: EnrollmentPayload = {
        firstName: sanitizeInput(payload.firstName),
        lastName: sanitizeInput(payload.lastName),
        email: sanitizeInput(payload.email),
        phone: sanitizeInput(payload.phone),
        passport: sanitizeInput(payload.passport).toUpperCase(),
        homeAirport: sanitizeInput(payload.homeAirport).toUpperCase(),
      }

      try {
        const res = await apiRequest<{ member: FrequentFlyerMember }>('/api/members', {
          method: 'POST',
          networkMode,
          body: JSON.stringify(cleanPayload),
        })
        const created: FrequentFlyerMember = {
          ...res.member,
          flightHistory: [],
          redemptionHistory: [],
          transactionHistory: [],
          claimsHistory: [],
        }
        setMembers((prev) => [created, ...prev])
        setSelectedMemberId(created.id)
        await loadMemberDetail(created.id)
        await refreshOperationalData()
        setSuccessNotification(
          `Member successfully enrolled: ${created.firstName} ${created.lastName} (${created.ffNumber})`
        )
        trackTelemetry('ENROLL_MEMBER_SUCCESS', { ffNumber: created.ffNumber, email: created.email })
        return { success: true, member: created }
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : 'Failed to enroll member.'
        setErrorMessage(msg)
        return { success: false, error: msg }
      }
    },
    [networkMode, loadMemberDetail, refreshOperationalData]
  )

  const updateMemberStatus = useCallback(
    async (memberId: string, status: AccountStatus): Promise<boolean> => {
      try {
        await apiRequest<{ member: FrequentFlyerMember }>(`/api/members/${memberId}`, {
          method: 'PATCH',
          networkMode,
          body: JSON.stringify({ status }),
        })
        await refreshOperationalData()
        await loadMemberDetail(memberId)
        setSuccessNotification(`Member account status updated to ${status}.`)
        trackTelemetry('UPDATE_MEMBER_STATUS', { memberId, status })
        return true
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : 'Failed to update member status.'
        setErrorMessage(msg)
        return false
      }
    },
    [networkMode, refreshOperationalData, loadMemberDetail]
  )

  const creditFlightMiles = useCallback(
    async (memberId: string, payload: CreditFlightPayload): Promise<{ success: boolean; error?: string }> => {
      const cleanFlight = sanitizeInput(payload.flightNumber).toUpperCase()
      const cleanOrigin = sanitizeInput(payload.origin).toUpperCase()
      const cleanDest = sanitizeInput(payload.destination).toUpperCase()
      const miles = Math.max(0, Number(payload.milesEarned) || 0)

      try {
        await apiRequest(`/api/members/${memberId}/miles/earn`, {
          method: 'POST',
          networkMode,
          body: JSON.stringify({
            flightNumber: cleanFlight,
            origin: cleanOrigin,
            destination: cleanDest,
            flightDate: payload.flightDate || new Date().toISOString().slice(0, 10),
            cabinClass: payload.cabinClass || 'Economy',
            milesEarned: miles,
          }),
        })
        await refreshOperationalData()
        await loadMemberDetail(memberId)
        setSuccessNotification(
          `Flight miles credited successfully: ${cleanFlight} (+${miles.toLocaleString()} miles)`
        )
        trackTelemetry('CREDIT_FLIGHT_MILES_SUCCESS', { memberId, flightNumber: cleanFlight, miles })
        return { success: true }
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : 'Failed to credit flight miles.'
        setErrorMessage(msg)
        return { success: false, error: msg }
      }
    },
    [networkMode, refreshOperationalData, loadMemberDetail]
  )

  const submitMilesClaim = useCallback(
    async (memberId: string, payload: CreditFlightPayload): Promise<{ success: boolean; error?: string }> => {
      const cleanFlight = sanitizeInput(payload.flightNumber).toUpperCase()
      const cleanOrigin = sanitizeInput(payload.origin).toUpperCase()
      const cleanDest = sanitizeInput(payload.destination).toUpperCase()
      const miles = Math.max(0, Number(payload.milesEarned) || 0)

      try {
        const res = await apiRequest<{ claim: { claimCode: string } }>('/api/claims', {
          method: 'POST',
          networkMode,
          body: JSON.stringify({
            memberId,
            flightNumber: cleanFlight,
            origin: cleanOrigin,
            destination: cleanDest,
            flightDate: payload.flightDate || new Date().toISOString().slice(0, 10),
            cabinClass: payload.cabinClass || 'Economy',
            milesRequested: miles,
            notes: payload.notes ? sanitizeInput(payload.notes) : undefined,
          }),
        })
        await refreshOperationalData()
        if (selectedMemberId === memberId) {
          await loadMemberDetail(memberId)
        }
        setSuccessNotification(`Missing miles claim submitted: ${res.claim.claimCode} (${cleanFlight})`)
        trackTelemetry('SUBMIT_MILES_CLAIM', { memberId, flightNumber: cleanFlight, miles })
        return { success: true }
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : 'Failed to submit missing miles claim.'
        setErrorMessage(msg)
        return { success: false, error: msg }
      }
    },
    [networkMode, refreshOperationalData, loadMemberDetail, selectedMemberId]
  )

  const reviewMilesClaim = useCallback(
    async (claimId: string, decision: 'Approved' | 'Rejected', notes?: string): Promise<boolean> => {
      try {
        const res = await apiRequest<{ claimCode: string; status: string }>(`/api/claims/${claimId}/review`, {
          method: 'PATCH',
          networkMode,
          body: JSON.stringify({
            decision,
            notes: notes ? sanitizeInput(notes) : undefined,
          }),
        })
        await refreshOperationalData()
        if (selectedMemberId) {
          await loadMemberDetail(selectedMemberId)
        }
        setSuccessNotification(`Claim ${res.claimCode} marked as ${res.status}.`)
        trackTelemetry('REVIEW_MILES_CLAIM', { claimId, decision })
        return true
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : 'Failed to review claim.'
        setErrorMessage(msg)
        return false
      }
    },
    [networkMode, refreshOperationalData, loadMemberDetail, selectedMemberId]
  )

  const redeemReward = useCallback(
    async (memberId: string, rewardId: string, notes?: string): Promise<{ success: boolean; error?: string }> => {
      try {
        const res = await apiRequest<{
          redemption: { rewardTitle: string; milesDeducted: number; requestCode: string }
        }>('/api/redemptions', {
          method: 'POST',
          networkMode,
          body: JSON.stringify({
            memberId,
            rewardId,
            notes: notes ? sanitizeInput(notes) : undefined,
          }),
        })
        await refreshOperationalData()
        await loadMemberDetail(memberId)
        setSuccessNotification(
          `Redemption processed successfully: ${res.redemption.rewardTitle} (-${res.redemption.milesDeducted.toLocaleString()} miles)`
        )
        trackTelemetry('REDEEM_UPGRADE_SUCCESS', {
          memberId,
          description: res.redemption.rewardTitle,
          milesCost: res.redemption.milesDeducted,
        })
        return { success: true }
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : 'Redemption failed.'
        setErrorMessage(msg)
        trackTelemetry('REDEEM_UPGRADE_FAILED', { memberId, error: msg })
        return { success: false, error: msg }
      }
    },
    [networkMode, refreshOperationalData, loadMemberDetail]
  )

  const updateRedemptionStatus = useCallback(
    async (redemptionId: string, status: RedemptionRecord['status']): Promise<boolean> => {
      try {
        await apiRequest(`/api/redemptions/${redemptionId}/status`, {
          method: 'PATCH',
          networkMode,
          body: JSON.stringify({ status }),
        })
        await refreshOperationalData()
        if (selectedMemberId) {
          await loadMemberDetail(selectedMemberId)
        }
        setSuccessNotification(`Redemption status updated to ${status}.`)
        trackTelemetry('UPDATE_REDEMPTION_STATUS', { redemptionId, status })
        return true
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : 'Failed to update redemption status.'
        setErrorMessage(msg)
        return false
      }
    },
    [networkMode, refreshOperationalData, loadMemberDetail, selectedMemberId]
  )

  const createStaffAccount = useCallback(
    async (payload: CreateStaffPayload): Promise<{ success: boolean; error?: string }> => {
      try {
        const res = await apiRequest<{ staff: StaffUser }>('/api/staff', {
          method: 'POST',
          networkMode,
          body: JSON.stringify({
            fullName: sanitizeInput(payload.fullName),
            email: sanitizeInput(payload.email),
            password: payload.password,
            role: payload.role,
            department: sanitizeInput(payload.department),
            post: sanitizeInput(payload.post),
            shift: payload.shift,
            monthlySalary: Number(payload.monthlySalary) || 0,
          }),
        })
        await refreshOperationalData()
        setSuccessNotification(`Staff account created: ${res.staff.fullName} (${res.staff.staffCode})`)
        return { success: true }
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : 'Failed to create staff account.'
        setErrorMessage(msg)
        return { success: false, error: msg }
      }
    },
    [networkMode, refreshOperationalData]
  )

  const updateStaffAccount = useCallback(
    async (
      staffId: string,
      updates: Partial<Pick<StaffUser, 'role' | 'department' | 'post' | 'shift' | 'monthlySalary' | 'isActive'>>
    ): Promise<boolean> => {
      try {
        await apiRequest(`/api/staff/${staffId}`, {
          method: 'PATCH',
          networkMode,
          body: JSON.stringify(updates),
        })
        await refreshOperationalData()
        setSuccessNotification('Staff account updated successfully.')
        return true
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : 'Failed to update staff account.'
        setErrorMessage(msg)
        return false
      }
    },
    [networkMode, refreshOperationalData]
  )

  const saveDomainConfig = useCallback(
    async (domain: string): Promise<{ success: boolean; message?: string }> => {
      try {
        const res = await apiRequest<DomainConfig & { message: string }>('/api/settings/domain', {
          method: 'PUT',
          networkMode,
          body: JSON.stringify({ domain: sanitizeInput(domain).toLowerCase() }),
        })
        setDomainConfig({ domain: res.domain, sslStatus: res.sslStatus, updatedAt: res.updatedAt })
        setSuccessNotification(res.message || 'Custom domain configuration saved.')
        return { success: true, message: res.message }
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : 'Failed to save domain settings.'
        setErrorMessage(msg)
        return { success: false, message: msg }
      }
    },
    [networkMode]
  )

  return {
    members,
    filteredMembers,
    selectedMember,
    selectedMemberId,
    rewards,
    claims,
    redemptions,
    transactions,
    reports,
    staffList,
    domainConfig,
    availableAirports,
    searchQuery,
    tierFilter,
    statusFilter,
    airportFilter,
    networkMode,
    isLoading,
    isDetailLoading,
    successNotification,
    errorMessage,
    setNetworkMode,
    handleSearchChange,
    setTierFilter,
    setStatusFilter,
    setAirportFilter,
    resetFilters,
    selectMember,
    enrollMember,
    updateMemberStatus,
    creditFlightMiles,
    submitMilesClaim,
    reviewMilesClaim,
    redeemReward,
    updateRedemptionStatus,
    createStaffAccount,
    updateStaffAccount,
    saveDomainConfig,
    refreshOperationalData,
    setSuccessNotification,
    setErrorMessage,
  }
}
