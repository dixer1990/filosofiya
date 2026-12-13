'use strict';
/* «Кругозор» и «Логика». Загружается до основного скрипта; общие функции (app, esc, S, save, runItems…) берутся из него в момент вызова. */
const KR = window.KRUG || { lines: [], nodes: [], edges: [], tests: {}, logic: { ch: [], tests: [] } };
const KN = {}; KR.nodes.forEach(n => KN[n.id] = n);
const LN = {}; KR.logic.ch.forEach((c, i) => { c.ord = i; LN[c.id] = c; });
const KADJ = {};
const KPAIR = new Set();
// сначала содержательные связи, потом «связано», чтобы одна пара не показывалась дважды
KR.edges.slice().sort((x, y) => (x[2] === 'rel') - (y[2] === 'rel')).forEach(([a, b, r]) => {
  const key = a < b ? a + '|' + b : b + '|' + a; if (KPAIR.has(key)) return; KPAIR.add(key);
  (KADJ[a] = KADJ[a] || []).push({ id: b, r, d: 1 }); (KADJ[b] = KADJ[b] || []).push({ id: a, r, d: -1 });
});
const KREL = {
  auth: ['написал', 'автор', '#a86b12'], infl: ['повлиял на', 'испытал влияние', '#4a5aa8'],
  crit: ['критиковал', 'критика со стороны', '#b3402f'], dev: ['ввёл или развил', 'кто ввёл или развил', '#2e7d4f'],
  part: ['связан со школой или событием', 'участники и представители', '#7a3e8e'], rel: ['связано', 'связано', '#8a8f9c']
};
const KT = { p: ['Человек', '#2f3a6b', 'Люди'], w: ['Книга', '#a86b12', 'Книги и работы'], i: ['Идея', '#2e7d4f', 'Идеи и понятия'], s: ['Школа', '#7a3e8e', 'Школы и направления'], e: ['Событие', '#b3402f', 'События'], d: ['Спор', '#0f6e78', 'Споры'] };

function kS() { S.kr = S.kr || {}; S.kr.rd = S.kr.rd || {}; S.kr.cd = S.kr.cd || {}; S.kr.tb = S.kr.tb || {}; return S.kr; }
function lS() { S.lg = S.lg || {}; S.lg.rd = S.lg.rd || {}; S.lg.tb = S.lg.tb || {}; S.lg.x = S.lg.x || {}; return S.lg; }
function kHref(id) { return id.startsWith('l-') ? '#/l/' + id : '#/k/' + id; }
function kTitle(id) { const n = KN[id] || LN[id]; return n ? n.h : id; }
function kShort(n) {
  let h = n.h;
  if (n.t === 'p') { const w = h.split(' '); h = w[w.length - 1]; if (n.id === 'popova-sternin') h = 'Попова и Стернин'; }
  else { const m = h.match(/«[^»]+»/); if (m && n.t === 'w') h = m[0]; h = h.replace(/\s*\(.*?\)\s*/g, ' ').replace(/:.*$/, '').trim(); }
  return h.length > 24 ? h.slice(0, 23) + '…' : h;
}
function kText(t) {
  let h = rich(t, null);
  h = h.replace(/\[\[([\w-]+)(?:\|([^\]]+))?\]\]/g, (m, id, txt) => `<a class="xref" href="${kHref(id)}">${txt || esc(kTitle(id))}</a>`);
  return h;
}
function kParas(ps, ins) {
  let h = '', at = 0;
  const put = k => (ins || []).filter(x => x.at === k).map(pageHtml).join('');
  ps.forEach((p, i) => {
    h += put(i);
    h += p.startsWith('## ') ? `<h3 class="kh3">${esc(p.slice(3))}</h3>` : `<p>${kText(p)}</p>`;
  });
  return h + put(ps.length);
}
function kChip(t) { const x = KT[t] || ['Глава', '#4a5aa8']; return `<span class="tchip" style="background:${x[1]}">${x[0]}</span>`; }
function kSrc(n) {
  let h = '';
  if (n.r && n.r.length) h += `<div class="card small"><b>Где прочитать.</b><ul class="rd">${n.r.map(r => `<li>${esc(r.t)}${r.u ? ` — <a href="${esc(r.u)}" target="_blank" rel="noopener">открыть</a>` : ''}</li>`).join('')}</ul></div>`;
  if (n.src && n.src.length) h += `<details class="src"><summary>Источники страницы (${n.src.length})</summary><ol>${n.src.map(s => `<li>${s.u ? `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>` : esc(s.t)}</li>`).join('')}</ol><p class="small muted">Ссылки открываются только при интернете.</p></details>`;
  return h;
}
const kLineNodes = lid => KR.nodes.filter(n => n.line === lid).sort((a, b) => a.yr - b.yr);
function kRevOk(n) {
  if (!n.tag || n.t === 'd') return false;
  const t = n.tag.toLowerCase();
  return !n.h.toLowerCase().replace(/[«»().,:;!?—]/g, ' ').split(/\s+/).some(w => w.length > 3 && t.includes(w.slice(0, Math.max(4, w.length - 2))));
}
function kMask(t, n) {
  let r = t.replace(/\[\[[\w-]+\|?([^\]]*)\]\]/g, '$1');
  n.h.replace(/[«»().,:;!?—]/g, ' ').split(/\s+/).filter(w => w.length > 3 && w[0] !== w[0].toLowerCase()).forEach(w => { const st = w.slice(0, Math.max(4, w.length - 2)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); r = r.replace(new RegExp(st + '[а-яёa-z]*', 'gi'), '…'); });
  return r;
}
/* карточки из «Справочника»: термины, имена, даты */
const KREFK = { T: ['Термин', '#2e7d4f', 'Дайте определение и вспомните, к каким билетам относится.'], N: ['Имя', '#2f3a6b', 'Кто это и чем важен для философии науки?'], D: ['Дата', '#b3402f', 'Что произошло в этом году?'] };
const KREF = {}; ['T', 'N', 'D'].forEach(k => ((window.PHIL && PHIL.refs && PHIL.refs[k]) || []).forEach(r => { KREF['r:' + k + ':' + r.h] = Object.assign({ k }, r); }));
function kRefAdd(kind) { const k = kS(); let d = 1, c = 0; Object.keys(KREF).forEach(id => { if (KREF[id].k === kind && !k.cd[id]) { k.cd[id] = { st: 0, due: addDays(d) }; if (++c % 5 === 0) d++; } }); save(); return c; }
const kDue = () => { const c = kS().cd, t = iso(today()); return Object.keys(c).filter(id => (KN[id] || KREF[id]) && c[id].due <= t); };

/* ---------- главная «Кругозора» ---------- */
function vKHome() {
  setTitle('Кругозор'); const k = kS();
  const due = kDue().length, all = Object.keys(k.cd).length, xr = kXR().length, sp = kLineNodes('spory').length;
  let h = `<div class="card small">Подробное чтение вне билетов: линии идей, люди, книги и понятия со связями. У каждой страницы два режима: <b>коротко</b> — для повторения и <b>подробно</b> — для изучения.</div>`;
  h += kRouteCard();
  h += `<a class="card rcard" href="#/k/diss"><span class="num ic">✎</span><span class="tx"><b>Для диссертации</b><small>концепт, методы, память + список литературы</small></span><span class="go">›</span></a>`;
  h += `<div class="tiles" style="margin-bottom:14px">
    <a href="#/k/map"><span class="ti">◎</span><b>Карта связей</b><small>${KR.nodes.length} страниц, ${KR.edges.length} связей</small></a>
    <a href="#/k/cards"><span class="ti">⟳</span><b>Карточки</b><small>${due ? 'пора повторить: ' + due : all ? 'в повторении: ' + all : 'появятся после чтения'}</small></a>
    <a href="#/k/line/spory"><span class="ti">⚖</span><b>Споры</b><small>${sp} дуэлей идей</small></a>
    <a href="#/k/xr"><span class="ti">❝</span><b>Хрестоматия</b><small>${xr} фрагментов первоисточников</small></a>
    <a href="#/k/cmp"><span class="ti">⇄</span><b>Сравнения</b><small>${KTB.length} таблиц для «сравните»</small></a>
    <a href="#/k/time"><span class="ti">⟿</span><b>Лента времени</b><small>все страницы по годам</small></a>
    <a href="#/k/chains"><span class="ti">💡</span><b>Идея → открытие</b><small>${(KR.chains || []).length} цепочек и карта</small></a>
    <a href="#/k/line/otkr"><span class="ti">✦</span><b>Открытия</b><small>линия: от идеи к перевороту</small></a>
    <a href="#/k/line/kosmos"><span class="ti">✷</span><b>Космос и микромир</b><small>звёзды, частицы и философия</small></a></div>`;
  const nn = Object.keys(nS()).length;
  h += `<a class="card nrow" href="#/k/notes"><span>★ Мои заметки и закладки</span><small>${nn ? nn : 'пока нет'}</small></a>`;
  const rows = KR.lines.filter(l => l.id !== 'spory').map(l => { const ns = kLineNodes(l.id), rd = ns.filter(n => k.rd[n.id]).length; return `<a class="lrow" href="#/k/line/${l.id}"><span class="lt">${esc(l.h.split(':')[0])}</span><span class="bar"><i style="width:${100 * rd / ns.length}%;background:var(--accent2)"></i></span><small>${rd}/${ns.length}</small></a>`; });
  h += `<div class="sect">Линии</div><div class="card tasks">${rows.join('')}</div>`;
  h += `<p class="small muted" style="margin:4px 2px">В линии — обзор, все страницы и тест. Прочитанная страница становится карточкой для повторения.</p>`;
  app.innerHTML = h;
}

function vKLine(id) {
  const l = KR.lines.find(x => x.id === id); if (!l) return vKHome();
  setTitle('Обзор линии', true);
  let h = `<div class="qhead"><h2>${esc(l.h)}</h2></div><div class="keybox"><div class="tag">Коротко</div><ul>${l.key.map(k => `<li>${kText(k)}</li>`).join('')}</ul></div>`;
  h += `<div class="k">${kParas(l.p)}</div>`;
  h += `<div class="btns"><a class="btn sec" href="#/k/list/${id}">Все страницы</a><a class="btn sec" href="#/k/map">◎ Карта</a><a class="btn" href="#/k/t/${id}">Тест</a></div>`;
  const kk = kS(), ns = kLineNodes(id), inq = ns.filter(n => kk.cd[n.id]).length;
  h += `<div class="card small"><b>Повторение.</b> В карточках ${inq} из ${ns.length} страниц линии. ${inq < ns.length ? 'Можно добавить остальные — они будут приходить понемногу, по пять в день.' : 'Вся линия уже в повторении.'}${inq < ns.length ? `<button class="btn sec block" id="addq" style="margin-top:8px">Добавить всю линию в карточки</button>` : ''}</div>`;
  app.innerHTML = h; window.scrollTo(0, 0);
  const ab = $('#addq'); if (ab) ab.onclick = () => { let d = 0, c = 0; ns.forEach(n => { if (!kk.cd[n.id]) { kk.cd[n.id] = { st: 0, due: addDays(d) }; if (++c % 5 === 0) d++; } }); save(); toast('Добавлено карточек: ' + c); vKLine(id); };
}

function vKList(lid) {
  const k = kS(); setTitle('Все страницы', true);
  const ns = kLineNodes(lid);
  let h = '';
  ['p', 'w', 'i', 's', 'e'].forEach(t => {
    const g = ns.filter(n => n.t === t); if (!g.length) return;
    h += `<div class="card"><h2>${KT[t][2]} · ${g.length}</h2><div class="tlist">${g.map(n => `<a href="#/k/${n.id}"><span class="dot" style="background:${KT[t][1]};opacity:${k.rd[n.id] ? 1 : .35}"></span><span>${esc(n.h)}${k.rd[n.id] ? ' <span class="small" style="color:var(--ok)">✓</span>' : ''}<br><span class="small muted">${esc(n.y || '')}${n.tag ? ' · ' + esc(n.tag) : ''}</span></span></a>`).join('')}</div></div>`;
  });
  app.innerHTML = h;
}

