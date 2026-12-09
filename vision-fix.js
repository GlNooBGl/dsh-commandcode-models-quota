/**
 * Installation-time image capability repair.
 *
 * DSH decides whether the composer may attach an image from each model's
 * `inputModalities`, which the `@deepseek-ai/dsh-llm-pi-ai` provider resolves
 * from the model entry's `input` field (default `["text"]`). Command Code
 * serves the DeepSeek family as image-capable, but a hand-written provider row
 * usually omits `input`, so every DeepSeek model shows up as text-only and the
 * GUI refuses to send pictures.
 *
 * This module adds `image` to every DeepSeek model of a Command Code provider
 * through the profile's config editor, once. It does not probe each model:
 * DeepSeek is enabled as a family. Models that cannot actually see images
 * ignore the attachment server-side; that trade-off is documented.
 */

/** Provider routes that belong to Command Code. */
function isCommandCodeRoute(name, profile) {
  const route = String(name || '').toLowerCase()
  if (route.includes('commandcode') || route.includes('command-code')) return true
  const base = typeof profile?.baseURL === 'string' ? profile.baseURL : ''
  return /api\.commandcode\.ai/i.test(base)
}

/** DeepSeek model ids on Command Code use either `deepseek/<id>` or a bare id. */
function isDeepSeekModel(id) {
  return typeof id === 'string' && /deepseek/i.test(id)
}

/**
 * Adds the image modality to every DeepSeek model of a Command Code provider.
 *
 * @param {Record<string, unknown>} config Complete `llm-pi-ai` row config.
 * @returns {{ config: Record<string, unknown>, changed: boolean, models: string[] }}
 *   A detached config, whether anything changed, and the model ids touched.
 */
export function planVisionFix(config) {
  const next = structuredClone(config ?? {})
  const touched = []
  const providers = next.providers
  if (providers === null || typeof providers !== 'object' || Array.isArray(providers)) {
    return { config: next, changed: false, models: touched }
  }
  for (const [route, profile] of Object.entries(providers)) {
    if (profile === null || typeof profile !== 'object' || Array.isArray(profile)) continue
    if (!isCommandCodeRoute(route, profile)) continue
    if (!Array.isArray(profile.models)) continue
    for (const model of profile.models) {
      if (model === null || typeof model !== 'object' || !isDeepSeekModel(model.id)) continue
      const input = Array.isArray(model.input) ? model.input : []
      if (input.includes('image')) continue
      model.input = [...new Set([...(input.length === 0 ? ['text'] : input), 'image'])]
      touched.push(`${route}/${model.id}`)
    }
  }
  return { config: next, changed: touched.length > 0, models: touched }
}

/**
 * Applies the repair through the profile config editor when the profile owns an
 * explicit `llm-pi-ai` config. Missing editor, missing row, or inherited-only
 * configuration return a status instead of throwing; the caller only logs.
 *
 * @param {object} ctx Plugin context exposing `configEditor`.
 * @returns {Promise<{ status: string, models?: string[] }>} Outcome for logging.
 */
export async function ensureDeepSeekImageInput(ctx) {
  const editor = ctx.get?.('configEditor')
  if (!editor || typeof editor.entries !== 'function' || typeof editor.edit !== 'function') {
    return { status: 'unavailable' }
  }
  const entry = editor.entries().find((candidate) =>
    candidate.options?.id === 'llm-pi-ai'
    || candidate.options?.name === '@deepseek-ai/dsh-llm-pi-ai',
  )
  if (!entry) return { status: 'no-entry' }

  let row
  try {
    row = editor.configuration?.().find((candidate) => candidate.entry === entry)
  } catch {
    return { status: 'no-config-read' }
  }
  // Only edit configuration the profile states itself; writing inherited bundle
  // defaults into the user's patch would freeze upgrades.
  const override = row?.override
  if (!override || typeof override !== 'object' || override.providers === undefined) {
    return { status: 'inherited' }
  }
  const planned = planVisionFix(override)
  if (!planned.changed) return { status: 'already' }

  let applied = false
  await editor.edit(entry, (current) => {
    const result = planVisionFix(current)
    if (!result.changed) return current
    applied = true
    return result.config
  })
  return applied ? { status: 'patched', models: planned.models } : { status: 'already' }
}
