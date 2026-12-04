import React, { useState } from 'react'
import type { EnrollmentPayload } from '../hooks/useFrequentFlyerStore'
import { isValidEmail } from '../utils/sanitize'
import { X, UserPlus, AlertTriangle } from 'lucide-react'

interface EnrollMemberModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (payload: EnrollmentPayload) => Promise<{ success: boolean; error?: string }>
}

export const EnrollMemberModal: React.FC<EnrollMemberModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [formData, setFormData] = useState<EnrollmentPayload>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    passport: '',
    homeAirport: '',
  })

  const [errors, setErrors] = useState<Partial<Record<keyof EnrollmentPayload, string>>>({})
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!isOpen) return null

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof EnrollmentPayload, string>> = {}

    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First Name is required'
    }
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last Name is required'
    }
    if (!formData.email.trim()) {
      newErrors.email = 'Email Address is required'
    } else if (!isValidEmail(formData.email)) {
      newErrors.email = 'Enter a valid email address'
    }
    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone Number is required'
    }
    if (!formData.passport.trim()) {
      newErrors.passport = 'Passport Number is required'
    }
    if (!formData.homeAirport.trim()) {
      newErrors.homeAirport = 'Home Airport IATA code is required'
    } else if (formData.homeAirport.trim().length < 3) {
      newErrors.homeAirport = 'Enter a valid 3-letter IATA airport code'
    }

    setErrors(newErrors)

    if (Object.keys(newErrors).length > 0) {
      setGeneralError('Please correct highlighted fields before submitting')
      return false
    }

    setGeneralError(null)
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) {
      return
    }

    setIsSubmitting(true)
    try {
      const result = await onSubmit(formData)
      if (!result.success) {
        setGeneralError(result.error || 'Unable to enroll member.')
        return
      }
      onClose()
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        passport: '',
        homeAirport: '',
      })
      setErrors({})
      setGeneralError(null)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleChange = (field: keyof EnrollmentPayload, val: string) => {
    setFormData((prev) => ({ ...prev, [field]: val }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="enroll-modal-title"
      >
        <div className="modal-header">
          <div className="modal-header-title-group">
            <span className="modal-title-icon" aria-hidden="true">
              <UserPlus size={18} />
            </span>
            <h2 id="enroll-modal-title" className="modal-title">
              New Member Enrollment
            </h2>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close enrollment form"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {generalError && (
          <div className="form-alert-error" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{generalError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="enroll-form">
          <div className="form-grid-2">
            <div className="form-group">
              <label htmlFor="enroll-first-name" className="form-label">
                First Name <span className="text-required">*</span>
              </label>
              <input
                id="enroll-first-name"
                type="text"
                className={`form-input ${errors.firstName ? 'field-error' : ''}`}
                value={formData.firstName}
                onChange={(e) => handleChange('firstName', e.target.value)}
                aria-invalid={!!errors.firstName}
                aria-describedby={errors.firstName ? 'error-first-name' : undefined}
                placeholder="Arthur"
              />
              {errors.firstName && (
                <span id="error-first-name" className="field-error-text" role="alert">
                  {errors.firstName}
                </span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="enroll-last-name" className="form-label">
                Last Name <span className="text-required">*</span>
              </label>
              <input
                id="enroll-last-name"
                type="text"
                className={`form-input ${errors.lastName ? 'field-error' : ''}`}
                value={formData.lastName}
                onChange={(e) => handleChange('lastName', e.target.value)}
                aria-invalid={!!errors.lastName}
                aria-describedby={errors.lastName ? 'error-last-name' : undefined}
                placeholder="Pendelton"
              />
              {errors.lastName && (
                <span id="error-last-name" className="field-error-text" role="alert">
                  {errors.lastName}
                </span>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="enroll-email" className="form-label">
              Email Address <span className="text-required">*</span>
            </label>
            <input
              id="enroll-email"
              type="email"
              className={`form-input ${errors.email ? 'field-error' : ''}`}
              value={formData.email}
              onChange={(e) => handleChange('email', e.target.value)}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'error-email' : undefined}
              placeholder="arthur.p@example.com"
            />
            {errors.email && (
              <span id="error-email" className="field-error-text" role="alert">
                {errors.email}
              </span>
            )}
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label htmlFor="enroll-phone" className="form-label">
                Phone Number <span className="text-required">*</span>
              </label>
              <input
                id="enroll-phone"
                type="tel"
                className={`form-input ${errors.phone ? 'field-error' : ''}`}
                value={formData.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? 'error-phone' : undefined}
                placeholder="+1-555-019-2834"
              />
              {errors.phone && (
                <span id="error-phone" className="field-error-text" role="alert">
                  {errors.phone}
                </span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="enroll-passport" className="form-label">
                Passport Number <span className="text-required">*</span>
              </label>
              <input
                id="enroll-passport"
                type="text"
                className={`form-input ${errors.passport ? 'field-error' : ''}`}
                value={formData.passport}
                onChange={(e) => handleChange('passport', e.target.value)}
                aria-invalid={!!errors.passport}
                aria-describedby={errors.passport ? 'error-passport' : undefined}
                placeholder="P98234101"
              />
              {errors.passport && (
                <span id="error-passport" className="field-error-text" role="alert">
                  {errors.passport}
                </span>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="enroll-home-airport" className="form-label">
              Home Airport (IATA) <span className="text-required">*</span>
            </label>
            <input
              id="enroll-home-airport"
              type="text"
              maxLength={4}
              className={`form-input ${errors.homeAirport ? 'field-error' : ''}`}
              value={formData.homeAirport}
              onChange={(e) => handleChange('homeAirport', e.target.value.toUpperCase())}
              aria-invalid={!!errors.homeAirport}
              aria-describedby={errors.homeAirport ? 'error-airport' : undefined}
              placeholder="ORD"
            />
            {errors.homeAirport && (
              <span id="error-airport" className="field-error-text" role="alert">
                {errors.homeAirport}
              </span>
            )}
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              aria-label="Cancel enrollment"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isSubmitting}
              aria-label="Submit Enrollment"
            >
              {isSubmitting ? 'Enrolling...' : 'Submit Enrollment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
