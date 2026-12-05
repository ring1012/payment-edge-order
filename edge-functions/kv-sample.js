/**
 * EdgeOne Pages Edge Function —— KV 使用示例
 *
 * 前置条件：在 EdgeOne 控制台把 KV 命名空间绑定本项目，变量名填 xo_kv。
 * 绑定后运行时会注入全局变量 xo_kv，可直接调用：
 *   await xo_kv.get(key, { type: 'json' })   // type 可选 text/json/arrayBuffer/stream，默认 text
 *   await xo_kv.put(key, value)              // 必须 await
 *   await xo_kv.delete(key)                  // 必须 await
 *   await xo_kv.list({ prefix, limit, cursor })
 *
 * 路由：/kv-sample（文件路径 edge-functions/kv-sample.js）
 *   GET    /kv-sample                    访问计数示例：get -> +1 -> put
 *   GET    /kv-sample?key=foo             读取 key foo
 *   GET    /kv-sample?action=list         列出所有 key 及 value
 *   POST   /kv-sample                     {"key":"foo","value":"bar"} 写入
 *   DELETE /kv-sample?key=foo             删除 key foo
 *
 * 注意：key 只能包含字母、数字、下划线且不超过 512 字节；value 不超过 25MB。
 * KV 是边缘缓存 + 中心存储，最终一致（其他节点最多 60 秒后可见新值）。
 */

const JSON_HEADERS = {
  'content-type': 'application/json; charset=UTF-8',
  'Access-Control-Allow-Origin': '*',
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS })
}

// KV 的 key 限制：字母、数字、下划线，长度 <= 512
function isValidKey(key) {
  return typeof key === 'string' && /^[A-Za-z0-9_]{1,512}$/.test(key)
}

export default async function onRequest({ request }) {
  try {
    // 未在后台绑定 xo_kv 时给出明确提示
    if (typeof xo_kv === 'undefined') {
      return json({ error: 'xo_kv is not bound. Bind a KV namespace with variable name xo_kv in the EdgeOne console.' }, 500)
    }

    const url = new URL(request.url)

    switch (request.method) {
      case 'GET': {
        const action = url.searchParams.get('action')

        // 列出全部 key（list 每页最多 256 条，用 cursor 翻页）
        if (action === 'list') {
          const items = []
          let cursor = ''
          let complete = false

          while (!complete) {
            const page = await xo_kv.list({ cursor, limit: 100 })
            const keys = Array.isArray(page?.keys) ? page.keys : []

            for (const item of keys) {
              items.push({ key: item.key, value: await xo_kv.get(item.key) })
            }

            cursor = page?.cursor || ''
            complete = Boolean(page?.complete) || keys.length === 0
          }

          return json({ count: items.length, items })
        }

        // 指定 key 则直接读取；未指定则演示计数器（官方典型用法）
        const key = url.searchParams.get('key')
        if (key) {
          if (!isValidKey(key)) {
            return json({ error: 'Invalid key: only letters, digits and underscores are allowed (max 512 bytes).' }, 400)
          }
          // 读取 JSON 值时可传 { type: 'json' }；默认返回文本，key 不存在返回 null
          return json({ key, value: await xo_kv.get(key) })
        }

        const count = Number(await xo_kv.get('visitCount')) + 1
        await xo_kv.put('visitCount', String(count))
        return json({ visitCount: count })
      }

      case 'POST': {
        let body
        try {
          body = await request.json()
        } catch {
          return json({ error: 'Invalid JSON body.' }, 400)
        }

        const key = body?.key
        if (!isValidKey(key)) {
          return json({ error: 'Invalid key: only letters, digits and underscores are allowed (max 512 bytes).' }, 400)
        }

        const value = typeof body.value === 'string' ? body.value : JSON.stringify(body.value)
        await xo_kv.put(key, value)
        return json({ key, value })
      }

      case 'DELETE': {
        const key = url.searchParams.get('key')
        if (!isValidKey(key)) {
          return json({ error: 'Invalid key: only letters, digits and underscores are allowed (max 512 bytes).' }, 400)
        }

        await xo_kv.delete(key)
        return json({ deleted: key })
      }

      default:
        return json({ error: 'Method not allowed.' }, 405)
    }
  } catch (err) {
    return json({ error: err?.message || String(err) }, 500)
  }
}
