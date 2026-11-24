/* 小华宝 WaldPal · 华氏巨球蛋白血症（Waldenström Macroglobulinemia / LPL · NCCN #31 / 罕见病 #85）交互工作台
 * 一图秀采用全期独立归一化平滑曲线、顶部独立治疗泳道与 194px 3D 翻转指标卡；
 * 分类/主观自评（神经与高黏滞症状自评 WM_NEURO_VISCOSITY）在一图秀仅画离散节点不连线；
 * 私密记录（is_private=1）通过 filterPublicRecords 在看板摘要、导出、AI 上下文三出口代码级隔离。
 */
;(function (global) {
  'use strict'

  var APP_INFO = { version: '__VERSION_DISPLAY__', build: '__BUILD_DATE__' }

  var PAGES = [
    ['dashboard', '看板', ['overview', 'alerts']],
    ['metrics', '核心指标', ['cards', 'table', 'manage']],
    ['timeline', '病情一图秀', ['chart', 'tracks']],
    ['treatment', '基因分型与治疗', ['pathology', 'igm_response', 'regimen_plan']],
    ['care', '专科随访与专护', ['hyperviscosity', 'neuropathy_cryo', 'btki_safety', 'infection_cytopenia']],
    ['trials', '临床研究', ['match', 'search', 'saved']],
    ['records', '资料与报告', ['docs', 'mineru', 'candidates']],
    ['visits', '复诊与私密', ['prep', 'feelings', 'hospitals']],
    ['settings', '本机设置', ['workspace', 'mineru', 'snapshot']]
  ]

  var SUB_LABELS = {
    overview: '总览与状态卡',
    alerts: '近期变动与高黏滞预警',
    cards: '4 组 8 项翻转卡',
    table: '完整化验明细表',
    manage: '录入与指标管理',
    chart: '多指标一图秀',
    tracks: '神经与高黏滞自评轨',
    pathology: '骨髓与 MYD88/CXCR4 分型',
    igm_response: 'IgM/M 蛋白与骨髓评估',
    regimen_plan: '观察等待 / BTKi / 血浆置换历程',
    hyperviscosity: '高黏滞与眼底出血预警',
    neuropathy_cryo: '周围神经（抗-MAG）与冷球蛋白',
    btki_safety: 'BTKi 房颤心律、血压与瘀斑随访',
    infection_cytopenia: '贫血血象与感染免疫预防',
    match: '三要素与粗筛匹配',
    search: '全库快照检索',
    saved: '已收藏试验',
    docs: '资料库与报告原文',
    mineru: 'MinerU 文档解析',
    candidates: '待核对候选队列',
    prep: '复诊问题与导出',
    feelings: '私密记录区',
    hospitals: '就诊医院与团队',
    workspace: '本机安全资料目录',
    snapshot: '临床试验快照状态'
  }

  /* 全量叶子路由清单（供 scripts/check-probe-coverage.mjs 校验） */
  var ROUTES = [
    'dashboard/overview',
    'dashboard/alerts',
    'metrics/cards',
    'metrics/table',
    'metrics/manage',
    'timeline/chart',
    'timeline/tracks',
    'treatment/pathology',
    'treatment/igm_response',
    'treatment/regimen_plan',
    'care/hyperviscosity',
    'care/neuropathy_cryo',
    'care/btki_safety',
    'care/infection_cytopenia',
    'trials/match',
    'trials/search',
    'trials/saved',
    'records/docs',
    'records/mineru',
    'records/candidates',
    'visits/prep',
    'visits/feelings',
    'visits/hospitals',
    'settings/workspace',
    'settings/mineru',
    'settings/snapshot'
  ]

  var $ = function (s, root) { return (root || document).querySelector(s) }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    })
  }

  function fmtNum(v, dec) {
    if (v == null || !isFinite(Number(v))) return '—'
    var n = Number(v)
    return dec === 0 ? String(Math.round(n)) : n.toFixed(dec == null ? 1 : dec)
  }

  function dayDiff(fromIso, toIso) {
    if (!fromIso || !toIso) return null
    var a = Date.parse(fromIso + 'T00:00:00')
    var b = Date.parse(toIso + 'T00:00:00')
    if (!isFinite(a) || !isFinite(b)) return null
    return Math.round((b - a) / 86400000)
  }

  /* 三出口私密隔离唯一过滤函数（看板摘要 / 复诊导出 / AI 上下文共用） */
  function filterPublicRecords(rows) {
    return (rows || []).filter(function (row) {
      return !row.private && !row.is_private
    })
  }

  function countPrivateRecords(prof) {
    if (!prof) return 0
    var buckets = [
      prof.feelings, prof.labs, prof.hyperviscosityLogs, prof.neuropathyCryoLogs,
      prof.btkiSafetyLogs, prof.infectionCytopeniaLogs, prof.visitPrep, prof.reports, prof.docs
    ]
    var n = 0
    buckets.forEach(function (list) {
      (list || []).forEach(function (item) {
        if (item && (item.private || item.is_private)) n++
      })
    })
    return n
  }

  var HOME_EXACT_RE = /^(\/Users\/[^/]+|\/home\/[^/]+|\/root|[A-Za-z]:\\Users\\[^\\]+)$/i
  var FORBIDDEN_DIR_RE = /((Desktop|桌面)$|(Downloads?|下载(夹)?)$|^(\/tmp|\/private\/tmp|\/var\/folders\/|\/private\/var\/folders\/))/i
  function isForbiddenDir(dir) {
    var clean = String(dir || '').trim()
    if (!clean) return true
    return HOME_EXACT_RE.test(clean) || FORBIDDEN_DIR_RE.test(clean)
  }

  var state = {
    profileId: '',
    page: 'dashboard',
    sub: {},
    theme: 'healing-paper',
    largeFont: false,
    range: 'all',
    zoom: 100,
    sel: ['IGM', 'HB', 'VISCOSITY', 'WM_NEURO_VISCOSITY'],
    showEpisodes: true,
    flipped: {},
    pinnedPoint: null,
    trialKw: '',
    trialType: 'all',
    trialRegion: 'all',
    trialSubtype: 'all',
    trialRecords: null,
    trialSnapshotTotal: null,
    dataRoot: '',
    mineruConfigured: false,
    mineruMasked: '',
    mineruJobs: [],
    mineruCandidates: [
      { id: 'cand-1', target: 'lab', metricKey: 'IGM', date: '2026-11-22', value: 13.8, unit: 'g/L', source: '免疫球蛋白定量报告.pdf', note: '待人工核对后写入本机库' },
      { id: 'cand-2', target: 'lab', metricKey: 'VISCOSITY', date: '2026-11-22', value: 1.8, unit: 'cP', source: '血浆黏滞度检验单.pdf', note: '待核对同院同法' }
    ]
  }

  function data() { return global.DEMO_DATA || { TODAY: '2026-11-24', METRIC_GROUPS: [], METRIC_DEFS: [], TRIAL_SAMPLES: [], profiles: [] } }
  function profiles() { return data().profiles || [] }
  function curProfile() {
    var list = profiles()
    return list.find(function (p) { return p.id === state.profileId }) || list[0] || null
  }
  function metricDefs() { return data().METRIC_DEFS || [] }
  function metricByKey(k) { return metricDefs().find(function (m) { return m.key === k }) || null }
  function curSub(pageId) {
    var p = PAGES.find(function (x) { return x[0] === pageId }) || PAGES[0]
    var subs = p[2]
    var s = state.sub[p[0]]
    return subs.indexOf(s) >= 0 ? s : subs[0]
  }

  function apiUrl(path) {
    var base = global.WALDENSTROM_API_BASE || ''
    return base + path
  }

  function toast(msg) {
    var el = $('#toast')
    if (!el) return
    el.textContent = msg
    el.classList.add('show')
    clearTimeout(toast._t)
    toast._t = setTimeout(function () { el.classList.remove('show') }, 2600)
  }

  function sendDraftToAgent(text) {
    var payload = { type: 'waldenstrom:agent-draft', text: String(text || '').trim() }
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(payload, '*')
      }
    } catch (_) {}
    var inp = $('#agent-input')
    if (inp) {
      inp.value = payload.text
      var pane = $('#agent-pane')
      if (pane && pane.classList.contains('collapsed')) pane.classList.remove('collapsed')
      inp.focus()
    }
    toast('已填入 AI 对话草稿框（只填不自动发送，已剔除私密记录）')
  }

  function labsFor(prof, key, rangeKey) {
    var list = filterPublicRecords(prof && prof.labs).filter(function (l) {
      return l.metricKey === key && l.date
    }).sort(function (a, b) {
      return String(a.date).localeCompare(String(b.date))
    })
    if (!rangeKey || rangeKey === 'all' || !list.length) return list
    var end = Date.parse((data().TODAY || '2026-11-24') + 'T00:00:00')
    var days = rangeKey === '3m' ? 92 : rangeKey === '6m' ? 185 : 366
    return list.filter(function (l) {
      var t = Date.parse(l.date + 'T00:00:00')
      return isFinite(t) && (end - t) / 86400000 <= days
    })
  }

  function smoothPath(pts) {
    if (!pts || !pts.length) return ''
    if (pts.length === 1) return ''
    if (pts.length === 2) return 'M ' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1) + ' L ' + pts[1].x.toFixed(1) + ' ' + pts[1].y.toFixed(1)
    var d = 'M ' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1)
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i]
      var p1 = pts[i]
      var p2 = pts[i + 1]
      var p3 = pts[i + 2] || p2
      var cp1x = p1.x + (p2.x - p0.x) / 6
      var cp1y = p1.y + (p2.y - p0.y) / 6
      var cp2x = p2.x - (p3.x - p1.x) / 6
      var cp2y = p2.y - (p3.y - p1.y) / 6
      d += ' C ' + cp1x.toFixed(1) + ' ' + cp1y.toFixed(1) + ', ' + cp2x.toFixed(1) + ' ' + cp2y.toFixed(1) + ', ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1)
    }
    return d
  }

  function renderProfileSelect() {
    var sel = $('#profile-select')
    var meta = $('#profile-meta')
    if (!sel) return
    var list = profiles()
    var p = curProfile()
    if (!state.profileId && p) state.profileId = p.id
    sel.innerHTML = list.map(function (item) {
      var mark = item.isDemo ? '' : '（真实）'
      return '<option value="' + esc(item.id) + '"' + (item.id === state.profileId ? ' selected' : '') + '>' + esc(item.name) + mark + '</option>'
    }).join('')
    if (meta && p) {
      meta.textContent = (p.tag || '个人随访档案') + (p.ageYears ? ' · ' + p.ageYears + '岁' : '')
    }
  }

  function renderNav() {
    var nav = $('#nav')
    if (!nav) return
    nav.innerHTML = PAGES.map(function (p, idx) {
      var active = p[0] === state.page
      return '<button type="button" class="nav-item' + (active ? ' active' : '') + '" data-page="' + esc(p[0]) + '" aria-current="' + (active ? 'page' : 'false') + '">' +
        '<span class="nav-num">' + (idx + 1) + '</span>' +
        '<span>' + esc(p[1]) + '</span>' +
      '</button>'
    }).join('')
  }

  function renderTopAndSubtabs() {
    var p = PAGES.find(function (x) { return x[0] === state.page }) || PAGES[0]
    var sub = curSub(p[0])
    var t = $('#page-title')
    var s = $('#page-sub')
    if (t) t.textContent = p[1]
    if (s) s.textContent = SUB_LABELS[sub] || sub
    var bar = $('#subtabs')
    if (bar) {
      bar.innerHTML = p[2].map(function (sid) {
        var active = sid === sub
        return '<button type="button" role="tab" aria-selected="' + active + '" class="subtab' + (active ? ' active' : '') + '" data-sub="' + esc(sid) + '">' + esc(SUB_LABELS[sid] || sid) + '</button>'
      }).join('')
    }
  }

  function metricCardHtml(prof, def) {
    var rows = labsFor(prof, def.key, 'all')
    var latest = rows[rows.length - 1]
    var prev = rows.length > 1 ? rows[rows.length - 2] : null
    var flipped = Boolean(state.flipped[def.key])
    var valText = latest ? fmtNum(latest.value, def.decimals) : '—'
    var deltaText = '仅 1 条记录'
    if (latest && prev && isFinite(latest.value) && isFinite(prev.value)) {
      var diff = latest.value - prev.value
      if (def.changeMode === 'pct' && prev.value !== 0) {
        var pct = (diff / Math.abs(prev.value)) * 100
        deltaText = (diff >= 0 ? '+' : '') + pct.toFixed(1) + '% 较前次'
      } else {
        deltaText = (diff >= 0 ? '+' : '') + fmtNum(diff, def.decimals) + ' ' + def.unit + ' 较前次'
      }
    } else if (!latest) {
      deltaText = '暂无记录'
    }

    var badge = ''
    if (latest && def.key === 'VISCOSITY') {
      badge = latest.value <= 2.5 ? '<span class="tag ok">黏滞度平稳</span>' : (latest.value >= 4.0 ? '<span class="tag warn">高黏滞警戒</span>' : '<span class="tag warn">偏高关注</span>')
    } else if (latest && def.key === 'HB') {
      badge = latest.value >= 110 ? '<span class="tag ok">Hb 稳定</span>' : '<span class="tag warn">Hb 偏低关注</span>'
    } else if (latest && def.key === 'IGM') {
      badge = latest.value >= 40 ? '<span class="tag warn">IgM ≥40 关注黏滞</span>' : '<span class="tag ok">持续追踪中</span>'
    } else if (def.chartMode === 'discrete_node') {
      badge = '<span class="tag">离散自评节点</span>'
    }

    var spark = ''
    if (rows.length >= 2 && def.chartMode !== 'discrete_node') {
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = Math.min.apply(null, vals)
      var maxV = Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r, i) {
        var x = 8 + (i / (rows.length - 1)) * 164
        var y = 34 - ((Number(r.value) - minV) / span) * 26
        return { x: x, y: y }
      })
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true"><path d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.2" pathLength="1"/></svg>'
    } else if (rows.length >= 1) {
      var dots = rows.map(function (r, i) {
        var x = rows.length === 1 ? 90 : 12 + (i / (rows.length - 1)) * 156
        return '<circle cx="' + x.toFixed(1) + '" cy="20" r="4" fill="' + esc(def.color) + '"/>'
      }).join('')
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true">' + dots + '</svg>'
    }

    var historyHtml = rows.slice(-4).reverse().map(function (r) {
      return '<li><span>' + esc(r.date) + '</span><b>' + fmtNum(r.value, def.decimals) + ' ' + esc(def.unit) + '</b></li>'
    }).join('') || '<li class="muted">暂无历史测量</li>'

    return '<div class="flip-card' + (flipped ? ' flipped' : '') + '" data-flip="' + esc(def.key) + '">' +
      '<div class="flip-inner">' +
        '<div class="flip-face flip-front">' +
          '<div class="fc-head"><span class="fc-title">' + esc(def.shortTitle) + '</span>' + badge + '</div>' +
          '<div class="fc-val"><strong style="color:' + esc(def.color) + '">' + esc(valText) + '</strong><span>' + esc(def.unit) + '</span></div>' +
          spark +
          '<div class="fc-foot"><span>' + esc(deltaText) + '</span><span class="fc-hint">点击翻转看明细 ↻</span></div>' +
        '</div>' +
        '<div class="flip-face flip-back">' +
          '<div class="fc-head"><strong>' + esc(def.title) + '</strong><span class="fc-hint">↻ 返回</span></div>' +
          '<p class="fc-ref">' + esc(def.refNote) + (def.ctcaeTerm ? ' · ' + esc(def.ctcaeTerm) : '') + '</p>' +
          '<ul class="fc-hist">' + historyHtml + '</ul>' +
        '</div>' +
      '</div>' +
    '</div>'
  }

  function renderDashboard(prof, sub) {
    var today = data().TODAY || '2026-11-24'
    var anchorDays = dayDiff(prof.anchorDate, today)
    var privCount = countPrivateRecords(prof)
    var publicLabs = filterPublicRecords(prof.labs)
    var igm = labsFor(prof, 'IGM', 'all').pop()
    var hb = labsFor(prof, 'HB', 'all').pop()
    var visc = labsFor(prof, 'VISCOSITY', 'all').pop()
    var b2m = labsFor(prof, 'BETA2M', 'all').pop()
    var pt = prof.pathology || {}

    if (sub === 'alerts') {
      var openPrep = filterPublicRecords(prof.visitPrep).filter(function (v) { return !v.answered })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>近期变动与高黏滞预警</h2><p>仅汇总非私密客观记录，解读与方案调整归主诊医生</p></div>' +
        '<button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div>' +
        '<div class="grid-3">' +
          '<div class="stat-box"><span>MYD88 / CXCR4 与 IPSSWM 原话</span><strong>' + esc(pt.genotypeLabel || '待补充') + '</strong><small>' + esc(pt.ipsswmDocumentedText || '病历原文照录 · 系统不推算') + '</small></div>' +
          '<div class="stat-box"><span>血清 IgM 与血浆黏滞度</span><strong>' + (igm ? fmtNum(igm.value, 1) + ' g/L' : '—') + '</strong><small>血浆黏滞度：' + (visc ? fmtNum(visc.value, 1) + ' cP' : '—') + '</small></div>' +
          '<div class="stat-box"><span>血红蛋白与 β2-微球蛋白</span><strong>' + (hb ? fmtNum(hb.value, 0) + ' g/L' : '—') + '</strong><small>β2-MG：' + (b2m ? fmtNum(b2m.value, 2) + ' mg/L' : '—') + '</small></div>' +
        '</div>' +
        '<h3 class="sub-h3">待问门诊清单（' + openPrep.length + ' 条）</h3>' +
        '<ul class="list">' + (openPrep.map(function (v) {
          return '<li><div><strong>' + esc(v.content) + '</strong><small>' + esc(v.sourceRef || '') + ' · ' + esc(v.addedOn || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无待问条目</li>') + '</ul>' +
      '</section>'
    }

    var cards = ['IGM', 'M_PROTEIN', 'HB', 'VISCOSITY'].map(function (k) {
      var def = metricByKey(k)
      return def ? metricCardHtml(prof, def) : ''
    }).join('')

    return '<section class="card hero-card">' +
      '<div class="hero-top">' +
        '<div>' +
          '<span class="pill-tag">' + esc(pt.genotypeLabel || '华氏巨球蛋白血症 WM/LPL') + '</span>' +
          '<h2>' + esc(prof.name) + ' · ' + esc(prof.tag || '个人随访档案') + '</h2>' +
          '<p class="hero-lead">' + esc(prof.headline || '已建立本机随访档案，可录入血清 IgM、M 蛋白、血浆黏滞度与治疗历程。') + '</p>' +
        '</div>' +
        '<div class="hero-actions">' +
          '<button type="button" class="btn-primary" data-action="add-lab">＋ 记录化验</button>' +
          '<button type="button" class="btn-ghost" data-open="report">查看骨髓/基因报告</button>' +
          '<button type="button" class="btn-ghost" data-open="labs">化验明细</button>' +
          '<button type="button" class="btn-ghost" data-open="chart">全屏一图秀</button>' +
          '<button type="button" class="btn-ghost" data-action="go-page" data-to="timeline">查看一图秀</button>' +
        '</div>' +
      '</div>' +
      '<div class="grid-4">' +
        '<div class="stat-box"><span>距离' + esc(prof.anchorLabel || '建档锚点') + '</span><strong>' + (anchorDays != null ? anchorDays + ' 天' : '—') + '</strong><small>' + esc(prof.anchorDate || '未设锚点') + '</small></div>' +
        '<div class="stat-box"><span>公开化验条数</span><strong>' + publicLabs.length + ' 条</strong><small>私密记录已隔离（' + privCount + ' 条）</small></div>' +
        '<div class="stat-box"><span>IgM / 血浆黏滞度</span><strong>' + (igm ? fmtNum(igm.value, 1) + ' g/L · ' : '— · ') + (visc ? fmtNum(visc.value, 1) + ' cP' : '—') + '</strong><small>高黏滞预警 &gt;4.0 cP</small></div>' +
        '<div class="stat-box"><span>已收藏试验</span><strong>' + (prof.savedTrials || []).length + ' 项</strong><small>登记状态未核实</small></div>' +
      '</div>' +
    '</section>' +
    '<section class="card"><div class="card-head"><div><h2>核心 4 项快速状态卡（点击可 3D 翻转）</h2><p>完整 4 组 8 项请在「核心指标」查看</p></div>' +
    '<button type="button" class="btn-ghost" data-action="go-page" data-to="metrics">查看全部 8 项 →</button></div>' +
    '<div class="cards-grid">' + cards + '</div></section>'
  }

  function renderMetrics(prof, sub) {
    if (sub === 'table') {
      var rows = filterPublicRecords(prof.labs).slice().sort(function (a, b) {
        return String(b.date || '').localeCompare(String(a.date || ''))
      })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>完整化验与监测明细表</h2><p>仅显示公开记录；不同 carePhase / method / org 不跨组合并</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-lab">＋ 录入新化验</button></div>' +
        '<div class="table-wrap"><table class="tbl"><thead><tr><th>日期</th><th>指标</th><th>数值</th><th>分轨阶段</th><th>方法/机构</th><th>备注</th></tr></thead><tbody>' +
        (rows.map(function (r) {
          var def = metricByKey(r.metricKey)
          return '<tr><td>' + esc(r.date || '—') + '</td><td>' + esc(def ? def.shortTitle : r.metricKey) + '</td><td><b>' + fmtNum(r.value, def ? def.decimals : 1) + '</b> ' + esc(r.unit || '') + '</td><td>' + esc(r.carePhase || '—') + '</td><td>' + esc((r.method || '') + ' ' + (r.org || '')) + '</td><td>' + esc(r.note || '') + '</td></tr>'
        }).join('') || '<tr><td colspan="6" class="muted">暂无化验记录</td></tr>') +
        '</tbody></table></div></section>'
    }

    if (sub === 'manage') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>录入与指标管理</h2><p>新增血清 IgM/M 蛋白、血常规、血浆黏滞度、高黏滞眼底或 BTKi 安全随访</p></div></div>' +
        '<div class="grid-3">' +
          '<button type="button" class="action-tile" data-action="add-lab"><strong>＋ 录入化验 / 指标</strong><span>IgM、M 蛋白、Hb、PLT、β2-MG、黏滞度、LDH</span></button>' +
          '<button type="button" class="action-tile" data-action="add-hypervisc"><strong>＋ 记录高黏滞与眼底</strong><span>视物模糊、鼻衄、血浆黏滞度与眼科原话</span></button>' +
          '<button type="button" class="action-tile" data-action="add-btki"><strong>＋ 记录 BTKi 安全随访</strong><span>心率/房颤、静息血压、瘀斑与拔牙停药确认</span></button>' +
        '</div>' +
      '</section>'
    }

    var groupDescs = {
      igm_burden: '五聚体血清 IgM 与蛋白电泳 M 蛋白口径不同，分开连续追踪趋势',
      hematology_cytopenia: '贫血（Hb ≤100 g/L）与血小板计数为医生评估启治与用药耐受的关键客观指标',
      viscosity_prognosis: 'β2-微球蛋白与血浆黏滞度（>4.0 cP 需警惕高黏滞综合征）',
      flare_symptom: 'LDH 辅助监测 IgM 骤升；神经与高黏滞自评为离散节点不连线'
    }

    return (data().METRIC_GROUPS || []).map(function (g) {
      var defs = metricDefs().filter(function (m) { return m.category === g.key })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>' + esc(g.title) + '</h2><p>' + esc(g.desc || groupDescs[g.key] || '') + '</p></div></div>' +
        '<div class="cards-grid">' + defs.map(function (d) { return metricCardHtml(prof, d) }).join('') + '</div>' +
      '</section>'
    }).join('')
  }

  function swimColor(kind) {
    if (kind === 'btki') return '#246a82'
    if (kind === 'tpe') return '#b36b12'
    if (kind === 'watch_wait') return '#2d7d6b'
    if (kind === 'br_chemo' || kind === 'drc_chemo') return '#6d5aa6'
    return '#4f6b82'
  }

  function renderOneChart(prof) {
    var defs = metricDefs()
    var picked = state.sel.filter(function (k) { return metricByKey(k) })
    var series = picked.map(function (k) {
      var def = metricByKey(k)
      var rows = labsFor(prof, k, state.range)
      return { def: def, rows: rows }
    })

    var allDates = []
    series.forEach(function (s) {
      s.rows.forEach(function (r) { if (r.date && allDates.indexOf(r.date) < 0) allDates.push(r.date) })
    })
    ;(prof.treatments || []).forEach(function (t) {
      if (t.startDate && allDates.indexOf(t.startDate) < 0) allDates.push(t.startDate)
      if (t.endDate && allDates.indexOf(t.endDate) < 0) allDates.push(t.endDate)
    })
    allDates.sort()
    if (!allDates.length) allDates = [data().TODAY || '2026-11-24']

    var tMin = Date.parse(allDates[0] + 'T00:00:00')
    var tMax = Date.parse(allDates[allDates.length - 1] + 'T00:00:00')
    var tSpan = Math.max(86400000, tMax - tMin)
    var W = 820, H = 310
    var padL = 46, padR = 58, padT = 64, padB = 34
    var plotW = W - padL - padR
    var plotH = H - padT - padB

    function xOf(iso) {
      var t = Date.parse(iso + 'T00:00:00')
      if (!isFinite(t)) return padL
      return padL + ((t - tMin) / tSpan) * plotW
    }

    var swimHtml = ''
    if (state.showEpisodes) {
      var trs = prof.treatments || []
      swimHtml = '<g class="swimlanes">' + trs.map(function (t, idx) {
        var x1 = xOf(t.startDate)
        var x2 = t.endDate ? xOf(t.endDate) : (padL + plotW)
        var y = 14 + (idx % 2) * 20
        var color = swimColor(t.courseKind)
        if (Math.abs(x2 - x1) < 6) {
          return '<polygon points="' + x1.toFixed(1) + ',' + (y - 5) + ' ' + (x1 + 5).toFixed(1) + ',' + y + ' ' + x1.toFixed(1) + ',' + (y + 5) + ' ' + (x1 - 5).toFixed(1) + ',' + y + '" fill="' + color + '"/>' +
            '<line x1="' + x1.toFixed(1) + '" y1="' + padT + '" x2="' + x1.toFixed(1) + '" y2="' + (H - padB) + '" stroke="' + color + '" stroke-dasharray="3,3" opacity="0.35"/>' +
            '<text x="' + (x1 + 8).toFixed(1) + '" y="' + (y + 4) + '" font-size="11" fill="' + color + '">' + esc(t.title) + '</text>'
        }
        return '<rect x="' + x1.toFixed(1) + '" y="' + (y - 6) + '" width="' + Math.max(8, x2 - x1).toFixed(1) + '" height="12" rx="6" fill="' + color + '" opacity="0.22" stroke="' + color + '"/>' +
          '<text x="' + (x1 + 6).toFixed(1) + '" y="' + (y + 4) + '" font-size="10.5" fill="' + color + '">' + esc(t.title) + '</text>'
      }).join('') + '</g>'
    }

    var gridHtml = [0, 0.25, 0.5, 0.75, 1].map(function (frac) {
      var y = padT + (1 - frac) * plotH
      return '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#d6e4eb" stroke-dasharray="2,3"/>'
    }).join('')

    var curvesHtml = series.map(function (s) {
      var def = s.def
      var rows = s.rows
      if (!rows.length) return ''
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = def.chartMode === 'discrete_node' ? 0 : Math.min.apply(null, vals)
      var maxV = def.chartMode === 'discrete_node' ? 4 : Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r) {
        var norm = (Number(r.value) - minV) / span
        return {
          x: xOf(r.date),
          y: padT + (1 - norm) * plotH,
          row: r
        }
      })
      var pathEl = ''
      if (def.chartMode !== 'discrete_node' && pts.length >= 2) {
        pathEl = '<path class="curve-path" data-metric="' + esc(def.key) + '" d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.6" pathLength="1"/>'
      }
      var dotsEl = pts.map(function (pt, idx) {
        var r = def.chartMode === 'discrete_node' ? 6 : 4.5
        return '<circle class="chart-dot" cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + r + '" fill="' + esc(def.color) + '" stroke="#fff" stroke-width="1.5" data-pin-metric="' + esc(def.key) + '" data-pin-idx="' + idx + '"><title>' + esc(def.shortTitle + ' ' + pt.row.date + ': ' + pt.row.value + ' ' + def.unit) + '</title></circle>'
      }).join('')
      var lastPt = pts[pts.length - 1]
      var endLbl = lastPt ? '<text x="' + (lastPt.x + 8).toFixed(1) + '" y="' + (lastPt.y + 3.5).toFixed(1) + '" font-size="11" font-weight="600" fill="' + esc(def.color) + '">' + esc(fmtNum(lastPt.row.value, def.decimals)) + '</text>' : ''
      return '<g data-series="' + esc(def.key) + '">' + pathEl + dotsEl + endLbl + '</g>'
    }).join('')

    var tickFracs = [0, 0.25, 0.5, 0.75, 1]
    var axisHtml = tickFracs.map(function (f, i) {
      var ts = new Date(tMin + f * tSpan)
      var lbl = ts.getFullYear() + '.' + String(ts.getMonth() + 1).padStart(2, '0')
      var x = padL + f * plotW
      var anchor = i === 0 ? 'start' : (i === tickFracs.length - 1 ? 'end' : 'middle')
      return '<text x="' + x.toFixed(1) + '" y="' + (H - 10) + '" font-size="10.5" fill="#607887" text-anchor="' + anchor + '">' + esc(lbl) + '</text>'
    }).join('')

    var legendHtml = '<div class="chart-legend">' + series.map(function (s) {
      var d = s.def, rs = s.rows
      if (!rs.length) return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(d.shortTitle) + '</b><em>暂无记录</em></span>'
      var vs = rs.map(function (r) { return Number(r.value) })
      var last = rs[rs.length - 1]
      var lo = fmtNum(Math.min.apply(null, vs), d.decimals), hi = fmtNum(Math.max.apply(null, vs), d.decimals)
      return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(d.shortTitle) + ' ' + esc(fmtNum(last.value, d.decimals)) + ' ' + esc(d.unit) + '</b><em>全期 ' + esc(lo) + '–' + esc(hi) + '（' + rs.length + '点' + (d.chartMode === 'discrete_node' ? ' · 离散不连线' : '') + '）</em></span>'
    }).join('') + '</div>'

    var swimLegendHtml = (state.showEpisodes && (prof.treatments || []).length)
      ? '<div class="swim-legend">' + (prof.treatments || []).map(function (t) {
          var color = swimColor(t.courseKind)
          return '<span><i style="background:' + color + '"></i>' + esc(t.title) + '（' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + '）</span>'
        }).join('') + '</div>' : ''

    var checks = defs.map(function (d) {
      var checked = state.sel.indexOf(d.key) >= 0
      return '<label class="chk-pill' + (checked ? ' on' : '') + '">' +
        '<input type="checkbox" data-pick-metric="' + esc(d.key) + '"' + (checked ? ' checked' : '') + '>' +
        '<span class="dot" style="background:' + esc(d.color) + '"></span>' +
        '<span>' + esc(d.shortTitle) + (d.chartMode === 'discrete_node' ? '（离散）' : '') + '</span>' +
      '</label>'
    }).join('')

    var pinBox = ''
    if (state.pinnedPoint) {
      var pp = state.pinnedPoint
      pinBox = '<div class="pin-box"><strong>已固定点位：' + esc(pp.title) + '</strong> · ' + esc(pp.date) + ' · <b>' + esc(pp.value) + ' ' + esc(pp.unit) + '</b>（' + esc(pp.org || '本人/门诊') + '）<button type="button" class="btn-mini" data-action="go-page" data-to="records">查看原始报告</button></div>'
    }

    return '<section class="card">' +
      '<div class="card-head"><div><h2>多指标病情一图秀</h2><p>各指标按全期范围独立归一化（0–100% 相对走势），顶部泳道展示观察等待 / 血浆置换 TPE / 泽布替尼 BTKi / BR；神经视力自评仅画离散节点不连线</p></div>' +
      '<div class="toolbar">' +
        '<select id="chart-range" aria-label="时间窗">' +
          '<option value="all"' + (state.range === 'all' ? ' selected' : '') + '>全部时间</option>' +
          '<option value="1y"' + (state.range === '1y' ? ' selected' : '') + '>近 1 年</option>' +
          '<option value="6m"' + (state.range === '6m' ? ' selected' : '') + '>近 6 个月</option>' +
          '<option value="3m"' + (state.range === '3m' ? ' selected' : '') + '>近 3 个月</option>' +
        '</select>' +
        '<label class="chk-pill' + (state.showEpisodes ? ' on' : '') + '"><input type="checkbox" id="toggle-episodes"' + (state.showEpisodes ? ' checked' : '') + '><span>显示治疗泳道</span></label>' +
      '</div></div>' +
      '<div class="metric-picker">' + checks + '</div>' +
      legendHtml +
      '<div class="chart-wrap"><svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="华氏巨球蛋白血症多指标一图秀">' +
        swimHtml + gridHtml + curvesHtml + axisHtml +
      '</svg></div>' +
      '<p class="chart-note">↑ 每条数值线按该指标全期范围独立归一化（0–100%），不代表不同指标数值可比；点击圆点可固定查看来源</p>' +
      pinBox +
      swimLegendHtml +
    '</section>'
  }

  function renderTimeline(prof, sub) {
    if (sub === 'tracks') {
      var gradeRows = labsFor(prof, 'WM_NEURO_VISCOSITY', 'all')
      return '<section class="card">' +
        '<div class="card-head"><div><h2>神经与高黏滞症状自评轨（离散节点）</h2><p>手足麻木、视物模糊与鼻衄自评（0–4 级）为离散状态记录，不在曲线上强行连续插值</p></div></div>' +
        '<ul class="list">' + (gradeRows.map(function (r) {
          return '<li><div><strong>' + esc(r.date) + ' · ' + esc(r.value) + ' 级</strong><small>' + esc(r.note || r.carePhase || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无自评记录</li>') + '</ul>' +
      '</section>'
    }
    return renderOneChart(prof)
  }

  function renderTreatment(prof, sub) {
    var pt = prof.pathology || {}
    var addBtn = '<button type="button" class="btn-primary" data-action="add-treatment">＋ 记录新治疗事件</button>'

    if (sub === 'pathology') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>骨髓病理、MYD88/CXCR4 基因分型与 IPSSWM 原话</h2><p>仅照录骨髓活检、分子报告与病历原文，工作台绝不推算分期或危险度</p></div>' + addBtn + '</div>' +
        '<div class="kv-grid">' +
          '<div><span>MYD88 / CXCR4 基因分型</span><strong>' + esc(pt.genotypeLabel || '待补充') + '</strong></div>' +
          '<div><span>IPSSWM 病历原话</span><strong>' + esc(pt.ipsswmDocumentedText || '待补充') + '</strong></div>' +
          '<div><span>骨髓淋巴浆细胞比例</span><strong>' + esc(pt.bmInfiltrationPct != null ? pt.bmInfiltrationPct + '%' : '待补充') + '</strong></div>' +
          '<div><span>轻链限制性</span><strong>' + esc(pt.kappaLambdaChain || '待补充') + '</strong></div>' +
          '<div><span>流式免疫表型</span><strong>' + esc(pt.flowImmunophenotypeText || '待补充') + '</strong></div>' +
          '<div><span>冷球蛋白 / 冷凝集素</span><strong>冷球蛋白: ' + esc(pt.cryoglobulinStatus || '—') + ' · 冷凝集素: ' + esc(pt.coldAgglutininStatus || '—') + '</strong></div>' +
        '</div>' +
        '<div class="quote-box"><strong>骨髓组织学原文：</strong>' + esc(pt.histologyText || '暂无病理原文登记') + '</div>' +
        '<div class="card-foot-actions">' + addBtn + '</div>' +
      '</section>'
    }

    if (sub === 'igm_response') {
      var list = prof.igmAssessments || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>血清 IgM / M 蛋白与骨髓负荷评估记录</h2><p>仅记录血清 IgM、SPEP M 蛋白定量、免疫固定电泳与医生原话，不作疗效自动判定</p></div>' + addBtn + '</div>' +
        '<ul class="list">' + (list.map(function (ia) {
          return '<li><div><strong>' + esc(ia.assessedOn) + ' · ' + esc(ia.timepointLabel) + ' · IgM ' + esc(ia.igmGL != null ? ia.igmGL + ' g/L' : '—') + ' / M 蛋白 ' + esc(ia.mProteinGL != null ? ia.mProteinGL + ' g/L' : '—') + '</strong>' +
            '<small>' + esc(ia.ifeTypeText || '') + (ia.bmLplPct != null ? ' · 骨髓 LPL ' + ia.bmLplPct + '%' : '') + ' · ' + esc(ia.doctorNoteVerbatim || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无 IgM/M 蛋白评估记录</li>') + '</ul>' +
        '<div class="card-foot-actions">' + addBtn + '</div>' +
      '</section>'
    }

    var trs = prof.treatments || []
    return '<section class="card">' +
      '<div class="card-head"><div><h2>观察等待 / BTKi / 血浆置换 / 免疫化疗治疗历程</h2><p>记录观察等待、血浆置换（TPE）、泽布替尼/伊布替尼 BTKi 与 BR/DRC 方案，自动同步一图秀治疗泳道</p></div>' + addBtn + '</div>' +
      '<ul class="list">' + (trs.map(function (t) {
        return '<li><div><strong>' + esc(t.title) + '</strong> <span class="tag">' + esc(t.statusText || t.courseKind) + '</span>' +
          '<small>' + esc(t.startDate) + (t.endDate ? ' ～ ' + esc(t.endDate) : ' 至今') + ' · ' + esc(t.regimenText || '') + ' · ' + esc(t.org || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无治疗事件，点击右上角或底部按钮新增</li>') + '</ul>' +
      '<div class="quote-box"><strong>医生行动计划（原话照录）：</strong>' + esc(prof.actionPlan || '尚未录入医生行动计划原文') + '</div>' +
      '<div class="card-foot-actions">' + addBtn + '</div>' +
    '</section>'
  }

  function renderCare(prof, sub) {
    if (sub === 'neuropathy_cryo') {
      var ncs = filterPublicRecords(prof.neuropathyCryoLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>IgM 相关周围神经病变（抗-MAG）与冷球蛋白随访</h2><p>追踪双足/手指麻木部位、抗-MAG 抗体滴度及遇冷雷诺现象</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-neuro">＋ 记录神经/冷球蛋白</button></div>' +
        '<ul class="list">' + (ncs.map(function (nc) {
          return '<li><div><strong>' + esc(nc.loggedOn) + ' · ' + esc(nc.numbnessSite || '神经随访') + '（自评 ' + esc(nc.neuroLevel != null ? nc.neuroLevel + ' 级' : '—') + '）</strong>' +
            '<small>' + esc(nc.antiMagText || '') + ' · ' + esc(nc.cryoCheckText || '') + ' · ' + esc(nc.note || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无周围神经与冷球蛋白随访记录</li>') + '</ul></section>'
    }

    if (sub === 'btki_safety') {
      var bss = filterPublicRecords(prof.btkiSafetyLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>BTKi 房颤心律、静息血压与出血/围术期随访</h2><p>口服泽布替尼/伊布替尼期间关注心悸心电图、血压、皮肤瘀斑及拔牙/有创操作前停药确认</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-btki">＋ 记录 BTKi 安全随访</button></div>' +
        '<ul class="list">' + (bss.map(function (bs) {
          var cls = bs.afibPalpitation ? 'warn' : 'ok'
          return '<li><div><strong>' + esc(bs.assessedOn) + ' · ' + esc(bs.btkiDrugText || 'BTKi 随访') + ' · 血压 ' + esc(bs.bpText || '—') + '</strong> <span class="tag ' + cls + '">' + (bs.afibPalpitation ? '心悸/房颤关注' : '窦律平稳') + '</span>' +
            '<small>' + esc(bs.bruisingBleedText || '') + ' · ' + esc(bs.ecgEchoText || '') + ' · ' + esc(bs.periOpHoldNote || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无 BTKi 安全随访记录</li>') + '</ul></section>'
    }

    if (sub === 'infection_cytopenia') {
      var ics = filterPublicRecords(prof.infectionCytopeniaLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>贫血/血小板减少与感染免疫预防日志</h2><p>记录 Hb/PLT/ANC、血清 IgG 水平、乙肝筛查与灭活疫苗随访</p></div></div>' +
        '<ul class="list">' + (ics.map(function (ic) {
          return '<li><div><strong>' + esc(ic.loggedOn) + ' · Hb ' + fmtNum(ic.hbVal, 0) + ' g/L · PLT ' + fmtNum(ic.pltVal, 0) + ' · IgG ' + fmtNum(ic.iggVal, 1) + ' g/L</strong>' +
            '<small>' + esc(ic.prophylaxisNote || '') + ' · ' + esc(ic.note || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无血象与感染预防记录</li>') + '</ul></section>'
    }

    var hvs = filterPublicRecords(prof.hyperviscosityLogs)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>高黏滞综合征与眼底/黏膜出血预警日志</h2><p>血清 IgM 显著升高或血浆黏滞度 &gt;4.0 cP 时，重点追踪视物模糊、眼底静脉迂曲、鼻衄与头晕</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-hypervisc">＋ 记录高黏滞随访</button></div>' +
      '<ul class="list">' + (hvs.map(function (hv) {
        var cls = (hv.emergencyFlag || Number(hv.viscosityCp) >= 4.0) ? 'warn' : 'ok'
        return '<li><div><strong>' + esc(hv.loggedOn) + ' · 黏滞度 ' + fmtNum(hv.viscosityCp, 1) + ' cP · IgM ' + fmtNum(hv.igmGL, 1) + ' g/L</strong> <span class="tag ' + cls + '">' + (hv.emergencyFlag ? '曾触发急诊/TPE 评估' : '无急症表现') + '</span>' +
          '<small>视物模糊: ' + (hv.visionBlurFlag ? '是' : '否') + ' · 鼻衄/牙龈出血: ' + (hv.mucosalBleedFlag ? '是' : '否') + ' · 眼底：' + esc(hv.fundusExamText || '未记') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无高黏滞随访记录</li>') + '</ul></section>'
  }

  function renderTrials(prof, sub) {
    var records = state.trialRecords || data().TRIAL_SAMPLES || []
    var total = state.trialSnapshotTotal || (data().TRIAL_SNAPSHOT_META && (data().TRIAL_SNAPSHOT_META.total || data().TRIAL_SNAPSHOT_META.totalCount)) || records.length
    var meta = data().TRIAL_SNAPSHOT_META || { snapshotDate: '2026-11-24' }
    var pt = prof.pathology || {}
    var defaultSubtype = prof.id === 'B' ? 'wm_btki_rr' : 'wm_watch_wait'
    var prefs = {
      type: state.trialType,
      region: state.trialRegion,
      subtype: state.trialSubtype === 'all' ? defaultSubtype : state.trialSubtype
    }
    var kw = String(state.trialKw || '').trim().toLowerCase()
    var savedSet = new Set(prof.savedTrials || [])

    var list = records.map(function (r) {
      var evalItems = global.WaldenstromTrialMatch ? global.WaldenstromTrialMatch.items(r, prefs) : []
      var sc = global.WaldenstromTrialMatch ? global.WaldenstromTrialMatch.score(evalItems) : { pct: null, ok: 0, m: 0, unknown: 1, tier: '需补充信息', reason: '' }
      return { r: r, items: evalItems, sc: sc }
    })

    if (sub === 'saved') {
      list = list.filter(function (x) { return savedSet.has(x.r.nctId) })
    }
    if (kw) {
      list = list.filter(function (x) {
        var hay = (x.r.nctId + ' ' + (x.r.title || '') + ' ' + (x.r.fullTitle || '') + ' ' + (x.r.conditions || []).join(' ') + ' ' + (x.r.interventions || []).join(' ')).toLowerCase()
        return hay.indexOf(kw) >= 0
      })
    }

    var toolbar = '<div class="toolbar">' +
      '<input id="trial-kw" type="search" value="' + esc(state.trialKw) + '" placeholder="检索 NCT 号 / 药物（如 Zanubrutinib、BGB-16673、BCL-2、BTK）">' +
      '<select id="trial-type" aria-label="研究类型">' +
        '<option value="all"' + (state.trialType === 'all' ? ' selected' : '') + '>全部研究类型</option>' +
        '<option value="interventional"' + (state.trialType === 'interventional' ? ' selected' : '') + '>干预性研究</option>' +
        '<option value="observational"' + (state.trialType === 'observational' ? ' selected' : '') + '>观察性研究</option>' +
      '</select>' +
      '<select id="trial-region" aria-label="地区偏好">' +
        '<option value="all"' + (state.trialRegion === 'all' ? ' selected' : '') + '>全球研究中心</option>' +
        '<option value="china"' + (state.trialRegion === 'china' ? ' selected' : '') + '>优先中国/港澳台中心</option>' +
      '</select>' +
      '<select id="trial-subtype" aria-label="临床情景">' +
        '<option value="all"' + (state.trialSubtype === 'all' ? ' selected' : '') + '>按档案情景（' + esc(pt.genotypeLabel || 'WM/LPL') + '）</option>' +
        '<option value="wm_watch_wait"' + (state.trialSubtype === 'wm_watch_wait' ? ' selected' : '') + '>初治 / 无症状观察等待</option>' +
        '<option value="wm_btki_rr"' + (state.trialSubtype === 'wm_btki_rr' ? ' selected' : '') + '>BTKi 随访 / 复发难治（BTK 降解剂 / BCL-2）</option>' +
        '<option value="wm_cxcr4_myd88"' + (state.trialSubtype === 'wm_cxcr4_myd88' ? ' selected' : '') + '>MYD88 / CXCR4 基因分型联合方案</option>' +
      '</select>' +
    '</div>'

    var cards = list.map(function (entry) {
      var r = entry.r
      var sc = entry.sc
      var isSaved = savedSet.has(r.nctId)
      var scoreCls = sc.pct == null ? 'yellow' : (sc.pct >= 75 ? '' : (sc.pct === 0 ? 'rose' : 'yellow'))
      var pctText = sc.pct == null ? '—' : (sc.pct + '%')
      var stars = sc.pct == null ? '需补充' : (sc.pct >= 75 ? '★★★' : (sc.pct >= 40 ? '★★☆' : '☆☆☆'))
      var evHtml = entry.items.map(function (it) {
        return '<li><span class="ev-st">' + esc(it.state) + '</span><div><strong>' + esc(it.label) + '</strong><small>' + esc(it.got) + '</small></div></li>'
      }).join('')
      var purposeTxt = r.purposeSummary || r.purpose || ('评估 ' + ((r.interventions && r.interventions.length) ? r.interventions.join(' / ') : '研究干预方案') + ' 在华氏巨球蛋白血症（WM/LPL）中的安全性与临床结局（以官方登记页为准）')
      var routeTxt = r.routeSummary || r.route || (r.rawStudyType === 'OBSERVATIONAL' ? '非干预性随访观察与定期实验室评估' : '见官方登记页给药途径说明（口服/静脉等）')
      var regTxt = r.regimenSummary || r.regimenAndKeyCriteria || ('干预/药物：' + ((r.interventions && r.interventions.length) ? r.interventions.join('、') : '见原登记页') + '；具体入排标准见下方三态证据链')

      return '<article class="trial-card">' +
        '<div class="tc-main">' +
          '<div class="tc-head">' +
            '<span class="pill-tag">' + esc(r.nctId) + '</span>' +
            '<span class="tag">' + esc(r.overallStatus || r.status || '未知') + ' · 未核实</span>' +
            (r.hasChinaSite ? '<span class="tag ok">含中国中心</span>' : '') +
            '<button type="button" class="btn-mini" data-toggle-trial="' + esc(r.nctId) + '">' + (isSaved ? '★ 已收藏' : '☆ 收藏') + '</button>' +
          '</div>' +
          '<h3>' + esc(r.title || r.fullTitle) + '</h3>' +
          '<div class="trial-three-elements">' +
            '<div><strong>① 研究目的</strong><p>' + esc(purposeTxt) + '</p></div>' +
            '<div><strong>② 给药方式</strong><p>' + esc(routeTxt) + '</p></div>' +
            '<div><strong>③ 用药方案与关键入排</strong><p>' + esc(regTxt) + '</p></div>' +
          '</div>' +
          '<ul class="ev-list">' + evHtml + '</ul>' +
        '</div>' +
        '<div class="tc-score ' + scoreCls + '">' +
          '<small>登记字段符合度</small>' +
          '<b>' + esc(pctText) + '</b>' +
          '<small>' + esc(stars + ' · ' + sc.tier) + '</small>' +
          '<small>' + esc(sc.ok + ' / ' + sc.m + ' 项对得上') + '</small>' +
          '<small>待确认 ' + esc(sc.unknown) + ' 项</small>' +
          '<small>不是入组资格 · 未核实</small>' +
        '</div>' +
      '</article>'
    }).join('') || '<p class="muted">当前筛选条件下暂无匹配记录（快照共 ' + total + ' 条）。</p>'

    return '<section class="card">' +
      '<div class="card-head"><div><h2>华氏巨球蛋白血症临床试验快照对账</h2><p>快照 ' + esc(meta.snapshotDate) + ' · 库内共 ' + esc(total) + ' 条（展示当前列表 ' + records.length + ' 条）· 登记状态未核实，不是入组资格，严格排除健康人群/预防性疫苗试验</p></div></div>' +
      toolbar +
      '<div class="trial-list">' + cards + '</div>' +
    '</section>'
  }

  function renderRecords(prof, sub) {
    if (sub === 'mineru') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>MinerU 文档解析闭环</h2><p>上传骨髓活检、MYD88/CXCR4 基因报告、SPEP 电泳与化验单 PDF，抽取后进入待核对候选队列，人工确认才落库</p></div></div>' +
        '<p class="muted">当前 Token 状态：' + (state.mineruConfigured ? '已配置（' + esc(state.mineruMasked) + '）' : '未配置（可在「本机设置 → MinerU 密钥配置」保存）') + '</p>' +
        '<div class="toolbar">' +
          '<input type="file" id="mineru-file" accept=".pdf,.png,.jpg,.jpeg">' +
          '<button type="button" class="btn-primary" data-action="mineru-demo">模拟解析示例报告</button>' +
        '</div>' +
      '</section>'
    }
    if (sub === 'candidates') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>待核对候选队列（' + state.mineruCandidates.length + ' 条）</h2><p>事实四层分离：未点击「核对采用」前不进入正式化验表</p></div></div>' +
        '<ul class="list">' + (state.mineruCandidates.map(function (c) {
          return '<li><div><strong>' + esc(c.date) + ' · ' + esc(c.metricKey) + ' = ' + esc(c.value) + ' ' + esc(c.unit) + '</strong><small>来源：' + esc(c.source) + ' · ' + esc(c.note) + '</small></div>' +
            '<button type="button" class="btn-primary" data-adopt-cand="' + esc(c.id) + '">核对采用</button></li>'
        }).join('') || '<li class="muted">候选队列已全部核对完毕</li>') + '</ul></section>'
    }
    var reps = filterPublicRecords(prof.reports)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>资料库与报告原文</h2><p>点击可查看全页报告原文（私密报告已隔离）</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-report">＋ 登记报告</button></div>' +
      '<ul class="list">' + (reps.map(function (r) {
        return '<li><div><strong>' + esc(r.title) + '</strong> <span class="tag">' + esc(r.sourceState || r.kind) + '</span>' +
          '<small>' + esc(r.reportedOn || '') + ' · ' + esc(r.keyFinding || '') + '</small></div>' +
          '<button type="button" class="btn-ghost" data-view-report="' + esc(r.id) + '">查看原文</button></li>'
      }).join('') || '<li class="muted">暂无公开报告</li>') + '</ul></section>'
  }

  function renderVisits(prof, sub) {
    if (sub === 'feelings') {
      var feels = prof.feelings || []
      return '<section class="card priv-card">' +
        '<div class="card-head"><div><h2>私密记录区（三出口严格隔离）</h2><p>此区记录默认 is_private=1，绝不进入看板摘要、复诊导出或 AI 对话草稿</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-feeling">＋ 写私密记录</button></div>' +
        '<ul class="list">' + (feels.map(function (f) {
          return '<li><div><strong>' + esc(f.notedOn) + ' · ' + esc(f.topic || '私密随笔') + '</strong> <span class="tag priv">仅本机可见</span>' +
            '<p>' + esc(f.body) + '</p></div></li>'
        }).join('') || '<li class="muted">暂无私密记录</li>') + '</ul></section>'
    }
    if (sub === 'hospitals') {
      var hosps = prof.hospitals || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>就诊医院与随访团队</h2><p>记录血液内科、眼科眼底门诊与血液净化室复诊信息</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-hospital">＋ 添加医院</button></div>' +
        '<ul class="list">' + (hosps.map(function (h) {
          return '<li><div><strong>' + esc(h.name) + '</strong><small>' + esc(h.dept || '') + ' · ' + esc(h.contact || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无医院登记</li>') + '</ul></section>'
    }
    var preps = filterPublicRecords(prof.visitPrep)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>复诊问题清单与脱敏导出</h2><p>已自动排除全部私密记录（filterPublicRecords）</p></div>' +
      '<div class="toolbar">' +
        '<button type="button" class="btn-primary" data-action="add-prep">＋ 添加问题</button>' +
        '<button type="button" class="btn-ghost" data-action="draft-visit">送到 AI 整理</button>' +
      '</div></div>' +
      '<ul class="list">' + (preps.map(function (v) {
        return '<li><div><strong>' + esc(v.content) + '</strong><small>' + esc(v.sourceRef || '') + ' · ' + esc(v.addedOn || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无待问问题</li>') + '</ul></section>'
  }

  function renderSettings(prof, sub) {
    if (sub === 'mineru') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>MinerU 接口配置</h2><p>Token 仅保存在本机 0600 密钥文件，不上传第三方</p></div></div>' +
        '<div class="toolbar">' +
          '<input id="mineru-token-input" type="password" placeholder="粘贴 MinerU API Token">' +
          '<button type="button" class="btn-primary" data-action="save-mineru">保存 Token</button>' +
        '</div>' +
      '</section>'
    }
    if (sub === 'snapshot') {
      var meta = data().TRIAL_SNAPSHOT_META || {}
      return '<section class="card">' +
        '<div class="card-head"><div><h2>临床试验快照状态</h2><p>离线快照来源与条数说明</p></div></div>' +
        '<div class="kv-grid">' +
          '<div><span>快照日期</span><strong>' + esc(meta.snapshotDate || '2026-11-24') + '</strong></div>' +
          '<div><span>去重入库条数</span><strong>' + esc(state.trialSnapshotTotal || meta.total || 569) + ' 条</strong></div>' +
          '<div><span>数据源</span><strong>' + esc(meta.source || 'ClinicalTrials.gov API v2') + '</strong></div>' +
          '<div><span>说明</span><strong>登记状态未核实 · 以官方登记页为准</strong></div>' +
        '</div>' +
      '</section>'
    }
    return '<section class="card">' +
      '<div class="card-head"><div><h2>本机安全资料目录</h2><p>严禁选择用户主目录、桌面、下载文件夹或系统临时目录</p></div></div>' +
      '<div class="toolbar">' +
        '<input id="data-root-input" type="text" value="' + esc(state.dataRoot || '') + '" placeholder="/Users/你的名字/Documents/waldenstrom-data">' +
        '<button type="button" class="btn-primary" data-action="save-root">保存目录</button>' +
      '</div>' +
    '</section>'
  }

  function render() {
    var prof = curProfile()
    renderProfileSelect()
    renderNav()
    renderTopAndSubtabs()
    var main = $('#main')
    if (!main || !prof) return
    var sub = curSub(state.page)
    var html = ''
    if (state.page === 'dashboard') html = renderDashboard(prof, sub)
    else if (state.page === 'metrics') html = renderMetrics(prof, sub)
    else if (state.page === 'timeline') html = renderTimeline(prof, sub)
    else if (state.page === 'treatment') html = renderTreatment(prof, sub)
    else if (state.page === 'care') html = renderCare(prof, sub)
    else if (state.page === 'trials') html = renderTrials(prof, sub)
    else if (state.page === 'records') html = renderRecords(prof, sub)
    else if (state.page === 'visits') html = renderVisits(prof, sub)
    else if (state.page === 'settings') html = renderSettings(prof, sub)
    main.innerHTML = html
  }

  function openDialog(title, bodyHtml, onSubmit) {
    var dlg = $('#dialog')
    var t = $('#dialog-title')
    var b = $('#dialog-body')
    if (!dlg || !t || !b) return
    t.textContent = title
    b.innerHTML = bodyHtml
    dlg._onSubmit = onSubmit
    if (typeof dlg.showModal === 'function') dlg.showModal()
    else dlg.setAttribute('open', 'open')
  }

  function closeDialog() {
    var dlg = $('#dialog')
    if (!dlg) return
    if (typeof dlg.close === 'function' && dlg.open) dlg.close()
    else dlg.removeAttribute('open')
  }

  function postRecord(kind, payload, isPrivate) {
    var prof = curProfile()
    if (!prof) return Promise.reject(new Error('无当前档案'))
    if (location.protocol === 'file:' || !global.WALDENSTROM_LIVE_API) {
      return Promise.resolve({ ok: true, localOnly: true })
    }
    return fetch(apiUrl('/api/records'), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: kind, profileKey: prof.id, payload: payload, private: Boolean(isPrivate) })
    }).then(function (r) {
      if (!r.ok) return r.json().then(function (e) { throw new Error(e.error || ('HTTP ' + r.status)) })
      return r.json()
    })
  }

  function openAddTreatmentDialog() {
    var today = data().TODAY || '2026-11-24'
    openDialog('记录新治疗事件（华氏巨球蛋白血症专科）', '' +
      '<label>治疗类型<select name="courseKind">' +
        '<option value="btki">BTK 抑制剂（泽布替尼 / 伊布替尼 / 奥布替尼）</option>' +
        '<option value="tpe">血浆置换（TPE 急降黏滞度）</option>' +
        '<option value="watch_wait">无症状观察等待（Watch &amp; Wait）</option>' +
        '<option value="br_chemo">BR 免疫化疗（苯达莫司汀 + 利妥昔单抗）</option>' +
        '<option value="drc_chemo">DRC 方案（地塞米松 + 利妥昔单抗 + 环磷酰胺）</option>' +
        '<option value="rituximab_mono">利妥昔单抗单药（关注 IgM Flare）</option>' +
        '<option value="other">其他专科治疗 / 临床试验</option>' +
      '</select></label>' +
      '<label>治疗名称（简短标签）<input name="title" required placeholder="如 泽布替尼维持 / 血浆置换 TPE ×2 / BR 第 1 周期"></label>' +
      '<label>开始日期<input name="startDate" type="date" required value="' + esc(today) + '"></label>' +
      '<label>结束日期（长期口服或观察等待可留空）<input name="endDate" type="date"></label>' +
      '<label>方案/剂量原话<input name="regimenText" placeholder="如 泽布替尼 160 mg bid 口服维持"></label>' +
      '<label>状态<select name="statusText"><option value="进行中">进行中</option><option value="已完成">已完成</option><option value="观察随访中">观察随访中</option><option value="计划中">计划中</option></select></label>' +
      '<label>就诊医院/科室<input name="org" placeholder="如 血液内科 / 血液净化室"></label>' +
      '<label>备注<textarea name="note" rows="2" placeholder="客观记录 IgM 变化、IgM Flare 防范或医嘱备注"></textarea></label>',
      function (fd) {
        var payload = {
          courseKind: fd.get('courseKind'),
          title: String(fd.get('title') || '').trim(),
          startDate: fd.get('startDate'),
          endDate: fd.get('endDate') || null,
          regimenText: String(fd.get('regimenText') || '').trim(),
          statusText: fd.get('statusText'),
          org: String(fd.get('org') || '').trim(),
          note: String(fd.get('note') || '').trim()
        }
        if (!payload.title || !payload.startDate) { toast('请填写治疗名称与开始日期'); return }
        postRecord('treatment', payload, false).then(function () {
          var prof = curProfile()
          prof.treatments = prof.treatments || []
          prof.treatments.push(Object.assign({ id: 'tr-' + Date.now() }, payload))
          closeDialog()
          render()
          toast('已记录治疗事件并落库本机 SQLite')
        }).catch(function (e) { toast('保存失败：' + e.message) })
      }
    )
  }

  function openNewProfileDialog() {
    openDialog('新建患者档案', '' +
      '<label>档案名称 / 昵称<input name="name" required maxlength="40" placeholder="如 王先生（个人随访）"></label>' +
      '<label>年龄（选填）<input name="ageYears" type="number" min="1" max="120" placeholder="如 64"></label>' +
      '<label>基因分型或随访标签<input name="meta" placeholder="如 WM/LPL · MYD88 L265P+ · 门诊随访"></label>',
      function (fd) {
        var name = String(fd.get('name') || '').trim()
        var age = fd.get('ageYears') ? Number(fd.get('ageYears')) : null
        var meta = String(fd.get('meta') || '').trim()
        if (!name) { toast('请填写档案名称'); return }
        var doneLocal = function (key) {
          profiles().push({
            id: key, name: name, ageYears: age, tag: meta || '个人随访档案',
            headline: '新建个人随访档案（is_demo=0），可点击「记录化验」与「记录新治疗事件」开始记录。',
            isDemo: false, pathology: {}, igmAssessments: [], treatments: [], labs: [],
            hyperviscosityLogs: [], neuropathyCryoLogs: [], btkiSafetyLogs: [], infectionCytopeniaLogs: [],
            meds: [], visitPrep: [], feelings: [], reports: [], docs: [], hospitals: [], savedTrials: []
          })
          state.profileId = key
          closeDialog()
          render()
          toast('已创建新档案：' + name)
        }
        if (location.protocol === 'file:' || !global.WALDENSTROM_LIVE_API) { doneLocal('local-' + Date.now()); return }
        fetch(apiUrl('/api/subjects'), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ name: name, ageYears: age, meta: meta })
        }).then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status)
          return r.json()
        }).then(function (res) {
          doneLocal(res.profileKey || ('local-' + Date.now()))
        }).catch(function (e) { toast('新建失败：' + e.message) })
      }
    )
  }

  function openAddLabDialog() {
    var today = data().TODAY || '2026-11-24'
    var opts = metricDefs().map(function (m) {
      return '<option value="' + esc(m.key) + '">' + esc(m.shortTitle + '（' + m.unit + '）') + '</option>'
    }).join('')
    openDialog('录入化验 / 监测指标', '' +
      '<label>指标项目<select name="metricKey">' + opts + '</select></label>' +
      '<label>日期<input name="date" type="date" required value="' + esc(today) + '"></label>' +
      '<label>数值<input name="value" type="number" step="0.01" required placeholder="输入客观数值"></label>' +
      '<label>分轨阶段<select name="carePhase"><option value="观察等待期">观察等待期</option><option value="初诊基线">初诊基线</option><option value="血浆置换急降期">血浆置换急降期</option><option value="BTKi维持期">BTKi维持期</option><option value="免疫化疗期">免疫化疗期</option><option value="长期随访期">长期随访期</option></select></label>' +
      '<label>检验机构<input name="org" value="检验科"></label>' +
      '<label>备注<input name="note" placeholder="可选"></label>',
      function (fd) {
        var mKey = fd.get('metricKey')
        var def = metricByKey(mKey)
        var payload = {
          metricKey: mKey,
          date: fd.get('date'),
          value: Number(fd.get('value')),
          unit: def ? def.unit : '',
          carePhase: fd.get('carePhase'),
          org: String(fd.get('org') || '').trim(),
          note: String(fd.get('note') || '').trim()
        }
        postRecord('lab', payload, false).then(function () {
          var prof = curProfile()
          prof.labs = prof.labs || []
          prof.labs.push(Object.assign({ id: 'lab-' + Date.now() }, payload))
          closeDialog()
          render()
          toast('化验记录已保存')
        }).catch(function (e) { toast('保存失败：' + e.message) })
      }
    )
  }

  function bindEvents() {
    document.addEventListener('click', function (ev) {
      var navBtn = ev.target.closest('[data-page]')
      if (navBtn) {
        state.page = navBtn.getAttribute('data-page')
        render()
        return
      }
      var subBtn = ev.target.closest('[data-sub]')
      if (subBtn) {
        state.sub[state.page] = subBtn.getAttribute('data-sub')
        render()
        return
      }
      var flipCard = ev.target.closest('[data-flip]')
      if (flipCard) {
        var fk = flipCard.getAttribute('data-flip')
        state.flipped[fk] = !state.flipped[fk]
        flipCard.classList.toggle('flipped', state.flipped[fk])
        return
      }
      var pinDot = ev.target.closest('[data-pin-metric]')
      if (pinDot) {
        var mk = pinDot.getAttribute('data-pin-metric')
        var idx = Number(pinDot.getAttribute('data-pin-idx'))
        var def = metricByKey(mk)
        var rows = labsFor(curProfile(), mk, state.range)
        var row = rows[idx]
        if (def && row) {
          state.pinnedPoint = { title: def.shortTitle, date: row.date, value: row.value, unit: def.unit, org: row.org }
          render()
        }
        return
      }
      var toggleTrial = ev.target.closest('[data-toggle-trial]')
      if (toggleTrial) {
        var nct = toggleTrial.getAttribute('data-toggle-trial')
        var prof = curProfile()
        prof.savedTrials = prof.savedTrials || []
        var i = prof.savedTrials.indexOf(nct)
        if (i >= 0) prof.savedTrials.splice(i, 1)
        else prof.savedTrials.push(nct)
        render()
        toast(i >= 0 ? '已取消收藏 ' + nct : '已收藏 ' + nct)
        return
      }
      var viewRep = ev.target.closest('[data-view-report]')
      if (viewRep) {
        var rid = viewRep.getAttribute('data-view-report')
        var rep = (curProfile().reports || []).find(function (x) { return x.id === rid })
        if (rep && pv) {
          state._pvReport = rep
          pv.open('report')
        } else if (rep) {
          openDialog(rep.title, '<p>' + esc(rep.fullText || rep.keyFinding) + '</p>', function () { closeDialog() })
        }
        return
      }
      var openRep = ev.target.closest('[data-open="report"], [data-open="pathology"]')
      if (openRep) {
        var firstRep = filterPublicRecords(curProfile().reports)[0]
        if (firstRep && pv) {
          state._pvReport = firstRep
          pv.open('report')
        }
        return
      }
      var openChart = ev.target.closest('[data-open="chart"]')
      if (openChart && pv) {
        pv.open('chart')
        return
      }
      var openLabs = ev.target.closest('[data-open="labs"]')
      if (openLabs && pv) {
        pv.open('labs')
        return
      }
      var adoptBtn = ev.target.closest('[data-adopt-cand]')
      if (adoptBtn) {
        var cid = adoptBtn.getAttribute('data-adopt-cand')
        var ci = state.mineruCandidates.findIndex(function (c) { return c.id === cid })
        if (ci >= 0) {
          var cand = state.mineruCandidates[ci]
          postRecord('lab', { metricKey: cand.metricKey, date: cand.date, value: cand.value, unit: cand.unit, org: cand.source }, false).then(function () {
            curProfile().labs.push({ id: 'lab-' + Date.now(), metricKey: cand.metricKey, date: cand.date, value: cand.value, unit: cand.unit, org: cand.source })
            state.mineruCandidates.splice(ci, 1)
            render()
            toast('已核对并写入正式化验记录')
          }).catch(function (e) { toast('采用失败：' + e.message) })
        }
        return
      }

      var actBtn = ev.target.closest('[data-action]')
      if (!actBtn) return
      var act = actBtn.getAttribute('data-action')
      if (act === 'go-page') {
        state.page = actBtn.getAttribute('data-to') || 'dashboard'
        render()
      } else if (act === 'add-treatment') {
        openAddTreatmentDialog()
      } else if (act === 'create-subject') {
        openNewProfileDialog()
      } else if (act === 'add-lab') {
        openAddLabDialog()
      } else if (act === 'add-hypervisc') {
        var today = data().TODAY || '2026-11-24'
        openDialog('记录高黏滞与眼底随访', '<label>日期<input name="loggedOn" type="date" required value="' + esc(today) + '"></label><label>血浆黏滞度（cP）<input name="viscosityCp" type="number" step="0.1" value="1.9"></label><label>同期血清 IgM（g/L）<input name="igmGL" type="number" step="0.1" value="15.0"></label><label>眼科眼底原话<input name="fundusExamText" placeholder="如 未见视网膜静脉迂曲或火焰状出血"></label>', function (fd) {
          var p = { loggedOn: fd.get('loggedOn'), viscosityCp: Number(fd.get('viscosityCp')), igmGL: Number(fd.get('igmGL')), fundusExamText: fd.get('fundusExamText') }
          postRecord('hyperviscosity', p, false).then(function () { curProfile().hyperviscosityLogs.push(p); closeDialog(); render(); toast('已记录高黏滞随访') })
        })
      } else if (act === 'add-neuro') {
        var today2 = data().TODAY || '2026-11-24'
        openDialog('记录周围神经与冷球蛋白随访', '<label>日期<input name="loggedOn" type="date" required value="' + esc(today2) + '"></label><label>麻木部位<input name="numbnessSite" placeholder="如 双足底轻度麻木"></label><label>神经自评（0–4 离散节点）<input name="neuroLevel" type="number" min="0" max="4" value="1"></label><label>抗-MAG / 冷球蛋白备注<input name="antiMagText" placeholder="如 抗-MAG 滴度或冷球蛋白阴性"></label>', function (fd) {
          var p = { loggedOn: fd.get('loggedOn'), numbnessSite: fd.get('numbnessSite'), neuroLevel: Number(fd.get('neuroLevel')), antiMagText: fd.get('antiMagText') }
          postRecord('neuropathy_cryo', p, false).then(function () { curProfile().neuropathyCryoLogs.push(p); closeDialog(); render(); toast('已记录神经与冷球蛋白随访') })
        })
      } else if (act === 'add-btki') {
        var today3 = data().TODAY || '2026-11-24'
        openDialog('记录 BTKi 房颤/血压/瘀斑安全随访', '<label>评估日期<input name="assessedOn" type="date" required value="' + esc(today3) + '"></label><label>当前 BTKi 方案<input name="btkiDrugText" value="泽布替尼 160 mg bid"></label><label>静息血压<input name="bpText" placeholder="如 130/80 mmHg"></label><label>瘀斑出血与围术期停药备注<input name="bruisingBleedText" placeholder="如 无明显瘀斑；拔牙前联系血液科"></label>', function (fd) {
          var p = { assessedOn: fd.get('assessedOn'), btkiDrugText: fd.get('btkiDrugText'), bpText: fd.get('bpText'), bruisingBleedText: fd.get('bruisingBleedText') }
          postRecord('btki_safety', p, false).then(function () { curProfile().btkiSafetyLogs.push(p); closeDialog(); render(); toast('已记录 BTKi 安全随访') })
        })
      } else if (act === 'add-prep') {
        openDialog('添加复诊待问问题', '<label>问题内容<textarea name="content" rows="3" required></textarea></label><label>来源备注<input name="sourceRef" placeholder="如 IgM 变化 / BTKi 围术期停药"></label>', function (fd) {
          var p = { content: fd.get('content'), sourceRef: fd.get('sourceRef'), addedOn: data().TODAY }
          postRecord('visit_prep', p, false).then(function () { curProfile().visitPrep.push(p); closeDialog(); render(); toast('已添加复诊问题') })
        })
      } else if (act === 'add-feeling') {
        openDialog('写私密感受记录（is_private=1）', '<label>主题<input name="topic" placeholder="如 观察等待心情 / 长期服药压力"></label><label>内容（绝不进入摘要/导出/AI）<textarea name="body" rows="3" required></textarea></label>', function (fd) {
          var p = { notedOn: data().TODAY, topic: fd.get('topic'), body: fd.get('body'), private: true }
          postRecord('feelings', p, true).then(function () { curProfile().feelings.push(p); closeDialog(); render(); toast('已保存私密记录') })
        })
      } else if (act === 'add-hospital') {
        openDialog('添加就诊医院', '<label>医院名称<input name="name" required></label><label>科室<input name="dept"></label><label>地址/备注<input name="contact"></label>', function (fd) {
          var body = { profileKey: curProfile().id, name: fd.get('name'), dept: fd.get('dept'), contact: fd.get('contact') }
          if (location.protocol !== 'file:' && global.WALDENSTROM_LIVE_API) {
            fetch(apiUrl('/api/hospitals'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
          }
          curProfile().hospitals.push(body); closeDialog(); render(); toast('已添加医院')
        })
      } else if (act === 'add-report') {
        openDialog('登记医疗报告', '<label>报告标题<input name="title" required></label><label>摘要原文<textarea name="keyFinding" rows="3"></textarea></label>', function (fd) {
          var p = { title: fd.get('title'), keyFinding: fd.get('keyFinding'), reportedOn: data().TODAY, sourceState: '原件已登记' }
          postRecord('report', p, false).then(function () { curProfile().reports.push(Object.assign({ id: 'rep-' + Date.now() }, p)); closeDialog(); render(); toast('已登记报告') })
        })
      } else if (act === 'draft-visit') {
        var prof = curProfile()
        var pubPreps = filterPublicRecords(prof.visitPrep).map(function (v) { return '- ' + v.content }).join('\n')
        sendDraftToAgent('请帮我把以下客观复诊问题与指标整理成给主诊医生的简明提纲（仅供本人就诊准备，不做诊断）：\n' + (pubPreps || '暂无待问条目'))
      } else if (act === 'save-root') {
        var dir = ($('#data-root-input') && $('#data-root-input').value || '').trim()
        if (isForbiddenDir(dir)) { toast('目录不合法：禁止用户主目录、桌面、下载或系统临时目录'); return }
        state.dataRoot = dir
        if (location.protocol !== 'file:' && global.WALDENSTROM_LIVE_API) {
          fetch(apiUrl('/api/root'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ dir: dir }) })
            .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); toast('安全资料目录已保存') })
            .catch(function (e) { toast('保存失败：' + e.message) })
        } else toast('安全资料目录已记录（演示态）')
      } else if (act === 'save-mineru') {
        var tok = ($('#mineru-token-input') && $('#mineru-token-input').value || '').trim()
        if (!tok) { toast('请输入 Token'); return }
        if (location.protocol !== 'file:' && global.WALDENSTROM_LIVE_API) {
          fetch(apiUrl('/api/mineru/token'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: tok }) })
            .then(function (r) { return r.json() })
            .then(function (d) { state.mineruConfigured = true; state.mineruMasked = d.masked || '***'; render(); toast('MinerU Token 已保存') })
        } else { state.mineruConfigured = true; state.mineruMasked = 'demo***'; render(); toast('演示态已记录') }
      } else if (act === 'mineru-demo') {
        state.mineruCandidates.push({ id: 'cand-' + Date.now(), target: 'lab', metricKey: 'HB', date: data().TODAY, value: 126, unit: 'g/L', source: '血常规示例.pdf', note: '待人工核对' })
        state.page = 'records'; state.sub.records = 'candidates'; render(); toast('已抽取 1 条候选记录，请人工核对')
      }
    })

    document.addEventListener('change', function (ev) {
      if (ev.target.id === 'profile-select') {
        state.profileId = ev.target.value
        state.pinnedPoint = null
        render()
      } else if (ev.target.id === 'chart-range') {
        state.range = ev.target.value
        render()
      } else if (ev.target.id === 'toggle-episodes') {
        state.showEpisodes = ev.target.checked
        render()
      } else if (ev.target.hasAttribute('data-pick-metric')) {
        var k = ev.target.getAttribute('data-pick-metric')
        if (ev.target.checked) {
          if (state.sel.length >= 4) {
            ev.target.checked = false
            toast('一图秀最多同屏对比 4 项指标')
            return
          }
          if (state.sel.indexOf(k) < 0) state.sel.push(k)
        } else {
          state.sel = state.sel.filter(function (x) { return x !== k })
        }
        render()
      } else if (ev.target.id === 'trial-type') {
        state.trialType = ev.target.value
        render()
      } else if (ev.target.id === 'trial-region') {
        state.trialRegion = ev.target.value
        render()
      } else if (ev.target.id === 'trial-subtype') {
        state.trialSubtype = ev.target.value
        render()
      }
    })

    document.addEventListener('input', function (ev) {
      if (ev.target.id === 'trial-kw') {
        state.trialKw = ev.target.value
        render()
      }
    })

    var dlgForm = $('#dialog-form')
    if (dlgForm) {
      dlgForm.addEventListener('submit', function (ev) {
        ev.preventDefault()
        var dlg = $('#dialog')
        if (dlg && typeof dlg._onSubmit === 'function') dlg._onSubmit(new FormData(dlgForm))
      })
    }
    var dlgClose = $('#dialog-close')
    var dlgCancel = $('#dialog-cancel')
    if (dlgClose) dlgClose.addEventListener('click', closeDialog)
    if (dlgCancel) dlgCancel.addEventListener('click', closeDialog)

    var btnTheme = $('#btn-theme')
    if (btnTheme) btnTheme.addEventListener('click', function () {
      state.theme = state.theme === 'healing-paper' ? 'clinical-sage' : 'healing-paper'
      document.documentElement.setAttribute('data-theme', state.theme)
    })
    var btnFont = $('#btn-font')
    if (btnFont) btnFont.addEventListener('click', function () {
      state.largeFont = !state.largeFont
      document.documentElement.style.setProperty('--font', state.largeFont ? '17px' : '15px')
    })
    var btnMenu = $('#btn-menu')
    if (btnMenu) btnMenu.addEventListener('click', function () {
      var sb = $('#sidebar')
      if (sb) sb.classList.toggle('open')
    })
    var btnPrimer = $('#btn-primer')
    if (btnPrimer) btnPrimer.addEventListener('click', function () {
      if (global.DiseasePrimer && typeof global.DiseasePrimer.open === 'function') global.DiseasePrimer.open()
    })
    var agToggle = $('#agent-toggle')
    var agClose = $('#btn-agent-close')
    if (agToggle) agToggle.addEventListener('click', function () {
      var p = $('#agent-pane')
      if (p) p.classList.toggle('collapsed')
    })
    if (agClose) agClose.addEventListener('click', function () {
      var p = $('#agent-pane')
      if (p) p.classList.add('collapsed')
    })
  }

  var pv = null
  function initPageView() {
    if (typeof global.createPageView !== 'function') return
    pv = global.createPageView({ crumbRoot: '看板' })
    pv.define({
      key: 'report',
      title: '病理报告',
      render: function (el) {
        var rep = state._pvReport || filterPublicRecords(curProfile().reports)[0] || {}
        el.innerHTML = '<div class="card"><h2>' + esc(rep.title || '骨髓活检与 MYD88/CXCR4 报告') + '</h2>' +
          '<p class="muted">报告日期：' + esc(rep.reportedOn || '—') + ' · 来源状态：' + esc(rep.sourceState || '原件已登记') + '</p>' +
          '<div class="quote-box"><strong>关键摘录：</strong>' + esc(rep.keyFinding || '暂无摘录') + '</div>' +
          '<p style="margin-top:12px"><button type="button" class="pv-btn" data-pv-raw="1">查看报告原文 →</button></p></div>'
        var rawBtn = el.querySelector('[data-pv-raw]')
        if (rawBtn) rawBtn.addEventListener('click', function () { pv.open('report_raw') })
      }
    })
    pv.define({
      key: 'report_raw',
      title: '报告原文',
      render: function (el) {
        var rep = state._pvReport || filterPublicRecords(curProfile().reports)[0] || {}
        el.innerHTML = '<div class="card"><h2>' + esc(rep.title || '报告原文') + '</h2>' +
          '<pre style="white-space:pre-wrap;line-height:1.7">' + esc(rep.fullText || rep.keyFinding || '暂无原文') + '</pre></div>'
      }
    })
    pv.define({
      key: 'chart',
      title: '多指标病情一图秀',
      render: function (el) {
        el.innerHTML = renderOneChart(curProfile())
      }
    })
    pv.define({
      key: 'labs',
      title: '化验记录',
      render: function (el) {
        el.innerHTML = renderMetrics(curProfile(), 'table')
      }
    })
    pv.openFromHash()
  }

  function boot() {
    var list = profiles()
    if (list.length) state.profileId = list[0].id
    initPageView()
    bindEvents()
    render()
  }

  global.WALDENSTROM_APP = {
    APP_INFO: APP_INFO,
    PAGES: PAGES,
    ROUTES: ROUTES,
    state: state,
    render: render,
    filterPublicRecords: filterPublicRecords,
    countPrivateRecords: countPrivateRecords
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot)
  else boot()
})(typeof window !== 'undefined' ? window : globalThis)


/* ── 开发版/宿主态数据源（scripts/migrate-public.mjs 注入点；原型无此块）── */
;(function () {
  var apiBase = "__API_BASE__"
  if (location.protocol === 'file:') return
  if (window.parent !== window) {
    var dieIds = ['agent-pane', 'agent-splitter', 'agent-toggle']
    for (var i = 0; i < dieIds.length; i++) {
      var dead = document.getElementById(dieIds[i])
      if (dead && dead.parentNode) dead.parentNode.removeChild(dead)
    }
  }
  window.WALDENSTROM_API_BASE = apiBase
  fetch(apiBase + '/api/bootstrap').then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return r.json()
  }).then(function (b) {
    if (!b || !Array.isArray(b.profiles) || !b.profiles.length || b.TODAY == null) throw new Error('bootstrap 形状不符')
    window.WALDENSTROM_LIVE_API = true
    window.DEMO_DATA.TODAY = b.TODAY
    window.DEMO_DATA.profiles = b.profiles
    if (Array.isArray(b.METRIC_DEFS) && b.METRIC_DEFS.length) window.DEMO_DATA.METRIC_DEFS = b.METRIC_DEFS
    var app = window.WALDENSTROM_APP
    if (app && app.render) {
      app.state.profileId = b.profiles[0].id
      app.render()
    }
  }).catch(function (e) {
    console.warn('[waldpal] bootstrap 不可用，继续使用演示数据：', String((e && e.message) || e))
  })
  fetch(apiBase + '/api/trials').then(function (r) {
    return r.ok ? r.json() : null
  }).then(function (t) {
    if (t && Array.isArray(t.records) && t.records.length && window.WALDENSTROM_APP) {
      window.WALDENSTROM_APP.state.trialRecords = t.records
      if (t.total) window.WALDENSTROM_APP.state.trialSnapshotTotal = t.total
      if (window.WALDENSTROM_APP.state.page === 'trials') window.WALDENSTROM_APP.render()
    }
  }).catch(function () {})
})()
