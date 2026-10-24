export type TierLevel = 'Silver' | 'Gold' | 'Platinum' | 'Executive Diamond'

export type AccountStatus = 'Active' | 'Flagged' | 'Suspended'

export type CabinClass = 'Economy' | 'Premium Economy' | 'Business' | 'First'

export interface FlightRecord {
  id: string
  flightNumber: string
  origin: string
  destination: string
  date: string
  cabinClass: CabinClass
  milesEarned: number
  status: 'Credited' | 'Pending' | 'Flagged'
}

export interface RedemptionRecord {
  id: string
  date: string
  type: 'Upgrade' | 'Lounge Pass' | 'Excess Baggage'
  description: string
  milesDeducted: number
  status: 'Approved' | 'Completed'
}

export interface FrequentFlyerMember {
  id: string
  ffNumber: string
  firstName: string
  lastName: string
  email: string
  phone: string
  passport: string
  homeAirport: string
  tier: TierLevel
  tierPoints: number
  tierPointsToNext: number
  availableMiles: number
  lifetimeMiles: number
  status: AccountStatus
  joinedDate: string
  expiresDate: string
  flightHistory: FlightRecord[]
  redemptionHistory: RedemptionRecord[]
}

export type NetworkMode = 'Online' | 'Slow 3G' | 'Offline'

export type ActiveTab = 'dashboard' | 'domain' | 'privacy' | 'terms'
