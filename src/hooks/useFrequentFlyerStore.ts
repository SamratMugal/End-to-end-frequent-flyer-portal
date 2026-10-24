import { useState, useEffect, useMemo, useCallback } from 'react'
import type { FrequentFlyerMember, NetworkMode, FlightRecord, RedemptionRecord } from '../types'
import { INITIAL_MEMBERS } from '../data/mockMembers'
import { sanitizeInput } from '../utils/sanitize'
import { trackTelemetry } from '../utils/telemetry'

const STORAGE_KEY = 'frequent_flyer_portal_members_v1'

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
  milesEarned: number
  cabinClass?: 'Economy' | 'Premium Economy' | 'Business' | 'First'
}

export function useFrequentFlyerStore() {
  const [members, setMembers] = useState<FrequentFlyerMember[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        return JSON.parse(stored)
      }
    } catch {
      // Fallback to initial seed
    }
    return INITIAL_MEMBERS
  })

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>('mem-001')
  const [networkMode, setNetworkModeState] = useState<NetworkMode>('Online')
  const [isLoading, setIsLoading] = useState(false)
  const [successNotification, setSuccessNotification] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(members))
    } catch {
      // Ignore storage write issues
    }
  }, [members])

  // Clear notifications after 5 seconds
  useEffect(() => {
    if (successNotification) {
      const timer = setTimeout(() => setSuccessNotification(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [successNotification])

  useEffect(() => {
    if (errorMessage) {
      const timer = setTimeout(() => setErrorMessage(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [errorMessage])

  // Network mode switcher
  const setNetworkMode = useCallback((mode: NetworkMode) => {
    setNetworkModeState(mode)
    trackTelemetry('TOGGLE_NETWORK_MODE', { newMode: mode })
  }, [])

  // Search handler with Slow 3G simulation
  const handleSearchChange = useCallback((query: string) => {
    setSearchQuery(query)
    trackTelemetry('SEARCH_QUERY_CHANGE', { query })

    if (networkMode === 'Slow 3G') {
      setIsLoading(true)
      const delay = setTimeout(() => {
        setIsLoading(false)
      }, 500)
      return () => clearTimeout(delay)
    } else {
      setIsLoading(false)
    }
  }, [networkMode])

  // Filtered members list
  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return members

    return members.filter((member) => {
      const fullName = `${member.firstName} ${member.lastName}`.toLowerCase()
      const ffNumber = member.ffNumber.toLowerCase()
      const passport = member.passport.toLowerCase()
      const email = member.email.toLowerCase()
      const airport = member.homeAirport.toLowerCase()
      return (
        fullName.includes(q) ||
        ffNumber.includes(q) ||
        passport.includes(q) ||
        email.includes(q) ||
        airport.includes(q)
      )
    })
  }, [members, searchQuery])

  // Selected member
  const selectedMember = useMemo(() => {
    if (!selectedMemberId) return filteredMembers[0] || members[0] || null
    return members.find((m) => m.id === selectedMemberId) || filteredMembers[0] || null
  }, [members, filteredMembers, selectedMemberId])

  const selectMember = useCallback((id: string) => {
    setSelectedMemberId(id)
    trackTelemetry('SELECT_MEMBER', { memberId: id })
  }, [])

  // Enroll new member
  const enrollMember = useCallback((payload: EnrollmentPayload): { success: boolean; member?: FrequentFlyerMember } => {
    const cleanFirst = sanitizeInput(payload.firstName)
    const cleanLast = sanitizeInput(payload.lastName)
    const cleanEmail = sanitizeInput(payload.email)
    const cleanPhone = sanitizeInput(payload.phone)
    const cleanPassport = sanitizeInput(payload.passport)
    const cleanAirport = sanitizeInput(payload.homeAirport).toUpperCase()

    const randomSuffix = Math.floor(100000 + Math.random() * 900000)
    const ffNumber = `FF-${randomSuffix}`
    const newId = `mem-${Date.now()}`

    const newMember: FrequentFlyerMember = {
      id: newId,
      ffNumber,
      firstName: cleanFirst,
      lastName: cleanLast,
      email: cleanEmail,
      phone: cleanPhone,
      passport: cleanPassport,
      homeAirport: cleanAirport,
      tier: 'Silver',
      tierPoints: 0,
      tierPointsToNext: 25000,
      availableMiles: 2500, // Welcome bonus
      lifetimeMiles: 2500,
      status: 'Active',
      joinedDate: new Date().toISOString().split('T')[0],
      expiresDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000 * 2).toISOString().split('T')[0],
      flightHistory: [],
      redemptionHistory: [],
    }

    setMembers((prev) => [newMember, ...prev])
    setSelectedMemberId(newId)
    setSuccessNotification(`Member successfully enrolled: ${cleanFirst} ${cleanLast} (${ffNumber})`)
    trackTelemetry('ENROLL_MEMBER_SUCCESS', { ffNumber, email: cleanEmail })

    return { success: true, member: newMember }
  }, [])

  // Credit missing flight miles
  const creditFlightMiles = useCallback((memberId: string, payload: CreditFlightPayload) => {
    const cleanFlight = sanitizeInput(payload.flightNumber).toUpperCase()
    const cleanOrigin = sanitizeInput(payload.origin).toUpperCase()
    const cleanDest = sanitizeInput(payload.destination).toUpperCase()
    const miles = Math.max(0, Number(payload.milesEarned) || 0)

    const newFlight: FlightRecord = {
      id: `flt-${Date.now()}`,
      flightNumber: cleanFlight,
      origin: cleanOrigin,
      destination: cleanDest,
      date: new Date().toISOString().split('T')[0],
      cabinClass: payload.cabinClass || 'Economy',
      milesEarned: miles,
      status: 'Credited',
    }

    setMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m
        const newAvailable = m.availableMiles + miles
        const newLifetime = m.lifetimeMiles + miles
        const newTierPoints = m.tierPoints + Math.floor(miles * 0.75)
        return {
          ...m,
          availableMiles: newAvailable,
          lifetimeMiles: newLifetime,
          tierPoints: newTierPoints,
          tierPointsToNext: Math.max(0, m.tierPointsToNext - Math.floor(miles * 0.75)),
          flightHistory: [newFlight, ...m.flightHistory],
        }
      })
    )

    setSuccessNotification(`Flight miles credited successfully: ${cleanFlight} (+${miles.toLocaleString()} miles)`)
    trackTelemetry('CREDIT_FLIGHT_MILES_SUCCESS', { memberId, flightNumber: cleanFlight, miles })
  }, [])

  // Redeem upgrade or reward
  const redeemUpgrade = useCallback((
    memberId: string,
    type: 'Upgrade' | 'Lounge Pass' | 'Excess Baggage',
    description: string,
    milesCost: number
  ) => {
    const member = members.find((m) => m.id === memberId)
    if (!member) return false

    if (member.availableMiles < milesCost) {
      setErrorMessage(`Insufficient miles balance. Required: ${milesCost.toLocaleString()}, Available: ${member.availableMiles.toLocaleString()}`)
      trackTelemetry('REDEEM_UPGRADE_INSUFFICIENT_FUNDS', { memberId, milesCost })
      return false
    }

    const newRedemption: RedemptionRecord = {
      id: `red-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      type,
      description,
      milesDeducted: milesCost,
      status: 'Approved',
    }

    setMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m
        return {
          ...m,
          availableMiles: m.availableMiles - milesCost,
          redemptionHistory: [newRedemption, ...m.redemptionHistory],
        }
      })
    )

    setSuccessNotification(`Redemption processed successfully: ${description} (-${milesCost.toLocaleString()} miles)`)
    trackTelemetry('REDEEM_UPGRADE_SUCCESS', { memberId, description, milesCost })
    return true
  }, [members])

  return {
    members,
    filteredMembers,
    selectedMember,
    selectedMemberId,
    searchQuery,
    networkMode,
    isLoading,
    successNotification,
    errorMessage,
    setNetworkMode,
    handleSearchChange,
    selectMember,
    enrollMember,
    creditFlightMiles,
    redeemUpgrade,
    setSuccessNotification,
    setErrorMessage,
  }
}
