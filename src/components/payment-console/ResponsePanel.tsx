'use client'

import { cn } from '@/lib/utils'

/** Response captured by the console and rendered below the request editor. */
export interface PaymentResponseResult {
  status: number
  statusText: string
  headers: Array<[string, string]>
  body: string
  durationMs: number
}

interface ResponsePanelProps {
  result: PaymentResponseResult | null
}

/**
 * Formats a JSON response body with indentation while leaving everything else
 * untouched.
 *
 * @param body raw response body
 * @param contentType upstream content-type header, when present
 * @returns body text ready for display
 */
function formatBody(body: string, contentType: string | undefined): string {
  const trimmed = body.trim()
  if (!trimmed) {
    return ''
  }

  const looksLikeJson =
    (contentType ?? '').toLowerCase().includes('json') ||
    trimmed.startsWith('{') ||
    trimmed.startsWith('[')

  if (!looksLikeJson) {
    return body
  }

  try {
    return JSON.stringify(JSON.parse(trimmed), null, 2)
  } catch {
    return body
  }
}

/**
 * Returns a color class for an HTTP status code.
 *
 * @param status HTTP status code
 * @returns Tailwind classes for the status badge
 */
function statusColor(status: number): string {
  if (status >= 200 && status < 300) {
    return 'border-emerald-500 bg-emerald-600/15 text-emerald-300'
  }
  if (status >= 400 && status < 500) {
    return 'border-amber-500 bg-amber-600/15 text-amber-300'
  }
  if (status >= 500) {
    return 'border-red-500 bg-red-600/15 text-red-300'
  }
  return 'border-gray-600 bg-gray-700/40 text-gray-300'
}

/**
 * Shows the HTTP status, response headers, and body returned through the edge
 * function.
 */
const ResponsePanel = ({ result }: ResponsePanelProps) => {
  if (!result) {
    return (
      <div className="flex min-h-48 items-center justify-center rounded-lg border border-dashed border-gray-700 bg-gray-900/40 p-8 text-sm text-gray-500">
        Send a request to see the HTTP status, response headers, and body.
      </div>
    )
  }

  const contentType = result.headers.find(([name]) => name.toLowerCase() === 'content-type')?.[1]
  const body = formatBody(result.body, contentType)

  return (
    <div className="space-y-5 rounded-lg border border-gray-700 bg-gray-900/60 p-5 text-left">
      <div className="flex flex-wrap items-center gap-3">
        <span className={cn('rounded-md border px-3 py-1 font-mono text-sm font-semibold', statusColor(result.status))}>
          {result.status}
          {result.statusText ? ` ${result.statusText}` : ''}
        </span>
        <span className="text-xs text-gray-400">{result.durationMs} ms</span>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-gray-200">Response headers</h3>
        {result.headers.length === 0 ? (
          <p className="text-xs text-gray-500">No response headers.</p>
        ) : (
          <div className="overflow-hidden rounded border border-gray-800">
            <table className="w-full table-fixed text-xs">
              <tbody>
                {result.headers.map(([name, value], index) => (
                  <tr
                    key={`${name}-${index}`}
                    className={index % 2 === 0 ? 'bg-gray-900/80' : 'bg-gray-900/40'}
                  >
                    <td className="w-1/3 break-all px-3 py-2 font-mono text-sky-300">{name}</td>
                    <td className="break-all px-3 py-2 font-mono text-gray-300">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-gray-200">Response body</h3>
        {body ? (
          <pre className="max-h-96 overflow-auto rounded border border-gray-800 bg-black/60 p-4 font-mono text-xs leading-relaxed text-gray-200">
            {body}
          </pre>
        ) : (
          <p className="text-xs text-gray-500">The response body is empty.</p>
        )}
      </div>
    </div>
  )
}

export default ResponsePanel
