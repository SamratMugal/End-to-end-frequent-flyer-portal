import crypto from 'node:crypto'

export function generateFFNumber(): string {
  const num = crypto.randomInt(100000, 999999)
  return `FF-${num}`
}

export function generateCode(prefix: 'TXN' | 'CLM' | 'RED' | 'STF'): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase()
  return `${prefix}-${datePart}-${rand}`
}
