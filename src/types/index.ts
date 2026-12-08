export type TierLevel = 'Silver' | 'Gold' | 'Platinum' | 'Executive Diamond'

export type AccountStatus = 'Active' | 'Flagged' | 'Suspended'

export type CabinClass = 'Economy' | 'Premium Economy' | 'Business' | 'First'

export type StaffRole = 'admin' | 'staff'

export type StaffShift =
  | 'Morning (06:00-14:00)'
  | 'Afternoon (14:00-22:00)'
  | 'Night (22:00-06:00)'
  | 'Rotational'

export interface StaffUser {
  id: string
  staffCode: string
  fullName: string
  email: string
  role: StaffRole
  department: string
  post?: string
  shift?: StaffShift
  monthlySalary?: number
  isActive?: boolean
  lastLoginAt?: string | null
  createdAt?: string
}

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
  requestCode?: string
  memberId?: string
  ffNumber?: string
  memberName?: string
  rewardId?: string
  rewardTitle?: string
  date: string
  type: 'Upgrade' | 'Lounge Pass' | 'Excess Baggage'
  description: string
  milesDeducted: number
  status: 'Pending' | 'Approved' | 'Completed' | 'Cancelled'
  notes?: string | null
}

export interface MilesTransactionRecord {
  id: string
  transactionCode: string
  memberId: string
  ffNumber?: string
  memberName?: string
  type: 'EARN' | 'CLAIM' | 'REDEEM' | 'WELCOME_BONUS' | 'ADJUSTMENT'
  milesDelta: number
  balanceAfter: number
  referenceId?: string | null
  description: string
  processedBy?: string | null
  date: string
}

export interface MilesClaimRecord {
  id: string
  claimCode: string
  memberId?: string
  ffNumber?: string
  memberName?: string
  flightNumber: string
  origin: string
  destination: string
  flightDate: string
  cabinClass: CabinClass
  milesRequested: number
  status: 'Pending' | 'Approved' | 'Rejected'
  notes?: string | null
  createdAt: string
  reviewedAt?: string | null
}

export interface RewardOption {
  id: string
  code: string
  title: string
  category: 'Upgrade' | 'Lounge Pass' | 'Excess Baggage'
  description: string
  milesCost: number
  isActive: boolean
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
  totalEarnedMiles: number
  totalRedeemedMiles: number
  lifetimeMiles: number
  status: AccountStatus
  joinedDate: string
  expiresDate: string
  flightHistory: FlightRecord[]
  redemptionHistory: RedemptionRecord[]
  transactionHistory: MilesTransactionRecord[]
  claimsHistory: MilesClaimRecord[]
}

export interface ReportsOverview {
  summary: {
    totalMembers: number
    activeMembers: number
    totalStaff: number
    activeStaff: number
    totalMilesIssued: number
    totalMilesRedeemed: number
    totalAvailableMiles: number
    pendingClaims: number
    totalClaims: number
    totalRedemptions: number
    totalMonthlyPayroll?: number
  }
  shiftCoverage?: {
    shift: string
    count: number
  }[]
  monthlyTransactions: {
    monthKey: string
    monthLabel: string
    milesIssued: number
    milesRedeemed: number
    transactionCount: number
  }[]
  tierDistribution: {
    tier: TierLevel
    count: number
  }[]
  memberActivity: {
    memberId: string
    ffNumber: string
    memberName: string
    tier: TierLevel
    availableMiles: number
    flightCount: number
    redemptionCount: number
    lastActivity: string | null
  }[]
}

export interface DomainConfig {
  domain: string
  sslStatus: string
  updatedAt: string | null
}

export type NetworkMode = 'Online' | 'Slow 3G' | 'Offline'

export type ActiveTab =
  | 'overview'
  | 'members'
  | 'claims'
  | 'redemptions'
  | 'staff'
  | 'domain'
  | 'privacy'
  | 'terms'
