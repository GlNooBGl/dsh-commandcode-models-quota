/**
 * Builds the Command Code quota report the browser half renders.
 *
 * Command Code exposes one shared credit pool per account; the published
 * per-model monthly allowances describe how much usage the whole pool is worth
 * on one model. There is no per-model usage endpoint, so the report derives
 * each model's remaining amount from the live pool balance and the allowance
 * table in `./models.js`:
 *
 *   remaining(model) = remainingPool / planCredits * allowance(model)
 *
 * The panel labels that number as an estimate. Windows (5-hour / weekly) are
 * reported in the same credits unit the API uses.
 */

import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { PEAK_WINDOW_LABEL, isPeak, planAllowances, ratesFor, withOverrides } from './models.js'

export const DEFAULTS = {
  apiBase: 'https://api.commandcode.ai',
  apiKeyEnv: 'COMMAND_CODE_API_KEY',
  planOverride: '',
  primaryModel: 'deepseek/deepseek-v4.1-flash',
  cacheMs: 45000,
  timeoutMs: 12000,
  modelAllowances: {},
}

/** Plan names and fallback window caps, used only when the live response omits them. */
const PLANS = {
  'individual-go': { name: 'Go', credits: 10, fiveHour: 3, weekly: 6 },
  'individual-go-v1': { name: 'Go', credits: 10, fiveHour: 3, weekly: 6 },
  'individual-goat': { name: 'GOAT', credits: 70, fiveHour: 14, weekly: 35 },
  'individual-pro': { name: 'Pro', credits: 30, fiveHour: 16, weekly: 40 },
  'individual-pro-v1': { name: 'Pro', credits: 80, fiveHour: 16, weekly: 40 },
  'individual-provider': { name: 'Provider', credits: 15, fiveHour: 0, weekly: 0 },
  'individual-max': { name: 'Max', credits: 150, fiveHour: 45, weekly: 90 },
  'individual-ultra': { name: 'Ultra', credits: 300, fiveHour: 90, weekly: 180 },
  'teams-pro': { name: 'Teams Pro', credits: 40, fiveHour: 12, weekly: 24 },
}

const KEY_NAMES = ['COMMAND_CODE_API_KEY', 'COMMANDCODE_API_KEY', 'COMMAND_API_KEY']

function planFor(planId) {
  if (!planId) return null
  const id = String(planId).toLowerCase().replace(/_/g, '-')
  const direct = PLANS[id] || PLANS[id.replace(/-v\d+$/, '')]
  return direct ? { id, ...direct } : null
}

function cliAuthFile() {
  for (const file of [join(homedir(), '.commandcode', 'auth.json'), join(homedir(), '.commandcode', 'credentials.json')]) {
    try {
      const parsed = JSON.parse(readFileSync(file, 'utf8'))
      const key = parsed?.apiKey ?? parsed?.api_key ?? parsed?.key ?? parsed?.token
      if (typeof key === 'string' && key.length > 8) return { key, file }
    } catch {
      /* not logged in / not installed */
    }
  }
  return null
}

/** Raw YAML scan used only when the credentials service is unavailable. */
function keyFromCredentialsFile() {
  try {
    const raw = readFileSync(join(homedir(), '.dsh', '.credentials.yaml'), 'utf8')
    for (const name of KEY_NAMES) {
      const match = new RegExp(`(?:^|\\s)${name}:\\s*['"]?([^'"\\s]+)`).exec(raw)
      if (match) return { key: match[1], source: '~/.dsh/.credentials.yaml' }
    }
  } catch {
    /* no credential store */
  }
  return null
}

function credentialsOf(ctx) {
  const direct = ctx.get?.('credentials') ?? ctx.credentials
  return direct && typeof direct.resolve === 'function' ? direct : null
}

/**
 * Resolves the API key: plugin config, then the DSH credential store, then the
 * environment, then the Command Code CLI's own login file.
 *
 * @param {object} ctx Plugin context.
 * @param {object} config Merged plugin config.
 * @returns {Promise<{ key: string, source: string }>} Resolved key and source label.
 */
