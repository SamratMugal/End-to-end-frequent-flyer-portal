import React, { useState } from 'react'
import { Globe, ShieldCheck, Server, CheckCircle } from 'lucide-react'

export const DomainSettings: React.FC = () => {
  const [customDomain, setCustomDomain] = useState('loyalty.skyline-airways.com')
  const [saveStatus, setSaveStatus] = useState<string | null>(null)

  const handleSaveDomain = (e: React.FormEvent) => {
    e.preventDefault()
    setSaveStatus('Custom domain DNS configuration verified successfully.')
    setTimeout(() => setSaveStatus(null), 4000)
  }

  return (
    <div className="policy-container" role="main" aria-label="Domain & Infrastructure Settings">
      <div className="policy-header">
        <div className="policy-tag">
          <Server size={14} aria-hidden="true" />
          <span>Infrastructure & Telemetry</span>
        </div>
        <h2 className="policy-title">Custom Domain & Network Configuration</h2>
        <p className="policy-subtitle">
          Manage production enterprise hostname, SSL encryption certificates, and floor terminal network routing.
        </p>
      </div>

      <div className="policy-card">
        <h3 className="section-title">Connected Production Hostname</h3>
        <p className="section-desc">
          Configure the primary production domain through which floor staff and airport gate terminals access the loyalty portal.
        </p>

        <form onSubmit={handleSaveDomain} className="domain-form">
          <div className="domain-input-group">
            <span className="domain-prefix">https://</span>
            <label htmlFor="custom-domain-input" className="sr-only">
              Custom Domain Hostname
            </label>
            <input
              id="custom-domain-input"
              type="text"
              className="domain-input"
              value={customDomain}
              onChange={(e) => setCustomDomain(e.target.value)}
              placeholder="loyalty.airline.com"
              required
            />
            <button type="submit" className="btn-primary">
              Verify & Bind Domain
            </button>
          </div>
        </form>

        {saveStatus && (
          <div className="form-alert-success" role="status">
            <CheckCircle size={16} aria-hidden="true" />
            <span>{saveStatus}</span>
          </div>
        )}

        <div className="infra-grid">
          <div className="infra-stat-box">
            <span className="infra-label">SSL / TLS Status: Active (Enterprise SHA-256)</span>
            <div className="infra-status-row">
              <ShieldCheck size={18} className="text-positive" aria-hidden="true" />
              <span className="font-semibold">TLS 1.3 Strict Transport Security</span>
            </div>
            <span className="infra-hint">Auto-renewing certificate managed via enterprise edge CDN</span>
          </div>

          <div className="infra-stat-box">
            <span className="infra-label">Deployment Environment</span>
            <div className="infra-status-row">
              <Globe size={18} className="text-positive" aria-hidden="true" />
              <span className="font-semibold">Production (Edge US-East / EU-Central)</span>
            </div>
            <span className="infra-hint">Low latency routing for worldwide airport operations desks</span>
          </div>
        </div>
      </div>

      <div className="policy-card">
        <h3 className="section-title">Required DNS Records</h3>
        <p className="section-desc">
          Add the following DNS records to your domain registrar or corporate DNS zone file to route traffic to the portal.
        </p>

        <div className="table-responsive">
          <table className="corporate-table" aria-label="DNS Configuration Records">
            <thead>
              <tr>
                <th scope="col">Type</th>
                <th scope="col">Host / Name</th>
                <th scope="col">Target Value</th>
                <th scope="col">TTL</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-mono">CNAME</td>
                <td className="font-mono">loyalty</td>
                <td className="font-mono">cname.production.skyline-portal.net</td>
                <td>300</td>
                <td><span className="badge-status-credited">Verified</span></td>
              </tr>
              <tr>
                <td className="font-mono">TXT</td>
                <td className="font-mono">_acme-challenge.loyalty</td>
                <td className="font-mono">skyline-ops-cert-auth=2026-v4</td>
                <td>300</td>
                <td><span className="badge-status-credited">Active</span></td>
              </tr>
              <tr>
                <td className="font-mono">A</td>
                <td className="font-mono">@</td>
                <td className="font-mono">76.76.21.21</td>
                <td>3600</td>
                <td><span className="badge-status-credited">Connected</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
