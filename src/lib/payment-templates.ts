/** Environment selected in the console and forwarded to the edge function. */
export type PaymentEnvironment = 'dev' | 'production'

/** A selectable gateway environment shown in the environment picker. */
export interface PaymentEnvironmentOption {
  id: PaymentEnvironment
  label: string
  port: string
  host: string
  description: string
}

/** The two gateway environments exposed by the edge proxy. */
export const PAYMENT_ENVIRONMENTS: PaymentEnvironmentOption[] = [
  {
    id: 'dev',
    label: 'dev',
    port: '8090',
    host: 'xo-8090.air1.pp.ua',
    description: 'Spring Boot dev profile',
  },
  {
    id: 'production',
    label: 'production',
    port: '9090',
    host: 'xo-9090.air1.pp.ua',
    description: 'Docker production profile',
  },
]

/** A request template copied from the gateway's payment.http file. */
export interface PaymentRequestTemplate {
  id: string
  name: string
  description: string
  method: 'GET' | 'POST'
  path: string
  body?: Record<string, unknown>
}

/** Request templates available in the console. */
export const PAYMENT_REQUEST_TEMPLATES: PaymentRequestTemplate[] = [
  {
    id: 'authorized',
    name: 'Authorized payment',
    description: 'Card number ends with an odd digit, so the bank authorizes it.',
    method: 'POST',
    path: '/payment',
    body: {
      card_number: '2222405343248877',
      expiry_month: 12,
      expiry_year: 2030,
      currency: 'GBP',
      amount: 100,
      cvv: '123',
    },
  },
  {
    id: 'declined',
    name: 'Declined payment',
    description: 'Card number ends with an even digit, so the bank declines it.',
    method: 'POST',
    path: '/payment',
    body: {
      card_number: '2222405343248878',
      expiry_month: 12,
      expiry_year: 2030,
      currency: 'GBP',
      amount: 100,
      cvv: '123',
    },
  },
  {
    id: 'rejected',
    name: 'Rejected payment',
    description: 'Invalid card number, so the gateway rejects the request without calling the bank.',
    method: 'POST',
    path: '/payment',
    body: {
      card_number: '123',
      expiry_month: 12,
      expiry_year: 2030,
      currency: 'GBP',
      amount: 100,
      cvv: '123',
    },
  },
  {
    id: 'get-payment',
    name: 'Get payment by id',
    description: 'Replace the id with a value returned by a successful payment request.',
    method: 'GET',
    path: '/payment/3fa85f64-5717-4562-b3fc-2c963f66afa6',
  },
]

/**
 * Renders a template as editable HTTP-like text.
 *
 * @param template template to render
 * @returns text shown in the request editor
 */
export function toRequestText(template: PaymentRequestTemplate): string {
  const lines = [`${template.method} ${template.path}`]

  if (template.body) {
    lines.push('Content-Type: application/json')
    lines.push('')
    lines.push(JSON.stringify(template.body, null, 2))
  }

  return lines.join('\n')
}
