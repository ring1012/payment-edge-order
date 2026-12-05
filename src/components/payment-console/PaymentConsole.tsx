'use client'

import { useState } from 'react'
import { Loader2, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import EnvironmentSelector from '@/components/payment-console/EnvironmentSelector'
import ResponsePanel, { type PaymentResponseResult } from '@/components/payment-console/ResponsePanel'
import TemplateList from '@/components/payment-console/TemplateList'
import {
  PAYMENT_ENVIRONMENTS,
  PAYMENT_REQUEST_TEMPLATES,
  toRequestText,
  type PaymentEnvironment,
  type PaymentRequestTemplate,
} from '@/lib/payment-templates'
import { parsePaymentRequestText } from '@/lib/payment-request'

/** Request timeout for a console send. */
const REQUEST_TIMEOUT_MS = 30_000

/**
 * Interactive payment console: pick a template, edit the request text, choose
 * an environment, and send the request through the edge function.
 */
const PaymentConsole = () => {
  const [selectedTemplateId, setSelectedTemplateId] = useState(PAYMENT_REQUEST_TEMPLATES[0].id)
  const [requestText, setRequestText] = useState(() => toRequestText(PAYMENT_REQUEST_TEMPLATES[0]))
  const [environment, setEnvironment] = useState<PaymentEnvironment>('dev')
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<PaymentResponseResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const activeEnvironment = PAYMENT_ENVIRONMENTS.find((item) => item.id === environment)

  /**
   * Replaces the editor content with the selected template.
   *
   * @param template template chosen from the list
   */
  const handleSelectTemplate = (template: PaymentRequestTemplate) => {
    setSelectedTemplateId(template.id)
    setRequestText(toRequestText(template))
    setError(null)
  }

  /**
   * Sends the editor content through the edge proxy and stores the raw
   * response for display.
   */
  const handleSend = async () => {
    setError(null)
    setResult(null)

    let request
    try {
      request = parsePaymentRequestText(requestText)
    } catch (parseError) {
      setError(parseError instanceof Error ? parseError.message : String(parseError))
      return
    }

    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    const startedAt = performance.now()

    setSending(true)
    try {
      const response = await fetch('/payment-proxy', {
        method: request.method,
        headers: {
          ...request.headers,
          'xo-payment-env': environment,
          'xo-payment-path': request.path,
        },
        body: request.body ? request.body : undefined,
        signal: controller.signal,
      })

      const body = await response.text()
      const headers: Array<[string, string]> = []
      response.headers.forEach((value, name) => {
        headers.push([name, value])
      })

      setResult({
        status: response.status,
        statusText: response.statusText,
        headers,
        body,
        durationMs: Math.round(performance.now() - startedAt),
      })
    } catch (sendError) {
      if (sendError instanceof DOMException && sendError.name === 'AbortError') {
        setError(`The request timed out after ${REQUEST_TIMEOUT_MS / 1000} seconds.`)
      } else {
        setError(sendError instanceof Error ? sendError.message : String(sendError))
      }
    } finally {
      window.clearTimeout(timeout)
      setSending(false)
    }
  }

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <h1 className="mb-3 text-4xl font-bold text-white">Payment Gateway Console</h1>
          <p className="max-w-3xl text-gray-300">
            Choose a request template, edit the raw request text, and send it through the
            EdgeOne edge function. The edge function forwards the request to the selected
            Java gateway environment and returns its status, headers, and body.
          </p>
        </div>

        <div className="mb-6 rounded-lg border border-gray-700 bg-gray-900/60 p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-gray-200">Target environment</h2>
              <p className="mt-1 text-xs text-gray-400">
                Sent as the <code className="text-sky-300">xo-payment-env</code> header; the
                edge function maps it to the host below.
              </p>
            </div>
            <EnvironmentSelector
              value={environment}
              onChange={setEnvironment}
              disabled={sending}
            />
          </div>
          {activeEnvironment && (
            <p className="mt-3 text-xs text-gray-500">
              Upstream: <span className="font-mono text-gray-300">{activeEnvironment.host}</span>{' '}
              ({activeEnvironment.description})
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside>
            <h2 className="mb-3 text-sm font-semibold text-gray-200">Request templates</h2>
            <TemplateList
              selectedId={selectedTemplateId}
              onSelect={handleSelectTemplate}
              disabled={sending}
            />
          </aside>

          <section className="min-w-0">
            <div className="rounded-lg border border-gray-700 bg-gray-900/60 p-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-gray-200">Request</h2>
                <span className="text-xs text-gray-500">
                  Editable. Nothing is saved as a template.
                </span>
              </div>
              <p className="mb-3 text-xs text-gray-400">
                Format: <code className="text-sky-300">{'<METHOD> <path>'}</code>, optional
                header lines, then a blank line and the body.
              </p>
              <textarea
                value={requestText}
                onChange={(event) => setRequestText(event.target.value)}
                disabled={sending}
                spellCheck={false}
                rows={16}
                className="w-full resize-y rounded border border-gray-700 bg-black/60 p-4 font-mono text-sm leading-relaxed text-gray-100 outline-none focus:border-blue-500 disabled:opacity-70"
              />

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button
                  onClick={handleSend}
                  disabled={sending}
                  className="cursor-pointer bg-[#1c66e5] text-white hover:bg-[#1c66e5]/90 disabled:cursor-not-allowed"
                >
                  {sending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="mr-2 h-4 w-4" />
                  )}
                  {sending ? 'Sending…' : 'Send request'}
                </Button>
                <span className="text-xs text-gray-500">
                  Proxied by <code className="text-sky-300">edge-functions/payment-proxy.js</code>
                </span>
              </div>

              {error && (
                <div className="mt-4 rounded border border-red-600 bg-red-600/10 p-3 text-sm text-red-300">
                  {error}
                </div>
              )}
            </div>

            <div className="mt-6">
              <h2 className="mb-3 text-sm font-semibold text-gray-200">Response</h2>
              <ResponsePanel result={result} />
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

export default PaymentConsole
