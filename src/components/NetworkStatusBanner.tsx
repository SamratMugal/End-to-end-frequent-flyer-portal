import React from 'react'
import { Wifi, WifiOff } from 'lucide-react'
import type { NetworkMode } from '../types'

interface NetworkStatusBannerProps {
  mode: NetworkMode
}

export const NetworkStatusBanner: React.FC<NetworkStatusBannerProps> = ({ mode }) => {
  if (mode === 'Online') return null

  const isOffline = mode === 'Offline'

  return (
    <aside
      className={`network-status-banner ${isOffline ? 'banner-offline' : 'banner-slow'}`}
      role="status"
      aria-label="Network Status Indicator"
    >
      <div className="banner-content">
        {isOffline ? (
          <WifiOff size={18} className="banner-icon" aria-hidden="true" />
        ) : (
          <Wifi size={18} className="banner-icon" aria-hidden="true" />
        )}
        <div className="banner-text">
          <strong>Simulated Network: {mode}</strong>
          <span>
            {isOffline
              ? ' - System running in offline local cache mode. Operational updates will persist locally in browser storage.'
              : ' - Simulating low bandwidth 3G mobile terminal. Visual spinners indicate active background queries.'}
          </span>
        </div>
      </div>
    </aside>
  )
}
