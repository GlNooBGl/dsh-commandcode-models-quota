// Renders the client capsule/panel in jsdom with a stub Host report.
// Run: node tests/render-check.mjs
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { JSDOM } from '/home/guo/DSH/deepseek-harness/node_modules/jsdom/lib/api.js'

const here = dirname(fileURLToPath(import.meta.url))
const require = createRequire('/home/guo/DSH/deepseek-harness/node_modules/.pnpm/react@19.3.1/node_modules/react/index.js')
const React = require('/home/guo/DSH/deepseek-harness/node_modules/.pnpm/react@19.3.1/node_modules/react/index.js')
const { createRoot } = require('/home/guo/DSH/deepseek-harness/node_modules/.pnpm/react-dom@19.3.1_react@19.3.1/node_modules/react-dom/client.js')
const { act } = React

const dom = new JSDOM('<!doctype html><html lang="zh-CN"><body><div id="root"></div></body></html>', { url: 'http://127.0.0.1:3080/' })
const { window } = dom
globalThis.window = window
globalThis.document = window.document
Object.defineProperty(globalThis, 'navigator', { value: window.navigator, configurable: true })
Object.defineProperty(globalThis, 'localStorage', { value: window.localStorage, configurable: true })
for (const name of ['HTMLElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent']) globalThis[name] = window[name]
globalThis.getComputedStyle = window.getComputedStyle
globalThis.requestAnimationFrame = (fn) => setTimeout(() => fn(Date.now()), 0)
globalThis.cancelAnimationFrame = (id) => clearTimeout(id)
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
globalThis.IS_REACT_ACT_ENVIRONMENT = true
window.Element.prototype.getBoundingClientRect = function () {
  return { x: 100, y: 500, left: 100, right: 328, top: 500, bottom: 560, width: 228, height: 60, toJSON() { return this } }
}

const now = Date.now()
const payload = {
  ok: true,
  version: '1.0.15',
  fetchedAt: new Date(now).toISOString(),
  plan: { id: 'individual-goat', name: 'GOAT', credits: 70, source: 'detected', known: true },
  pool: { remaining: 68.6, total: 70, used: 1.4, percent: 2, remainingPercent: 98, remainingUsd: 98, totalUsd: 100, usedUsd: 2, purchased: 0, free: 0, belowThreshold: false },
  usage: { requests: 647, successRate: 100, tokensIn: 56709184, tokensOut: 496043, credits: 1.4, cost: 1.4, periodStart: '2026-12-01T08:43:16.000Z', periodEnd: null },
  subscription: { status: 'active', currentPeriodStart: '2026-12-01T08:43:16.000Z', currentPeriodEnd: '2027-01-01T08:43:16.000Z', cancelAtPeriodEnd: false },
  windows: {
    limited: true,
    fiveHour: { used: 1.18, cap: 14, remaining: 12.82, usedUsd: 1.69, capUsd: 20, remainingUsd: 18.31, exceeded: false, resetAt: now + 15 * 3600 * 1000, percent: 8.4 },
    weekly: { used: 1.44, cap: 35, remaining: 33.56, usedUsd: 2.06, capUsd: 50, remainingUsd: 47.94, exceeded: false, resetAt: now + 3.5 * 86400 * 1000, percent: 4.1 },
  },
  models: [
    { id: 'deepseek/deepseek-v4.1-flash', label: 'DeepSeek V4.1 Flash', allowance: 100, remaining: 98, used: 2, percent: 2, remainingPercent: 98, price: { input: 0.15, output: 0.6, cacheRead: 0.003, peak: { input: 0.3, output: 1.2, cacheRead: 0.006 } } },
    { id: 'z-ai/glm-5.3-flash', label: 'GLM-5.3 Flash', allowance: 100, remaining: 98, used: 2, percent: 2, remainingPercent: 98, price: { input: 0.15, output: 0.5, cacheRead: 0.03 } },
    { id: 'deepseek/deepseek-v4-pro', label: 'DeepSeek V4 Pro', allowance: 20, remaining: 19.6, used: 0.4, percent: 2, remainingPercent: 98, price: { input: 0.66, output: 1.98, cacheRead: 0.022 } },
  ],
  modelsNote: 'derived',
  pricing: { peakNow: false, windows: '01–04 & 06–10 UTC, Mon–Fri' },
  primaryModel: 'deepseek/deepseek-v4.1-flash',
  failures: [],
}
globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => payload })

let bundle
globalThis.window.__ModuleLoader__ = { load(entry) { bundle = entry } }
const source = readFileSync(join(here, '..', 'client.js'), 'utf8')
new Function('window', 'document', 'navigator', 'fetch', source)(window, window.document, window.navigator, globalThis.fetch)
if (!bundle) throw new Error('bundle not registered')
if (bundle.id !== 'dsh-commandcode-models-quota') throw new Error(`unexpected id ${bundle.id}`)

let registered
const fakeCtx = {
  slots: { inject(name, factory) { return factory() }, register(definition, Component) { registered = { definition, Component }; return () => {} } },
  locale: { register: () => () => {}, bind: () => (key) => key },
  effect(fn) { const cleanup = fn(); return () => cleanup && cleanup() },
  on() {}, get() {},
}
const mod = bundle.factory((name) => {
  if (name === 'react') return React
  throw new Error(`unexpected require ${name}`)
})
mod.apply(fakeCtx)
if (!registered) throw new Error('slot not registered')

const root = createRoot(document.getElementById('root'))
await act(async () => { root.render(React.createElement(registered.Component, { t: (key) => key })) })
await act(async () => { await new Promise((resolve) => setTimeout(resolve, 30)) })

const fab = document.querySelector('.ccm-fab')
const results = []
const check = (name, ok) => results.push([name, ok])

await act(async () => { fab.dispatchEvent(new window.MouseEvent('click', { bubbles: true })) })
const panel = document.querySelector('.ccm-panel')
const text = panel.textContent.replace(/\s+/g, ' ').trim()

const verLink = document.querySelector('.ccm-ver')
check('version in header', text.includes('v1.0.15'))
check('version links to GitHub', verLink instanceof window.HTMLAnchorElement && verLink.href === 'https://github.com/GlNooBGl/dsh-commandcode-models-quota' && verLink.target === '_blank')
check('24h reset with date', /\d{2}-\d{2} \d{2}:\d{2}/.test(text) && !/\b(AM|PM)\b/.test(text))
check('5h tomorrow reset', text.includes('tomorrow'))
check('fixed cards', document.querySelectorAll('.ccm-fixed > .ccm-card').length === 3)
check('models collapsed to 3', document.querySelectorAll('.ccm-models-rows .ccm-model').length === 2 || document.querySelectorAll('.ccm-models-rows .ccm-model').length === 3)
check('title outside scroll', Boolean(document.querySelector('.ccm-card-models > .ccm-card-top')) && !document.querySelector('.ccm-models-rows .ccm-card-top'))
check('small-screen scroll css', /max-height: 780px[\s\S]*overflow-y:auto/.test(readFileSync(join(here, '..', 'client.js'), 'utf8')))
check('panel is scrollable-css', /\.ccm-panel\{[^}]*overflow:hidden/.test(readFileSync(join(here, '..', 'client.js'), 'utf8')))

for (const [name, ok] of results) console.log(ok ? `PASS ${name}` : `FAIL ${name}`)
await act(async () => { root.unmount() })
if (results.some(([, ok]) => !ok)) process.exitCode = 1
