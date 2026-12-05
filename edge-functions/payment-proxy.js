/**
 * Edge function that proxies payment requests to the Java gateway.
 *
 * The browser calls this function at /payment-proxy with two routing headers:
 *   - xo-payment-env: "dev" or "production"
 *   - xo-payment-path: the gateway path, for example "/payment"
 *
 * The upstream host is chosen only from the environment header. The function
 * forwards the request and returns the upstream status, headers, and body
 * unchanged (apart from hop-by-hop headers that cannot be proxied).
 */

/** Upstream host for each selectable environment. */
export const UPSTREAMS = {
  dev: 'https://xo-8090.air1.pp.ua',
  production: 'https://xo-9090.air1.pp.ua',
}

const ENV_HEADER = 'xo-payment-env'
const PATH_HEADER = 'xo-payment-path'

/** Headers the upstream needs from the browser request. */
const FORWARDED_REQUEST_HEADERS = ['accept', 'accept-language', 'content-type']

/**
 * Hop-by-hop and body-framing headers must not be copied to the proxied
 * response: the runtime re-frames the body, so lengths and encodings from the
 * upstream are no longer accurate.
 */
const STRIPPED_RESPONSE_HEADERS = new Set([
  'connection',
  'content-encoding',
  'content-length',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
])

/**
 * Builds a small JSON error response.
 *
 * @param {string} message human readable error returned to the console
 * @param {number} status HTTP status code
 * @returns {Response} JSON response
 */
function jsonError(message, status) {
  return new Response(JSON.stringify({ message }), {
    status,
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
  })
}

/**
 * Handles a proxied payment request.
 *
 * @param {object} context edge function context containing the incoming request
 * @returns {Promise<Response>} the upstream response, or a JSON error
 */
export default async function onRequest(context) {
  const { request } = context

  const environment = request.headers.get(ENV_HEADER)
  if (!environment || !Object.prototype.hasOwnProperty.call(UPSTREAMS, environment)) {
    return jsonError('Missing or unknown xo-payment-env header. Use "dev" or "production".', 400)
  }
  const upstream = UPSTREAMS[environment]

  const path = request.headers.get(PATH_HEADER)
  if (!path || !path.startsWith('/')) {
    return jsonError('Missing or invalid xo-payment-path header. It must start with "/".', 400)
  }

  // Resolve against the selected origin and verify the host did not change
  // (a path such as //example.com would otherwise escape the whitelist).
  const origin = new URL(upstream).origin
  let target
  try {
    target = new URL(path, origin)
  } catch {
    return jsonError('The target path is not a valid URL path.', 400)
  }
  if (target.origin !== origin) {
    return jsonError('The target path must stay on the selected upstream host.', 400)
  }

  try {
    const method = request.method.toUpperCase()
    const canHaveBody = method !== 'GET' && method !== 'HEAD'

    const headers = new Headers()
    for (const name of FORWARDED_REQUEST_HEADERS) {
      const value = request.headers.get(name)
      if (value) {
        headers.set(name, value)
      }
    }

    /** @type {RequestInit} */
    const init = { method, headers }
    if (canHaveBody) {
      const body = await request.arrayBuffer()
      if (body.byteLength > 0) {
        init.body = body
      }
    }

    const upstreamResponse = await fetch(target.toString(), init)

    const responseHeaders = new Headers()
    upstreamResponse.headers.forEach((value, name) => {
      if (!STRIPPED_RESPONSE_HEADERS.has(name.toLowerCase())) {
        responseHeaders.set(name, value)
      }
    })

    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers: responseHeaders,
    })
  } catch (error) {
    const detail = error && error.message ? `: ${error.message}` : ''
    return jsonError(`The selected upstream could not be reached${detail}`, 502)
  }
}
