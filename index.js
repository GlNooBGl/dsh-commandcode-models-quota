/**
 * Host half of the Command Code per-model quota panel.
 *
 * Serves one same-origin report on:
 *
 *   GET /dsh-commandcode-models/api/report[?refresh=1]
 *
 * The report combines the account's plan, shared credit pool and usage windows
 * with the published per-model allowances, then derives a remaining amount for
 * each model. The API key stays on the Host; the browser only sees the report.
 */

import { buildReport, DEFAULTS } from './report.js'

export const name = 'commandcode-models-quota'
export const inject = ['webServer']

const REPORT_ROUTE = '/dsh-commandcode-models/api/report'

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'cache-control': 'no-store',
    'content-type': 'application/json; charset=utf-8',
  })
  response.end(JSON.stringify(payload))
}

/** @param {object} ctx Plugin context. @param {object} rawConfig Row config. */
export function apply(ctx, rawConfig) {
  const config = { ...DEFAULTS, ...(rawConfig || {}) }
  const cacheMs = Number(config.cacheMs) > 0 ? Number(config.cacheMs) : DEFAULTS.cacheMs
  let cache = { at: 0, report: null }
  let inflight = null

  const loadReport = async (force) => {
    if (!force && cache.report && Date.now() - cache.at < cacheMs) return cache.report
    if (inflight) return inflight
    inflight = buildReport(ctx, config)
      .then((report) => {
        if (report.ok) cache = { at: Date.now(), report }
        return report
      })
      .finally(() => {
        inflight = null
      })
    return inflight
  }

  const dispose = ctx.webServer.register({
    kind: 'exact',
    path: REPORT_ROUTE,
    handler: (request, response) => {
      if ((request.method || 'GET').toUpperCase() !== 'GET') {
        response.writeHead(405, { allow: 'GET' })
        response.end()
        return
      }
      const url = new URL(request.url || REPORT_ROUTE, 'http://localhost')
      const force = url.searchParams.get('refresh') === '1'
      loadReport(force)
        .then((report) => sendJson(response, 200, report))
        .catch((error) => sendJson(response, 502, { ok: false, code: 'fetch', error: String(error?.message || error) }))
    },
  })

  ctx.effect(() => () => dispose())
}
