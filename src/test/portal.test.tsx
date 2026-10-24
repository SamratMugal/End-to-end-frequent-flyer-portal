import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import App from '../App'

describe('End-to-End Frequent Flyer Portal - TDD Suite', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  describe('1. Happy Path User Stories', () => {
    it('renders the portal header, navigation, and primary dashboard clearly', () => {
      render(<App />)
      expect(screen.getByRole('heading', { name: /End-to-End Frequent Flyer Portal/i })).toBeInTheDocument()
      expect(screen.getByText(/Floor Staff Operations & Passenger Loyalty Management/i)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Enroll New Member/i })).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/Search member by name, FF number, or passport/i)).toBeInTheDocument()
    })

    it('allows floor staff to search and immediately inspect member details', async () => {
      render(<App />)
      const searchInput = screen.getByPlaceholderText(/Search member by name, FF number, or passport/i)
      
      // Default dataset should include sample frequent flyer
      fireEvent.change(searchInput, { target: { value: 'Eleanor' } })
      
      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
        expect(screen.getAllByText(/FF-890214/i)[0]).toBeInTheDocument()
        expect(screen.getAllByText(/Platinum/i)[0]).toBeInTheDocument()
      })
    })

    it('displays structured and consistent output for miles ledger and flight history', async () => {
      render(<App />)
      const searchInput = screen.getByPlaceholderText(/Search member by name, FF number, or passport/i)
      fireEvent.change(searchInput, { target: { value: 'Eleanor' } })

      await waitFor(() => {
        expect(screen.getAllByText(/Eleanor Vance/i)[0]).toBeInTheDocument()
      })

      // Click on member card to view detailed ledger
      const memberCard = screen.getAllByText(/Eleanor Vance/i)[0]
      fireEvent.click(memberCard)

      expect(screen.getByText(/Available Balance/i)).toBeInTheDocument()
      expect(screen.getByText(/Tier Status Progress/i)).toBeInTheDocument()
      expect(screen.getByText(/Flight Activity & Miles Ledger/i)).toBeInTheDocument()
    })

    it('allows floor staff to enroll a new frequent flyer with valid data', async () => {
      render(<App />)
      const enrollBtn = screen.getByRole('button', { name: /Enroll New Member/i })
      fireEvent.click(enrollBtn)

      expect(screen.getByRole('heading', { name: /New Member Enrollment/i })).toBeInTheDocument()

      fireEvent.change(screen.getByLabelText(/First Name/i), { target: { value: 'Arthur' } })
      fireEvent.change(screen.getByLabelText(/Last Name/i), { target: { value: 'Pendelton' } })
      fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'arthur.p@example.com' } })
      fireEvent.change(screen.getByLabelText(/Phone Number/i), { target: { value: '+1-555-019-2834' } })
      fireEvent.change(screen.getByLabelText(/Passport Number/i), { target: { value: 'P98234101' } })
      fireEvent.change(screen.getByLabelText(/Home Airport/i), { target: { value: 'ORD' } })

      const submitBtn = screen.getByRole('button', { name: /Submit Enrollment/i })
      fireEvent.click(submitBtn)

      await waitFor(() => {
        expect(screen.getByText(/Member successfully enrolled/i)).toBeInTheDocument()
        expect(screen.getAllByText(/Arthur Pendelton/i)[0]).toBeInTheDocument()
      })
    })

    it('allows floor staff to process a miles redemption or cabin upgrade', async () => {
      render(<App />)
      const memberCard = screen.getAllByText(/Eleanor Vance/i)[0]
      fireEvent.click(memberCard)

      const redeemTab = screen.getByRole('button', { name: /Redeem & Upgrades/i })
      fireEvent.click(redeemTab)

      const businessUpgradeBtn = screen.getByRole('button', { name: /Redeem Business Class Upgrade/i })
      fireEvent.click(businessUpgradeBtn)

      await waitFor(() => {
        expect(screen.getByText(/Redemption processed successfully/i)).toBeInTheDocument()
      })
    })

    it('allows floor staff to credit missing flight miles to a member account', async () => {
      render(<App />)
      const memberCard = screen.getAllByText(/Eleanor Vance/i)[0]
      fireEvent.click(memberCard)

      const claimTab = screen.getByRole('button', { name: /Claim Flight Miles/i })
      fireEvent.click(claimTab)

      fireEvent.change(screen.getByLabelText(/Flight Number/i), { target: { value: 'AF-084' } })
      fireEvent.change(screen.getByLabelText(/Origin/i), { target: { value: 'CDG' } })
      fireEvent.change(screen.getByLabelText(/Destination/i), { target: { value: 'JFK' } })
      fireEvent.change(screen.getByLabelText(/Miles to Credit/i), { target: { value: '3850' } })

      const creditBtn = screen.getByRole('button', { name: /Credit Flight Miles/i })
      fireEvent.click(creditBtn)

      await waitFor(() => {
        expect(screen.getByText(/Flight miles credited successfully/i)).toBeInTheDocument()
        expect(screen.getAllByText(/AF-084/i)[0]).toBeInTheDocument()
      })
    })
  })

  describe('2. The Unhappy Path & Edge Cases', () => {
    it('displays user-friendly "No data found" empty state when search finds zero matches', async () => {
      render(<App />)
      const searchInput = screen.getByPlaceholderText(/Search member by name, FF number, or passport/i)
      fireEvent.change(searchInput, { target: { value: 'ZZZZ_NON_EXISTENT_QUERY_9999' } })

      await waitFor(() => {
        expect(screen.getByText(/No data found/i)).toBeInTheDocument()
        expect(screen.getByText(/No frequent flyer records match your search criteria/i)).toBeInTheDocument()
      })
    })

    it('handles bad connectivity with visual loading indicators and offline simulation banner', async () => {
      render(<App />)
      const networkToggle = screen.getByRole('button', { name: /Network Mode: Online/i })
      fireEvent.click(networkToggle)

      // Switches to Slow 3G / Offline
      expect(screen.getByText(/Simulated Network: Slow 3G/i)).toBeInTheDocument()
      expect(screen.getByRole('status', { name: /Network Status Indicator/i })).toBeInTheDocument()

      // When searching on slow connection, visual loading indicator must appear
      const searchInput = screen.getByPlaceholderText(/Search member by name, FF number, or passport/i)
      fireEvent.change(searchInput, { target: { value: 'Marcus' } })

      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument()

      await waitFor(() => {
        expect(screen.queryByTestId('loading-spinner')).not.toBeInTheDocument()
        expect(screen.getAllByText(/Marcus Sterling/i)[0]).toBeInTheDocument()
      }, { timeout: 3000 })
    })

    it('prevents form submission on invalid inputs and highlights offending fields in red', async () => {
      render(<App />)
      const enrollBtn = screen.getByRole('button', { name: /Enroll New Member/i })
      fireEvent.click(enrollBtn)

      const submitBtn = screen.getByRole('button', { name: /Submit Enrollment/i })
      fireEvent.click(submitBtn)

      // Submission should be blocked
      expect(screen.getByText(/Please correct highlighted fields before submitting/i)).toBeInTheDocument()

      // Inputs should have aria-invalid and red highlighting
      const firstNameInput = screen.getByLabelText(/First Name/i)
      expect(firstNameInput).toHaveAttribute('aria-invalid', 'true')
      expect(firstNameInput.className).toContain('field-error')

      const emailInput = screen.getByLabelText(/Email Address/i)
      expect(emailInput).toHaveAttribute('aria-invalid', 'true')
      expect(emailInput.className).toContain('field-error')
    })
  })

  describe('3. Non-Functional Requirements (NFRs)', () => {
    it('ensures all interactive elements have ARIA labels, roles, and keyboard navigation support', () => {
      render(<App />)
      const buttons = screen.getAllByRole('button')
      buttons.forEach(btn => {
        const hasAriaLabel = btn.hasAttribute('aria-label') || (btn.textContent && btn.textContent.trim().length > 0)
        expect(hasAriaLabel).toBeTruthy()
      })

      const inputs = screen.getAllByRole('textbox')
      inputs.forEach(input => {
        const hasLabel = input.hasAttribute('aria-label') || input.id
        expect(hasLabel).toBeTruthy()
      })
    })

    it('simulates telemetry by logging to console on primary user interactions', async () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
      render(<App />)

      const searchInput = screen.getByPlaceholderText(/Search member by name, FF number, or passport/i)
      fireEvent.change(searchInput, { target: { value: 'Eleanor' } })

      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalledWith(
          expect.stringContaining('[Analytics] User interacted with End-to-End Frequent Flyer Portal')
        )
      })
    })

    it('sanitizes text inputs against XSS injection before storing in state', async () => {
      render(<App />)
      const enrollBtn = screen.getByRole('button', { name: /Enroll New Member/i })
      fireEvent.click(enrollBtn)

      fireEvent.change(screen.getByLabelText(/First Name/i), {
        target: { value: '<script>alert("xss")</script>James' }
      })
      fireEvent.change(screen.getByLabelText(/Last Name/i), { target: { value: '<img src=x onerror=alert(1)>Bond' } })
      fireEvent.change(screen.getByLabelText(/Email Address/i), { target: { value: 'james.bond@sky.org' } })
      fireEvent.change(screen.getByLabelText(/Phone Number/i), { target: { value: '+1-555-010-0077' } })
      fireEvent.change(screen.getByLabelText(/Passport Number/i), { target: { value: 'GB007007' } })
      fireEvent.change(screen.getByLabelText(/Home Airport/i), { target: { value: 'LHR' } })

      const submitBtn = screen.getByRole('button', { name: /Submit Enrollment/i })
      fireEvent.click(submitBtn)

      await waitFor(() => {
        expect(screen.getByText(/Member successfully enrolled/i)).toBeInTheDocument()
      })

      // The raw script tags should NOT exist in the DOM
      expect(document.querySelector('script[src]')).toBeNull()
      expect(screen.queryByText('<script>alert("xss")</script>James')).toBeNull()
      // Sanitized name should be rendered cleanly
      expect(screen.getAllByText(/James/i)[0]).toBeInTheDocument()
    })
  })

  describe('4. Corporate Policy & Domain Configuration', () => {
    it('provides navigation to Privacy Policy and Terms and Conditions pages', async () => {
      render(<App />)
      const privacyLink = screen.getAllByRole('button', { name: /Privacy Policy/i })[0]
      fireEvent.click(privacyLink)

      expect(screen.getByRole('heading', { name: /Frequent Flyer Program Privacy Policy/i })).toBeInTheDocument()
      expect(screen.getByText(/Data Protection & Compliance Standard/i)).toBeInTheDocument()

      const termsLink = screen.getAllByRole('button', { name: /Terms and Conditions/i })[0]
      fireEvent.click(termsLink)

      expect(screen.getByRole('heading', { name: /Frequent Flyer Membership Terms and Conditions/i })).toBeInTheDocument()
      expect(screen.getByText(/Mileage Accrual, Tier Eligibility, and Program Rules/i)).toBeInTheDocument()
    })

    it('provides a Custom Domain Configuration management view', async () => {
      render(<App />)
      const domainBtn = screen.getAllByRole('button', { name: /Domain & Infrastructure/i })[0]
      fireEvent.click(domainBtn)

      expect(screen.getByRole('heading', { name: /Custom Domain & Network Configuration/i })).toBeInTheDocument()
      expect(screen.getByText(/Connected Production Hostname/i)).toBeInTheDocument()
      expect(screen.getByText(/SSL \/ TLS Status: Active \(Enterprise SHA-256\)/i)).toBeInTheDocument()
    })
  })
})
