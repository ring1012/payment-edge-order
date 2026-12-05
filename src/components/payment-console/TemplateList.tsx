'use client'

import { PAYMENT_REQUEST_TEMPLATES, type PaymentRequestTemplate } from '@/lib/payment-templates'
import { cn } from '@/lib/utils'

interface TemplateListProps {
  selectedId: string
  onSelect: (template: PaymentRequestTemplate) => void
  disabled?: boolean
}

/**
 * List of request templates taken from the Java gateway's payment.http file.
 * Selecting one replaces the editable request text.
 */
const TemplateList = ({ selectedId, onSelect, disabled = false }: TemplateListProps) => {
  return (
    <div className="space-y-2">
      {PAYMENT_REQUEST_TEMPLATES.map((template) => {
        const isActive = template.id === selectedId

        return (
          <button
            key={template.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(template)}
            className={cn(
              'w-full rounded-lg border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60',
              isActive
                ? 'border-blue-500 bg-blue-600/15'
                : 'border-gray-700 bg-gray-900/60 hover:border-gray-600 hover:bg-gray-800/60'
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-white">{template.name}</span>
              <span
                className={cn(
                  'rounded px-2 py-0.5 text-xs font-mono',
                  template.method === 'POST'
                    ? 'bg-emerald-600/20 text-emerald-300'
                    : 'bg-sky-600/20 text-sky-300'
                )}
              >
                {template.method}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-gray-400">{template.description}</p>
          </button>
        )
      })}
    </div>
  )
}

export default TemplateList
