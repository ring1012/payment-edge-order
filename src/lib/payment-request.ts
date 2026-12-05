/** A request parsed from the editable text in the payment console. */
export interface ParsedPaymentRequest {
  method: string
  path: string
  headers: Record<string, string>
  body: string
}

/** Methods that must not send a request body. */
const BODYLESS_METHODS = new Set(['GET', 'HEAD'])

/**
 * Parses the editable request text.
 *
 * The accepted format is deliberately small:
 *
 *   POST /payment
 *   Content-Type: application/json
 *
 *   {"card_number":"2222405343248877"}
 *
 * @param text raw text from the editor
 * @returns parsed method, path, headers, and body
 * @throws {Error} when the request line or a header line is malformed
 */
export function parsePaymentRequestText(text: string): ParsedPaymentRequest {
  const normalized = text.replace(/\r\n/g, '\n')
  const separatorIndex = normalized.indexOf('\n\n')
  const head = separatorIndex === -1 ? normalized : normalized.slice(0, separatorIndex)
  const rawBody = separatorIndex === -1 ? '' : normalized.slice(separatorIndex + 2)

  const lines = head
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)

  if (lines.length === 0) {
    throw new Error('The request is empty. Add a line such as "POST /payment".')
  }

  const requestLine = /^([A-Za-z]+)\s+(\S+)$/.exec(lines[0])
  if (!requestLine) {
    throw new Error('The first line must be "<METHOD> <path>", for example "POST /payment".')
  }

  const method = requestLine[1].toUpperCase()
  const path = requestLine[2]

  if (!path.startsWith('/')) {
    throw new Error('The path must start with "/", for example "/payment".')
  }

  const headers: Record<string, string> = {}
  for (const line of lines.slice(1)) {
    const separator = line.indexOf(':')
    if (separator <= 0) {
      throw new Error(`Invalid header line "${line}". Use "Name: value".`)
    }

    const name = line.slice(0, separator).trim()
    const value = line.slice(separator + 1).trim()
    if (!name) {
      throw new Error(`Invalid header line "${line}". Use "Name: value".`)
    }

    headers[name] = value
  }

  return {
    method,
    path,
    headers,
    body: BODYLESS_METHODS.has(method) ? '' : rawBody.replace(/\s+$/, ''),
  }
}
