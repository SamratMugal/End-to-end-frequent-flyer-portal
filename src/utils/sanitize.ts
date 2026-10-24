import DOMPurify from 'dompurify'

/**
 * Sanitizes text inputs against Cross-Site Scripting (XSS) injection.
 * Strips script tags, evil attributes, and returns safe plain text strings.
 */
export function sanitizeInput(value: string): string {
  if (typeof value !== 'string') return ''
  // Strip all HTML tags completely for safe text-only storage
  const cleaned = DOMPurify.sanitize(value, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  })
  return cleaned.trim()
}

/**
 * Validates standard operational email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email.trim())
}
