export type TierLevel = 'Silver' | 'Gold' | 'Platinum' | 'Executive Diamond'

export function calculateTierStatus(tierPoints: number): {
  tier: TierLevel
  tierPointsToNext: number
} {
  if (tierPoints >= 100000) {
    return { tier: 'Executive Diamond', tierPointsToNext: 0 }
  }
  if (tierPoints >= 50000) {
    return { tier: 'Platinum', tierPointsToNext: 100000 - tierPoints }
  }
  if (tierPoints >= 25000) {
    return { tier: 'Gold', tierPointsToNext: 50000 - tierPoints }
  }
  return { tier: 'Silver', tierPointsToNext: 25000 - tierPoints }
}
