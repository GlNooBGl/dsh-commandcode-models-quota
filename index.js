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

import { readFileSync } from 'node:fs'
import { buildReport, DEFAULTS } from './report.js'
import { ensureDeepSeekImageInput } from './vision-fix.js'

export const name = 'commandcode-models-quota'
export const inject = ['webServer']

const REPORT_ROUTE = '/dsh-commandcode-models/api/report'

/** Version shown in the panel; read from the installed manifest so it cannot drift. */
const VERSION = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version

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
        .then((report) => sendJson(response, 200, { ...report, version: VERSION }))
        .catch((error) => sendJson(response, 502, { ok: false, code: 'fetch', version: VERSION, error: String(error?.message || error) }))
    },
  })

  ctx.effect(() => () => dispose())

  // Command Code serves the DeepSeek family with image input, but a provider row
  // usually omits it and the GUI then refuses to attach pictures. Repair the
  // profile once, after startup composition settles, when the option is on.
  if (config.enableVisionFix !== false) {
    ctx.inject(['configEditor'], (scope) => {
      let attempts = 0
      let timer
      const run = () => {
        ensureDeepSeekImageInput(scope)
          .then((result) => {
            if (result.status === 'patched') {
              console.info(`[commandcode-models-quota] enabled image input for ${result.models.length} DeepSeek model(s)`)
            }
          })
          .catch((error) => {
            attempts += 1
            if (attempts <= 2) {
              timer = setTimeout(run, 2000)
              return
            }
            console.warn('[commandcode-models-quota] image capability repair skipped:', error?.message || error)
          })
      }
      timer = setTimeout(run, 1500)
      scope.effect(() => () => clearTimeout(timer), 'commandcode-models: image capability repair')
    })
  }
}