export async function resolveApiKey(ctx, config) {
  if (typeof config.apiKey === 'string' && config.apiKey.trim()) {
    return { key: config.apiKey.trim(), source: 'plugin config' }
  }
  const names = [...new Set([config.apiKeyEnv || DEFAULTS.apiKeyEnv, ...KEY_NAMES].filter(Boolean))]
  const credentials = credentialsOf(ctx)
  if (credentials) {
    for (const credentialName of names) {
      try {
        const hit = await credentials.resolve(credentialName)
        if (hit?.value) return { key: hit.value, source: hit.source || `credential ${credentialName}` }
      } catch {
        /* try the next name */
      }
    }
  }
  for (const envName of names) {
    if (process.env[envName]) return { key: process.env[envName], source: `env ${envName}` }
  }
  const fromCli = cliAuthFile()
  if (fromCli) return { key: fromCli.key, source: '~/.commandcode/auth.json' }
  const fromFile = keyFromCredentialsFile()
  if (fromFile) return fromFile
  return { key: '', source: '' }
}

async function fetchJson(base, path, key, timeoutMs) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(base + path, {
      signal: controller.signal,
      headers: {
        authorization: `Bearer ${key}`,
        'x-command-code-version': '1.88.5',
        'x-cli-environment': 'production',
      },
    })
    if (!response.ok) throw new Error(`${path} → HTTP ${response.status}`)
    return await response.json()
  } finally {
    clearTimeout(timer)
  }
}

function round(value, digits = 2) {
  return typeof value === 'number' && Number.isFinite(value) ? Number(value.toFixed(digits)) : null
}

/**
 * Command Code meters the account in credits, not dollars: on GOAT one credit is
 * worth $10/7 of usage, which is why the published $20 / $50 / $100 windows
 * surface as 14 / 35 / 70 credits.
 */
export const USD_PER_CREDIT = 10 / 7

function toUsd(credits) {
  return typeof credits === 'number' && Number.isFinite(credits) ? round(credits * USD_PER_CREDIT) : null
}

