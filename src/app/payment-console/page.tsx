import type { Metadata } from 'next'
import { PageLayout } from '@/components/layout'
import PaymentConsole from '@/components/payment-console/PaymentConsole'

// Render on the server for every request. The browser cache header configured
// in next.config.ts lets clients reuse the rendered page for six hours.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Payment Gateway Console | EdgeOne Pages',
  description:
    'Send editable payment requests through an EdgeOne Pages edge function to the dev or production Java payment gateway.',
}

export default function PaymentConsolePage() {
  return (
    <PageLayout>
      <PaymentConsole />
    </PageLayout>
  )
}
