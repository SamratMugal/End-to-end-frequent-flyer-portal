import React, { useState } from 'react'
import type { CreditFlightPayload } from '../hooks/useFrequentFlyerStore'
import type { FrequentFlyerMember, CabinClass } from '../types'
import { X, Plane, AlertTriangle } from 'lucide-react'

interface ClaimMilesModalProps {
  isOpen: boolean
  member: FrequentFlyerMember | null
  onClose: () => void
  onSubmit: (memberId: string, payload: CreditFlightPayload) => void
}

export const ClaimMilesModal: React.FC<ClaimMilesModalProps> = ({
  isOpen,
  member,
  onClose,
  onSubmit,
}) => {
  const [formData, setFormData] = useState<CreditFlightPayload>({
    flightNumber: '',
    origin: '',
    destination: '',
    milesEarned: 1000,
    cabinClass: 'Economy',
  })
  const [error, setError] = useState<string | null>(null)

  if (!isOpen || !member) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.flightNumber.trim() || !formData.origin.trim() || !formData.destination.trim()) {
      setError('Please provide all flight details.')
      return
    }
    if (formData.milesEarned <= 0) {
      setError('Miles to credit must be greater than zero.')
      return
    }

    onSubmit(member.id, formData)
    onClose()
    setFormData({
      flightNumber: '',
      origin: '',
      destination: '',
      milesEarned: 1000,
      cabinClass: 'Economy',
    })
    setError(null)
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
        aria-labelledby="claim-modal-title"
      >
        <div className="modal-header">
          <div className="modal-header-title-group">
            <span className="modal-title-icon" aria-hidden="true">
              <Plane size={18} />
            </span>
            <h2 id="claim-modal-title" className="modal-title">
              Credit Missing Flight Miles
            </h2>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close missing flight form"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-beneficiary-bar">
          Member: <strong>{member.firstName} {member.lastName}</strong> ({member.ffNumber})
        </div>

        {error && (
          <div className="form-alert-error" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="enroll-form">
          <div className="form-group">
            <label htmlFor="claim-flight-number" className="form-label">
              Flight Number <span className="text-required">*</span>
            </label>
            <input
              id="claim-flight-number"
              type="text"
              className="form-input"
              value={formData.flightNumber}
              onChange={(e) => setFormData((prev) => ({ ...prev, flightNumber: e.target.value.toUpperCase() }))}
              placeholder="AF-084"
              required
            />
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label htmlFor="claim-origin" className="form-label">
                Origin <span className="text-required">*</span>
              </label>
              <input
                id="claim-origin"
                type="text"
                maxLength={4}
                className="form-input"
                value={formData.origin}
                onChange={(e) => setFormData((prev) => ({ ...prev, origin: e.target.value.toUpperCase() }))}
                placeholder="CDG"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="claim-destination" className="form-label">
                Destination <span className="text-required">*</span>
              </label>
              <input
                id="claim-destination"
                type="text"
                maxLength={4}
                className="form-input"
                value={formData.destination}
                onChange={(e) => setFormData((prev) => ({ ...prev, destination: e.target.value.toUpperCase() }))}
                placeholder="JFK"
                required
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label htmlFor="claim-miles" className="form-label">
                Miles to Credit <span className="text-required">*</span>
              </label>
              <input
                id="claim-miles"
                type="number"
                min={1}
                className="form-input"
                value={formData.milesEarned}
                onChange={(e) => setFormData((prev) => ({ ...prev, milesEarned: Number(e.target.value) }))}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="claim-cabin" className="form-label">
                Cabin Class
              </label>
              <select
                id="claim-cabin"
                className="form-select"
                value={formData.cabinClass}
                onChange={(e) => setFormData((prev) => ({ ...prev, cabinClass: e.target.value as CabinClass }))}
              >
                <option value="Economy">Economy</option>
                <option value="Premium Economy">Premium Economy</option>
                <option value="Business">Business</option>
                <option value="First">First</option>
              </select>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              aria-label="Cancel credit request"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              aria-label="Credit Flight Miles"
            >
              Credit Flight Miles
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