function resetAtOf(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value >= 1e11 ? value : value >= 1e9 ? value * 1000 : null
  if (typeof value === 'string' && value.trim()) {
    const numeric = Number(value)
    if (Number.isFinite(numeric)) return numeric >= 1e11 ? numeric : numeric >= 1e9 ? numeric * 1000 : null
    const parsed = Date.parse(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function windowOf(entry, fallbackCap) {
  if (!entry) return null
  const cap = typeof entry.cap === 'number' ? entry.cap : fallbackCap || 0
  const used = round(entry.used)
  const remaining = used === null ? null : round(cap - used)
  return {
    used,
    cap,
    remaining,
    usedUsd: toUsd(used),
    capUsd: toUsd(cap),
    remainingUsd: toUsd(remaining),
    exceeded: entry.exceeded === true,
    resetAt: resetAtOf(entry.resetAt),
    percent: cap > 0 && used !== null ? Math.min(100, Math.round((used / cap) * 1000) / 10) : 0,
  }
}

/**
 * Fetches the account plan and credit pool and derives per-model remaining
 * amounts.
 *
 * @param {object} ctx Plugin context, used only for credential lookup.
 * @param {object} config Merged plugin config.
 * @returns {Promise<object>} Report consumed by the browser half.
 */
export async function buildReport(ctx, config) {
  const { key, source } = await resolveApiKey(ctx, config)
  if (!key) {
    return { ok: false, code: 'no-key', fetchedAt: new Date().toISOString(), keySource: null, error: 'no Command Code API key' }
  }

  const apiBase = (config.apiBase || DEFAULTS.apiBase).replace(/\/+$/, '')
  const timeoutMs = Number(config.timeoutMs) > 0 ? Number(config.timeoutMs) : DEFAULTS.timeoutMs
  const failures = []

  const subscription = await fetchJson(apiBase, '/alpha/billing/subscriptions', key, timeoutMs).catch((error) => {
    failures.push(String(error.message || error))
    return null
  })
  if (subscription === null) {
    return { ok: false, code: 'fetch', fetchedAt: new Date().toISOString(), keySource: source, error: failures.join('; ') }
  }
  const credits = await fetchJson(apiBase, '/alpha/billing/credits', key, timeoutMs).catch((error) => {
    failures.push(String(error.message || error))
    return null
  })
  const summary = await fetchJson(apiBase, '/alpha/usage/summary', key, timeoutMs).catch((error) => {
    failures.push(String(error.message || error))
    return null
  })

  const data = subscription?.data ?? null
  const detectedId = data?.planId ?? null
  const overrideId = (config.planOverride || '').trim()
  const planId = overrideId || detectedId
  const known = planFor(planId)
  const allowances = planAllowances(planId)

  const creditBlock = credits?.credits ?? null
  const remaining = round(creditBlock?.monthlyCredits)
  const creditAllowance = known?.credits ?? allowances?.credits ?? null
  const used =
    remaining !== null && creditAllowance !== null ? round(Math.max(0, creditAllowance - remaining)) : null
  const poolPercent =
    used !== null && creditAllowance ? Math.min(100, Math.round((used / creditAllowance) * 1000) / 10) : null
  const poolRemainingPercent = poolPercent !== null ? round(100 - poolPercent) : null

  const limits = credits?.windowLimits ?? null

  let models = null
  if (allowances && remaining !== null && creditAllowance) {
    const table = withOverrides(allowances.models, config.modelAllowances)
    models = table
      .map((model) => {
        const remainingUsd = round((remaining / creditAllowance) * model.allowance)
        const usedUsd = round(Math.max(0, model.allowance - remainingUsd))
        return {
          id: model.id,
          label: model.label,
          allowance: model.allowance,
          remaining: remainingUsd,
          used: usedUsd,
          percent: model.allowance > 0 ? Math.min(100, Math.round((usedUsd / model.allowance) * 1000) / 10) : 0,
          remainingPercent: model.allowance > 0 ? Math.max(0, round(100 - (usedUsd / model.allowance) * 100)) : 0,
          price: ratesFor(model.id),
        }
      })
      .sort((a, b) => b.allowance - a.allowance || a.label.localeCompare(b.label))
  }

  return {
    ok: true,
    fetchedAt: new Date().toISOString(),
    keySource: source,
    plan: {
      id: planId,
      name: known?.name ?? planId ?? 'Unknown',
      credits: creditAllowance,
      source: overrideId ? 'override' : 'detected',
      known: Boolean(known || allowances),
    },
    pool: {
      remaining,
      total: creditAllowance,
      used,
      percent: poolPercent,
      remainingPercent: poolRemainingPercent,
      remainingUsd: toUsd(remaining),
      totalUsd: toUsd(creditAllowance),
      usedUsd: toUsd(used),
      usdPerCredit: round(USD_PER_CREDIT, 4),
      purchased: round(creditBlock?.purchasedCredits),
      free: round(creditBlock?.freeCredits),
      belowThreshold: creditBlock?.belowThreshold === true,
    },
    usage: summary
      ? {
          requests: Number.isFinite(summary.totalCount) ? summary.totalCount : null,
          successRate: round(summary.successRate, 1),
          tokensIn: Number.isFinite(summary.totalTokensIn) ? summary.totalTokensIn : null,
          tokensOut: Number.isFinite(summary.totalTokensOut) ? summary.totalTokensOut : null,
          credits: round(summary.totalCredits),
          cost: round(summary.totalCost),
          periodStart: summary.periodStart ?? null,
          periodEnd: summary.periodEnd ?? null,
        }
      : null,
    windows: {
      limited: limits?.limited === true,
      fiveHour: windowOf(limits?.fiveHour, known?.fiveHour),
      weekly: windowOf(limits?.weekly, known?.weekly),
    },
    models,
    modelsNote: models ? 'derived' : 'unavailable',
    pricing: {
      peakNow: isPeak(),
      windows: PEAK_WINDOW_LABEL,
    },
    primaryModel: typeof config.primaryModel === 'string' && config.primaryModel ? config.primaryModel : DEFAULTS.primaryModel,
    subscription: data
      ? {
          status: data.status ?? null,
          currentPeriodStart: data.currentPeriodStart ?? null,
          currentPeriodEnd: data.currentPeriodEnd ?? null,
          cancelAtPeriodEnd: data.cancelAtPeriodEnd === true,
        }
      : null,
    failures,
  }
}
