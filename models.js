/**
 * Static per-model monthly credit allowances published by Command Code for its
 * subscription plans.
 *
 * Command Code exposes one shared credit pool per account and no per-model
 * usage endpoint, so the per-model figure a user sees in the panel is derived
 * from the remaining pool and the model's published allowance. Allowances are
 * USD amounts and are the same unit the `Monthly credits` column of the plan
 * documentation uses; they are not the raw `monthlyCredits` value the API
 * reports (on GOAT that value is 70 while a DeepSeek V4.1 Flash allowance is
 * 100).
 *
 * The table is a deployment-varying value: users and future plans extend it
 * through the plugin's `modelAllowances` config instead of editing this file.
 */

/** @typedef {{ id: string, label: string, allowance: number }} ModelAllowance */

/** @type {Record<string, { credits: number, models: ModelAllowance[] }>} */
const PLAN_ALLOWANCES = {
  'individual-goat': {
    credits: 70,
    models: [
      { id: 'deepseek/deepseek-v4.1-flash', label: 'DeepSeek V4.1 Flash', allowance: 100 },
      { id: 'z-ai/glm-5.3-flash', label: 'GLM-5.3 Flash', allowance: 100 },
      { id: 'inclusionai/ling-3.1-flash', label: 'Ling 3.1 Flash', allowance: 100 },
      { id: 'inclusionai/ling-3.1-flash-1019', label: 'Ling 3.1 Flash 1019', allowance: 100 },
      { id: 'zai-org/GLM-5.2', label: 'GLM-5.2', allowance: 70 },
      { id: 'tencent/hy3-paid', label: 'Tencent Hy3', allowance: 70 },
      { id: 'Qwen/Qwen3.8-27B', label: 'Qwen 3.8 27B', allowance: 70 },
      { id: 'zai-org/GLM-5.3', label: 'GLM-5.3', allowance: 70 },
      { id: 'deepseek/deepseek-v4-flash', label: 'DeepSeek V4 Flash', allowance: 60 },
      { id: 'deepseek/deepseek-v4.1-flash-fast', label: 'DeepSeek V4.1 Flash Fast', allowance: 60 },
      { id: 'moonshotai/Kimi-K2.7-Code', label: 'Kimi K2.7 Code', allowance: 60 },
      { id: 'meituan/LongCat-2.0', label: 'LongCat 2.0', allowance: 50 },
      { id: 'MiniMaxAI/MiniMax-M3', label: 'MiniMax M3', allowance: 47 },
      { id: 'google/gemini-3.8-flash', label: 'Gemini 3.8 Flash', allowance: 40 },
      { id: 'google/gemini-3.7-flash', label: 'Gemini 3.7 Flash', allowance: 40 },
      { id: 'Qwen/Qwen3.7-Max', label: 'Qwen 3.7 Max', allowance: 33 },
      { id: 'Qwen/Qwen3.7-Plus', label: 'Qwen 3.7 Plus', allowance: 33 },
      { id: 'Qwen/Qwen3.6-Plus', label: 'Qwen 3.6 Plus', allowance: 33 },
      { id: 'gpt-5.6-sol', label: 'GPT-5.6 Sol', allowance: 20 },
      { id: 'gpt-5.6-luna', label: 'GPT-5.6 Luna', allowance: 20 },
      { id: 'gpt-6-luna', label: 'GPT-6 Luna', allowance: 20 },
      { id: 'Qwen/Qwen3.8-Max', label: 'Qwen 3.8 Max', allowance: 20 },
      { id: 'Qwen/Qwen3.8-Max-Prime', label: 'Qwen 3.8 Max Prime', allowance: 20 },
      { id: 'Qwen/Qwen3.8-Max-0902', label: 'Qwen 3.8 Max 0902', allowance: 20 },
      { id: 'Qwen/Qwen3.8-Omni-Flash', label: 'Qwen 3.8 Omni Flash', allowance: 20 },
      { id: 'Qwen/Qwen3.8-Flash', label: 'Qwen 3.8 Flash', allowance: 20 },
      { id: 'deepseek/deepseek-v4-pro', label: 'DeepSeek V4 Pro', allowance: 20 },
      { id: 'deepseek/deepseek-v4-flash-vision-exp', label: 'DeepSeek V4 Flash Vision', allowance: 20 },
      { id: 'deepseek/deepseek-v4-flash-fast', label: 'DeepSeek V4 Flash Fast', allowance: 20 },
      { id: 'deepseek/deepseek-v4.1-flash-ultrafast', label: 'DeepSeek V4.1 Flash Ultrafast', allowance: 20 },
      { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5', allowance: 20 },
      { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', allowance: 10 },
      { id: 'moonshotai/Kimi-K3.1-Pro', label: 'Kimi K3.1 Pro', allowance: 20 },
      { id: 'moonshotai/Kimi-K3', label: 'Kimi K3', allowance: 20 },
      { id: 'moonshotai/Kimi-K2.7-Code-Highspeed', label: 'Kimi K2.7 Code HighSpeed', allowance: 20 },
      { id: 'mistral/mistral-large-4', label: 'Mistral Large 4', allowance: 20 },
      { id: 'amazon/ergo-1.0', label: 'Ergo 1.0', allowance: 20 },
      { id: 'Qwen/Qwen4-Max', label: 'Qwen 4 Max', allowance: 15 },
      { id: 'tencent/hy4-flash', label: 'Tencent Hy4 Flash', allowance: 15 },
      { id: 'thinkingmachines/inkling-2-mini', label: 'Inkling 2 Mini', allowance: 15 },
      { id: 'tencent/hy4-preview', label: 'Tencent Hy4 Preview', allowance: 20 },
      { id: 'tencent/hy4', label: 'Tencent Hy4', allowance: 20 },
      { id: 'minimax/minimax-m3.1-flash', label: 'MiniMax M3.1 Flash', allowance: 20 },
      { id: 'ornith/ornith-1.5-122b', label: 'Ornith 1.5 122B', allowance: 20 },
      { id: 'z-ai/glm-5.3-flashx', label: 'GLM-5.3 FlashX', allowance: 20 },
      { id: 'zai-org/GLM-5.2-Fast', label: 'GLM-5.2 Fast', allowance: 20 },
      { id: 'meta/muse-ember', label: 'Muse Ember', allowance: 20 },
      { id: 'meta/muse-spark-1.3', label: 'Muse Spark 1.3', allowance: 20 },
      { id: 'meta/muse-spark-1.3-contributor', label: 'Muse Spark 1.3 Contributor', allowance: 20 },
      { id: 'meta/muse-spark-1.2', label: 'Muse Spark 1.2', allowance: 20 },
      { id: 'meta/muse-spark-1.2-contributor', label: 'Muse Spark 1.2 Contributor', allowance: 20 },
      { id: 'meta/muse-spark-open', label: 'Muse Spark Open', allowance: 20 },
      { id: 'xai/grok-4.5', label: 'Grok 4.5', allowance: 20 },
      { id: 'xai/grok-4.6', label: 'Grok 4.6', allowance: 20 },
      { id: 'xai/grok-4.7', label: 'Grok 4.7', allowance: 20 },
      { id: 'thinkingmachines/inkling', label: 'Inkling', allowance: 20 },
      { id: 'thinkingmachines/inkling-small', label: 'Inkling Small', allowance: 20 },
      { id: 'xiaomi/mimo-v2.6-pro', label: 'MiMo V2.6 Pro', allowance: 20 },
      { id: 'xiaomi/mimo-v2.6-flash', label: 'MiMo V2.6 Flash', allowance: 20 },
      { id: 'xiaomi/mimo-v2.6-pro-ultraspeed', label: 'MiMo V2.6 Pro UltraSpeed', allowance: 10 },
      { id: 'stepfun/Step-5', label: 'Step 5', allowance: 20 },
      { id: 'stepfun/Step-3.7-Flash', label: 'Step 3.7 Flash', allowance: 20 },
      { id: 'stepfun/Step-3.5-Flash', label: 'Step 3.5 Flash', allowance: 20 },
      { id: 'nvidia/nemotron-3-ultra-550b-a55b', label: 'Nemotron 3 Ultra', allowance: 20 },
      { id: 'nvidia/nemotron-3.5-super-vl', label: 'Nemotron 3.5 Super VL', allowance: 20 },
    ],
  },
}

/** Plan ids that share GOAT's credit pool but carry a suffix such as `-v1`. */
function planStem(id) {
  return String(id || '').toLowerCase().replace(/_/g, '-').replace(/-v\d+$/, '')
}

/**
 * Resolves a Command Code plan id to its known credit allowance and model
 * table.
 *
 * @param {string | null | undefined} planId Raw plan id from the subscription.
 * @returns {{ id: string, credits: number, models: ModelAllowance[] } | null}
 */
export function planAllowances(planId) {
  if (!planId) return null
  const id = String(planId).toLowerCase().replace(/_/g, '-')
  const match = PLAN_ALLOWANCES[id] ? id : planStem(id)
  const entry = PLAN_ALLOWANCES[match]
  return entry ? { id, credits: entry.credits, models: entry.models } : null
}

/**
 * Merges config-supplied allowance overrides into a plan's model table.
 *
 * @param {ModelAllowance[]} models Plan table.
 * @param {Record<string, unknown> | undefined} overrides `modelId -> USD` map.
 * @returns {ModelAllowance[]} Table with overridden or added entries.
 */
export function withOverrides(models, overrides) {
  if (!overrides || typeof overrides !== 'object') return models
  const merged = new Map(models.map((model) => [model.id, model]))
  for (const [rawId, rawAllowance] of Object.entries(overrides)) {
    const id = String(rawId).trim()
    const allowance = Number(rawAllowance)
    if (!id || !Number.isFinite(allowance) || allowance <= 0) continue
    const existing = merged.get(id)
    merged.set(id, { id, label: existing?.label || id, allowance })
  }
  return [...merged.values()]
}


/**
 * Published API rates in USD per 1M tokens, taken from the plan documentation
 * of https://commandcode.ai/docs/plans/goat (identical rates on Go/GOAT/Pro).
 * `peak` is only present for models Command Code bills with time-of-day
 * pricing: the base rates are the off-peak rates, and `peak` is billed during
 * 01–04 and 06–10 UTC on weekdays (7h/day; weekends are all off-peak).
 *
 * @typedef {{ input: number, output: number, cacheRead: number }} Rates
 * @typedef {Rates & { peak?: Rates }} ModelRates
 * @type {Record<string, ModelRates>}
 */
export const MODEL_RATES = {
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1 },
  "deepseek/deepseek-v4-flash": { input: 0.15, output: 0.6, cacheRead: 0.003, peak: { input: 0.3, output: 1.2, cacheRead: 0.006 } },
  "deepseek/deepseek-v4-flash-fast": { input: 0.28, output: 0.56, cacheRead: 0.07 },
  "deepseek/deepseek-v4-flash-vision-exp": { input: 0.15, output: 0.6, cacheRead: 0.003, peak: { input: 0.3, output: 1.2, cacheRead: 0.006 } },
  "deepseek/deepseek-v4-pro": { input: 0.66, output: 1.98, cacheRead: 0.022, peak: { input: 1.32, output: 3.96, cacheRead: 0.044 } },
  "deepseek/deepseek-v4.1-flash": { input: 0.15, output: 0.6, cacheRead: 0.003, peak: { input: 0.3, output: 1.2, cacheRead: 0.006 } },
  "deepseek/deepseek-v4.1-flash-fast": { input: 0.16, output: 0.58, cacheRead: 0.016, peak: { input: 0.32, output: 1.16, cacheRead: 0.032 } },
  "deepseek/deepseek-v4.1-flash-ultrafast": { input: 2.4, output: 9.6, cacheRead: 0.048 },
  "amazon/ergo-1.0": { input: 1, output: 3, cacheRead: 0.03 },
  "google/gemini-3.7-flash": { input: 1.5, output: 7.5, cacheRead: 0.15 },
  "google/gemini-3.8-flash": { input: 1.5, output: 7.5, cacheRead: 0.15 },
  "zai-org/GLM-5.2": { input: 1.4, output: 4.4, cacheRead: 0.26 },
  "zai-org/GLM-5.2-Fast": { input: 3, output: 10.25, cacheRead: 0.5 },
  "zai-org/GLM-5.3": { input: 1.4, output: 4.4, cacheRead: 0.26 },
  "z-ai/glm-5.3-flash": { input: 0.15, output: 0.5, cacheRead: 0.03 },
  "z-ai/glm-5.3-flashx": { input: 0.37, output: 1.25, cacheRead: 0.075 },
  "gpt-5.6-luna": { input: 0.2, output: 1.2, cacheRead: 0.02 },
  "gpt-5.6-sol": { input: 5, output: 30, cacheRead: 0.5 },
  "gpt-6-luna": { input: 0.1, output: 0.5, cacheRead: 0.01 },
  "xai/grok-4.5": { input: 2, output: 6, cacheRead: 0.5 },
  "xai/grok-4.6": { input: 2, output: 6, cacheRead: 0.5 },
  "xai/grok-4.7": { input: 2, output: 6, cacheRead: 0.5 },
  "thinkingmachines/inkling": { input: 1, output: 4.05, cacheRead: 0.17 },
  "thinkingmachines/inkling-2-mini": { input: 0.075, output: 0.3, cacheRead: 0.015 },
  "thinkingmachines/inkling-small": { input: 0.5, output: 1.2, cacheRead: 0.1 },
  "moonshotai/Kimi-K2.7-Code": { input: 0.95, output: 4, cacheRead: 0.19 },
  "moonshotai/Kimi-K2.7-Code-Highspeed": { input: 1.9, output: 8, cacheRead: 0.38 },
  "moonshotai/Kimi-K3": { input: 3, output: 15, cacheRead: 0.3 },
  "moonshotai/Kimi-K3.1-Pro": { input: 2, output: 10, cacheRead: 0.2 },
  "inclusionai/ling-3.1-flash": { input: 0.3, output: 0.9, cacheRead: 0.06 },
  "inclusionai/ling-3.1-flash-1019": { input: 0.3, output: 0.9, cacheRead: 0.06 },
  "meituan/LongCat-2.0": { input: 0.3, output: 1.2, cacheRead: 0.006 },
  "xiaomi/mimo-v2.6-flash": { input: 0.14, output: 0.28, cacheRead: 0.0028 },
  "xiaomi/mimo-v2.6-pro": { input: 0.435, output: 0.87, cacheRead: 0.0036 },
  "xiaomi/mimo-v2.6-pro-ultraspeed": { input: 4.35, output: 8.7, cacheRead: 0.036 },
  "MiniMaxAI/MiniMax-M3": { input: 0.3, output: 1.2, cacheRead: 0.06 },
  "minimax/minimax-m3.1-flash": { input: 0.15, output: 0.6, cacheRead: 0.015 },
  "mistral/mistral-large-4": { input: 1.36, output: 4.18, cacheRead: 0.14 },
  "meta/muse-ember": { input: 0.1, output: 0.5, cacheRead: 0.004 },
  "meta/muse-spark-1.2": { input: 1.25, output: 4.25, cacheRead: 0.15 },
  "meta/muse-spark-1.2-contributor": { input: 0.1, output: 0.2, cacheRead: 0.002 },
  "meta/muse-spark-1.3": { input: 1.25, output: 4.25, cacheRead: 0.15 },
  "meta/muse-spark-1.3-contributor": { input: 0.1, output: 0.2, cacheRead: 0.002 },
  "meta/muse-spark-open": { input: 1.25, output: 4.25, cacheRead: 0.15 },
  "nvidia/nemotron-3-ultra-550b-a55b": { input: 0.6, output: 2.4, cacheRead: 0.12 },
  "nvidia/nemotron-3.5-super-vl": { input: 0.2, output: 0.5, cacheRead: 0.04 },
  "ornith/ornith-1.5-122b": { input: 0.16, output: 0.64, cacheRead: 0.02 },
  "Qwen/Qwen3.6-Plus": { input: 0.5, output: 3, cacheRead: 0.1 },
  "Qwen/Qwen3.7-Max": { input: 2.5, output: 7.5, cacheRead: 0.5 },
  "Qwen/Qwen3.7-Plus": { input: 0.4, output: 1.6, cacheRead: 0.08 },
  "Qwen/Qwen3.8-27B": { input: 0.4, output: 3, cacheRead: 0.04 },
  "Qwen/Qwen3.8-Flash": { input: 0.16, output: 0.47, cacheRead: 0.016 },
  "Qwen/Qwen3.8-Max": { input: 2, output: 6, cacheRead: 0.25 },
  "Qwen/Qwen3.8-Max-0902": { input: 2, output: 6, cacheRead: 0.25 },
  "Qwen/Qwen3.8-Max-Prime": { input: 4, output: 12, cacheRead: 0.5 },
  "Qwen/Qwen3.8-Omni-Flash": { input: 0.15, output: 0.47, cacheRead: 0.016 },
  "Qwen/Qwen4-Max": { input: 1.5, output: 4.5, cacheRead: 0.075 },
  "stepfun/Step-3.5-Flash": { input: 0.09, output: 0.3, cacheRead: 0.02 },
  "stepfun/Step-3.7-Flash": { input: 0.2, output: 1.15, cacheRead: 0.04 },
  "stepfun/Step-5": { input: 1, output: 2.7, cacheRead: 0.1 },
  "tencent/hy3-paid": { input: 0.14, output: 0.58, cacheRead: 0.035 },
  "tencent/hy4": { input: 0.834, output: 2.501, cacheRead: 0.042 },
  "tencent/hy4-flash": { input: 0.07, output: 0.281, cacheRead: 0.003 },
  "tencent/hy4-preview": { input: 0.834, output: 2.501, cacheRead: 0.042 },
}

/** UTC hour ranges (start inclusive, end exclusive) billed at peak rates. */
export const PEAK_WINDOWS_UTC = [
  [1, 4],
  [6, 10],
]

/** Human-readable peak schedule shown in the plugin UI. */
export const PEAK_WINDOW_LABEL = "01–04 & 06–10 UTC, Mon–Fri"

/**
 * Whether `date` falls inside a Command Code peak-pricing window.
 *
 * @param {Date} [date] Instant to test (defaults to now).
 * @returns {boolean}
 */
export function isPeak(date = new Date()) {
  const day = date.getUTCDay()
  if (day === 0 || day === 6) return false
  const hour = date.getUTCHours() + date.getUTCMinutes() / 60
  return PEAK_WINDOWS_UTC.some(([start, end]) => hour >= start && hour < end)
}

/**
 * Rates for a model id, or null when the documentation has no entry.
 *
 * @param {string} id Model id from the allowance table.
 * @returns {ModelRates | null}
 */
export function ratesFor(id) {
  return Object.prototype.hasOwnProperty.call(MODEL_RATES, id) ? MODEL_RATES[id] : null
}
