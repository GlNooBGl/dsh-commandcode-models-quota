/**
 * Client half of the Command Code per-model quota panel.
 *
 * Registers one entry in `shell.overlay`: a compact floating capsule that shows
 * the account plan, the primary model's remaining amount, and a fill bar. The
 * capsule expands into a panel with the shared pool, 5-hour/weekly windows, the
 * primary-model selector, and a per-model remaining list.
 *
 * All data comes from the Host's same-origin report route; the API key never
 * reaches the browser.
 */
window.__ModuleLoader__.load({
  id: 'dsh-commandcode-models-quota',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const REPORT = '/dsh-commandcode-models/api/report'
    const NS = 'commandcode-models'
    const STYLE_ID = 'ccm-quota-style'
    const PRIMARY_KEY = 'ccm.primaryModel'
    const DEFAULT_ROWS = 3
    const DEFAULT_PRIMARY = 'deepseek/deepseek-v4.1-flash'
    const DRAG_KEY = 'ccm.drag'
    const SCHEME_KEY = 'ccm.scheme'
    const SCHEMES = ['auto', 'light', 'dark']

    const zh = {
      title: 'Command Code 额度',
      expand: '展开额度详情',
      collapse: '收起额度详情',
      plan: '套餐',
      pool: '共享池（计费周期）',
      credits: '额度',
      left: '剩余',
      primary: '主力模型',
      models: '按模型剩余',
      showAll: '显示全部模型',
      showLess: '收起模型列表',
      windows: '用量窗口',
      fiveHour: '5 小时',
      weekly: '每周',
      reset: '重置',
      today: '今天',
      tomorrow: '明天',
      updated: '更新于',
      refresh: '刷新',
      close: '关闭',
      loading: '正在读取 Command Code 额度…',
      error: '读取失败',
      noKey: '未找到 Command Code API key。请设置 COMMAND_CODE_API_KEY，或用 cmd 登录一次。',
      retry: '重试',
      note: '按套餐共享池与模型月额度折算，仅供估算。',
      unavailable: '该套餐暂未提供分模型额度数据。',
      used: '已用',
      estimate: '估算',
      exceeded: '已超限',
      cache: '缓存',
      rateUnit: '1M tokens',
      peak: '峰时',
      offPeak: '谷时',
      resetPos: '重置悬浮位置',
      dragHint: '按住可拖动',
      schemeLabel: '悬浮窗配色',
      schemeAuto: '自动',
      schemeLight: '浅色',
      schemeDark: '深色',
      priceNote: 'API 单价 $/1M tokens，峰时按 2 倍计',
      creditUnit: '积分',
      requests: '次请求',
      tokensIn: '输入',
      tokensOut: '输出',
      creditNote: '积分是账户统一单位，换算成美元取决于模型：模型月额度为 A 时，70 积分相当于 A 美元。例如主力模型 DeepSeek V4.1 Flash 为 $100，GLM-5.2 为 $70。',
      peakTip: '峰时为周一至周五 01–04 / 06–10 UTC，单价按 2 倍计；其余时间为谷时。',
    }

    const en = {
      title: 'Command Code quota',
      expand: 'Show quota details',
      collapse: 'Hide quota details',
      plan: 'Plan',
      pool: 'Pool (billing period)',
      credits: 'credits',
      left: 'left',
      primary: 'Primary model',
      models: 'Remaining by model',
      showAll: 'Show all models',
      showLess: 'Show fewer models',
      windows: 'Usage windows',
      fiveHour: '5-hour',
      weekly: 'Weekly',
      reset: 'resets',
      today: 'today',
      tomorrow: 'tomorrow',
      updated: 'Updated',
      refresh: 'Refresh',
      close: 'Close',
      loading: 'Reading Command Code quota…',
      error: 'Failed to load',
      noKey: 'No Command Code API key found. Set COMMAND_CODE_API_KEY or sign in with cmd once.',
      retry: 'Retry',
      note: 'Estimated from the shared pool and each model monthly allowance.',
      unavailable: 'Per-model allowances are unavailable for this plan.',
      used: 'used',
      estimate: 'est.',
      exceeded: 'Over limit',
      cache: 'cache',
      rateUnit: '1M tokens',
      peak: 'peak',
      offPeak: 'off-peak',
      resetPos: 'Reset position',
      dragHint: 'Drag to move',
      schemeLabel: 'Widget theme',
      schemeAuto: 'Auto',
      schemeLight: 'Light',
      schemeDark: 'Dark',
      priceNote: 'API prices per 1M tokens; peak bills 2×',
      creditUnit: 'credits',
      requests: 'requests',
      tokensIn: 'in',
      tokensOut: 'out',
      creditNote: "Credits are one account-wide unit; the dollar value depends on the model: 70 credits are worth that model's monthly allowance (e.g. $100 for DeepSeek V4.1 Flash, $70 for GLM-5.2).",
      peakTip: 'Peak is Mon–Fri 01–04 & 06–10 UTC at 2× rates; all other hours are off-peak.',
    }

    function fallbackTranslate(key) {
      let dict = en
      try {
        const lang = (document.documentElement.lang || navigator.language || 'en').toLowerCase()
        if (lang.startsWith('zh')) dict = zh
      } catch {
        /* no document */
      }
      return dict[key] ?? en[key] ?? key
    }

    function readLocal(key) {
      try {
        const raw = window.localStorage.getItem(key)
        return raw === null ? null : JSON.parse(raw)
      } catch {
        return null
      }
    }

    function writeLocal(key, value) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value))
      } catch {
        /* private mode */
      }
    }

    function usd(value) {
      return typeof value === 'number' && Number.isFinite(value) ? `$${value.toFixed(2)}` : '—'
    }

    /** Per-1M-token prices carry sub-cent values such as $0.003. */
    function rate(value) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
      if (value >= 0.1) return `$${value.toFixed(2)}`
      return `$${String(Number(value.toFixed(4)))}`
    }

    /** Command Code bills peak rates 01–04 and 06–10 UTC on weekdays. */
    function isPeakNow() {
      const now = new Date()
      const day = now.getUTCDay()
      if (day === 0 || day === 6) return false
      const hour = now.getUTCHours() + now.getUTCMinutes() / 60
      return (hour >= 1 && hour < 4) || (hour >= 6 && hour < 10)
    }

    const pad2 = (value) => String(value).padStart(2, '0')

    /** Local 24-hour clock, independent of the browser locale's hour cycle. */
    function formatTime(timestamp) {
      const value = typeof timestamp === 'number' ? timestamp : Date.parse(timestamp)
      if (!Number.isFinite(value)) return ''
      const date = new Date(value)
      return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
    }

    function formatDate(timestamp) {
      const value = typeof timestamp === 'number' ? timestamp : Date.parse(timestamp)
      if (!Number.isFinite(value)) return ''
      const date = new Date(value)
      return `${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
    }

    /** Whole-day distance between two local dates, so DST shifts stay correct. */
    function dayOffset(timestamp) {
      const target = new Date(timestamp)
      const today = new Date()
      const startOf = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
      return Math.round((startOf(target) - startOf(today)) / 86400000)
    }

    /**
     * Reset countdown label: 24-hour clock, with a date whenever the reset is
     * not today. A next-day 5-hour reset therefore reads "tomorrow 03:20".
     */
    function formatReset(timestamp, tr) {
      const value = typeof timestamp === 'number' ? timestamp : Date.parse(timestamp)
      if (!Number.isFinite(value)) return ''
      const offset = dayOffset(value)
      const clock = formatTime(value)
      if (offset === 0) return `${tr('today')} ${clock}`
      if (offset === 1) return `${tr('tomorrow')} ${clock}`
      return `${formatDate(value)} ${clock}`
    }

    function fillWidth(percent) {
      const value = typeof percent === 'number' && Number.isFinite(percent) ? percent : 0
      return `${Math.min(100, Math.max(0, value))}%`
    }

    function Bar({ percent, thin }) {
      return h(
        'span',
        { className: thin ? 'ccm-bar ccm-bar-thin' : 'ccm-bar' },
        h('i', { className: 'ccm-bar-fill', style: { width: fillWidth(percent) } }),
      )
    }

    function Widget(props) {
      const tr = typeof props.t === 'function' ? props.t : fallbackTranslate
      const [report, setReport] = React.useState(null)
      const [loading, setLoading] = React.useState(true)
      const [refreshing, setRefreshing] = React.useState(false)
      const [error, setError] = React.useState(null)
      const [open, setOpen] = React.useState(false)
      const [showAll, setShowAll] = React.useState(false)
      React.useEffect(() => {
        if (open) setShowAll(false)
      }, [open])
      const [primaryId, setPrimaryId] = React.useState(() => readLocal(PRIMARY_KEY) || DEFAULT_PRIMARY)
      const hasData = React.useRef(false)
      const loadRef = React.useRef(null)
      const [pos, setPos] = React.useState(() => {
        const saved = readLocal(DRAG_KEY)
        return saved && Number.isFinite(saved.dx) && Number.isFinite(saved.dy) ? { dx: saved.dx, dy: saved.dy } : { dx: 0, dy: 0 }
      })
      const [scheme, setScheme] = React.useState(() => {
        const saved = readLocal(SCHEME_KEY)
        return SCHEMES.includes(saved) ? saved : 'auto'
      })
      const chooseScheme = (next) => {
        setScheme(next)
        writeLocal(SCHEME_KEY, next)
      }
      const rootRef = React.useRef(null)
      const posRef = React.useRef(pos)
      posRef.current = pos
      const dragRef = React.useRef(null)
      const movedRef = React.useRef(false)

      const clampIntoView = React.useCallback(() => {
        const root = rootRef.current
        if (!root) return
        const rect = root.getBoundingClientRect()
        const vw = window.innerWidth
        const vh = window.innerHeight
        const current = posRef.current
        let dx = current.dx
        let dy = current.dy
        if (rect.right > vw - 8) dx -= rect.right - (vw - 8)
        if (rect.left < 8) dx += 8 - rect.left
        if (rect.bottom > vh - 8) dy -= rect.bottom - (vh - 8)
        if (rect.top < 8) dy += 8 - rect.top
        if (dx !== current.dx || dy !== current.dy) {
          setPos({ dx, dy })
          writeLocal(DRAG_KEY, { dx, dy })
        }
      }, [])

      React.useEffect(() => {
        clampIntoView()
      }, [open, clampIntoView])

      React.useEffect(() => {
        const onResize = () => clampIntoView()
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
      }, [clampIntoView])

      const onPointerDown = (event) => {
        if (event.button !== 0 || !rootRef.current) return
        const rect = rootRef.current.getBoundingClientRect()
        dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: pos.dx, dy: pos.dy, rect }
        movedRef.current = false
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        } catch {
          /* synthetic events */
        }
      }

      const onPointerMove = (event) => {
        const drag = dragRef.current
        if (!drag || drag.id !== event.pointerId) return
        const deltaX = event.clientX - drag.x
        const deltaY = event.clientY - drag.y
        if (!movedRef.current && Math.abs(deltaX) + Math.abs(deltaY) > 4) movedRef.current = true
        if (!movedRef.current) return
        const vw = window.innerWidth
        const vh = window.innerHeight
        let dx = drag.dx + deltaX
        let dy = drag.dy + deltaY
        const minDx = drag.dx + (8 - drag.rect.left)
        const maxDx = drag.dx + (vw - 8 - drag.rect.right)
        const minDy = drag.dy + (8 - drag.rect.top)
        const maxDy = drag.dy + (vh - 8 - drag.rect.bottom)
        if (minDx <= maxDx) dx = Math.min(Math.max(dx, minDx), maxDx)
        if (minDy <= maxDy) dy = Math.min(Math.max(dy, minDy), maxDy)
        setPos({ dx, dy })
      }

      const onPointerUp = (event) => {
        if (!dragRef.current) return
        dragRef.current = null
        try {
          event.currentTarget.releasePointerCapture(event.pointerId)
        } catch {
          /* pointer already released */
        }
        if (movedRef.current) writeLocal(DRAG_KEY, posRef.current)
      }

      const resetPosition = () => {
        setPos({ dx: 0, dy: 0 })
        writeLocal(DRAG_KEY, { dx: 0, dy: 0 })
      }

      React.useEffect(() => {
        let cancelled = false
        const load = async (force) => {
          if (force) setRefreshing(true)
          else if (!hasData.current) setLoading(true)
          try {
            const response = await fetch(force ? `${REPORT}?refresh=1` : REPORT, {
              headers: { accept: 'application/json' },
              cache: 'no-store',
            })
            const body = await response.json().catch(() => null)
            if (!response.ok) throw new Error((body && body.error) || `HTTP ${response.status}`)
            if (!body || body.ok !== true) throw new Error(body && body.code === 'no-key' ? 'NO_KEY' : (body && body.error) || 'empty report')
            if (cancelled) return
            hasData.current = true
            setReport(body)
            setError(null)
          } catch (cause) {
            if (cancelled) return
            setError(cause && cause.message ? cause.message : String(cause))
          } finally {
            if (!cancelled) {
              setLoading(false)
              setRefreshing(false)
            }
          }
        }
        loadRef.current = load
        load(false)
        const timer = setInterval(() => {
          if (document.visibilityState !== 'hidden') load(false)
        }, 60000)
        const onVisible = () => {
          if (document.visibilityState === 'visible') load(false)
        }
        document.addEventListener('visibilitychange', onVisible)
        return () => {
          cancelled = true
          clearInterval(timer)
          document.removeEventListener('visibilitychange', onVisible)
        }
      }, [])

      React.useEffect(() => {
        if (!open) return undefined
        const onKey = (event) => {
          if (event.key === 'Escape') setOpen(false)
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [open])

      const models = report && Array.isArray(report.models) ? report.models : []
      const primary = models.find((model) => model.id === primaryId) || models[0] || null
      const planName = (report && report.plan && report.plan.name) || 'Command Code'
      const pool = report && report.pool ? report.pool : null
      const usage = report && report.usage ? report.usage : null
      const periodStart = report?.subscription?.currentPeriodStart ?? report?.usage?.periodStart ?? null
      const periodEnd = report?.subscription?.currentPeriodEnd ?? null
      const period =
        periodStart && periodEnd
          ? `${formatDate(periodStart)} – ${formatDate(periodEnd)}`
          : periodStart
            ? `${formatDate(periodStart)} –`
            : null
      const windows = report && report.windows ? report.windows : null
      const others = primary ? models.filter((model) => model.id !== primary.id) : models
      const visibleModels = showAll ? others : others.slice(0, DEFAULT_ROWS)
      // A refresh failure must not blank data that is already on screen.
      const blockingError = report ? null : error
      const peakNow = isPeakNow()
      const pricing = report && report.pricing ? report.pricing : null

      const priceOf = (model) => {
        const price = model && model.price
        if (!price) return null
        const active = price.peak && peakNow ? price.peak : price
        const other = price.peak ? (peakNow ? price : price.peak) : null
        return {
          text: `${rate(active.input)} / ${rate(active.output)} / ${tr('cache')} ${rate(active.cacheRead)}`,
          alt: other ? `${rate(other.input)} / ${rate(other.output)}` : null,
          altLabel: peakNow ? 'offPeak' : 'peak',
          peak: price.peak || null,
          rates: price,
        }
      }

      const tokens = (value) => {
        const n = Number(value)
        if (!Number.isFinite(n)) return '—'
        if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`
        if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`
        if (n >= 1e3) return `${Math.round(n / 1e3)}k`
        return String(n)
      }

      const priceTitle = (price) =>
        price && price.peak
          ? `${tr('offPeak')} ${rate(price.input)} / ${rate(price.output)} / ${rate(price.cacheRead)} · ${tr('peak')} ${rate(price.peak.input)} / ${rate(price.peak.output)} / ${rate(price.peak.cacheRead)}`
          : ''

      const phaseChip = (price) =>
        price && price.peak
          ? h(
              'span',
              {
                className: peakNow ? 'ccm-chip ccm-chip-phase ccm-chip-peak' : 'ccm-chip ccm-chip-phase',
                title: [priceTitle(price), tr('peakTip')].filter(Boolean).join(' · '),
              },
              tr(peakNow ? 'peak' : 'offPeak'),
            )
          : null

      const primaryPrice = priceOf(primary)

      const choosePrimary = (value) => {
        setPrimaryId(value)
        writeLocal(PRIMARY_KEY, value)
      }

      const segment = (label, window) =>
        !window
          ? null
          : h(
              'div',
              { className: 'ccm-window', key: label },
              h(
                'div',
                { className: 'ccm-window-line' },
                h('span', { className: 'ccm-window-label' }, label),
                h(
                  'span',
                  { className: 'ccm-window-value' },
                  `${window.remaining != null ? Math.round(window.remaining * 100) / 100 : '—'} / ${window.cap} ${tr('creditUnit')}`,
                ),
              ),
              h(Bar, { percent: Math.max(0, 100 - (window.percent || 0)), thin: true }),
              h(
                'div',
                { className: 'ccm-window-meta' },
                window.exceeded ? tr('exceeded') : window.resetAt ? `${tr('reset')} ${formatReset(window.resetAt, tr)}` : '',
              ),
            )

      const panel = h(
        'div',
        { className: 'ccm-panel', id: 'ccm-quota-panel', role: 'dialog', 'aria-modal': 'false', 'aria-label': tr('title') },
        h(
          'div',
          { className: 'ccm-head' },
          h(
            'div',
            { className: 'ccm-head-text' },
            h('div', { className: 'ccm-head-title' }, tr('title')),
            h(
              'div',
              { className: 'ccm-head-sub' },
              planName,
              report && report.version
                ? h(
                    'a',
                    {
                      className: 'ccm-ver',
                      href: 'https://github.com/GlNooBGl/dsh-commandcode-models-quota',
                      target: '_blank',
                      rel: 'noreferrer',
                      title: 'GitHub · dsh-commandcode-models-quota',
                    },
                    ` · v${report.version}`,
                  )
                : null,
            ),
          ),
          h(
            'div',
            { className: 'ccm-head-actions' },
            h(
              'button',
              { type: 'button', className: 'ccm-icon', title: tr('resetPos'), 'aria-label': tr('resetPos'), onClick: resetPosition },
              '⌖',
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'ccm-icon',
                title: tr('refresh'),
                'aria-label': tr('refresh'),
                disabled: refreshing,
                onClick: () => loadRef.current && loadRef.current(true),
              },
              '⟳',
            ),
            h(
              'button',
              { type: 'button', className: 'ccm-icon', title: tr('close'), 'aria-label': tr('close'), onClick: () => setOpen(false) },
              '✕',
            ),
          ),
        ),

        blockingError === 'NO_KEY'
          ? h(
              'div',
              { className: 'ccm-state' },
              h('div', { className: 'ccm-state-title' }, tr('noKey')),
              h(
                'button',
                { type: 'button', className: 'ccm-btn', onClick: () => loadRef.current && loadRef.current(true) },
                tr('retry'),
              ),
            )
          : blockingError
            ? h(
                'div',
                { className: 'ccm-state ccm-state-error' },
                h('div', { className: 'ccm-state-title' }, tr('error')),
                h('div', { className: 'ccm-state-body' }, blockingError),
                h(
                  'button',
                  { type: 'button', className: 'ccm-btn', onClick: () => loadRef.current && loadRef.current(true) },
                  tr('retry'),
                ),
              )
            : !report
              ? h(
                  'div',
                  { className: 'ccm-state' },
                  h('div', { className: 'ccm-skel ccm-skel-line' }),
                  h('div', { className: 'ccm-skel ccm-skel-line ccm-skel-short' }),
                  h('div', { className: 'ccm-state-body' }, tr('loading')),
                )
              : h(
                  React.Fragment,
                  null,
                  h(
                    'div',
                    { className: 'ccm-fixed' },
                    h(
                    'div',
                    { className: 'ccm-card ccm-card-primary' },
                    h(
                      'div',
                      { className: 'ccm-card-top' },
                      h('span', { className: 'ccm-card-title' }, tr('primary')),
                      h('span', { className: 'ccm-chip ccm-chip-est' }, tr('estimate')),
                      phaseChip(primaryPrice && primaryPrice.rates),
                      models.length
                        ? h(
                            'select',
                            {
                              className: 'ccm-select',
                              value: primary ? primary.id : '',
                              'aria-label': tr('primary'),
                              onChange: (event) => choosePrimary(event.target.value),
                            },
                            models.map((model) => h('option', { key: model.id, value: model.id }, model.label)),
                          )
                        : null,
                    ),
                    primary
                      ? h(
                          React.Fragment,
                          null,
                          h(
                            'div',
                            { className: 'ccm-big' },
                            h('b', null, `≈ ${usd(primary.remaining)}`),
                            h('span', { className: 'ccm-big-unit' }, `/ ${usd(primary.allowance)}`),
                          ),
                          h(Bar, { percent: primary.remainingPercent }),
                          h(
                            'div',
                            { className: 'ccm-sub' },
                            `${tr('left')} ${typeof primary.remainingPercent === 'number' ? primary.remainingPercent : '—'}% · ${tr('used')} ${usd(primary.used)}`,
                          ),
                          primaryPrice
                            ? h(
                                'div',
                                { className: 'ccm-price-line', title: priceTitle(primaryPrice.rates) },
                                h('span', { className: 'ccm-price-text' }, primaryPrice.text),
                                h('span', { className: 'ccm-price-unit' }, `/ ${tr('rateUnit')}`),
                                primaryPrice.alt
                                  ? h('span', { className: 'ccm-price-alt' }, `· ${tr(primaryPrice.altLabel)} ${primaryPrice.alt}`)
                                  : null,
                              )
                            : null,
                        )
                      : h('div', { className: 'ccm-empty' }, report.modelsNote === 'unavailable' ? tr('unavailable') : tr('error')),
                  ),

                  h(
                    'div',
                    { className: 'ccm-card' },
                    h(
                      'div',
                      { className: 'ccm-card-top' },
                      h('span', { className: 'ccm-card-title' }, tr('pool')),
                      period ? h('span', { className: 'ccm-period' }, period) : null,
                    ),
                    h(
                      'div',
                      { className: 'ccm-big' },
                      h('b', null, pool && pool.remaining !== null ? Number(pool.remaining).toFixed(2) : '—'),
                      h(
                        'span',
                        { className: 'ccm-big-unit' },
                        `/ ${pool && pool.total !== null ? pool.total : '—'} `,
                        h('span', { className: 'ccm-help', title: tr('creditNote') }, tr('creditUnit')),
                      ),
                    ),
                    h(Bar, { percent: pool ? pool.remainingPercent : 0 }),
                    h(
                      'div',
                      { className: 'ccm-sub' },
                      `${tr('used')} ${pool && pool.used !== null ? Number(pool.used).toFixed(2) : '—'}${pool && pool.percent !== null ? ` · ${pool.percent}%` : ''}`,
                    ),
                    usage
                      ? h(
                          'div',
                          { className: 'ccm-stats' },
                          h(
                            'span',
                            { className: 'ccm-stat' },
                            h('b', null, usage.requests !== null ? String(usage.requests) : '—'),
                            ` ${tr('requests')}`,
                          ),
                          usage.tokensIn !== null
                            ? h('span', { className: 'ccm-stat' }, `${tokens(usage.tokensIn)} ${tr('tokensIn')}`)
                            : null,
                          usage.tokensOut !== null
                            ? h('span', { className: 'ccm-stat' }, `${tokens(usage.tokensOut)} ${tr('tokensOut')}`)
                            : null,
                        )
                      : null,
                  ),

                  windows && (windows.fiveHour || windows.weekly)
                    ? h(
                        'div',
                        { className: 'ccm-card' },
                        h('div', { className: 'ccm-card-top' }, h('span', { className: 'ccm-card-title' }, tr('windows'))),
                        segment(tr('fiveHour'), windows.fiveHour),
                        segment(tr('weekly'), windows.weekly),
                      )
                    : null,
                  ),

                  others.length
                    ? h(
                        'div',
                        { className: 'ccm-card ccm-card-models' },
                        h(
                          'div',
                          { className: 'ccm-card-top' },
                          h('span', { className: 'ccm-card-title' }, tr('models')),
                          h('span', { className: 'ccm-count' }, String(others.length)),
                        ),
                        h(
                          'div',
                          { className: 'ccm-models-rows' },
                        visibleModels.map((model) => {
                          const price = priceOf(model)
                          return h(
                            'div',
                            { className: 'ccm-model', key: model.id },
                            h(
                              'div',
                              { className: 'ccm-model-line' },
                              h('span', { className: 'ccm-model-name' }, model.label),
                              h('span', { className: 'ccm-model-value' }, usd(model.remaining)),
                            ),
                            h(Bar, { percent: model.remainingPercent, thin: true }),
                            price
                              ? h(
                                  'div',
                                  { className: 'ccm-model-price', title: priceTitle(price.rates) },
                                  h('span', { className: 'ccm-model-price-text' }, price.text),
                                  h('span', { className: 'ccm-model-price-unit' }, `/ ${tr('rateUnit')}`),
                                  phaseChip(price.rates),
                                )
                              : null,
                          )
                        }),
                        ),
                        others.length > DEFAULT_ROWS
                          ? h(
                              'button',
                              {
                                type: 'button',
                                className: 'ccm-more',
                                onClick: () => setShowAll(!showAll),
                              },
                              showAll ? tr('showLess') : `${tr('showAll')} (${others.length})`,
                            )
                          : null,
                      )
                    : null,

                  h(
                    'div',
                    { className: 'ccm-foot' },
                    h('span', null, report.fetchedAt ? `${tr('updated')} ${formatTime(report.fetchedAt)}` : ''),
                    h('span', { className: 'ccm-foot-note' }, tr('note')),

                    error
                      ? h('span', { className: 'ccm-foot-error' }, `${tr('error')} · ${error === 'NO_KEY' ? tr('noKey') : error}`)
                      : null,
                  ),
                  h(
                    'div',
                    { className: 'ccm-foot-tools' },
                    h('span', { className: 'ccm-scheme-label' }, tr('schemeLabel')),
                    h(
                      'div',
                      { className: 'ccm-seg', role: 'group', 'aria-label': tr('schemeLabel') },
                      SCHEMES.map(value =>
                        h(
                          'button',
                          {
                            key: value,
                            type: 'button',
                            className: 'ccm-seg-btn',
                            'data-active': scheme === value ? '1' : '0',
                            'aria-pressed': scheme === value,
                            onClick: () => chooseScheme(value),
                          },
                          tr(value === 'auto' ? 'schemeAuto' : value === 'light' ? 'schemeLight' : 'schemeDark'),
                        ),
                      ),
                    ),
                  ),
                ),
      )

      const fab = h(
        'button',
        {
          type: 'button',
          className: 'ccm-fab',
          'aria-expanded': open,
          'aria-controls': 'ccm-quota-panel',
          'aria-label': `${tr(open ? 'collapse' : 'expand')} · ${planName}${primary ? ` ${primary.label} ${usd(primary.remaining)} / ${usd(primary.allowance)}` : ''}`,
          title: tr('dragHint'),
          onPointerDown,
          onPointerMove,
          onPointerUp,
          onPointerCancel: onPointerUp,
          onClick: () => {
            if (movedRef.current) {
              movedRef.current = false
              return
            }
            setOpen(!open)
          },
        },
        h(
          'span',
          { className: 'ccm-fab-top' },
          h('span', { className: 'ccm-badge' }, planName),
          h('span', { className: 'ccm-fab-name' }, primary ? primary.label : 'Command Code'),
        ),
        h(
          'span',
          { className: 'ccm-fab-main' },
          h('b', { className: 'ccm-fab-value' }, primary ? `≈ ${usd(primary.remaining)}` : loading ? '…' : '—'),
          h('span', { className: 'ccm-fab-unit' }, tr('left')),
          primary ? h('span', { className: 'ccm-fab-total' }, `/ ${usd(primary.allowance)}`) : null,
          h('span', { className: 'ccm-fab-chevron' }, open ? '▾' : '▸'),
        ),
        h(Bar, { percent: primary ? primary.remainingPercent : 0, thin: true }),
      )

      return h(
        'div',
        {
          className: 'ccm-root',
          'data-ccm-open': open ? '1' : '0',
          'data-ccm-scheme': scheme,
          ref: rootRef,
          style: { transform: `translate(${pos.dx}px, ${pos.dy}px)` },
        },
        open ? h('div', { className: 'ccm-backdrop', 'aria-hidden': 'true', onClick: () => setOpen(false) }) : null,
        open ? panel : null,
        fab,
      )
    }

    const CSS = `
      .ccm-root{position:fixed;right:16px;bottom:200px;z-index:40;display:flex;flex-direction:column;align-items:flex-end;font-family:inherit;font-size:13px;line-height:1.4;color:var(--dsw-alias-label-primary)}
      .ccm-backdrop{position:fixed;inset:0;z-index:0;background:transparent}
      .ccm-panel{position:relative;z-index:1;display:flex;flex-direction:column;width:368px;max-width:calc(100vw - 32px);max-height:calc(100vh - 276px);overflow:hidden;margin-bottom:8px;padding:12px;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-base);box-shadow:0 12px 32px color-mix(in srgb, var(--dsw-alias-label-primary) 16%, transparent)}
      .ccm-fixed{flex:0 0 auto;display:flex;flex-direction:column}
      .ccm-card-models{flex:0 1 auto;display:flex;flex-direction:column;min-height:0;margin:8px 0 0}
      .ccm-models-rows{flex:1 1 auto;min-height:0;max-height:196px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;padding-right:2px}
      .ccm-card-models .ccm-more{margin-top:6px}
      .ccm-head{flex:0 0 auto;display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:2px 2px 10px}
      .ccm-head-title{font-size:14px;font-weight:700}
      .ccm-head-sub{font-size:11px;color:var(--dsw-alias-label-secondary);margin-top:2px}
      .ccm-ver{color:inherit;text-decoration:none;font-variant-numeric:tabular-nums;opacity:.9;border-bottom:1px dotted var(--dsw-alias-label-tertiary);cursor:pointer}
      .ccm-ver:hover{opacity:1;border-bottom-color:var(--dsw-alias-label-secondary);color:var(--dsw-alias-label-primary)}
      .ccm-head-actions{display:flex;gap:2px}
      .ccm-icon{width:26px;height:26px;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;display:grid;place-items:center;font:inherit;font-size:13px;line-height:1;padding:0}
      .ccm-icon:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
      .ccm-icon:disabled{opacity:.45;cursor:default}
      .ccm-card{border:1px solid var(--dsw-alias-border-l2);border-radius:11px;padding:10px 11px;background:var(--dsw-alias-bg-layer-1);margin-bottom:8px}
      .ccm-card-primary{background:var(--dsw-alias-bg-layer-2)}
      .ccm-card:last-of-type{margin-bottom:0}
      .ccm-card-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px}
      .ccm-card-title{font-size:10.5px;font-weight:700;letter-spacing:.7px;text-transform:uppercase;color:var(--dsw-alias-label-secondary)}
      .ccm-chip{font-size:10px;font-weight:700;letter-spacing:.4px;padding:1px 7px;border-radius:999px;color:var(--dsw-alias-brand-primary);border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, transparent);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent)}
      .ccm-chip-est{margin-left:auto;color:var(--dsw-alias-label-secondary);border-color:var(--dsw-alias-border-l2);background:transparent;font-weight:600}
      .ccm-chip-phase{color:var(--dsw-alias-label-secondary);border-color:var(--dsw-alias-border-l2);background:transparent;font-weight:600}
      .ccm-chip-peak{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 40%, transparent);background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent)}
      .ccm-count{font-size:10.5px;color:var(--dsw-alias-label-secondary)}
      .ccm-big{display:flex;align-items:baseline;gap:6px;margin:2px 0 6px}
      .ccm-big b{font-size:22px;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:-.3px}
      .ccm-big-unit{font-size:11.5px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
      .ccm-sub{font-size:11px;color:var(--dsw-alias-label-secondary);margin-top:5px;font-variant-numeric:tabular-nums}
      .ccm-help{border-bottom:1px dotted var(--dsw-alias-label-tertiary);cursor:help}
      .ccm-period{font-size:10px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;white-space:nowrap}
      .ccm-stats{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:6px;padding-top:6px;border-top:1px solid var(--dsw-alias-border-l1);font-size:10.5px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
      .ccm-stat b{font-weight:600;color:var(--dsw-alias-label-primary)}
      .ccm-price-line{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 4px;margin-top:4px;font-size:10.5px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
      .ccm-price-text{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .ccm-price-unit{flex:none;opacity:.75}
      .ccm-price-alt{flex:none;opacity:.85}
      .ccm-primary-name{font-size:12.5px;font-weight:600;margin-top:2px}
      .ccm-bar{display:block;height:5px;border-radius:999px;background:var(--dsw-alias-bg-skeleton);overflow:hidden}
      .ccm-bar-thin{height:3px}
      .ccm-bar-fill{display:block;height:100%;border-radius:999px;background:var(--dsw-alias-brand-primary);transition:width .25s ease}
      .ccm-select{max-width:190px;font:inherit;font-size:11.5px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l2);border-radius:7px;padding:3px 6px;cursor:pointer}
      .ccm-select:focus{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-1px}
      .ccm-window{padding:6px 0 4px;border-top:1px solid var(--dsw-alias-border-l1)}
      .ccm-window:first-of-type{border-top:0;padding-top:2px}
      .ccm-window-line{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:3px}
      .ccm-window-label{font-size:11.5px;color:var(--dsw-alias-label-secondary)}
      .ccm-window-value{font-size:11.5px;font-variant-numeric:tabular-nums}
      .ccm-window-meta{font-size:10px;color:var(--dsw-alias-label-secondary);margin-top:3px;min-height:12px}
      .ccm-model{padding:6px 0 5px;border-top:1px solid var(--dsw-alias-border-l1)}
      .ccm-model:first-of-type{border-top:0;padding-top:2px}
      .ccm-model-line{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:3px}
      .ccm-model-name{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .ccm-model-value{font-size:12px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
      .ccm-model-price{display:flex;align-items:center;gap:4px;margin-top:3px;font-size:10px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;min-width:0}
      .ccm-model-price-text{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .ccm-model-price-unit{flex:none;opacity:.75}
      .ccm-model-price .ccm-chip{flex:none;font-size:9px;padding:0 5px}
      .ccm-more{margin-top:7px;width:100%;padding:4px 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;cursor:pointer}
      .ccm-more:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
      .ccm-foot-tools{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 2px 0;border-top:1px solid var(--dsw-alias-border-l1);margin-top:2px}
      .ccm-scheme-label{font-size:10px;color:var(--dsw-alias-label-secondary)}
      .ccm-seg{display:inline-flex;padding:2px;gap:2px;border-radius:8px;background:var(--dsw-alias-bg-skeleton);border:1px solid var(--dsw-alias-border-l1)}
      .ccm-seg-btn{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:10px;line-height:1;padding:4px 8px;border-radius:6px;cursor:pointer}
      .ccm-seg-btn:hover{color:var(--dsw-alias-label-primary)}
      .ccm-seg-btn[data-active='1']{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);box-shadow:0 0 0 1px var(--dsw-alias-border-l2)}
      .ccm-seg-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
      .ccm-root[data-ccm-scheme='light']{--dsw-alias-bg-base:rgb(255,255,255);--dsw-alias-bg-layer-1:rgb(255,255,255);--dsw-alias-bg-layer-2:rgb(255,255,255);--dsw-alias-bg-skeleton:rgba(0,0,0,0.04);--dsw-alias-border-l1:rgba(0,0,0,0.04);--dsw-alias-border-l2:rgba(0,0,0,0.1);--dsw-alias-label-primary:rgb(15,17,21);--dsw-alias-label-secondary:rgb(97,102,107);--dsw-alias-label-tertiary:rgb(129,133,140);--dsw-alias-brand-primary:rgb(15,17,21);--dsw-alias-state-warn-primary:rgb(245,158,11);--dsw-alias-state-error-primary:rgb(236,19,19)}
      .ccm-root[data-ccm-scheme='dark']{--dsw-alias-bg-base:rgb(21,21,23);--dsw-alias-bg-layer-1:rgb(35,35,36);--dsw-alias-bg-layer-2:rgb(44,44,46);--dsw-alias-bg-skeleton:rgba(255,255,255,0.08);--dsw-alias-border-l1:rgba(255,255,255,0.06);--dsw-alias-border-l2:rgba(255,255,255,0.12);--dsw-alias-label-primary:rgb(249,250,251);--dsw-alias-label-secondary:rgb(207,211,214);--dsw-alias-label-tertiary:rgb(173,178,184);--dsw-alias-brand-primary:rgb(249,250,251);--dsw-alias-state-warn-primary:rgb(245,158,11);--dsw-alias-state-error-primary:rgb(242,90,90)}
      .ccm-foot{flex:0 0 auto;display:flex;margin-top:8px;align-items:flex-start;justify-content:space-between;gap:10px;font-size:10px;color:var(--dsw-alias-label-secondary);padding:2px 2px 0}
      .ccm-foot-note{max-width:210px;text-align:right;line-height:1.45}
      .ccm-foot-error{max-width:240px;text-align:right;line-height:1.45;color:var(--dsw-alias-state-error-primary);word-break:break-word}
      .ccm-state{padding:18px 14px;border:1px solid var(--dsw-alias-border-l1);border-radius:11px;background:var(--dsw-alias-bg-layer-1);text-align:center}
      .ccm-state-title{font-size:12.5px;font-weight:600;line-height:1.5}
      .ccm-state-body{margin-top:6px;font-size:11.5px;color:var(--dsw-alias-label-secondary);word-break:break-word;line-height:1.5}
      .ccm-state-error .ccm-state-title{color:var(--dsw-alias-state-error-primary)}
      .ccm-empty{font-size:11.5px;color:var(--dsw-alias-label-secondary);padding:6px 0}
      .ccm-btn{margin-top:10px;padding:5px 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer}
      .ccm-btn:hover{background:var(--dsw-alias-bg-layer-2)}
      .ccm-skel{height:10px;border-radius:6px;margin:8px 0;background:linear-gradient(90deg, var(--dsw-alias-bg-layer-2), var(--dsw-alias-bg-layer-1), var(--dsw-alias-bg-layer-2));background-size:200% 100%;animation:ccm-shimmer 1.4s ease infinite}
      .ccm-skel-short{width:60%}
      @keyframes ccm-shimmer{0%{background-position:0 0}100%{background-position:-200% 0}}
      .ccm-fab{position:relative;z-index:1;width:228px;touch-action:none;cursor:grab;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);border-radius:13px;padding:8px 11px 9px;background:var(--dsw-alias-bg-layer-1);box-shadow:0 8px 24px color-mix(in srgb, var(--dsw-alias-label-primary) 14%, transparent);cursor:pointer;text-align:left;color:var(--dsw-alias-label-primary);font:inherit;transition:background .15s ease, transform .15s ease}
      .ccm-fab:hover{background:var(--dsw-alias-bg-layer-2)}
      .ccm-fab:active{transform:translateY(1px);cursor:grabbing}
      .ccm-fab:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
      .ccm-fab-top{display:flex;align-items:center;gap:6px;min-width:0}
      .ccm-badge{flex:none;font-size:9px;font-weight:700;letter-spacing:.6px;padding:1px 5px;border-radius:4px;color:var(--dsw-alias-brand-primary);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent)}
      .ccm-fab-name{font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .ccm-fab-main{display:flex;align-items:baseline;gap:5px;margin:3px 0 5px}
      .ccm-fab-value{font-size:19px;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:-.2px}
      .ccm-fab-unit{font-size:10.5px;color:var(--dsw-alias-label-secondary)}
      .ccm-fab-total{font-size:10px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;opacity:.85}
      .ccm-fab-chevron{margin-left:auto;font-size:10px;color:var(--dsw-alias-label-secondary)}
      @media (prefers-reduced-motion: reduce){.ccm-bar-fill{transition:none}.ccm-skel{animation:none}}
      @media (max-height: 860px){
        .ccm-panel{max-height:calc(100vh - 250px);padding:10px}
        .ccm-card{padding:8px 10px;margin-bottom:6px}
        .ccm-card-models{margin-top:6px}
        .ccm-big{margin:0 0 4px}
        .ccm-big b{font-size:19px}
        .ccm-models-rows{max-height:150px}
        .ccm-foot{margin-top:6px}
        .ccm-foot-tools{padding-top:4px}
      }
      /* Short viewports: the fixed sections no longer fit, so the whole panel
         becomes one scroll area. The title bar stays visible while scrolling. */
      @media (max-height: 780px){
        .ccm-panel{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;max-height:calc(100vh - 276px)}
        .ccm-head{position:sticky;top:0;z-index:3;background:var(--dsw-alias-bg-base);padding-bottom:8px}
        .ccm-fixed,.ccm-card-models,.ccm-foot,.ccm-foot-tools{flex:none}
        .ccm-models-rows{max-height:none;overflow:visible}
        .ccm-foot{margin-top:6px}
      }
      @media (max-height: 620px){
        .ccm-panel{padding:8px;max-height:calc(100vh - 250px)}
        .ccm-card{padding:7px 9px;margin-bottom:5px}
        .ccm-big b{font-size:17px}
      }
      @media (max-width: 640px){.ccm-root{right:10px;bottom:220px}.ccm-panel{width:calc(100vw - 20px);max-height:calc(100vh - 310px)}.ccm-fab{width:196px}}
    `

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        let translate = fallbackTranslate
        let localeBound = false

        try {
          if (ctx.locale && typeof ctx.locale.register === 'function') {
            ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'commandcode-models: dictionaries')
            if (typeof ctx.locale.bind === 'function') {
              translate = ctx.locale.bind(NS)
              localeBound = true
            }
          }
        } catch (cause) {
          console.error('[commandcode-models-quota] locale registration failed', cause)
        }

        try {
          ctx.effect(() => {
            if (document.getElementById(STYLE_ID)) return undefined
            const style = document.createElement('style')
            style.id = STYLE_ID
            style.textContent = CSS
            document.head.appendChild(style)
            return () => style.remove()
          }, 'commandcode-models: styles')
        } catch (cause) {
          console.error('[commandcode-models-quota] style registration failed', cause)
        }

        try {
          ctx.slots.inject('shell.overlay', () =>
            ctx.slots.register(
              {
                name: 'shell.overlay',
                id: 'commandcode-models-quota-float',
                order: 31,
                ...(localeBound ? { locale: NS } : {}),
                inject: () => ({ t: translate }),
              },
              Widget,
            ),
          )
        } catch (cause) {
          console.error('[commandcode-models-quota] slot registration failed', cause)
        }
      },
    }
  },
})
