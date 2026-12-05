'use client'

import {
  PAYMENT_ENVIRONMENTS,
  type PaymentEnvironment,
} from '@/lib/payment-templates'
import { cn } from '@/lib/utils'

interface EnvironmentSelectorProps {
  value: PaymentEnvironment
  onChange: (environment: PaymentEnvironment) => void
  disabled?: boolean
}

/**
 * Segmented control that chooses which gateway environment the edge function
 * forwards to. The value is sent as the xo-payment-env request header.
 */
const EnvironmentSelector = ({ value, onChange, disabled = false }: EnvironmentSelectorProps) => {
  return (
    <div className="inline-flex rounded-lg border border-gray-700 bg-gray-900 p-1">
      {PAYMENT_ENVIRONMENTS.map((environment) => {
        const isActive = environment.id === value

        return (
          <button
            key={environment.id}
            type="button"
            disabled={disabled}
            onClick={() => onChange(environment.id)}
            title={`${environment.host} (${environment.description})`}
            className={cn(
              'rounded-md px-4 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60',
              isActive ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-800'
            )}
          >
            <span className="block text-sm font-semibold">{environment.label}</span>
            <span className={cn('block text-xs', isActive ? 'text-blue-100' : 'text-gray-500')}>
              :{environment.port} · {environment.host}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export default EnvironmentSelector
