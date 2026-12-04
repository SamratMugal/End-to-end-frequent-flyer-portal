import React, { useState } from 'react'
import { Plane, Lock, Mail, AlertTriangle, Shield, FileText } from 'lucide-react'
import { isValidEmail } from '../utils/sanitize'

interface LoginViewProps {
  onLogin: (email: string, password: string) => Promise<boolean>
  authError: string | null
  onClearError: () => void
  onOpenLegalPage: (page: 'privacy' | 'terms') => void
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLogin,
  authError,
  onClearError,
  onOpenLegalPage,
}) => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    onClearError()

    if (!email.trim() || !isValidEmail(email)) {
      setValidationError('Enter a valid airline staff email address.')
      return
    }
    if (!password) {
      setValidationError('Enter your staff terminal password.')
      return
    }

    setValidationError(null)
    setIsSubmitting(true)
    try {
      await onLogin(email, password)
    } finally {
      setIsSubmitting(false)
    }
  }

  const displayError = validationError || authError

  return (
    <div className="login-shell">
      <div className="login-card" role="main" aria-label="Staff Authentication Terminal">
        <div className="login-brand">
          <div className="brand-icon-wrapper" aria-hidden="true">
            <Plane className="brand-icon" size={22} />
          </div>
          <div>
            <h1 className="login-title">End-to-End Frequent Flyer Portal</h1>
            <p className="login-subtitle">Airline Loyalty Operations & Staff Terminal</p>
          </div>
        </div>

        <div className="login-divider" />

        <h2 className="login-heading">Staff Sign In</h2>
        <p className="login-caption">
          Authenticate with your airline operations credentials to access member ledgers, mileage claims, and reward redemptions.
        </p>

        {displayError && (
          <div className="form-alert-error" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{displayError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="login-form">
          <div className="form-group">
            <label htmlFor="login-email" className="form-label">
              Staff Email Address <span className="text-required">*</span>
            </label>
            <div className="input-icon-wrap">
              <Mail size={16} className="input-leading-icon" aria-hidden="true" />
              <input
                id="login-email"
                type="email"
                className={`form-input input-with-icon ${validationError && !email.trim() ? 'field-error' : ''}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@skyline-airways.test"
                autoComplete="username"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="login-password" className="form-label">
              Password <span className="text-required">*</span>
            </label>
            <div className="input-icon-wrap">
              <Lock size={16} className="input-leading-icon" aria-hidden="true" />
              <input
                id="login-password"
                type="password"
                className={`form-input input-with-icon ${validationError && !password ? 'field-error' : ''}`}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter staff password"
                autoComplete="current-password"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary login-submit-btn"
            disabled={isSubmitting}
            aria-label="Sign In to Portal"
          >
            {isSubmitting ? 'Verifying Credentials...' : 'Sign In to Portal'}
          </button>
        </form>

        <div className="demo-accounts-box" aria-label="Demo Test Accounts Reference">
          <p className="demo-accounts-title">Seeded Test Accounts (Local Evaluation)</p>
          <ul className="demo-accounts-list">
            <li>
              <strong>Admin Role:</strong> <code>admin@skyline-airways.test</code>
            </li>
            <li>
              <strong>Staff Role:</strong> <code>staff@skyline-airways.test</code>
            </li>
          </ul>
          <p className="demo-accounts-note">
            Refer to <code>README.md</code> or your local <code>.env</code> seed configuration for test passwords.
          </p>
        </div>

        <div className="login-legal-links">
          <button
            type="button"
            className="footer-link-btn login-legal-btn"
            onClick={() => onOpenLegalPage('privacy')}
          >
            <Shield size={13} aria-hidden="true" />
            <span>Privacy Policy</span>
          </button>
          <span aria-hidden="true">|</span>
          <button
            type="button"
            className="footer-link-btn login-legal-btn"
            onClick={() => onOpenLegalPage('terms')}
          >
            <FileText size={13} aria-hidden="true" />
            <span>Terms and Conditions</span>
          </button>
        </div>
      </div>
    </div>
  )
}