/* ---------- страница узла ---------- */
function vKNode(id) {
  const n = KN[id]; if (!n) return vKHome();
  const k = kS();
  if (!k.rd[id]) { k.rd[id] = iso(today()); if (!k.cd[id]) k.cd[id] = { st: 0, due: addDays(1) }; save(); }
  const mode = S.set.kv || 'd';
  setTitle(KT[n.t][0], true);
  let h = `<div class="qhead">${kChip(n.t)}<h2>${esc(n.h)}</h2><div class="small muted">${esc(n.y || '')}${n.tag ? ' · ' + esc(n.tag) : ''}</div></div>`;
  h += `<div class="seg"><a href="javascript:void 0" data-m="s" class="${mode === 's' ? 'on' : ''}">Коротко</a><a href="javascript:void 0" data-m="d" class="${mode === 'd' ? 'on' : ''}">Подробно</a></div>`;
  h += `<div class="keybox"><div class="tag">Главное</div><ul>${n.key.map(x => `<li>${kText(x)}</li>`).join('')}</ul></div>`;
  h += `<div class="kgraph">${kLocalSvg(id)}</div>`;
  if (mode === 'd') h += `<div class="k">${kParas(n.p, n.ins)}</div>`;
  h += kLinksHtml(id);
  if (n.q && n.q.length) h += `<div class="card small"><b>В билетах:</b> <span class="ref"><span class="qs">${n.q.map(q => `<a href="#/q/${q}">№ ${q}</a>`).join('')}</span></span></div>`;
  if (mode === 'd') h += kSrc(n);
  const ns = kLineNodes(n.line), i = ns.findIndex(x => x.id === id);
  h += `<div class="pager">${i > 0 ? `<a href="#/k/${ns[i - 1].id}">‹ ${esc(kShort(ns[i - 1]))}</a>` : '<span></span>'}${i < ns.length - 1 ? `<a href="#/k/${ns[i + 1].id}">${esc(kShort(ns[i + 1]))} ›</a>` : '<span></span>'}</div>`;
  h += `<p class="small muted" style="text-align:center">Порядок «назад/вперёд» — по времени</p>`;
  h = h.replace(`<div class="pager">`, noteBox('k:' + id) + `<div class="pager">`);
  app.innerHTML = h; window.scrollTo(0, 0); noteBind('k:' + id, n.h);
  app.querySelectorAll('[data-m]').forEach(a => a.onclick = () => { S.set.kv = a.dataset.m; save(); vKNode(id); });
}
function kLinksHtml(id) {
  const adj = KADJ[id] || []; if (!adj.length) return '';
  const groups = {};
  adj.forEach(e => { const key = e.r + (e.r === 'rel' ? '' : e.d); (groups[key] = groups[key] || []).push(e); });
  const order = ['infl-1', 'infl1', 'crit-1', 'crit1', 'auth1', 'auth-1', 'dev1', 'dev-1', 'part1', 'part-1', 'rel'];
  let h = '<div class="card links"><h2>Связи</h2>';
  order.forEach(key => {
    const g = groups[key]; if (!g) return;
    const r = KREL[g[0].r], lbl = key === 'rel' ? 'Связано с' : g[0].d === 1 ? r[0][0].toUpperCase() + r[0].slice(1) : r[1][0].toUpperCase() + r[1].slice(1);
    h += `<div class="lg"><span class="lr" style="color:${r[2]}">${lbl}:</span> ${g.map(e => `<a class="xref" href="#/k/${e.id}">${esc(kShort(KN[e.id]))}</a>`).join(', ')}</div>`;
  });
  return h + '</div>';
}
function kLocalSvg(id) {
  const n = KN[id], adj = (KADJ[id] || []).slice(0, 18);
  const W = 360, H = 270, cx = W / 2, cy = H / 2, R = adj.length > 10 ? 112 : 100;
  adj.sort((a, b) => KN[a.id].yr - KN[b.id].yr);
  let lines = '', dots = '';
  adj.forEach((e, i) => {
    const a = -Math.PI / 2 + 2 * Math.PI * i / adj.length, x = cx + R * Math.cos(a) * 1.25, y = cy + R * Math.sin(a) * .95;
    const m = KN[e.id], col = KREL[e.r][2];
    lines += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${col}" stroke-width="1.4" ${e.r === 'crit' ? 'stroke-dasharray="4 3"' : ''} opacity=".7"/>`;
    const anchor = Math.abs(x - cx) < 20 ? 'middle' : x > cx ? 'start' : 'end', dx = anchor === 'middle' ? 0 : anchor === 'start' ? 8 : -8, dy = anchor === 'middle' ? (y < cy ? -9 : 15) : 4;
    dots += `<a href="#/k/${e.id}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.5" fill="${KT[m.t][1]}"/><text x="${(x + dx).toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${anchor}" class="gl">${esc(kShort(m))}</text></a>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Связи страницы">${lines}${dots}<circle cx="${cx}" cy="${cy}" r="10" fill="${KT[n.t][1]}" stroke="#fff" stroke-width="2"/><text x="${cx}" y="${cy + 24}" text-anchor="middle" class="gl gc">${esc(kShort(n))}</text></svg>
    <div class="glegend">${['infl', 'crit', 'auth', 'dev', 'part'].filter(r => adj.some(e => e.r === r)).map(r => `<span><i style="background:${KREL[r][2]}"></i>${{ infl: 'влияние', crit: 'критика', auth: 'автор — книга', dev: 'идея', part: 'школа, событие' }[r]}</span>`).join('')}</div>`;
}

/* ---------- общая карта ---------- */
const KKNOTS = [[-400, 0], [1600, 40], [1800, 90], [1900, 230], [1950, 420], [2010, 640]];
function kX(yr) { for (let i = 1; i < KKNOTS.length; i++) { const [a, xa] = KKNOTS[i - 1], [b, xb] = KKNOTS[i]; if (yr <= b) return xa + (xb - xa) * (Math.max(yr, a) - a) / (b - a); } return 640; }
let KMAP = null;
function vKMap() {
  setTitle('Карта связей', true);
  const SC = 1.7;
  const ns = KR.nodes, P = {};
  ns.forEach(n => P[n.id] = [n.x * SC, n.yy * SC]);
  const maxY = Math.max(...ns.map(n => P[n.id][1])) + 40, maxX = Math.max(...ns.map(n => P[n.id][0])) + 160;
  const f = Object.assign({ p: 1, w: 1, i: 1, s: 1, e: 1, d: 1 }, S.set.kmf || {});
  const ml = S.set.kml || '';
  app.innerHTML = `<div class="mapbar"><select id="mlsel" class="fchip on"><option value="">Все линии</option>${KR.lines.map(l => `<option value="${l.id}"${ml === l.id ? ' selected' : ''}>${esc(l.h.split(':')[0])}</option>`).join('')}</select></div><div class="mapbar">${Object.keys(KT).map(t => `<button class="fchip${f[t] ? ' on' : ''}" data-t="${t}"><i style="background:${KT[t][1]}"></i>${KT[t][2].split(' ')[0]}</button>`).join('')}</div>
    <div class="mapwrap" id="mw"><svg id="msv"></svg>
      <div class="mapctl"><button id="zi">+</button><button id="zo">−</button><button id="zf" title="Вся карта">⤢</button><button id="zc" title="К 1950-м">◎</button></div></div>
    <div class="sheet hide" id="sh"></div>
    <p class="small muted" style="margin:6px 2px">По горизонтали — время. Двигайте карту пальцем, сводите и разводите двумя пальцами. Нажмите на точку, чтобы увидеть её связи.</p>`;
  const svg = $('#msv');
  const ticks = [-400, 1600, 1700, 1800, 1850, 1900, 1925, 1950, 1975, 2000];
  let g = ticks.map(t => { const x = (kX(t) + 30) * SC; return `<line x1="${x}" y1="0" x2="${x}" y2="${maxY}" class="tick"/><text x="${x + 3}" y="14" class="tkl">${t < 0 ? (-t) + ' до н. э.' : t}</text>`; }).join('');
  const vis = n => f[n.t] && (!ml || n.line === ml);
  KR.edges.forEach(([a, b, r]) => {
    if (!vis(KN[a]) || !vis(KN[b])) return;
    g += `<line data-a="${a}" data-b="${b}" x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}" stroke="${KREL[r][2]}" class="me${r === 'crit' ? ' dash' : ''}"/>`;
  });
  ns.forEach(n => {
    if (!vis(n)) return;
    const [x, y] = P[n.id];
    g += `<g class="mn" data-id="${n.id}"><circle cx="${x}" cy="${y}" r="${n.t === 'p' ? 7 : 5.5}" fill="${KT[n.t][1]}"/><text x="${x + 9}" y="${y + 4}" class="ml${n.t === 'p' || n.t === 's' || n.t === 'e' ? ' big' : ''}">${esc(kShort(n))}</text></g>`;
  });
  svg.innerHTML = g;
  const wrap = $('#mw'), rect = () => wrap.getBoundingClientRect();
  const vb = { x: 0, y: 0, w: maxX, h: maxY };
  const apply = () => { svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`); svg.classList.toggle('far', vb.h > 900); };
  const fit = () => {
    const r = rect(); vb.h = Math.min(maxY, 600); vb.w = vb.h * r.width / r.height;
    const vn = ns.filter(vis), med = a => a.sort((x, y) => x - y)[a.length >> 1];
    const my = med(vn.map(n => P[n.id][1])) || maxY / 2, mx = med(vn.map(n => P[n.id][0])) || (kX(1950) + 30) * SC;
    vb.x = mx - vb.w / 2; vb.y = Math.max(0, my - vb.h / 2); apply();
  };
  const all = () => { const r = rect(); const s = Math.max(maxX / r.width, maxY / r.height); vb.w = r.width * s; vb.h = r.height * s; vb.x = 0; vb.y = 0; apply(); };
  const zoom = (k, px, py) => { const r = rect(); px = px == null ? r.width / 2 : px; py = py == null ? r.height / 2 : py; const mx = vb.x + vb.w * px / r.width, my = vb.y + vb.h * py / r.height; vb.w *= k; vb.h *= k; vb.x = mx - vb.w * px / r.width; vb.y = my - vb.h * py / r.height; apply(); };
  KMAP && KMAP.saved ? (Object.assign(vb, KMAP.saved), apply()) : fit();
  KMAP = { vb, P, apply, rect };
  $('#zi').onclick = () => zoom(.7); $('#zo').onclick = () => zoom(1 / .7); $('#zf').onclick = all; $('#zc').onclick = fit;
  wrap.addEventListener('wheel', e => { e.preventDefault(); const r = rect(); zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  const pts = new Map(); let moved = 0, pinch = null;
  wrap.addEventListener('pointerdown', e => { if (e.target.closest('.mapctl')) return; wrap.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } });
  wrap.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; const p = pts.get(e.pointerId), r = rect();
    if (pts.size === 1) { const dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy); vb.x -= dx * vb.w / r.width; vb.y -= dy * vb.h / r.height; apply(); }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); zoom(pinch / d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); pinch = d; moved = 99; }
  });
  const up = e => {
    const was = pts.size; pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
    if (was === 1 && moved < 8) { const el = document.elementFromPoint(e.clientX, e.clientY); const nd = el && el.closest('.mn'); kSelect(nd ? nd.dataset.id : null); }
    KMAP.saved = Object.assign({}, vb);
  };
  wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', e => { pts.delete(e.pointerId); pinch = null; });
  $('#mlsel').onchange = e => { S.set.kml = e.target.value; save(); KMAP.saved = null; vKMap(); };
  app.querySelectorAll('button.fchip').forEach(b => b.onclick = () => { f[b.dataset.t] = f[b.dataset.t] ? 0 : 1; S.set.kmf = f; save(); KMAP.saved = Object.assign({}, vb); vKMap(); });
}
function kSelect(id) {
  const svg = $('#msv'), sh = $('#sh'); if (!svg) return;
  svg.classList.toggle('sel', !!id);
  svg.querySelectorAll('.on').forEach(e => e.classList.remove('on'));
  if (!id) { sh.classList.add('hide'); return; }
  const nb = new Set([id]); (KADJ[id] || []).forEach(e => nb.add(e.id));
  svg.querySelectorAll('.mn').forEach(g => { if (nb.has(g.dataset.id)) g.classList.add('on'); });
  svg.querySelectorAll('.me').forEach(l => { if (l.dataset.a === id || l.dataset.b === id) l.classList.add('on'); });
  if (KMAP && KMAP.P) {
    const pts = [...nb].map(x => KMAP.P[x]).filter(Boolean), xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
    const r = KMAP.rect(), vb = KMAP.vb, bw = Math.max(...xs) - Math.min(...xs) + 140, bh = Math.max(...ys) - Math.min(...ys) + 60;
    const k = Math.max(bw / r.width, bh / (r.height * .55), .9); vb.w = r.width * k; vb.h = r.height * k;
    vb.x = Math.min(...xs) - 30 - (vb.w - bw) / 2; vb.y = Math.min(...ys) - 30; KMAP.apply(); KMAP.saved = Object.assign({}, vb);
  }
  const n = KN[id];
  sh.innerHTML = `${kChip(n.t)} <b>${esc(n.h)}</b><div class="small muted">${esc(n.y || '')}${n.tag ? ' · ' + esc(n.tag) : ''}</div><div class="small" style="margin-top:6px">${kText(n.key[0])}</div><div class="btns"><a class="btn" href="#/k/${id}">Открыть страницу</a><button class="btn ghost" id="shx">Закрыть</button></div>`;
  sh.classList.remove('hide'); $('#shx').onclick = () => kSelect(null);
}

/* ---------- карточки ---------- */
function vKCards() {
  setTitle('Карточки', true);
  const k = kS(); const allDue = kDue(); const q = shuffle(allDue).slice(0, 20); let i = 0, good = 0;
  if (!q.length) { app.innerHTML = `<div class="card"><h2>Сегодня повторять нечего</h2><p>Карточки появляются, когда вы открываете страницы «Кругозора». Первое повторение — на следующий день. Термины, имена и даты из «Справочника» можно добавить в карточки на экране «Справочник».</p><a class="btn block" href="#/k">К «Кругозору»</a></div>`; return; }
  const show = () => {
    if (i >= q.length) { app.innerHTML = `<div class="card" style="text-align:center"><div class="timer">${good}/${q.length}</div><p>Повторение закончено.</p><a class="btn block" href="#/k">К «Кругозору»</a></div>`; return; }
    const R = KREF[q[i]], n = R ? { id: q[i], h: R.h, key: [R.d] } : KN[q[i]], rev = !R && kRevOk(n) && Math.random() < .4;
    const front = R ? `<div class="card flash"><span class="tchip" style="background:${KREFK[R.k][1]}">${KREFK[R.k][0]}</span><h2 style="font-size:22px;margin:8px 0 4px">${esc(R.h)}</h2><p class="small" style="margin-top:14px">${KREFK[R.k][2]}</p>` : rev ? `<div class="card flash">${kChip(n.t)}<p class="small muted" style="margin:10px 0 2px">Кто или что это?</p><h2 style="font-size:19px;margin:4px 0">${esc(n.tag)}</h2><div class="small muted">${esc(n.y || '')}</div>
      <ul class="small" style="margin:10px 0 0;padding-left:18px">${n.key.slice(0, 2).map(x => `<li>${esc(kMask(x, n))}</li>`).join('')}</ul>
      <p class="small" style="margin-top:12px">Назовите имя или понятие и вспомните, почему это важно.</p>`
      : `<div class="card flash">${kChip(n.t)}<h2 style="font-size:22px;margin:8px 0 4px">${esc(n.h)}</h2><div class="small muted">${esc(n.y || '')}</div>
      <p class="small" style="margin-top:14px">Вспомните главное: кто это или что это, с кем связано, почему важно.</p>`;
    app.innerHTML = `<div class="prog">${q.map((_, j) => `<i class="${j < i ? 'd' : j === i ? 'c' : ''}"></i>`).join('')}</div>${allDue.length > q.length && i === 0 ? `<p class="small muted">Сегодня к повторению ${allDue.length}; здесь первые 20, остальные можно повторить следующим заходом.</p>` : ''}
      ${front}<div id="ans"></div><button class="btn block" id="sh">Показать ответ</button></div>`;
    $('#sh').onclick = () => {
      $('#ans').innerHTML = `${rev ? `<h2 style="font-size:21px;margin:10px 0 6px">${esc(n.h)}</h2>` : ''}<div class="keybox"><ul>${n.key.map(x => `<li>${kText(x)}</li>`).join('')}</ul></div>${R ? `<div class="small">${R.q.map(x => `<a href="#/q/${x}">№ ${x}</a>`).join(' · ')}</div>` : `<a class="small" href="#/k/${n.id}">Открыть страницу целиком</a>`}
        <div class="grade"><button class="g0" data-g="0">Не вспомнил</button><button class="g1" data-g="1">С трудом</button><button class="g2" data-g="2">Помню</button></div>`;
      $('#sh').remove();
      app.querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
        const g = +b.dataset.g, c = k.cd[n.id] || (k.cd[n.id] = { st: 0 });
        if (g === 0) { c.st = 0; c.due = addDays(1); } else if (g === 1) c.due = addDays(IV[c.st]); else { c.st = Math.min(c.st + 1, IV.length - 1); c.due = addDays(IV[c.st]); good++; }
        save(); i++; show();
      });
    };
    window.scrollTo(0, 0);
  };
  show();
}

/* ---------- тесты (общие для «Кругозора» и «Логики») ---------- */
function kTestScreen(title, items, key, store, back) {
  setTitle(title, true);
  const lv = S.set['tl_' + key] || 0;
  const cnt = l => items.filter(x => !l || x.lv === l).length;
  const best = l => store[key + ':' + l];
  app.innerHTML = `<div class="card"><h2>Уровень</h2><div class="lvl">${[[1, 'Разминка'], [2, 'Подумать'], [3, 'Сложно'], [0, 'Вперемешку']].map(([l, t]) => `<button class="opt${lv === l ? ' sel' : ''}" data-l="${l}"><b>${t}</b> <span class="small muted">· ${cnt(l)} заданий${best(l) != null ? ' · лучший результат ' + best(l) + '%' : ''}</span></button>`).join('')}</div>
    <button class="btn block" id="go">Начать (до 10 заданий)</button></div><div id="tm"></div>`;
  app.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { S.set['tl_' + key] = +b.dataset.l; save(); kTestScreen(title, items, key, store, back); });
  $('#go').onclick = () => {
    const pool = shuffle(items.filter(x => !lv || x.lv === lv)).slice(0, 10);
    app.innerHTML = '<div id="tm"></div>';
    runItems(pool, $('#tm'), pct => {
      store[key + ':' + lv] = Math.max(store[key + ':' + lv] || 0, pct); save();
      $('#tm').innerHTML = `<div class="card" style="text-align:center"><div class="timer" style="font-size:52px">${pct}%</div><p>${pct >= 70 ? 'Хороший результат.' : 'Стоит перечитать страницы, к которым ведут ссылки в заданиях.'}</p>
        <div class="btns"><a class="btn sec" href="${back}">Назад</a><button class="btn" id="again">Ещё раз</button></div></div>`;
      $('#again').onclick = () => kTestScreen(title, items, key, store, back);
    });
  };
}

/* ---------- связь с билетами и поиском ---------- */
function kRelatedHtml(n) {
  const tbs = kTablesFor(n), th = tbs.length ? `<div class="card small"><b>Сравнительные таблицы:</b> ${tbs.map(tb => `<a class="xref" href="#/k/cmp/${tb.id}">${esc(tb.h)}</a>`).join(' · ')}</div>` : '';
  const ns = KR.nodes.filter(x => x.q && x.q.includes(n)); if (!ns.length) return th;
  return th + `<div class="card small"><b>Подробнее в «Кругозоре»:</b> ${ns.map(x => `<a class="xref" href="#/k/${x.id}">${esc(kShort(x))}</a>`).join(' · ')}</div>`;
}
function kSearch(term, hl) {
  const out = [];
  KR.nodes.forEach(n => {
    const t = [n.h, n.tag || '', n.key.join(' '), n.p.join(' ')].join(' ');
    const p = t.toLowerCase().indexOf(term); if (p < 0) return;
    const frag = (p > 60 ? '…' : '') + t.slice(Math.max(0, p - 60), p + 110).replace(/\[\[[\w-]+\|?([^\]]*)\]\]/g, '$1') + '…';
    out.push(`<div class="it"><a href="#/k/${n.id}" class="h" style="text-decoration:none">${kChip(n.t)} ${hl(n.h)}</a><div class="small">${hl(frag)}</div></div>`);
  });
  KR.logic.ch.forEach(c => {
    const t = [c.h, c.key.join(' '), c.p.join(' ')].join(' '); const p = t.toLowerCase().indexOf(term); if (p < 0) return;
    out.push(`<div class="it"><a href="#/l/${c.id}" class="h" style="text-decoration:none"><span class="tchip" style="background:var(--accent2)">Логика</span> ${hl(c.h)}</a></div>`);
  });
  return out;
}
function kHomeLines() {
  if (!KR.lines.length) return '';
  const k = kS(), L = lS();
  const rows = KR.lines.map(l => { const ns = kLineNodes(l.id), rd = ns.filter(n => k.rd[n.id]).length; return `<a class="lrow" href="#/k/line/${l.id}"><span class="lt">${esc(l.h.split(':')[0])}</span><span class="bar"><i style="width:${100 * rd / ns.length}%;background:var(--accent2)"></i></span><small>${rd}/${ns.length}</small></a>`; });
  const lr = KR.logic.ch.filter(c => L.rd[c.id]).length;
  rows.push(`<a class="lrow" href="#/l"><span class="lt">Логика</span><span class="bar"><i style="width:${100 * lr / KR.logic.ch.length}%;background:var(--ok)"></i></span><small>${lr}/${KR.logic.ch.length}</small></a>`);
  const nn = Object.keys(nS()).length;
  if (nn) rows.push(`<a class="lrow" href="#/k/notes"><span class="lt">★ Мои заметки</span><span class="bar" style="background:none"></span><small>${nn}</small></a>`);
  return `<div class="sect">Кругозор и логика</div><div class="card tasks">${rows.join('')}</div>`;
}

/* =================== ЛОГИКА =================== */
const LTR = {
  tt: ['Таблицы истинности', 'Заполните последний столбец таблицы для случайной формулы', 'l-prop'],
  syl: ['Силлогизмы', 'Следует ли заключение? Какое правило нарушено?', 'l-syllogism'],
  sq: ['Логический квадрат', 'Истинно, ложно или неопределённо?', 'l-judgment'],
  arg: ['Правильно ли рассуждение?', 'Modus ponens, modus tollens и типичные ошибки', 'l-prop'],
  fm: ['Перевод на язык логики', 'Выберите формулу логики предикатов для фразы', 'l-pred-formal'],
  mdl: ['Истинно ли в модели?', 'Маленький мир и формула: проверьте истинность', 'l-pred-sem'],
  fal: ['Найдите ошибку', 'Какая логическая ошибка или уловка в рассуждении?', 'l-fallacies'],
  bay: ['Вероятность после теста', 'Задачи на теорему Байеса в естественных частотах', 'l-bayes']
};
function vLHome() {
  setTitle('Логика'); const L = lS();
  const rd = KR.logic.ch.filter(c => L.rd[c.id]).length;
  let h = `<div class="card small">Классическая логика с нуля: главы читаются по порядку, тренажёры сами составляют задания и проверяют ответ — их можно решать бесконечно.</div>`;
  h += `<div class="card"><h2>Главы · прочитано ${rd} из ${KR.logic.ch.length}</h2><div class="tlist">${KR.logic.ch.map((c, i) => (c.id === 'l-pred-intro' ? `<div class="sect" style="margin:14px 0 4px">Блок 2 · логика предикатов и модальная логика</div>` : c.id === 'l-paradox' ? `<div class="sect" style="margin:14px 0 4px">Блок 3 · парадоксы, Гёдель, вероятность, аргументация</div>` : '') + `<a href="#/l/${c.id}"><span class="num${L.rd[c.id] ? ' l2' : ''}">${i + 1}</span><span>${esc(c.h)}</span></a>`).join('')}</div></div>`;
  h += `<div class="card"><h2>Тренажёры</h2><div class="tlist">${Object.keys(LTR).map(k => { const x = L.x[k]; return `<a href="#/l/x/${k}"><span class="num">∴</span><span>${LTR[k][0]}<br><span class="small muted">${LTR[k][1]}${x ? ` · решено ${x.n}, верно ${x.ok}` : ''}</span></span></a>`; }).join('')}</div></div>`;
  h += `<a class="btn block" href="#/l/t">Тест по логике (${KR.logic.tests.length} заданий)</a>`;
  app.innerHTML = h;
}
function vLChapter(id) {
  const c = LN[id]; if (!c) return vLHome();
  const L = lS(); if (!L.rd[id]) { L.rd[id] = iso(today()); save(); }
  setTitle('Логика · глава ' + (c.ord + 1), true);
  let h = `<div class="qhead"><h2>${esc(c.h)}</h2></div><div class="keybox"><div class="tag">Коротко</div><ul>${c.key.map(x => `<li>${kText(x)}</li>`).join('')}</ul></div>`;
  h += `<div class="k">${kParas(c.p, c.ins)}</div>`;
  const tr = Object.keys(LTR).filter(k => LTR[k][2] === id || (id === 'l-immediate' && k === 'sq'));
  if (tr.length) h += `<div class="btns">${tr.map(k => `<a class="btn" href="#/l/x/${k}">∴ ${LTR[k][0]}</a>`).join('')}</div>`;
  h += kSrc(c);
  const ch = KR.logic.ch, i = c.ord;
  h += noteBox('l:' + id);
  h += `<div class="pager">${i > 0 ? `<a href="#/l/${ch[i - 1].id}">‹ ${esc(ch[i - 1].h)}</a>` : '<span></span>'}${i < ch.length - 1 ? `<a href="#/l/${ch[i + 1].id}">${esc(ch[i + 1].h)} ›</a>` : '<span></span>'}</div>`;
  app.innerHTML = h; window.scrollTo(0, 0); noteBind('l:' + id, c.h);
}
function lScore(kind, ok) { const L = lS(); const x = L.x[kind] || (L.x[kind] = { n: 0, ok: 0 }); x.n++; if (ok) x.ok++; save(); return x; }
function lHead(kind, extra) { const x = lS().x[kind]; return `<div class="row2" style="margin:6px 0 10px"><span class="small muted">${x ? `Решено: ${x.n} · верно: ${x.ok}` : 'Первое задание'}</span><a class="small" href="#/l/${LTR[kind][2]}">Теория</a></div>${extra || ''}`; }
const pick = a => a[Math.floor(Math.random() * a.length)];
const cap = s => s[0].toUpperCase() + s.slice(1);

/* --- таблицы истинности --- */
const OPS = { '∧': (a, b) => a && b, '∨': (a, b) => a || b, '→': (a, b) => !a || b, '↔': (a, b) => a === b };
function ttGen(vars) {
  for (let t = 0; t < 200; t++) {
    const g = d => {
      if (d <= 0 || (d < 2 && Math.random() < .3)) return Math.random() < .2 ? { o: '¬', a: { v: pick(vars) } } : { v: pick(vars) };
      if (Math.random() < .15) return { o: '¬', a: g(d - 1) };
      return { o: pick(['∧', '∨', '→', '→', '↔']), a: g(d - 1), b: g(d - 1) };
    };
    const f = g(vars.length === 2 ? 2 : 3);
    const str = ttStr(f, true), used = new Set(str.match(/[pqr]/g));
    if (used.size === vars.length && str.length >= 7 && str.length <= 34 && !str.includes('¬¬') && ttNice(f)) return f;
  }
  return { o: '→', a: { v: 'p' }, b: { v: 'q' } };
}
function ttNice(f) { if (f.v) return true; if (f.o === '¬') return ttNice(f.a); const a = ttStr(f.a), b = ttStr(f.b); if (a === b || a === '¬' + b || b === '¬' + a) return false; return ttNice(f.a) && ttNice(f.b); }
function ttStr(f, top) { if (f.v) return f.v; if (f.o === '¬') return '¬' + ttStr(f.a); const s = ttStr(f.a) + ' ' + f.o + ' ' + ttStr(f.b); return top ? s : '(' + s + ')'; }
function ttEval(f, e) { if (f.v) return e[f.v]; if (f.o === '¬') return !ttEval(f.a, e); return OPS[f.o](ttEval(f.a, e), ttEval(f.b, e)); }
function vLTT() {
  const vn = S.set.ttv || 2, vars = ['p', 'q', 'r'].slice(0, vn);
  const f = ttGen(vars), rows = [];
  for (let i = 0; i < (1 << vn); i++) { const e = {}; vars.forEach((v, k) => e[v] = !((i >> (vn - 1 - k)) & 1)); rows.push(e); }
  const ans = rows.map(() => null);
  setTitle('Таблицы истинности', true);
  const draw = (done) => {
    const right = rows.map(e => ttEval(f, e));
    let h = lHead('tt', `<div class="seg" style="position:static"><a href="javascript:void 0" data-v="2" class="${vn === 2 ? 'on' : ''}">p, q</a><a href="javascript:void 0" data-v="3" class="${vn === 3 ? 'on' : ''}">p, q, r</a></div>`);
    h += `<p style="font-weight:600;margin:12px 0 6px">Заполните последний столбец. Нажимайте на клетку: И → Л.</p><div class="formula">${esc(ttStr(f, true))}</div>`;
    h += `<table class="tt"><tr>${vars.map(v => `<th>${v}</th>`).join('')}<th>результат</th></tr>${rows.map((e, i) => `<tr>${vars.map(v => `<td>${e[v] ? 'И' : 'Л'}</td>`).join('')}<td class="cell${done ? (ans[i] === right[i] ? ' right' : ' wrong') : ''}" data-i="${i}">${ans[i] == null ? '?' : ans[i] ? 'И' : 'Л'}${done && ans[i] !== right[i] ? ` <span class="small">(${right[i] ? 'И' : 'Л'})</span>` : ''}</td></tr>`).join('')}</table>`;
    if (!done) h += `<button class="btn block" id="chk" ${ans.includes(null) ? 'disabled style="opacity:.5"' : ''}>Проверить</button>`;
    else {
      const ok = ans.every((a, i) => a === right[i]), kind = right.every(Boolean) ? 'тавтология — истинна при любых значениях' : right.every(x => !x) ? 'противоречие — ложна при любых значениях' : 'выполнимая формула — истинна при одних значениях и ложна при других';
      h += `<div class="fb ${ok ? 'ok' : 'no'}"><b>${ok ? 'Верно.' : 'Есть ошибки — правильные значения в скобках.'}</b> Эта формула — ${kind}. Напоминание: импликация ложна только при «И → Л».</div><button class="btn block" id="nx">Следующая формула</button>`;
    }
    app.innerHTML = h;
    app.querySelectorAll('[data-v]').forEach(a => a.onclick = () => { S.set.ttv = +a.dataset.v; save(); vLTT(); });
    if (!done) {
      app.querySelectorAll('.cell').forEach(c => c.onclick = () => { const i = +c.dataset.i; ans[i] = ans[i] === null ? true : !ans[i]; draw(false); });
      const b = $('#chk'); if (b && !ans.includes(null)) b.onclick = () => { lScore('tt', ans.every((a, i) => a === right[i])); draw(true); };
    } else $('#nx').onclick = vLTT;
  };
  draw(false);
}

/* --- силлогизмы --- */
const SYL_FIG = { 1: [['M', 'P'], ['S', 'M']], 2: [['P', 'M'], ['S', 'M']], 3: [['M', 'P'], ['M', 'S']], 4: [['P', 'M'], ['M', 'S']] };
const SYL_NAMES = { '1AAA': 'Barbara', '1EAE': 'Celarent', '1AII': 'Darii', '1EIO': 'Ferio', '1AAI': 'Barbari', '1EAO': 'Celaront', '2EAE': 'Cesare', '2AEE': 'Camestres', '2EIO': 'Festino', '2AOO': 'Baroco', '2EAO': 'Cesaro', '2AEO': 'Camestrop', '3AAI': 'Darapti', '3IAI': 'Disamis', '3AII': 'Datisi', '3EAO': 'Felapton', '3OAO': 'Bocardo', '3EIO': 'Ferison', '4AAI': 'Bramantip', '4AEE': 'Camenes', '4IAI': 'Dimaris', '4EAO': 'Fesapo', '4EIO': 'Fresison', '4AEO': 'Camenop' };
const SYL_RULES = [
  'Средний термин не распределён ни в одной посылке',
  'Термин распределён в заключении, но не распределён в посылке',
  'Обе посылки отрицательные — заключение не следует',
  'Одна посылка отрицательная, а заключение утвердительное',
  'Обе посылки утвердительные, а заключение отрицательное',
  'Обе посылки частные — заключение не следует',
  'Одна посылка частная, а заключение общее'
];
const distS = t => t === 'A' || t === 'E', distP = t => t === 'E' || t === 'O', neg = t => t === 'E' || t === 'O', part = t => t === 'I' || t === 'O';
function sylRules(fig, m) {
  const [M1, M2] = SYL_FIG[fig], [a, b, c] = m, v = [];
  const d = (t, prem, term) => (prem[0] === term && distS(t)) || (prem[1] === term && distP(t));
  if (!d(a, M1, 'M') && !d(b, M2, 'M')) v.push(0);
  if ((distS(c) && !d(b, M2, 'S')) || (distP(c) && !d(a, M1, 'P'))) v.push(1);
  if (neg(a) && neg(b)) v.push(2);
  else if ((neg(a) || neg(b)) && !neg(c)) v.push(3);
  if (!neg(a) && !neg(b) && neg(c)) v.push(4);
  if (part(a) && part(b)) v.push(5);
  else if ((part(a) || part(b)) && !part(c)) v.push(6);
  return v;
}
function sylValidBrute(fig, m) {
  const [M1, M2] = SYL_FIG[fig], bit = { S: 1, M: 2, P: 4 };
  const tru = (t, x, y, reg) => {
    const has = f => reg.some(r => f(r));
    if (t === 'A') return !has(r => (r & bit[x]) && !(r & bit[y]));
    if (t === 'E') return !has(r => (r & bit[x]) && (r & bit[y]));
    if (t === 'I') return has(r => (r & bit[x]) && (r & bit[y]));
    return has(r => (r & bit[x]) && !(r & bit[y]));
  };
  for (let mask = 0; mask < 256; mask++) {
    const reg = []; for (let r = 0; r < 8; r++) if (mask & (1 << r)) reg.push(r);
    if (!['S', 'M', 'P'].every(x => reg.some(r => r & bit[x]))) continue;
    if (tru(m[0], M1[0], M1[1], reg) && tru(m[1], M2[0], M2[1], reg) && !tru(m[2], 'S', 'P', reg)) return false;
  }
  return true;
}
const SYL_FAKE = [['глоки', 'глоками'], ['тирны', 'тирнами'], ['бранды', 'брандами'], ['смурки', 'смурками'], ['фрины', 'фринами'], ['зурки', 'зурками'], ['ловры', 'ловрами'], ['кваны', 'кванами'], ['дромы', 'дромами'], ['пельты', 'пельтами']];
const SYL_REAL = [['поэты', 'поэтами'], ['люди', 'людьми'], ['философы', 'философами'], ['учёные', 'учёными'], ['лингвисты', 'лингвистами'], ['птицы', 'птицами'], ['животные', 'животными'], ['рыбы', 'рыбами'], ['металлы', 'металлами'], ['проводники', 'проводниками'], ['сонеты', 'сонетами'], ['стихотворения', 'стихотворениями'], ['романы', 'романами'], ['студенты', 'студентами'], ['музыканты', 'музыкантами']];
function sylSent(t, X, Y) { return t === 'A' ? `Все ${X[0]} являются ${Y[1]}` : t === 'E' ? `Никакие ${X[0]} не являются ${Y[1]}` : t === 'I' ? `Некоторые ${X[0]} являются ${Y[1]}` : `Некоторые ${X[0]} не являются ${Y[1]}`; }
function vLSyl() {
  const mode = S.set.sylm || 1;
  const valid = []; [1, 2, 3, 4].forEach(f => 'AEIO'.split('').forEach(a => 'AEIO'.split('').forEach(b => 'AEIO'.split('').forEach(c => { if (!sylRules(f, a + b + c).length) valid.push([f, a + b + c]); }))));
  let fig, m;
  if (Math.random() < .5) [fig, m] = pick(valid);
  else { do { fig = 1 + Math.floor(Math.random() * 4); m = [0, 0, 0].map(() => pick('AEIO'.split(''))).join(''); } while (!sylRules(fig, m).length || (mode < 3 && Math.random() < .3 && sylRules(fig, m).length > 2)); }
  const pool = shuffle(mode === 1 ? SYL_FAKE : SYL_REAL), T = { S: pool[0], M: pool[1], P: pool[2] };
  const [M1, M2] = SYL_FIG[fig], viol = sylRules(fig, m), ok = !viol.length;
  const lines = [sylSent(m[0], T[M1[0]], T[M1[1]]), sylSent(m[1], T[M2[0]], T[M2[1]]), sylSent(m[2], T.S, T.P)];
  setTitle('Силлогизмы', true);
  let h = lHead('syl', `<div class="seg" style="position:static">${[[1, 'Условные слова'], [2, 'Настоящие'], [3, '+ правило']].map(([k, t]) => `<a href="javascript:void 0" data-sm="${k}" class="${mode === k ? 'on' : ''}">${t}</a>`).join('')}</div>`);
  h += `<div class="syl"><p>${esc(lines[0])}.</p><p>${esc(lines[1])}.</p><p class="concl">Следовательно, ${esc(lines[2][0].toLowerCase() + lines[2].slice(1))}.</p></div>
    <p style="font-weight:600">Следует ли заключение из посылок?</p><div class="btns"><button class="btn" data-a="1">Да, следует</button><button class="btn sec" data-a="0">Нет</button></div><div id="fbx"></div>`;
  app.innerHTML = h;
  app.querySelectorAll('[data-sm]').forEach(a => a.onclick = () => { S.set.sylm = +a.dataset.sm; save(); vLSyl(); });
  const info = `Фигура ${fig}, модус ${m}${SYL_NAMES[fig + m] ? ' — ' + SYL_NAMES[fig + m] : ''}.`;
  const finish = (good, extra) => { lScore('syl', good); $('#fbx').innerHTML = `<div class="fb ${good ? 'ok' : 'no'}"><b>${good ? 'Верно.' : 'Не совсем.'}</b> ${ok ? 'Заключение следует. ' : 'Заключение не следует: ' + viol.map(v => SYL_RULES[v].toLowerCase()).join('; ') + '. '}${info}${extra || ''}${mode > 1 ? ' Обратите внимание: правильность формы не зависит от того, истинны ли утверждения по смыслу.' : ''}</div><button class="btn block" id="nx">Следующий</button>`; $('#nx').onclick = vLSyl; };
  app.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    app.querySelectorAll('[data-a]').forEach(x => x.disabled = true);
    const said = b.dataset.a === '1';
    if (said !== ok) return finish(false);
    if (ok || mode < 3) return finish(true);
    const opts = shuffle([viol[0]].concat(shuffle([0, 1, 2, 3, 4, 5, 6].filter(x => !viol.includes(x))).slice(0, 3)));
    $('#fbx').innerHTML = `<p style="font-weight:600;margin-top:12px">Верно, не следует. Какое правило нарушено?</p>${opts.map(o => `<button class="opt" data-r="${o}">${SYL_RULES[o]}</button>`).join('')}`;
    app.querySelectorAll('[data-r]').forEach(x => x.onclick = () => finish(viol.includes(+x.dataset.r)));
  });
}

/* --- логический квадрат --- */
const SQ_NAME = { A: 'общеутвердительное', E: 'общеотрицательное', I: 'частноутвердительное', O: 'частноотрицательное' };
function sqVal(x, v, y) {
  if (x === y) return v;
  const contra = { A: 'O', O: 'A', E: 'I', I: 'E' };
  if (contra[x] === y) return !v;
  const t = { 'A1': { E: false, I: true }, 'A0': {}, 'E1': { A: false, O: true }, 'E0': {}, 'I1': { E: false }, 'I0': { E: true, A: false, O: true }, 'O1': { A: false }, 'O0': { A: true, E: false, I: true } }[x + (v ? 1 : 0)];
  if (y in t) return t[y];
  // через противоречащее
  return null;
}
function vLSq() {
  const pool = shuffle(SYL_REAL), X = pool[0], Y = pool[1];
  const x = pick('AEIO'.split('')), v = Math.random() < .5, y = pick('AEIO'.split('').filter(t => t !== x));
  const r = sqVal(x, v, y);
  setTitle('Логический квадрат', true);
  app.innerHTML = lHead('sq') + `<div class="syl"><p>Известно: суждение «${esc(sylSent(x, X, Y))}» <b>${v ? 'истинно' : 'ложно'}</b>.</p><p class="concl">Что можно сказать о суждении «${esc(sylSent(y, X, Y))}»?</p></div>
    <div class="btns"><button class="btn" data-a="1">Истинно</button><button class="btn" data-a="0">Ложно</button></div><button class="btn sec block" data-a="n">Неопределённо</button><div id="fbx"></div>`;
  const rel = { AO: 'противоречие', OA: 'противоречие', EI: 'противоречие', IE: 'противоречие', AE: 'противоположность', EA: 'противоположность', IO: 'подпротивоположность', OI: 'подпротивоположность', AI: 'подчинение (общее → частное)', IA: 'подчинение (частное → общее)', EO: 'подчинение (общее → частное)', OE: 'подчинение (частное → общее)' }[x + y];
  app.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    app.querySelectorAll('[data-a]').forEach(q => q.disabled = true);
    const a = b.dataset.a, good = (a === 'n' && r === null) || (a === '1' && r === true) || (a === '0' && r === false);
    lScore('sq', good);
    $('#fbx').innerHTML = `<div class="fb ${good ? 'ok' : 'no'}"><b>${good ? 'Верно.' : 'Не совсем.'}</b> Ответ: ${r === null ? 'неопределённо' : r ? 'истинно' : 'ложно'}. Первое суждение — ${x} (${SQ_NAME[x]}), второе — ${y} (${SQ_NAME[y]}); отношение: ${rel}.</div><button class="btn block" id="nx">Следующее</button>`;
    $('#nx').onclick = vLSq;
  });
}

/* --- правильно ли рассуждение --- */
const ARG_IF = [
  ['идёт дождь', 'дождь не идёт', 'асфальт мокрый', 'асфальт не мокрый'],
  ['число делится на 4', 'число не делится на 4', 'число чётное', 'число нечётное'],
  ['студент сдал все экзамены', 'студент сдал не все экзамены', 'он получает стипендию', 'он не получает стипендию'],
  ['Сократ — человек', 'Сократ не человек', 'Сократ смертен', 'Сократ бессмертен'],
  ['металл нагревают', 'металл не нагревают', 'он расширяется', 'он не расширяется'],
  ['теория верна', 'теория неверна', 'предсказание сбудется', 'предсказание не сбудется'],
  ['стихотворение — классический сонет', 'стихотворение — не классический сонет', 'в нём четырнадцать строк', 'в нём не четырнадцать строк'],
  ['гипотеза научная', 'гипотеза ненаучная', 'её можно опровергнуть опытом', 'её нельзя опровергнуть опытом'],
  ['слово стоит в начале предложения', 'слово стоит не в начале предложения', 'оно пишется с прописной буквы', 'оно пишется со строчной буквы']
];
const ARG_OR = [
  ['он поедет поездом', 'он не поедет поездом', 'он полетит самолётом', 'он не полетит самолётом'],
  ['ошибка в данных', 'ошибки в данных нет', 'ошибка в программе', 'ошибки в программе нет'],
  ['текст отредактировал автор', 'автор текст не редактировал', 'текст отредактировал редактор', 'редактор текст не редактировал']
];
const ARG_FORMS = {
  MP: [1, 'Modus ponens', 'Если p, то q; p; следовательно, q.', (p, np, q) => `Если ${p}, то ${q}. ${cap(p)}. Следовательно, ${q}.`],
  MT: [1, 'Modus tollens', 'Если p, то q; не q; следовательно, не p.', (p, np, q, nq) => `Если ${p}, то ${q}. ${cap(nq)}. Следовательно, ${np}.`],
  AC: [0, 'Утверждение следствия (ошибка)', 'Если p, то q; q; следовательно, p. Следствие могло наступить по другой причине.', (p, np, q) => `Если ${p}, то ${q}. ${cap(q)}. Следовательно, ${p}.`],
  DA: [0, 'Отрицание основания (ошибка)', 'Если p, то q; не p; следовательно, не q. Следствие может наступить и без этого основания.', (p, np, q, nq) => `Если ${p}, то ${q}. ${cap(np)}. Следовательно, ${nq}.`],
  DS: [1, 'Дизъюнктивный силлогизм', 'p или q; не p; следовательно, q.', (p, np, q) => `${cap(p)} или ${q}. ${cap(np)}. Следовательно, ${q}.`],
  AD: [0, 'Утверждение одного из членов нестрогой дизъюнкции (ошибка)', 'p или q; p; следовательно, не q. При нестрогом «или» верны могут быть оба.', (p, np, q, nq) => `${cap(p)} или ${q}. ${cap(p)}. Следовательно, ${nq}.`]
};
function vLArg() {
  const k = pick(['MP', 'MT', 'AC', 'DA', 'MP', 'MT', 'AC', 'DA', 'DS', 'AD']), F = ARG_FORMS[k];
  const pr = pick(k === 'DS' || k === 'AD' ? ARG_OR : ARG_IF);
  const txt = F[3](...pr);
  setTitle('Правильно ли рассуждение?', true);
  app.innerHTML = lHead('arg') + `<div class="syl"><p>${esc(txt)}</p></div><p style="font-weight:600">Правильно ли построено рассуждение?</p>
    <div class="btns"><button class="btn" data-a="1">Правильно</button><button class="btn sec" data-a="0">Неправильно</button></div><div id="fbx"></div>`;
  app.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    app.querySelectorAll('[data-a]').forEach(q => q.disabled = true);
    const good = +b.dataset.a === F[0]; lScore('arg', good);
    const extra = pr[0] === 'теория верна' && k === 'AC' ? ' Именно так выглядит «подтверждение» теории её предсказанием — отсюда критика верификации у Поппера.' : pr[0] === 'теория верна' && k === 'MT' ? ' Это схема фальсификации по Попперу.' : '';
    $('#fbx').innerHTML = `<div class="fb ${good ? 'ok' : 'no'}"><b>${good ? 'Верно.' : 'Не совсем.'}</b> ${F[1]}: ${F[2]}${extra}</div><button class="btn block" id="nx">Следующее</button>`;
    $('#nx').onclick = vLArg;
  });
}


/* --- перевод на язык логики предикатов --- */
const FM_T = [['студент', 'студенты', 'студентами'], ['поэт', 'поэты', 'поэтами'], ['отличник', 'отличники', 'отличниками'], ['лингвист', 'лингвисты', 'лингвистами'], ['философ', 'философы', 'философами'], ['музыкант', 'музыканты', 'музыкантами'], ['учёный', 'учёные', 'учёными'], ['спортсмен', 'спортсмены', 'спортсменами']];
const FM_P = [
  [(S, P) => `Все ${S[1]} — ${P[1]}`, '∀x(S(x) → P(x))', ['∀x(S(x) ∧ P(x))', '∃x(S(x) → P(x))', '∀x(P(x) → S(x))'], 'С квантором общности — импликация: «для всякого x, если x — S, то x — P». Вариант с ∧ утверждает, что всё на свете — и S, и P; перестановка даёт обратное утверждение.'],
  [(S, P) => `Некоторые ${S[1]} — ${P[1]}`, '∃x(S(x) ∧ P(x))', ['∃x(S(x) → P(x))', '∀x(S(x) ∧ P(x))', '∃x S(x) ∧ ∃x P(x)'], 'С квантором существования — конъюнкция: есть предмет, который и S, и P. Вариант с → почти всегда тривиально истинен (подойдёт любой не-S); последний вариант не требует, чтобы S и P были одним и тем же предметом.'],
  [(S, P) => `Никакие ${S[1]} не являются ${P[2]}`, '¬∃x(S(x) ∧ P(x))', ['¬∀x(S(x) → P(x))', '∃x(S(x) ∧ ¬P(x))', '∀x(¬S(x) → P(x))'], 'Нет такого предмета, который был бы и S, и P. Равносильно: ∀x(S(x) → ¬P(x)). Формулы ¬∀x(S(x) → P(x)) и ∃x(S(x) ∧ ¬P(x)) означают лишь «не все S — P» (суждение O).'],
  [(S, P) => `Некоторые ${S[1]} не являются ${P[2]}`, '∃x(S(x) ∧ ¬P(x))', ['¬∃x(S(x) ∧ P(x))', '∃x(S(x) → ¬P(x))', '∀x(S(x) → ¬P(x))'], 'Есть S, который не P. Варианты с «никакие» (¬∃, ∀…¬) сильнее: они утверждают это обо всех S.'],
  [(S, P) => `Не все ${S[1]} — ${P[1]}`, '¬∀x(S(x) → P(x))', ['∀x(S(x) → ¬P(x))', '¬∃x(S(x) ∧ P(x))', '∀x(¬S(x) → ¬P(x))'], '«Не все» — отрицание общего утверждения; равносильно ∃x(S(x) ∧ ¬P(x)). Частая ошибка — прочитать «не все» как «никакие».'],
  [(S, P) => `Только ${S[1]} — ${P[1]}`, '∀x(P(x) → S(x))', ['∀x(S(x) → P(x))', '∃x(P(x) ∧ S(x))', '∀x(S(x) ∧ P(x))'], '«Только S являются P» = «всякий P есть S». Направление импликации переворачивается — коварное место перевода.']
];
const FM_R = [
  ['студент', 'книга', 'читал', 'Каждый студент читал какую-нибудь книгу', 'Есть книга, которую читали все студенты', 'Ни один студент не читал ни одной книги', 'Какой-то студент читал все книги'],
  ['учёный', 'статья', 'цитировал', 'Каждый учёный цитировал какую-нибудь статью', 'Есть статья, которую цитировали все учёные', 'Ни один учёный не цитировал ни одной статьи', 'Какой-то учёный цитировал все статьи'],
  ['поэт', 'поэма', 'знал наизусть', 'Каждый поэт знал наизусть какую-нибудь поэму', 'Есть поэма, которую все поэты знали наизусть', 'Ни один поэт не знал наизусть ни одной поэмы', 'Какой-то поэт знал наизусть все поэмы']
];
const FM_RF = ['∀x(S(x) → ∃y(O(y) ∧ R(x, y)))', '∃y(O(y) ∧ ∀x(S(x) → R(x, y)))', '¬∃x∃y(S(x) ∧ O(y) ∧ R(x, y))', '∃x(S(x) ∧ ∀y(O(y) → R(x, y)))'];
const FM_RE = ['У каждого S может быть своя книга: сначала ∀x, потом ∃y.', 'Один предмет на всех: сначала ∃y, потом ∀x. Отсюда следует первое прочтение, но не наоборот.', 'Нет ни одной пары «S — O», связанной отношением R.', 'Есть S, связанный с каждым O: сначала ∃x, потом ∀y.'];
function vLFm() {
  setTitle('Перевод на язык логики', true);
  let sent, legend, ok, opts, expl;
  if (Math.random() < .65) {
    const pp = shuffle(FM_T), S = pp[0], P = pp[1], k = Math.floor(Math.random() * FM_P.length), T = FM_P[k];
    sent = T[0](S, P); legend = `S(x): x — ${S[0]}; P(x): x — ${P[0]}`; ok = T[1]; opts = [T[1]].concat(T[2]); expl = T[3];
  } else {
    const R = pick(FM_R), k = Math.floor(Math.random() * 4);
    sent = R[3 + k]; legend = `S(x): x — ${R[0]}; O(y): y — ${R[1]}; R(x, y): x ${R[2]} y`; ok = FM_RF[k]; opts = FM_RF.slice(); expl = FM_RE[k];
  }
  const sh = shuffle(opts);
  app.innerHTML = lHead('fm') + `<div class="syl"><p>«${esc(sent)}»</p><p class="concl small">${esc(legend)}</p></div><p style="font-weight:600">Какая формула передаёт смысл фразы?</p>` +
    sh.map((o, i) => `<button class="opt fml" data-i="${i}">${esc(o)}</button>`).join('') + '<div id="fbx"></div>';
  app.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
    const good = sh[+b.dataset.i] === ok; lScore('fm', good);
    app.querySelectorAll('[data-i]').forEach((x, i) => { x.disabled = true; if (sh[i] === ok) x.classList.add('right'); });
    if (!good) b.classList.add('wrong');
    $('#fbx').innerHTML = `<div class="fb ${good ? 'ok' : 'no'}"><b>${good ? 'Верно.' : 'Не совсем.'}</b> ${esc(expl)}</div><button class="btn block" id="nx">Следующая фраза</button>`;
    $('#nx').onclick = vLFm;
  });
}

/* --- истинно ли в модели --- */
const MDL_F = [
  ['∀x P(x)', M => { const c = M.D.find(x => !M.P.has(x)); return [!c, c ? `${c} не обладает P — контрпример` : 'все предметы обладают P']; }],
  ['∃x (P(x) ∧ Q(x))', M => { const w = M.D.find(x => M.P.has(x) && M.Q.has(x)); return [!!w, w ? `свидетель — ${w}` : 'нет предмета, который был бы и P, и Q']; }],
  ['∀x (P(x) → Q(x))', M => { const c = M.D.find(x => M.P.has(x) && !M.Q.has(x)); return [!c, c ? `${c} — P, но не Q: контрпример` : 'каждый P является Q (или P пусто)']; }],
  ['∃x (P(x) ∧ ¬Q(x))', M => { const w = M.D.find(x => M.P.has(x) && !M.Q.has(x)); return [!!w, w ? `свидетель — ${w}: P, но не Q` : 'каждый P является Q']; }],
  ['¬∃x (P(x) ∧ Q(x))', M => { const w = M.D.find(x => M.P.has(x) && M.Q.has(x)); return [!w, w ? `${w} — и P, и Q, поэтому формула ложна` : 'нет предмета, который был бы и P, и Q']; }],
  ['∀x ∃y R(x, y)', M => { const c = M.D.find(x => !M.D.some(y => M.R.has(x + y))); return [!c, c ? `из ${c} не выходит ни одной стрелки` : 'из каждого предмета выходит хотя бы одна стрелка']; }],
  ['∃y ∀x R(x, y)', M => { const w = M.D.find(y => M.D.every(x => M.R.has(x + y))); return [!!w, w ? `в ${w} ведут стрелки от всех (включая его самого)` : 'нет предмета, в который ведут стрелки от всех предметов']; }],
  ['∃x R(x, x)', M => { const w = M.D.find(x => M.R.has(x + x)); return [!!w, w ? `${w} → ${w} — петля` : 'ни одной петли x → x']; }],
  ['∀x (P(x) → ∃y R(x, y))', M => { const c = M.D.find(x => M.P.has(x) && !M.D.some(y => M.R.has(x + y))); return [!c, c ? `${c} — P, но из него нет стрелок` : 'из каждого P выходит стрелка']; }],
  ['∀x ∀y (R(x, y) → R(y, x))', M => { const p = [...M.R].find(r => !M.R.has(r[1] + r[0])); return [!p, p ? `есть ${p[0]} → ${p[1]}, но нет ${p[1]} → ${p[0]}` : 'на каждую стрелку есть обратная']; }],
  ['∃x (Q(x) ∧ ∀y (P(y) → R(y, x)))', M => { const w = M.D.find(x => M.Q.has(x) && M.D.every(y => !M.P.has(y) || M.R.has(y + x))); return [!!w, w ? `${w} — Q, и в него ведут стрелки от всех P` : 'нет Q, в который вели бы стрелки от всех P']; }],
  ['∃x ∀y ¬R(y, x)', M => { const w = M.D.find(x => M.D.every(y => !M.R.has(y + x))); return [!!w, w ? `в ${w} не ведёт ни одна стрелка` : 'в каждый предмет ведёт хотя бы одна стрелка']; }]
];
function vLMdl() {
  setTitle('Истинно ли в модели?', true);
  const D = ['a', 'b', 'c'], sub = () => new Set(D.filter(() => Math.random() < .5));
  const M = { D, P: sub(), Q: sub(), R: new Set() };
  D.forEach(x => D.forEach(y => { if (Math.random() < .3) M.R.add(x + y); }));
  const F = pick(MDL_F), [val, why] = F[1](M);
  const arrows = [...M.R].sort().map(r => `${r[0]} → ${r[1]}`).join(', ') || 'нет ни одной';
  app.innerHTML = lHead('mdl') + `<div class="syl"><p class="small">Мир из трёх предметов: a, b, c. R(x, y) изображено стрелкой x → y.</p>
    <table class="tt" style="margin:6px 0"><tr><th>предмет</th><th>P</th><th>Q</th></tr>${D.map(x => `<tr><td>${x}</td><td>${M.P.has(x) ? '✓' : '—'}</td><td>${M.Q.has(x) ? '✓' : '—'}</td></tr>`).join('')}</table>
    <p class="small"><b>R:</b> ${arrows}</p></div>
    <div class="formula">${esc(F[0])}</div><div class="btns"><button class="btn" data-a="1">Истинно</button><button class="btn sec" data-a="0">Ложно</button></div><div id="fbx"></div>`;
  app.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    app.querySelectorAll('[data-a]').forEach(q => q.disabled = true);
    const good = (b.dataset.a === '1') === val; lScore('mdl', good);
    $('#fbx').innerHTML = `<div class="fb ${good ? 'ok' : 'no'}"><b>${good ? 'Верно.' : 'Не совсем.'}</b> Формула ${val ? 'истинна' : 'ложна'}: ${esc(why)}.</div><button class="btn block" id="nx">Следующая</button>`;
    $('#nx').onclick = vLMdl;
  });
}

/* --- найдите ошибку --- */
const FAL_N = ['Подмена тезиса', 'К личности', 'К авторитету', 'К большинству', 'К жалости', 'Соломенное чучело', 'Ложная дилемма', 'Скользкий склон', 'После этого — значит, вследствие этого', 'Порочный круг', 'Поспешное обобщение', 'К незнанию', 'Сам такой', 'Генетическая ошибка', '«Ни один настоящий шотландец»', 'Ложная аналогия', 'Ошибка игрока', 'От сказанного условно к безусловному'];
const FAL = [
  ['— Ваша статья о концепте слабая. — Да что вы понимаете, вы же не лингвист!', 1, 'Вместо разбора доводов статьи критикуют человека, который её оценивает.'],
  ['Эту гипотезу нельзя принимать всерьёз: её автор в молодости увлекался астрологией.', 1, 'Отвергают тезис из-за личности автора, а не из-за его содержания.', [13]],
  ['Известный физик сказал в интервью, что изучение литературы бесполезно. Значит, так и есть.', 2, 'Авторитет в одной области не делает человека знатоком в другой; к тому же мнение — не довод.'],
  ['Эту диету сейчас используют миллионы людей, так что она точно работает.', 3, 'Популярность мнения не свидетельствует о его истинности.'],
  ['Поставьте мне зачёт: я всю ночь не спал, у меня болела собака, и вообще у меня трудный семестр.', 4, 'Вызывают сочувствие вместо того, чтобы показать знания.'],
  ['— Нужно сократить количество отчётов для аспирантов. — То есть вы предлагаете вообще отменить контроль за наукой? Это безответственно!', 5, 'Опровергают искажённую, усиленную версию предложения, которую никто не высказывал.'],
  ['Теоретики уверяют, что язык влияет на мышление. Значит, по-ихнему, люди без слова для синего не видят синий цвет. Абсурд!', 5, 'Слабую, разумную версию гипотезы подменяют крайней, которую легко высмеять.'],
  ['Либо вы пишете диссертацию по моей методике, либо вообще не занимаетесь наукой.', 6, 'Предлагают только два варианта, хотя есть и другие.'],
  ['Вы либо с нами, либо против нас.', 6, 'Классическая ложная дилемма: исключают нейтральную или иную позицию.'],
  ['Если разрешить студентам пользоваться словарём на экзамене, потом они захотят интернет, потом готовые ответы, и в итоге диплом будет ничего не стоить.', 7, 'Цепочку «стоит начать — и всё рухнет» никто не обосновал по шагам.'],
  ['После того как в школе ввели новые учебники, выросло число двоечников. Значит, учебники виноваты.', 8, 'Последовательность во времени принимается за причинную связь; могли действовать другие причины.'],
  ['Я надел счастливый свитер — и сдал экзамен. Надену его и на следующий.', 8, 'Совпадение во времени ещё не причина.'],
  ['Эта книга достойна доверия, потому что в ней написана правда. А правда в ней потому, что книга достойна доверия.', 9, 'Тезис доказывается через довод, который сам опирается на тезис.'],
  ['Мои два знакомых филолога не умеют программировать. Филологи вообще не способны к точным наукам.', 10, 'Вывод обо всех сделан по двум случаям.'],
  ['Никто ещё не доказал, что телепатии не существует. Значит, она существует.', 11, 'Отсутствие опровержения не является доказательством.'],
  ['— Ты слишком много сидишь в телефоне. — А ты сам вчера весь вечер смотрел сериал!', 12, 'Даже если упрёк справедлив, он не отвечает на сказанное.'],
  ['Теория эволюции сомнительна: Дарвин был человеком своего викторианского времени.', 13, 'Об идее судят по происхождению, а не по доводам и данным.', [1]],
  ['Слово «кумир» происходит от названия идола, поэтому называть кумиром любимого поэта — кощунство.', 13, 'Этимология (происхождение слова) не определяет его нынешнего значения.'],
  ['— Ни один настоящий учёный не верит в гороскопы. — Но профессор N верит. — Значит, он не настоящий учёный.', 14, 'Определение «настоящего учёного» меняют задним числом, чтобы спасти обобщение от контрпримера.'],
  ['Государство — как семья, а в семье решения принимает старший. Значит, в государстве не нужны выборы.', 15, 'Из сходства в одном отношении выводят сходство в существенно другом.'],
  ['Мозг — это компьютер, а компьютер можно выключить и включить без потерь. Значит, и сознание можно «перезагрузить».', 15, 'Метафора принимается за тождество, и из неё делают далеко идущие выводы.'],
  ['В рулетке пять раз подряд выпало красное. Теперь точно выпадет чёрное — ставлю всё на него.', 16, 'Каждый запуск независим: рулетка не «помнит» прошлых результатов.'],
  ['У соседей родились три девочки подряд, так что четвёртым уж наверняка будет мальчик.', 16, 'Вероятность для каждого рождения не зависит от предыдущих.'],
  ['Врач советует пить больше воды. Значит, чем больше воды, тем лучше, — выпью пять литров.', 17, 'Совет, верный при определённых условиях, применяют без ограничений.'],
  ['Свобода слова — право каждого. Значит, можно публиковать чужие личные письма без разрешения.', 17, 'Общее право распространяют на случаи, для которых оно не предназначено.'],
  ['— Как вы обоснуете выбор материала для диссертации? — Знаете, Борис Рыжий — очень талантливый поэт, это все признают.', 0, 'Спрашивали о методе отбора, а отвечают о таланте поэта — тезис подменён.'],
  ['— Докажите, что студент списал. — Он и раньше плохо учился, характер у него такой.', 0, 'Вместо доказательства конкретного факта говорят о человеке вообще — подмена тезиса.'],
  ['Все великие учёные были чудаками. Я тоже чудак, значит, я великий учёный.', 15, 'Из одного общего признака выводят сходство во всём. Это также формальная ошибка: из «все A — B» не следует «все B — A».']
];
function vLFal() {
  setTitle('Найдите ошибку', true);
  const T = pick(FAL), ok = FAL_N[T[1]];
  const ex = (T[3] || []).map(i => FAL_N[i]), others = shuffle(FAL_N.filter(n => n !== ok && !ex.includes(n))).slice(0, 3), sh = shuffle([ok].concat(others));
  app.innerHTML = lHead('fal') + `<div class="syl"><p>${esc(T[0])}</p></div><p style="font-weight:600">Какая ошибка или уловка здесь допущена?</p>` +
    sh.map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join('') + '<div id="fbx"></div>';
  app.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
    const good = sh[+b.dataset.i] === ok; lScore('fal', good);
    app.querySelectorAll('[data-i]').forEach((x, i) => { x.disabled = true; if (sh[i] === ok) x.classList.add('right'); });
    if (!good) b.classList.add('wrong');
    $('#fbx').innerHTML = `<div class="fb ${good ? 'ok' : 'no'}"><b>${good ? 'Верно.' : 'Здесь: ' + esc(ok) + '.'}</b> ${esc(T[2])}</div><button class="btn block" id="nx">Следующее рассуждение</button>`;
    $('#nx').onclick = vLFal;
  });
}

/* --- байес в естественных частотах --- */
const BAY_S = [
  ['Болезнью страдает {p} % людей. Тест обнаруживает её у {s} % больных, но ошибочно «находит» её у {f} % здоровых. Тест у человека положительный.', 'Какова вероятность, что он действительно болен?', 'Больных', 'Здоровых', 'положительных тестов'],
  ['Среди студенческих работ {p} % списаны. Программа проверки отмечает {s} % списанных работ, но по ошибке отмечает и {f} % честных. Работа отмечена программой.', 'Какова вероятность, что она действительно списана?', 'Списанных работ', 'Честных работ', 'отмеченных работ'],
  ['Из всех писем {p} % — спам. Фильтр отправляет в «Спам» {s} % спама, но по ошибке и {f} % обычных писем. Письмо оказалось в «Спаме».', 'Какова вероятность, что это действительно спам?', 'Спам-писем', 'Обычных писем', 'писем в «Спаме»']
];
function vLBay() {
  setTitle('Вероятность после теста', true);
  const S = pick(BAY_S), p = pick([1, 2, 5, 10, 20]), s = pick([80, 90, 95, 99]), f = pick([2, 5, 9, 10, 20]);
  const N = 1000, A = N * p / 100, B = N - A, TP = Math.round(A * s / 100), FP = Math.round(B * f / 100), a = Math.round(100 * TP / (TP + FP));
  const cand = [s, 100 - f, p, Math.round((a + s) / 2), Math.min(99, a * 2 + 7), Math.max(1, Math.round(a / 3))].filter(x => Math.abs(x - a) >= 3);
  const dist = []; cand.forEach(x => { if (dist.length < 3 && !dist.some(y => Math.abs(y - x) < 3)) dist.push(x); });
  const sh = shuffle([a].concat(dist)), txt = S[0].replace('{p}', p).replace('{s}', s).replace('{f}', f);
  app.innerHTML = lHead('bay') + `<div class="syl"><p>${esc(txt)}</p></div><p style="font-weight:600">${esc(S[1])}</p>` +
    sh.map((o, i) => `<button class="opt" data-i="${i}">около ${o} %</button>`).join('') + '<div id="fbx"></div>';
  app.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
    const good = sh[+b.dataset.i] === a; lScore('bay', good);
    app.querySelectorAll('[data-i]').forEach((x, i) => { x.disabled = true; if (sh[i] === a) x.classList.add('right'); });
    if (!good) b.classList.add('wrong');
    const trap = sh[+b.dataset.i] === s ? ' Вы выбрали вероятность положительного результата при условии, что гипотеза верна, — это перевёрнутая условная вероятность.' : '';
    $('#fbx').innerHTML = `<div class="fb ${good ? 'ok' : 'no'}"><b>${good ? 'Верно.' : 'Не совсем.'}</b>${trap} Возьмём ${N} случаев. ${S[2]} — ${A}, из них срабатывание примерно у ${TP}. ${S[3]} — ${B}, из них ложное срабатывание примерно у ${FP}. Всего ${S[4]} ${TP + FP}, настоящих среди них ${TP}: ${TP} / ${TP + FP} ≈ ${a} %.</div><button class="btn block" id="nx">Следующая задача</button>`;
    $('#nx').onclick = vLBay;
  });
}

/* ---------- хрестоматия ---------- */
const XR_Y = { 'Аристотель': -340, 'Платон': -380, 'Аврелий Августин': 400, 'Августин': 400, 'Белмонтский доклад': 1979 };
function kXR() {
  if (kXR.c) return kXR.c;
  const out = [];
  ((typeof D !== 'undefined' && D.inserts) || []).forEach(i => { const m = (i.w || '').match(/(\d{4})/); out.push({ ins: i, y: m ? +m[1] : (XR_Y[i.a] ?? XR_Y[i.a.split(';')[0]] ?? 1900), src: i.q && i.q.length ? { h: '#/q/' + i.q[0], t: 'Билет № ' + i.q[0] } : null }); });
  KR.nodes.forEach(n => (n.ins || []).forEach(i => { const m = (i.w || '').match(/\((\d{4})/) || (i.w || '').match(/(\d{4})/); out.push({ ins: i, y: m ? +m[1] : (XR_Y[i.a] ?? XR_Y[i.a.split(';')[0]] ?? n.yr), src: { h: '#/k/' + n.id, t: n.h } }); }));
  const seen = new Set();
  kXR.c = out.filter(x => { const key = x.ins.a + '|' + (x.ins.p[0] || '').slice(0, 40); if (seen.has(key)) return false; seen.add(key); return true; }).sort((a, b) => a.y - b.y);
  return kXR.c;
}
function vKXR(i) {
  const L = kXR();
  if (i !== undefined && L[+i]) {
    const x = L[+i]; setTitle('Хрестоматия', true);
    app.innerHTML = pageHtml(x.ins) + `${x.src ? `<p class="small" style="margin:10px 2px">Откуда этот фрагмент в приложении: <a href="${x.src.h}">${esc(x.src.t)}</a></p>` : ''}<div class="pager">${+i > 0 ? `<a href="#/k/xr/${+i - 1}">‹ Назад</a>` : '<span></span>'}${+i < L.length - 1 ? `<a href="#/k/xr/${+i + 1}">Дальше ›</a>` : '<span></span>'}</div>`;
    window.scrollTo(0, 0); return;
  }
  setTitle('Хрестоматия', true);
  const f = S.set.xrf || 'all';
  const KN2 = { t: 'перевод для приложения', p: 'пересказ', o: 'подлинный текст' };
  const vis = L.map((x, j) => [x, j]).filter(([x]) => f === 'all' || x.ins.k === f);
  app.innerHTML = `<div class="card small">Фрагменты первоисточников, собранные из билетов и «Кругозора», по времени создания. Тексты до 1929 года переведены для приложения, авторы XX века даны пересказом, а русские тексты в общественном достоянии — подлинником.</div>
    <div class="seg" style="position:static;margin:10px 0">${[['all', 'Все'], ['t', 'Переводы'], ['o', 'Подлинники'], ['p', 'Пересказы']].map(([k, t]) => `<a href="javascript:void 0" data-f="${k}" class="${f === k ? 'on' : ''}">${t}</a>`).join('')}</div>
    <div class="card"><div class="tlist">${vis.map(([x, j]) => `<a href="#/k/xr/${j}"><span class="num" style="font-size:11px;width:auto;min-width:40px;padding:0 4px">${x.y < 0 ? -x.y + ' до н. э.' : x.y}</span><span><b>${esc(x.ins.a)}</b><br><span class="small muted">${esc(x.ins.w)} · ${KN2[x.ins.k]}</span></span></a>`).join('')}</div></div>`;
  app.querySelectorAll('[data-f]').forEach(a => a.onclick = () => { S.set.xrf = a.dataset.f; save(); vKXR(); });
}

/* ---------- заметки и закладки ---------- */
function nS() { S.nt = S.nt || {}; return S.nt; }
function nDate(d) { return d ? d.split('-').reverse().join('.') : ''; }
function noteBox(key) {
  const x = nS()[key] || {};
  return `<div class="card notebox"><div class="nbh"><b>Мои заметки</b><button class="star${x.s ? ' on' : ''}" id="nst" title="Закладка" aria-label="Закладка">${x.s ? '★' : '☆'}</button></div>
    <textarea id="ntx" rows="${x.t ? 5 : 2}" placeholder="Своя мысль, вопрос, связь с диссертацией…">${esc(x.t || '')}</textarea>
    <div class="small muted" id="nsv">${x.d ? 'Изменено ' + nDate(x.d) : 'Сохраняется само. Все заметки — в «Кругозоре», раздел «Мои заметки».'}</div></div>`;
}
function noteBind(key, title) {
  const t = $('#ntx'), st = $('#nst'); if (!t) return;
  const put = () => { const N = nS(), x = N[key] || {}; x.t = t.value.trim(); x.h = title; x.d = iso(today()); if (!x.t && !x.s) delete N[key]; else N[key] = x; save(); const m = $('#nsv'); if (m) m.textContent = 'Сохранено'; };
  let tm; t.oninput = () => { clearTimeout(tm); tm = setTimeout(put, 600); };
  t.onblur = () => { clearTimeout(tm); put(); };
  st.onclick = () => { const N = nS(), x = N[key] || { t: '' }; x.s = !x.s; x.h = title; x.d = iso(today()); if (!x.t && !x.s) delete N[key]; else N[key] = x; save(); st.textContent = x.s ? '★' : '☆'; st.classList.toggle('on', !!x.s); toast(x.s ? 'Добавлено в закладки' : 'Убрано из закладок'); };
}
function nItems() {
  const N = nS();
  return Object.keys(N).map(k => {
    const x = N[k], [t, id] = [k.slice(0, 1), k.slice(2)];
    const meta = t === 'k' ? ['Кругозор', '#/k/' + id, KN[id] ? KN[id].h : x.h] : t === 'l' ? ['Логика', '#/l/' + id, LN[id] ? LN[id].h : x.h] : ['Билет № ' + id, '#/q/' + id, x.h];
    return { k, x, kind: meta[0], href: meta[1], h: meta[2] || x.h || k };
  }).sort((a, b) => (b.x.d || '').localeCompare(a.x.d || ''));
}
function nText(items) {
  return items.map(i => `${i.h} (${i.kind})${i.x.s ? ' ★' : ''}\n${location.origin + location.pathname}${i.href}\n${i.x.t || ''}`.trim()).join('\n\n');
}
function vNotes() {
  setTitle('Мои заметки', true);
  const f = S.set.ntf || 'all', all = nItems();
  const vis = all.filter(i => f === 'all' || (f === 's' ? i.x.s : i.x.t));
  let h = `<div class="card small">Здесь собраны заметки и закладки со страниц «Кругозора», глав логики и конспектов билетов. Хранятся на этом устройстве вместе с прогрессом.</div>`;
  h += `<div class="seg" style="position:static;margin:10px 0">${[['all', 'Все'], ['s', '★ Закладки'], ['t', 'С заметками']].map(([k, t]) => `<a href="javascript:void 0" data-f="${k}" class="${f === k ? 'on' : ''}">${t}</a>`).join('')}</div>`;
  if (!vis.length) h += `<div class="card small muted">${all.length ? 'В этом разделе пока пусто.' : 'Пока нет ни одной заметки. Внизу каждой страницы есть поле «Мои заметки» и звёздочка для закладки.'}</div>`;
  else h += vis.map(i => `<a class="card nitem" href="${i.href}"><div class="small muted">${esc(i.kind)} · ${nDate(i.x.d)}${i.x.s ? ' · <span class="staron">★</span>' : ''}</div><b>${esc(i.h)}</b>${i.x.t ? `<div class="ntext">${esc(i.x.t)}</div>` : ''}</a>`).join('');
  if (all.length) h += `<div class="btns"><button class="btn sec" id="ncp">Скопировать всё</button><button class="btn sec" id="ndl">Скачать файлом</button></div><p class="small muted" style="margin:4px 2px">Файл удобно вставить в черновик статьи или доклада: к каждой заметке приложена ссылка на страницу.</p>`;
  app.innerHTML = h; window.scrollTo(0, 0);
  app.querySelectorAll('[data-f]').forEach(a => a.onclick = () => { S.set.ntf = a.dataset.f; save(); vNotes(); });
  const cp = $('#ncp'); if (cp) cp.onclick = () => { const txt = nText(vis); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Скопировано'), () => toast('Не получилось скопировать — используйте «Скачать файлом»')); };
  const dl = $('#ndl'); if (dl) dl.onclick = () => { const b = new Blob([nText(vis)], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'Мои заметки ' + iso(today()) + '.txt'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
}

/* ---------- сравнительные таблицы ---------- */
const KTB = KR.tables || [];
function kCmpItems(tb) {
  const items = [], cols = tb.cols, ok = c => c && c !== '—';
  tb.rows.forEach(r => {
    const name = r[0], cells = r.slice(1);
    cells.forEach((c, j) => {
      if (!ok(c)) return;
      const others = cols.filter((_, k) => k !== j && ok(cells[k]) && cells[k] !== c);
      if (others.length) items.push({ t: 'c', lv: 1, q: `${name}: «${c}». Чья это позиция?`, o: [cols[j]].concat(others), e: `Признак «${name}».`, _k: tb.ids[j] || undefined });
      const wrong = cells.filter((x, k) => k !== j && ok(x) && x !== c);
      if (wrong.length) items.push({ t: 'c', lv: 3, q: `${cols[j]} — признак «${name}». Что верно?`, o: [c].concat(wrong), e: `Остальные варианты относятся к другим колонкам таблицы.`, _k: tb.ids[j] || undefined });
    });
    const pairs = cells.map((c, j) => [cols[j], c]).filter(p => ok(p[1]));
    if (pairs.length >= 2 && new Set(pairs.map(p => p[1])).size === pairs.length) items.push({ t: 'm', lv: 2, q: `Соотнесите по признаку «${name}».`, p: pairs, e: `Таблица «${tb.h}».` });
  });
  return items;
}
function vKCmpList() {
  setTitle('Сравнения', true); const k = kS();
  let h = `<div class="card small">Сводные таблицы для вопросов «сравните». Каждую можно читать по признакам или целиком, а затем проверить себя: тест собирается из ячеек таблицы.</div>`;
  h += KTB.map(tb => { const b = Math.max(k.tb['cmp-' + tb.id + ':0'] || 0, k.tb['cmp-' + tb.id + ':1'] || 0, k.tb['cmp-' + tb.id + ':2'] || 0, k.tb['cmp-' + tb.id + ':3'] || 0);
    return `<a class="card rcard" href="#/k/cmp/${tb.id}"><span class="num ic">⇄</span><span class="tx"><b>${esc(tb.h)}</b><small>билеты ${tb.q.map(n => '№ ' + n).join(', ')}${b ? ' · лучший тест ' + b + '%' : ''}</small></span><span class="go">›</span></a>`; }).join('');
  app.innerHTML = h;
}
function vKCmp(id) {
  const tb = KTB.find(x => x.id === id); if (!tb) return vKCmpList();
  setTitle('Сравнение', true);
  const mode = S.set.cmpv || 'r';
  const colH = (j) => tb.ids[j] && KN[tb.ids[j]] && tb.ids.indexOf(tb.ids[j]) === j && tb.ids.filter(x => x === tb.ids[j]).length === 1 ? `<a class="xref" href="#/k/${tb.ids[j]}">${esc(tb.cols[j])}</a>` : esc(tb.cols[j]);
  let h = `<div class="qhead"><h2>${esc(tb.h)}</h2><div class="small muted">${esc(tb.intro)}</div></div>`;
  h += `<div class="seg"><a href="javascript:void 0" data-v="r" class="${mode === 'r' ? 'on' : ''}">По признакам</a><a href="javascript:void 0" data-v="t" class="${mode === 't' ? 'on' : ''}">Таблица</a></div>`;
  if (mode === 'r') h += tb.rows.map(r => `<div class="card cmprow"><div class="tag">${esc(r[0])}</div>${r.slice(1).map((c, j) => `<div class="cmpc"><b>${colH(j)}</b><span>${esc(c)}</span></div>`).join('')}</div>`).join('');
  else h += `<div class="card cmptw"><table class="cmpt"><thead><tr><th></th>${tb.cols.map((c, j) => `<th>${colH(j)}</th>`).join('')}</tr></thead><tbody>${tb.rows.map(r => `<tr><th>${esc(r[0])}</th>${r.slice(1).map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="small muted" style="margin:0 4px 10px">Таблицу можно прокручивать вбок.</p>`;
  h += `<div class="card small"><b>В билетах:</b> <span class="ref"><span class="qs">${tb.q.map(q => `<a href="#/q/${q}">№ ${q}</a>`).join('')}</span></span></div>`;
  h += `<div class="btns"><a class="btn sec" href="#/k/cmp">Все сравнения</a><a class="btn" href="#/k/cmpt/${id}">Проверить себя</a></div>`;
  app.innerHTML = h; window.scrollTo(0, 0);
  app.querySelectorAll('[data-v]').forEach(a => a.onclick = () => { S.set.cmpv = a.dataset.v; save(); vKCmp(id); });
}
function kTablesFor(n) { return KTB.filter(tb => tb.q.includes(n)); }

/* ---------- лента времени ---------- */
const KERAS = [[-9999, 'Античность', 'до V века'], [500, 'Средние века', 'V–XV века'], [1500, 'XVI–XVII века', 'научная революция'], [1700, 'XVIII век', 'Просвещение'], [1800, 'XIX век', ''], [1900, 'XX век: первая половина', ''], [1950, 'XX век: вторая половина', ''], [2000, 'XXI век', '']];
function vKTime() {
  setTitle('Лента времени', true);
  const f = S.set.tlf || { l: '', t: '' }, k = kS();
  const ns = KR.nodes.filter(n => (!f.l || n.line === f.l) && (!f.t || n.t === f.t)).sort((a, b) => a.yr - b.yr || a.h.localeCompare(b.h));
  const lname = id => { const l = KR.lines.find(x => x.id === id); return l ? l.h.split(':')[0] : ''; };
  let h = `<div class="card small">Все страницы «Кругозора» на одной шкале. Видно, кто жил одновременно и кто кому отвечал. Год — примерная точка: для человека это время главных работ, для идеи — время появления.</div>`;
  h += `<div class="card"><select id="tll" class="selx">${['<option value="">Все линии</option>'].concat(KR.lines.map(l => `<option value="${l.id}"${f.l === l.id ? ' selected' : ''}>${esc(l.h.split(':')[0])}</option>`)).join('')}</select>
    <div class="tlchips"><a href="javascript:void 0" data-tt="" class="${!f.t ? 'on' : ''}">Все</a>${Object.keys(KT).map(x => `<a href="javascript:void 0" data-tt="${x}" class="${f.t === x ? 'on' : ''}">${KT[x][2]}</a>`).join('')}</div>
    <div class="small muted" style="margin-top:6px">Страниц: ${ns.length}</div></div>`;
  const used = KERAS.filter((e, i) => ns.some(n => n.yr >= e[0] && (i === KERAS.length - 1 || n.yr < KERAS[i + 1][0])));
  h += `<div class="tlera">${used.map(e => `<a href="javascript:void 0" data-era="${e[0]}">${esc(e[1])}</a>`).join('')}</div>`;
  KERAS.forEach((e, i) => {
    const g = ns.filter(n => n.yr >= e[0] && (i === KERAS.length - 1 || n.yr < KERAS[i + 1][0])); if (!g.length) return;
    h += `<div class="sect" id="era${e[0]}">${esc(e[1])}${e[2] ? ' · ' + esc(e[2]) : ''}</div><div class="card tl">${g.map(n => `<a href="#/k/${n.id}" class="tli"><span class="tly">${esc(n.y || String(n.yr))}</span><span class="tlb"><span class="dot" style="background:${KT[n.t][1]};opacity:${k.rd[n.id] ? 1 : .4}"></span>${esc(n.h)}<small>${esc(KT[n.t][0])}${f.l ? '' : ' · ' + esc(lname(n.line))}</small></span></a>`).join('')}</div>`;
  });
  app.innerHTML = h;
  const set = () => { S.set.tlf = f; save(); vKTime(); };
  $('#tll').onchange = e => { f.l = e.target.value; set(); };
  app.querySelectorAll('[data-tt]').forEach(a => a.onclick = () => { f.t = a.dataset.tt; set(); });
  app.querySelectorAll('[data-era]').forEach(a => a.onclick = () => { const el = document.getElementById('era' + a.dataset.era); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70); });
}

/* ---------- дополнительные вопросы экзаменатора ---------- */
function kFollowHtml(n) {
  const fu = (KR.fu || {})[n]; if (!fu || !fu.length) return '';
  return `<div class="card fu"><h2 style="font-size:18px;margin:0 0 4px">Вопросы экзаменатора «вдогонку»</h2><p class="small muted" style="margin:0 0 6px">После основного ответа могут спросить что-то из этого. Сначала ответьте сами, потом откройте подсказку.</p>${fu.map(([q, a]) => `<details class="fuq"><summary>${esc(q)}</summary><div class="small">${esc(a)}</div></details>`).join('')}</div>`;
}

/* ---------- подборка для диссертации ---------- */
function vKDiss() {
  setTitle('Для диссертации', true);
  const D2 = KR.diss || { groups: [], bib: [] }, k = kS();
  const all = D2.groups.reduce((a, g) => a.concat(g.ids), []), rd = all.filter(i => k.rd[i]).length;
  let h = `<div class="card small">Страницы «Кругозора», которые пригодятся для диссертации о концепте «память»: теория концепта, методы, философия и психология памяти. Прочитано ${rd} из ${all.length}. Внизу — заготовка списка литературы.</div>`;
  D2.groups.forEach(g => {
    h += `<div class="sect">${esc(g.h)}</div><div class="card"><p class="small muted" style="margin:0 0 4px">${esc(g.note)}</p><div class="tlist">${g.ids.filter(i => KN[i]).map(i => { const n = KN[i]; return `<a href="#/k/${i}"><span class="dot" style="background:${KT[n.t][1]};opacity:${k.rd[i] ? 1 : .35}"></span><span>${esc(n.h)}${n.tag ? `<small class="muted" style="display:block;font-size:13px">${esc(n.tag)}</small>` : ''}</span></a>`; }).join('')}</div></div>`;
  });
  const txt = D2.bib.map(b => b.items.join('\n')).join('\n');
  h += `<div class="sect">Список литературы (заготовка)</div><div class="card small"><p style="margin:0 0 8px">Описания оформлены по ГОСТ Р 7.0.100–2018 в сокращённом виде — только из данных, которые проверялись для страниц приложения. Перед тем как вставить в диссертацию: <b>сверьте каждое описание с книгой или статьёй</b>, добавьте число страниц и страницы цитат, поставьте дату обращения к сайтам и включайте только то, что действительно прочитали. Требования вашего диссовета могут уточнять формат.</p>${D2.bib.map(b => `<p style="font-weight:700;margin:12px 0 4px">${esc(b.h)}</p><ol class="bib">${b.items.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`).join('')}
    <textarea id="bibt" readonly class="bibt">${esc(txt)}</textarea><button class="btn block" id="bibc">Скопировать весь список</button></div>`;
  app.innerHTML = h; window.scrollTo(0, 0);
  $('#bibc').onclick = () => {
    const ta = $('#bibt'); ta.select(); ta.setSelectionRange(0, ta.value.length);
    const ok = () => toast('Список скопирован');
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(ta.value).then(ok, () => { try { document.execCommand('copy'); ok(); } catch (e) { toast('Выделите текст и скопируйте вручную'); } });
    else { try { document.execCommand('copy'); ok(); } catch (e) { toast('Выделите текст и скопируйте вручную'); } }
  };
}

/* ---------- идея → открытие → мир ---------- */
const KCH_ROWS = [['Индия', ['Индия']], ['Китай', ['Китай']], ['Арабский мир', ['Арабский мир']], ['Европа', ['Европа']], ['Россия и СССР', ['Россия', 'СССР']], ['Америка', ['США', 'Мексика']], ['Весь мир', ['Мир']]];
function kChRow(reg) { const f = reg.split(',')[0].trim(); const i = KCH_ROWS.findIndex(r => r[1].includes(f)); return i < 0 ? KCH_ROWS.length - 1 : i; }
function kChX(y) { const K = [[600, 0], [1100, 90], [1500, 150], [1700, 290], [1800, 420], [1900, 600], [2000, 840], [2030, 880]]; if (y <= K[0][0]) return 0; for (let i = 1; i < K.length; i++) if (y <= K[i][0]) { const [a, xa] = K[i - 1], [b, xb] = K[i]; return xa + (xb - xa) * (y - a) / (b - a); } return K[K.length - 1][1]; }
const KCH_COL = { 'Медицина': '#b3402f', 'Техника и энергия': '#a86b12', 'Знание о природе': '#2f3a6b', 'Язык и культура': '#7a3e8e', 'Пища и экология': '#2e7d4f', 'Война и мир': '#555' };
function vKChains() {
  setTitle('Идея → открытие → мир', true);
  const f = S.set.chf || { s: '', r: -1 }, k = kS();
  const all = (KR.chains || []).filter(c => KN[c.id]).map(c => Object.assign({ n: KN[c.id], row: kChRow(c.reg) }, c)).sort((a, b) => a.n.yr - b.n.yr);
  const list = all.filter(c => (!f.s || c.sph === f.s) && (f.r < 0 || c.row === f.r));
  let h = `<div class="card small">Как идея — философская, религиозная, практическая, иногда ошибочная — приводила к открытию и как открытие меняло жизнь людей. Открытия из разных частей света; подробные страницы — в линиях «Открытия: от идеи к перевороту» и «История науки». Нажмите точку на карте, чтобы перейти к цепочке.</div>`;
  // карта: строки — регионы, по горизонтали — время
  const W = 920, RH = 34, top = 22, H = top + KCH_ROWS.length * RH + 8, L = 96;
  let svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="chsvg">`;
  [[600, '600'], [1000, '1000'], [1500, '1500'], [1700, '1700'], [1800, '1800'], [1900, '1900'], [1950, '1950'], [2000, '2000']].forEach(([y, s]) => { const x = L + kChX(y) * (W - L - 20) / 880; svg += `<line x1="${x}" y1="${top - 6}" x2="${x}" y2="${H - 6}" class="chgrid"/><text x="${x}" y="12" class="chyr">${s}</text>`; });
  KCH_ROWS.forEach((r, i) => { const y = top + i * RH + RH / 2; svg += `<text x="4" y="${y + 4}" class="chrow">${esc(r[0])}</text><line x1="${L}" y1="${y}" x2="${W - 10}" y2="${y}" class="chline"/>`; });
  const used = {};
  all.forEach(c => { const x = L + kChX(c.n.yr) * (W - L - 20) / 880; const key = c.row + ':' + Math.round(x / 14); const off = (used[key] = (used[key] || 0) + 1) - 1; const y = top + c.row * RH + RH / 2 + (off % 2 ? 1 : -1) * Math.ceil(off / 2) * 9; const dim = list.includes(c) ? 1 : .18;
    svg += `<g class="chdot" data-go="${c.id}" style="opacity:${dim}"><circle cx="${x}" cy="${y}" r="6.5" fill="${KCH_COL[c.sph] || '#4a5aa8'}"/><title>${esc(c.n.h)}</title></g>`; });
  svg += `</svg>`;
  h += `<div class="card chmap">${svg}</div><p class="small muted" style="margin:0 4px 8px">Карту можно прокручивать вбок. Цвет — сфера: ${Object.keys(KCH_COL).map(s => `<span style="color:${KCH_COL[s]}">●</span> ${esc(s)}`).join(' · ')}</p>`;
  h += `<div class="card"><div class="tlchips"><a href="javascript:void 0" data-cs="" class="${!f.s ? 'on' : ''}">Все сферы</a>${Object.keys(KCH_COL).map(s => `<a href="javascript:void 0" data-cs="${s}" class="${f.s === s ? 'on' : ''}">${esc(s)}</a>`).join('')}</div>
    <div class="tlchips"><a href="javascript:void 0" data-cr="-1" class="${f.r < 0 ? 'on' : ''}">Все регионы</a>${KCH_ROWS.map((r, i) => `<a href="javascript:void 0" data-cr="${i}" class="${f.r === i ? 'on' : ''}">${esc(r[0])}</a>`).join('')}</div><div class="small muted" style="margin-top:6px">Цепочек: ${list.length}</div></div>`;
  h += list.map(c => `<div class="card chain" id="ch-${c.id}"><div class="small muted">${esc(c.n.y || String(c.n.yr))} · ${esc(c.reg)} · <span style="color:${KCH_COL[c.sph] || '#4a5aa8'}">${esc(c.sph)}</span></div>
    <div class="chstep"><b>Идея</b><span>${esc(c.idea)}</span></div><div class="charr">↓</div>
    <div class="chstep chmid"><b>Открытие</b><a href="#/k/${c.id}" class="xref">${esc(c.n.h)}</a>${k.rd[c.id] ? ' <span class="small muted">· прочитано</span>' : ''}</div><div class="charr">↓</div>
    <div class="chstep"><b>Как изменило мир</b><span>${esc(c.res)}</span></div></div>`).join('');
  app.innerHTML = h;
  const set = () => { S.set.chf = f; save(); vKChains(); };
  app.querySelectorAll('[data-cs]').forEach(a => a.onclick = () => { f.s = a.dataset.cs; set(); });
  app.querySelectorAll('[data-cr]').forEach(a => a.onclick = () => { f.r = +a.dataset.cr; set(); });
  app.querySelectorAll('[data-go]').forEach(g => g.onclick = () => { let el = document.getElementById('ch-' + g.dataset.go); if (!el) { f.s = ''; f.r = -1; S.set.chf = f; save(); vKChains(); el = document.getElementById('ch-' + g.dataset.go); } if (el) { window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70); el.classList.add('flashc'); setTimeout(() => el.classList.remove('flashc'), 1200); } });
}

/* ---------- маршрут подготовки ---------- */
const R_ = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const KROUTE = [
  { id: 'r0', h: 'Язык и сознание — к докладу', when: 'декабрь — январь', lines: ['yazyk', 'soznanie'], logic: true, q: [80],
    why: 'Сначала то, что нужно прямо сейчас: история изучения языка и мышления — основа доклада научному руководителю по истории когнитивистики и материал к билету № 80. Логику можно проходить понемногу параллельно со всеми этапами: она ни от чего не зависит.' },
  { id: 'r1', h: 'Фундамент: история философии', when: 'примерно февраль', lines: ['antich', 'sredn', 'novoe', 'kant'], q: [15, 16, 17, 18, 23, 25],
    why: 'Хронология от античности до Канта. Без неё трудно понять дальнейшие споры: позитивизм, с которым полемизируют Поппер, Кун и Лакатос, вырос из Нового времени и кантовской философии.' },
  { id: 'r2', h: 'Ядро экзамена: философия науки', when: 'примерно март — апрель', lines: ['nauka', 'osn', 'istnauki', 'sotsio', 'spory'], q: R_(1, 14).concat([19, 20, 21, 22, 24], R_(26, 46), [50, 51, 52], R_(55, 60)),
    why: 'Самый большой блок билетов: подходы к изучению науки, Поппер, Кун, Лакатос, Фейерабенд, Полани, структура знания, научные революции, типы рациональности, наука как институт. Удобно совместить с апрельскими парами. Линия «Стёпин» разбирает схему, на которой построены билеты №№ 21–46. «Споры» здесь — живые иллюстрации к теории.' },
  { id: 'r3', h: 'Гуманитарный блок', when: 'примерно апрель — май', lines: ['fenom', 'analit', 'semio', 'istoriya', 'russ'], q: R_(61, 79).concat([81, 83, 84, 85, 87, 88, 89]),
    why: 'Специфика социально-гуманитарных наук: понимание, герменевтика, ценности, человек и его существование, история. Этот блок идёт после ядра: противопоставление наук о природе и наук о духе понятно, когда уже ясно, что такое естественнонаучный метод.' },
  { id: 'r4', h: 'Тематические линии', when: 'примерно май', lines: ['etika', 'politika', 'pamyat', 'estetika', 'otkr', 'kosmos'], q: [47, 48, 49, 53, 54, 82, 86, 90],
    why: 'Этика, политика и общество — к билетам об ответственности науки, глобальных проблемах и обществе. «Память» нужна для диссертации, её можно читать в любой момент, не дожидаясь этого этапа. «Эстетика» и «Открытия» — прежде всего для кругозора, хотя «Открытия» дают хорошие примеры к билетам об этике науки и глобальных проблемах, а «Космос и микромир» — к билетам о Поппере, Лакатосе и научной картине мира.' },
  { id: 'r5', h: 'Финиш: только билеты', when: 'последний месяц перед экзаменом', lines: [], q: [],
    why: 'Новые линии уже не начинать. Только 90 билетов: тесты, ответы вслух, режим «Экзамен» со случайным билетом и повторение тех, что пора повторить.' }
];
function kRtState() { const k = kS(); k.rt = k.rt || {}; return k.rt; }
function kRtCur() { const rt = kRtState(), i = KROUTE.findIndex(s => !rt[s.id]); return i < 0 ? KROUTE.length : i; }
function kRtStat(s) {
  const k = kS(); let pr = 0, pa = 0;
  s.lines.forEach(l => { const ns = kLineNodes(l); pa += ns.length; pr += ns.filter(n => k.rd[n.id]).length; });
  const qs = s.id === 'r5' ? QS.map(q => q.n) : s.q;
  return { pr, pa, qd: qs.filter(n => level(n) >= 2).length, qa: qs.length };
}
function kRouteCard() {
  const i = kRtCur(), fin = i >= KROUTE.length;
  return `<a class="card rcard" href="#/k/route"><span class="num ic">⇢</span><span class="tx"><b>${fin ? 'Маршрут подготовки' : `Маршрут: этап ${i + 1} из ${KROUTE.length}`}</b><small>${fin ? 'все этапы пройдены' : esc(KROUTE[i].h)}</small></span><span class="go">›</span></a>`;
}
function vKRoute() {
  setTitle('Маршрут подготовки', true);
  const rt = kRtState(), cur = kRtCur(), L = lS();
  let h = `<div class="card small">Порядок, в котором удобно идти по приложению до экзамена. <b>Основа подготовки — 90 билетов</b>, «Кругозор» помогает понять, откуда что взялось. Поэтому на каждом этапе: сначала прочитать линии «Кругозора», затем прорешать билеты этого этапа. Сроки примерные. Когда этап сделан, отметьте его — текущим станет следующий.</div>`;
  KROUTE.forEach((s, i) => {
    const st = kRtStat(s), done = !!rt[s.id], now = i === cur;
    const pct = st.pa ? Math.round(100 * st.pr / st.pa) : null;
    let body = `<p class="small" style="margin:6px 0 10px">${esc(s.why)}</p>`;
    if (s.lines.length || s.logic) {
      const rows = s.lines.map(l => { const ln = KR.lines.find(x => x.id === l); if (!ln) return ''; const ns = kLineNodes(l), rd = ns.filter(n => kS().rd[n.id]).length; return `<a class="lrow" href="#/k/line/${l}"><span class="lt">${esc(ln.h.split(':')[0])}</span><span class="bar"><i style="width:${100 * rd / ns.length}%;background:var(--accent2)"></i></span><small>${rd}/${ns.length}</small></a>`; });
      if (s.logic) { const lr = KR.logic.ch.filter(c => L.rd[c.id]).length; rows.push(`<a class="lrow" href="#/l"><span class="lt">Логика (параллельно)</span><span class="bar"><i style="width:${100 * lr / KR.logic.ch.length}%;background:var(--ok)"></i></span><small>${lr}/${KR.logic.ch.length}</small></a>`); }
      body += `<div class="small muted" style="margin-bottom:2px">Линии «Кругозора»</div><div class="tasks" style="padding:0 0 6px">${rows.join('')}</div>`;
    }
    const stb = KTB.filter(tb => tb.q.some(n => s.q.includes(n)));
    if (stb.length) body += `<div class="small muted" style="margin:6px 0 4px">Сравнительные таблицы</div><div class="small" style="margin-bottom:8px">${stb.map(tb => `<a class="xref" href="#/k/cmp/${tb.id}">${esc(tb.h)}</a>`).join(' · ')}</div>`;
    if (s.q.length) body += `<div class="small muted" style="margin:6px 0 6px">Билеты этапа · тест сдан: ${st.qd} из ${st.qa}</div><div class="grid">${s.q.map(n => `<a href="#/q/${n}" class="l${level(n)}${isDue(n) ? ' due' : ''}" title="${esc(BYN[n] ? BYN[n].title : '')}">${n}</a>`).join('')}</div>`;
    if (s.id === 'r5') body += `<div class="small muted" style="margin:6px 0">Тест сдан: ${st.qd} из 90</div><div class="btns"><a class="btn sec" href="#/map">Все билеты</a><a class="btn sec" href="#/quick">5 минут</a><a class="btn" href="#/exam">Экзамен</a></div>`;
    body += `<div class="btns" style="margin-top:10px"><a class="btn ${done ? 'sec' : ''}" href="javascript:void 0" data-rt="${s.id}">${done ? 'Вернуть этап в работу' : 'Этап пройден'}</a></div>`;
    const mark = done ? '✓' : now ? '▶' : String(i + 1);
    const sub = [s.when, pct !== null ? `прочитано ${pct}%` : '', s.q.length || s.id === 'r5' ? `билеты ${st.qd}/${st.qa}` : ''].filter(Boolean).join(' · ');
    h += `<details class="card rstage${done ? ' rdone' : ''}${now ? ' rnow' : ''}"${now ? ' open' : ''}><summary><span class="num ${done ? 'l3' : now ? 'ic' : ''}">${mark}</span><span class="tx"><b>${esc(s.h)}</b><small>${esc(sub)}${now ? ' · сейчас' : ''}</small></span></summary>${body}</details>`;
  });
  app.innerHTML = h; window.scrollTo(0, 0);
  app.querySelectorAll('[data-rt]').forEach(a => a.onclick = () => {
    const id = a.dataset.rt;
    if (rt[id]) { delete rt[id]; toast('Этап снова в работе'); } else { rt[id] = iso(today()); toast('Этап отмечен как пройденный'); }
    save(); const y = window.scrollY; vKRoute(); window.scrollTo(0, y);
  });
}

/* ---------- маршруты ---------- */
function kRoute(h) {
  if (!h[0]) return vKHome();
  if (h[0] === 'line') return vKLine(h[1]);
  if (h[0] === 'list') return vKList(h[1] || 'yazyk');
  if (h[0] === 'map') return vKMap();
  if (h[0] === 'route') return vKRoute();
  if (h[0] === 'chains') return vKChains();
  if (h[0] === 'diss') return vKDiss();
  if (h[0] === 'time') return vKTime();
  if (h[0] === 'cmp') return h[1] ? vKCmp(h[1]) : vKCmpList();
  if (h[0] === 'cmpt') { const tb = KTB.find(x => x.id === h[1]); if (!tb) return vKCmpList(); return kTestScreen('Тест: ' + tb.h, kCmpItems(tb), 'cmp-' + tb.id, kS().tb, '#/k/cmp/' + tb.id); }
  if (h[0] === 'cards') return vKCards();
  if (h[0] === 'xr') return vKXR(h[1]);
  if (h[0] === 'notes') return vNotes();
  if (h[0] === 't') { const l = KR.lines.find(x => x.id === h[1]); return kTestScreen('Тест: ' + (l ? l.h.split(':')[0] : ''), KR.tests[h[1]] || [], h[1], kS().tb, '#/k'); }
  return vKNode(h[0]);
}
function lRoute(h) {
  if (!h[0]) return vLHome();
  if (h[0] === 't') return kTestScreen('Тест по логике', KR.logic.tests, 'logika', lS().tb, '#/l');
  if (h[0] === 'x') return ({ tt: vLTT, syl: vLSyl, sq: vLSq, arg: vLArg, fm: vLFm, mdl: vLMdl, fal: vLFal, bay: vLBay }[h[1]] || vLHome)();
  return vLChapter(h[0]);
}
