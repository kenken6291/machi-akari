/* まちあかり  フロントエンド */
(function () {
'use strict';

/* ============================================================
 * 基本
 * ========================================================== */
const C = window.APP_CONFIG || {};
const APP = C.APP_NAME || 'まちあかり';
const VER = C.APP_VERSION || 'v1.0.0';
const READY = /^https:\/\/script\.google\.com\/.+\/exec$/.test(C.GAS_URL || '') && !/ここに/.test(C.GAS_URL);
const CATS = ['散歩・自然', 'スポーツ', '食・カフェ', '音楽・芸術', '学び・歴史', '手しごと', 'ゲーム・遊び', '地域・ボランティア', 'お祭り・催し', 'その他'];
const FREQS = ['1回だけ', '毎週', '月に数回', '不定期'];
const TAGS = ['初心者歓迎', 'ひとり参加歓迎', '子ども連れ歓迎', '見学だけでもOK', '屋外', 'オンライン'];
const LABELS = ['家族', '友人', '仲間'];
const VIS = {
  private:  { name: '非公開', icon: 'lock', note: '自分だけが見られます。' },
  selected: { name: '指定した人', icon: 'people', note: '選んだ会員だけが見られます。' },
  members:  { name: '会員全体', icon: 'town', note: '登録会員なら誰でも見られます。' },
  public:   { name: '誰でも', icon: 'globe', note: 'URLを知っていれば、会員でない人もログインなしで見られます。' }
};
const MODES = {
  auto:   { name: '自動モード', note: 'ニーズに合わせて切り替えます' },
  helium: { name: '日々の暮らしをサポート', note: 'ヘリウム', isNew: true },
  neon:   { name: '詳細な分析', note: 'Neon' },
  carbon: { name: 'コードと複雑な作業', note: 'Carbon', lock: true }
};
const THINK = { low: ['低', '高速かつ効率的'], medium: ['標準', 'バランスを取って詳しく'], high: ['高', '徹底的に詳しく'] };

const store = {
  get(k, d) { try { const v = localStorage.getItem('machiakari.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('machiakari.' + k, JSON.stringify(v)); } catch (e) { /* 保存できない環境でも動作は続ける */ } },
  del(k) { try { localStorage.removeItem('machiakari.' + k); } catch (e) { /* 同上 */ } }
};
const S = {
  token: store.get('token', ''), me: null, events: null, contacts: [], today: localToday(), view: 'home', gate: 'login',
  f: { q: '', cat: '', kind: '', freq: '', area: '', tab: 'all', near: null }, chat: [], thinkingNow: false,
  mode: MODES[store.get('mode', 'helium')] ? store.get('mode', 'helium') : 'helium',
  think: THINK[store.get('think', 'low')] ? store.get('think', 'low') : 'low',
  pending: new URLSearchParams(location.search).get('e') || ''
};

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = (v) => String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ICONS = {
  home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  mine: '<path d="M6 4h12v17l-6-4-6 4z"/>', chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-1 .7-1.5 1.2-1.5 2.5M12 17v.1"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', eyeoff: '<path d="M4 4l16 16M9.5 5.3A10 10 0 0112 5c6 0 10 7 10 7a18 18 0 01-3 3.6M6 7a17 17 0 00-4 5s4 7 10 7a9 9 0 004-1"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>', pin: '<path d="M12 21s7-6.5 7-12a7 7 0 00-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  yen: '<path d="M6 4l6 8 6-8M12 12v8M7 13h10M7 17h10"/>', people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 5a3.5 3.5 0 010 6.5M18 14.5c2 .8 3.2 2.7 3.5 5.5"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>', town: '<path d="M3 20V10l5-4 5 4v10M13 20v-7h8v7M3 20h18M7 12h2M7 16h2M16 16h2"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>', share: '<path d="M12 15V4M8 7l4-4 4 4M6 11H5v9h14v-9h-1"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>', sound: '<path d="M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', cam: '<path d="M4 7h4l2-3h4l2 3h4v13H4z"/><circle cx="12" cy="13" r="4"/>', img: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 17l5-5 4 4 3-3 6 5"/><circle cx="9" cy="9" r="1.5"/>',
  edit: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', send: '<path d="M4 12l16-8-6 17-3-7z"/>', down: '<path d="M6 9l6 6 6-6"/>', link: '<path d="M10 14a4 4 0 006 0l3-3a4 4 0 00-6-6l-1 1M14 10a4 4 0 00-6 0l-3 3a4 4 0 006 6l1-1"/>'
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

function localToday() { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-'); }
const YOBI = '日月火水木金土';
function dayOf(s) { const p = s.split('-').map(Number); return { y: p[0], m: p[1], d: p[2], w: new Date(p[0], p[1] - 1, p[2]).getDay() }; }
function dateText(s) { if (!s) return ''; const x = dayOf(s); return (x.y !== Number(S.today.slice(0, 4)) ? x.y + '年' : '') + `${x.m}月${x.d}日（${YOBI[x.w]}）`; }
function whenText(e) {
  let t = e.date ? dateText(e.date) + (e.startTime ? ' ' + e.startTime : '') : '';
  if (e.endDate && e.endDate !== e.date) t += ' から ' + dateText(e.endDate) + (e.endTime ? ' ' + e.endTime : '');
  else if (e.endTime) t += (e.startTime ? '〜' : ' ') + e.endTime + (e.startTime ? '' : 'まで');
  return [t, e.schedule].filter(Boolean).join('　') || '日時は未定';
}
const isPast = (e) => e.kind !== 'circle' && !!e.date && (e.endDate || e.date) < S.today;

/* ---------- 通信 ---------- */
class ApiError extends Error { constructor(code, m) { super(m); this.code = code; } }
async function api(action, body, quiet) {
  if (!READY) throw new ApiError('CONFIG', '接続先が未設定です。config.js の GAS_URL に、デプロイしたURLを貼り付けてください。');
  const ab = new AbortController();
  const timer = setTimeout(() => ab.abort(), 200000);
  let j;
  try {
    // text/plain で送ると、GASが対応していない事前確認（プリフライト）が発生しません
    const r = await fetch(C.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action, token: S.token }, body)), signal: ab.signal });
    j = await r.json();
  } catch (e) {
    throw new ApiError('NET', navigator.onLine === false ? 'インターネットにつながっていません。' : 'サーバーにつながりませんでした。少し待ってからもう一度お試しください。');
  } finally { clearTimeout(timer); }
  if (j.ok) return j.data;
  if (j.code === 'AUTH' && !quiet) { signOut(); toast(j.message); }
  if (j.code === 'MUST_CHANGE') { closeAll(); S.gate = 'change'; if (S.me) S.me.mustChange = true; render(); }
  throw new ApiError(j.code, j.message);
}

function toast(text, action) {
  $$('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status');
  t.append(document.createTextNode(text));
  if (action) { const b = document.createElement('button'); b.type = 'button'; b.textContent = action.label; b.onclick = () => { t.remove(); action.run(); }; t.append(b); }
  const open = $$('dialog[open]'); (open[open.length - 1] || document.body).append(t);
  setTimeout(() => t.remove(), action ? 8000 : 4500);
}
async function busy(btn, fn) {
  if (btn && btn.getAttribute('aria-busy') === 'true') return;
  if (btn) { btn.setAttribute('aria-busy', 'true'); btn.disabled = true; }
  try { return await fn(); }
  catch (e) { if (!(e instanceof ApiError)) console.error(e); toast(e instanceof ApiError ? e.message : '処理できませんでした。画面を再読み込みしてお試しください。'); }
  finally { if (btn) { btn.removeAttribute('aria-busy'); btn.disabled = false; } }
}

/* ---------- ダイアログ ---------- */
function dialog(html, opt) {
  opt = opt || {};
  const d = document.createElement('dialog');
  if (opt.sheet) d.className = 'sheet';
  d.innerHTML = html;
  d.addEventListener('cancel', (e) => { e.preventDefault(); d.shut(); });
  d.addEventListener('click', (e) => { if (e.target === d && opt.sheet) d.shut(); });
  d.shut = (force) => {
    if (!force && opt.guard && !opt.guard()) return;
    voice.stop(); player.stop(); if (d.open) d.close(); d.remove();
    if (opt.onClose) opt.onClose();
  };
  document.body.append(d); d.showModal(); d.scrollTop = 0;
  watchPhotos(d);
  return d;
}
const closeAll = () => $$('dialog').forEach((d) => d.shut(true));
const head = (t) => `<div class="dh"><h2>${esc(t)}</h2><button type="button" class="icon" data-a="shut" aria-label="閉じる">${ic('x')}</button></div>`;

/* ---------- 写真の遅延読み込み ---------- */
const pics = new Map();
let queue = [], qTimer = 0;
const seen = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { seen.unobserve(e.target); needPhoto(e.target); } }), { rootMargin: '300px' }) : null;
function watchPhotos(root) { $$('img[data-p]', root).forEach((i) => { if (pics.has(i.dataset.p)) i.src = pics.get(i.dataset.p); else if (seen) seen.observe(i); else needPhoto(i); }); }
function needPhoto(img) { if (queue.indexOf(img.dataset.p) < 0) queue.push(img.dataset.p); clearTimeout(qTimer); qTimer = setTimeout(flushPhotos, 60); }
async function flushPhotos() {
  const ids = queue.splice(0, 8).filter((i) => !pics.has(i));
  if (queue.length) flushPhotos();
  if (!ids.length) return;
  try { const r = await api('getPhotos', { ids }, true); Object.keys(r.photos).forEach((k) => showPhoto(k, r.photos[k])); } catch (e) { /* 写真がなくても画面は使えます */ }
}
function showPhoto(id, src) { if (!/^data:image\/(jpeg|png|webp);base64,/.test(src)) return; pics.set(id, src); $$('img[data-p]').forEach((i) => { if (i.dataset.p === id) i.src = src; }); }
async function fullPhoto(id) { const k = id + ':full'; if (!pics.has(k)) { const r = await api('getPhotos', { ids: [id], size: 'full' }, true); if (r.photos[id]) pics.set(k, r.photos[id]); } return pics.get(k); }

async function readImage(file) {
  if (!file) return null;
  let src;
  try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch (e) {
    src = await new Promise((ok, ng) => { const i = new Image(); const u = URL.createObjectURL(file); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); ng(new ApiError('IMG', 'この写真は読み込めませんでした。JPEGかPNGの写真でお試しください。')); }; i.src = u; });
  }
  const make = (max, q) => {
    const w = src.width, h = src.height, k = Math.min(1, max / Math.max(w, h));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', q);
  };
  return { full: make(1600, 0.84), thumb: make(560, 0.72) };
}

/* ============================================================
 * 音声入力：停止ボタンを押すまで聞き続ける
 * ========================================================== */
const voice = (() => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const android = /Android/i.test(navigator.userAgent);
  let rec = null, el = null, want = false, paused = false, done = 0, last = '', timer = 0, fails = 0, startedAt = 0;
  const btn = () => el && el.parentElement.querySelector('[data-a=mic]');
  const bar = () => el && el.parentElement.nextElementSibling;
  function show(text) { const b = bar(); if (b && b.classList.contains('vbar')) { b.hidden = !want; if (want) $('span', b).textContent = text; } const m = btn(); if (m) { m.setAttribute('aria-pressed', String(want)); m.setAttribute('aria-label', want ? '音声入力を停止' : '音声入力を始める'); m.innerHTML = ic(want ? 'stop' : 'mic'); } }
  function add(t) {
    t = t.trim(); if (!t || !el) return;
    const max = el.maxLength > 0 ? el.maxLength : 1e6;
    const join = el.value && /[A-Za-z0-9]$/.test(el.value) && /^[A-Za-z0-9]/.test(t) ? ' ' : '';
    el.value = (el.value + join + t).slice(0, max);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    if (el.tagName === 'TEXTAREA') el.scrollTop = el.scrollHeight;
  }
  function begin() {
    if (!want || paused || rec) return;
    const r = new SR(); rec = r; done = 0; last = ''; startedAt = Date.now();
    r.lang = 'ja-JP'; r.continuous = true; r.interimResults = true;
    r.onresult = (ev) => {
      if (rec !== r || !want) return;
      fails = 0;
      let mid = '';
      for (let i = done; i < ev.results.length; i++) {
        const t = ev.results[i][0].transcript;
        if (!ev.results[i].isFinal) { mid += t; continue; }
        done = i + 1;
        // Androidでは確定済みの言葉をくり返し含む結果が届くため、増えた分だけを足します
        add(android && last && t.trim().indexOf(last) === 0 ? t.trim().slice(last.length) : t);
        last = t.trim();
      }
      show(mid || '聞いています。止めるまで続きます');
    };
    r.onerror = (ev) => {
      if (rec !== r) return;
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { stop(); toast('マイクを使えません。ブラウザの設定でマイクを許可してください。'); }
      else if (ev.error === 'audio-capture') { stop(); toast('マイクが見つかりません。接続を確認してください。'); }
      // no-speech / network / aborted は onend で自動的に再開します
    };
    r.onend = () => {
      if (rec !== r) return;
      rec = null;
      if (!want || paused) return;
      fails = Date.now() - startedAt < 1500 ? fails + 1 : 0;
      timer = setTimeout(begin, Math.min(200 + fails * 500, 5000));
    };
    try { r.start(); show('聞いています。止めるまで続きます'); } catch (e) { rec = null; timer = setTimeout(begin, 600); }
  }
  function halt() { clearTimeout(timer); const r = rec; rec = null; if (r) { try { r.stop(); } catch (e) { /* 停止済み */ } } }
  function stop() { if (!want) return; want = false; paused = false; halt(); show(''); el = null; }
  return {
    toggle(target) {
      if (want && el === target) return stop();
      stop();
      if (!SR) return toast('このブラウザは音声入力に対応していません。ChromeまたはSafariで開いてください。');
      el = target; want = true; paused = false; fails = 0; begin();
    },
    stop,
    pause() { if (want && !paused) { paused = true; halt(); show('読み上げ中は一時停止しています'); } },
    resume() { if (want && paused) { paused = false; timer = setTimeout(begin, 300); } },
    wake() { if (want && !paused && !rec) { clearTimeout(timer); begin(); } }
  };
})();
document.addEventListener('visibilitychange', () => { if (!document.hidden) voice.wake(); });

function vField(tag, attrs, value, label) {
  const f = tag === 'textarea' ? `<textarea ${attrs}>${esc(value)}</textarea>` : `<input ${attrs} value="${esc(value)}">`;
  return `<div class="vf">${f}<button type="button" class="icon" data-a="mic" aria-pressed="false" aria-label="${label || '音声入力を始める'}">${ic('mic')}</button></div><div class="vbar" hidden><i></i><span></span><button type="button" class="btn small" data-a="micstop">停止</button></div>`;
}

/* ============================================================
 * ナレーション（Gemini TTS）
 * ========================================================== */
/** 前置き・メタ指示・記号・URLを取り除く（Code.gs の speechText_ と同じ規則） */
function speechText(src) {
  var s = String(src || '')
    .replace(/```[\s\S]*?```/g, '。')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/[^\s）)」]+/g, '')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+•・]|\d+[.)])\s+/gm, '')
    .replace(/^\s*\|?[\s:|-]{3,}\|?\s*$/gm, '')
    .replace(/[*`~]/g, '')
    .replace(/(ください|下さい|ます|です)\s*[：:]/g, '$1。')
    .replace(/[_#|<>]/g, ' ')
    .replace(/[\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u200D]|[\uD83C-\uD83E][\uDC00-\uDFFF]/g, '');
  var parts = s.match(/[^。！？!?\n]+[。！？!?]*|\n/g) || [];
  var READ = '(?:読み上げ|読みあげ|朗読|音読|ナレーション|音声化|音声に)';
  var always = new RegExp('^(?:それでは|では|さっそく)?[、\\s]*(?:' +
    '(?:以下|次|下記|上記)(?:の|は|が|に)?.{0,14}(?:文章|テキスト|文|内容|原稿|台本|セリフ|紹介文|ナレーション|スクリプト).{0,20}(?:' + READ + '|読みます|読んで)|' +
    '(?:以下|次|下記)(?:の|は|が|に)?.{0,14}(?:テキスト|原稿|台本|紹介文|ナレーション|スクリプト).{0,20}(?:です|になります|作成)|' +
    '(?:この|こちらの)(?:文章|テキスト|原稿|台本|紹介文|スクリプト).{0,20}(?:' + READ + '|読みます|読んで))');
  var direction = new RegExp('(?:で|に|と|て|を|、)' + READ + '(?:して|て)?(?:ください|下さい|ほしい|お願い)|' + READ + 'ます[。：:]?$|(?:声|トーン|口調|テンポ|スピード|雰囲気|感情).{0,12}(?:読んで|話して|語って)(?:ください|下さい)');
  var ack = /^(?:はい[、。\s]*)?(?:承知(?:いた)?しました|承りました|かしこまりました|了解(?:です|しました|いたしました)|わかりました|分かりました|もちろんです|お任せください)[。！!]*$/;
  var label = /^(?:ナレーション|原稿|台本|読み上げ(?:用)?(?:テキスト|文|原稿)?|本文|スクリプト|出力|TTS|Narration|Transcript)\s*[：:]\s*/i;
  var english = /^(?:here(?:'s| is)|sure|okay|please)?\b.{0,40}\b(?:read (?:aloud|the following)|say (?:the following|in an?)|the following text|in a .{0,30}(?:voice|tone))\b/i;
  var head = true;
  var out = parts.filter(function (x) { return x !== '\n'; }).map(function (x) {
    var t = x.replace(/\s+/g, ' ').trim().replace(label, '').replace(/^[（(](?:[^）)]{0,20})(?:声|トーン|口調|調で|BGM|間|笑顔)[^）)]{0,10}[）)]\s*/, '');
    if (!t || !/[^\s。、！？!?・…「」『』（）()：:\-]/.test(t)) return '';
    if (always.test(t) || english.test(t) || ack.test(t)) return '';
    if (head && direction.test(t)) return '';
    head = false;
    return /[。！？!?]$/.test(t) ? t : t.replace(/[：:、]$/, '') + '。';
  }).filter(Boolean);
  // 末尾に付け足された読み方の指示も落とします
  while (out.length > 1 && /(?:読み上げて|朗読して|音読して)(?:ください|下さい)[。]?$/.test(out[out.length - 1])) out.pop();
  return out.join('').trim();
}
function chunks(text) {
  const out = []; let cur = '';
  (text.match(/[^。！？!?]+[。！？!?]*/g) || []).forEach((s) => {
    while (s.length > 300) { if (cur) { out.push(cur); cur = ''; } out.push(s.slice(0, 300)); s = s.slice(300); }
    if (cur && (cur + s).length > (out.length ? 220 : 90)) { out.push(cur); cur = ''; }
    cur += s;
  });
  if (cur) out.push(cur);
  return out;
}
const player = (() => {
  const audio = new Audio(); const cache = new Map(); let run = 0, btn = null, label = '', finish = null;
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
  function paint(state) { if (!btn) return; btn.innerHTML = state === 'on' ? ic('stop') + '停止' : state === 'load' ? ic('sound') + '準備中…（押すと中止）' : label; }
  function stop() { run++; audio.pause(); if (finish) { finish(); finish = null; } if (window.speechSynthesis) speechSynthesis.cancel(); paint(''); btn = null; voice.resume(); }
  const playSrc = (src, id) => new Promise((ok, ng) => { if (id !== run) return ok(); finish = ok; audio.onended = ok; audio.onerror = () => ng(new Error('audio')); audio.src = src; audio.play().catch(ng); });
  async function load(t, part) {
    if (!cache.has(t)) {
      const p = api('tts', { text: t, part }).then((r) => { const b = atob(r.audio); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return URL.createObjectURL(new Blob([u], { type: r.mime })); });
      cache.set(t, p); p.catch(() => cache.delete(t));
    }
    return cache.get(t);
  }
  const device = (t, id) => new Promise((ok) => {
    if (!window.speechSynthesis || id !== run) return ok();
    const u = new SpeechSynthesisUtterance(t); u.lang = 'ja-JP'; u.onend = ok; u.onerror = ok; finish = ok; speechSynthesis.speak(u);
  });
  return {
    stop,
    async toggle(b, getText) {
      if (btn === b) return stop();
      stop(); const id = run; btn = b; label = b.innerHTML; voice.pause(); paint('load');
      audio.src = SILENT; audio.play().catch(() => {}); // iPhoneで再生を許可してもらうため、タップ直後に無音を鳴らします
      let list = [], i = 0;
      try {
        list = chunks(speechText(await getText()));
        if (id !== run) return;
        if (!list.length) throw new ApiError('EMPTY', '読み上げる文章がありません。');
        if (!S.me) throw new ApiError('GUEST', '');
        for (; i < list.length; i++) {
          const now = load(list[i], i);
          const src = await now;
          if (id !== run) return;
          if (list[i + 1]) load(list[i + 1], i + 1).catch(() => {});
          paint('on'); await playSrc(src, id);
          if (id !== run) return;
        }
      } catch (e) {
        if (id !== run) return;
        if (list.length) { if (e.code !== 'GUEST') toast('Geminiの音声を使えないため、端末の音声で読み上げます。'); paint('on'); await device(list.slice(i).join(''), id); }
        else toast(e.message || '読み上げできませんでした。');
      }
      if (id === run) stop();
    }
  };
})();

/* ============================================================
 * 街並み：窓のあかり = これからの企画
 * ========================================================== */
function town(events, clickable) {
  const B = [[0, 92, 64], [58, 130, 52], [108, 74, 78], [182, 150, 46], [226, 104, 70], [294, 62, 84], [376, 138, 54], [428, 96, 68], [494, 168, 44], [536, 82, 82], [616, 122, 58], [672, 70, 76], [746, 144, 50], [794, 100, 72], [864, 128, 54], [916, 78, 86], [1000, 156, 46], [1044, 98, 72], [1114, 66, 90]];
  const H = 210; let back = '', front = '', wins = [];
  for (let x = -10, i = 0; x < 1210; x += 74, i++) { const h = 95 + (i * 53) % 85; back += `<path class="b1" d="M${x} ${H}V${H - h}h${54 + (i * 17) % 22}V${H}z"/>`; }
  B.forEach(([x, h, w], i) => {
    front += i % 3 === 0 ? `<path class="b2" d="M${x - 5} ${H - h}l${w / 2 + 5} -${24 + i % 4 * 3} ${w / 2 + 5} ${24 + i % 4 * 3}h-5V${H}h-${w}V${H - h}z"/>` : `<path class="b2" d="M${x} ${H}V${H - h}h${w}V${H}z"/>`;
    const cols = w > 66 ? 3 : 2, gap = w / cols;
    for (let r = 0; r < Math.max(1, Math.floor((h - 34) / 32)); r++) for (let c = 0; c < cols; c++) wins.push([x + gap * c + gap / 2 - 7, H - h + 14 + r * 32]);
  });
  const lit = new Map(); const n = Math.min(events.length, 40);
  for (let i = 0; i < n; i++) { let k = (i * 37 + 11) % wins.length; while (lit.has(k)) k = (k + 1) % wins.length; lit.set(k, i); }
  const w = wins.map(([x, y], k) => {
    if (!lit.has(k)) return `<rect class="off" x="${x}" y="${y}" width="14" height="17" rx="1.5"/>`;
    const e = events[lit.get(k)];
    const r = `<rect class="lit k${lit.get(k) % 3}" x="${x}" y="${y}" width="14" height="17" rx="1.5"/>`;
    return clickable && e.id ? `<g role="button" tabindex="0" data-a="open" data-id="${esc(e.id)}" aria-label="${esc(e.title)}を開く"><title>${esc(e.title)}</title><rect class="hit" x="${x - 6}" y="${y - 7}" width="26" height="31"/>${r}</g>` : r;
  }).join('');
  const narrow = window.innerWidth < 640;
  const person = (x, s, t) => `<g transform="translate(${x} 238) scale(${s})"><circle cx="0" cy="-31" r="5"/><path d="M-6 -10c0-10 2-15 6-15s6 5 6 15l-1.5 10h-9z"/>${t ? `<path d="M${t * 4} -20l${t * 9} -5" stroke="#17122f" stroke-width="3" stroke-linecap="round"/>` : ''}</g>`;
  const lamp = (x) => `<circle cx="${x}" cy="190" r="26" fill="#ffd479" opacity=".16"/><circle cx="${x}" cy="190" r="12" fill="#ffd479" opacity=".3"/><path d="M${x - 1.5} 238v-44h3v44z" fill="#17122f"/><circle cx="${x}" cy="190" r="5" fill="#ffe9b0"/>`;
  const tree = (x, s) => `<g transform="translate(${x} 240) scale(${s})" fill="#17122f"><path d="M-3 0v-40h6v40z"/><circle cx="0" cy="-54" r="21"/><circle cx="-17" cy="-41" r="14"/><circle cx="17" cy="-43" r="15"/></g>`;
  const park = `<path d="M0 203q300-12 600 0t600 0v47H0z" fill="#463463"/>${[60, 470, 1000].map((x) => tree(x, .95)).join('')}${tree(735, .8)}${[250, 640, 880].map(lamp).join('')}<g fill="#17122f">${person(318, 1, 1)}${person(344, .94, -1)}${person(368, 1.03, -1)}${person(560, 1, 1)}${person(586, .9, -1)}${person(424, 1, 0)}${person(940, 1, 1)}${person(966, .95, -1)}${person(150, 1, 1)}${person(176, .92, -1)}</g><path d="M0 238h1200v12H0z" fill="#17122f"/>`;
  return `<svg class="town" viewBox="${narrow ? '190 0 560 250' : '0 0 1200 250'}" ${clickable ? 'role="group" aria-label="これからの企画が灯っている街"' : 'aria-hidden="true"'}>${back}${front}${w}<g pointer-events="none">${park}</g></svg>`;
}

/* ============================================================
 * 画面の骨組み
 * ========================================================== */
const TABS = [['home', '見つける', 'home'], ['mine', '自分の企画', 'mine'], ['ai', 'AI相談', 'chat'], ['me', 'マイページ', 'user']];
const inApp = () => S.me && !S.me.mustChange;

function chrome() {
  const cur = (v) => S.view === v ? 'aria-current="page"' : '';
  $('#top').innerHTML = `<div class="wrap"><button type="button" class="brand" data-a="go" data-v="home"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 28V14l11-9 11 9v14z" fill="#8a5fa8"/><rect x="11.5" y="15" width="9" height="9" rx="1" fill="#ffd479"/></svg>${esc(APP)}</button>
    ${inApp() ? `<nav aria-label="メインメニュー">${TABS.map((t) => `<button type="button" data-a="go" data-v="${t[0]}" ${cur(t[0])}>${t[1]}</button>`).join('')}</nav>` : ''}
    <div class="right"><button type="button" data-a="go" data-v="guide">${ic('help')} 使い方</button>${inApp() ? `<button type="button" class="make" data-a="new">${ic('plus')}企画をつくる</button>` : S.view === 'guide' || S.guest ? '<button type="button" data-a="gate">ログイン</button>' : ''}</div></div>`;
  const t = $('#tabs');
  t.hidden = !inApp(); document.body.classList.toggle('in', !!inApp());
  const b = (x) => `<button type="button" data-a="go" data-v="${x[0]}" ${cur(x[0])}>${ic(x[2])}${x[1]}</button>`;
  t.innerHTML = b(TABS[0]) + b(TABS[1]) + `<button type="button" class="make" data-a="new">${ic('plus')}つくる</button>` + b(TABS[2]) + b(TABS[3]);
}

function render() {
  voice.stop(); player.stop(); chrome();
  const m = $('#main');
  if (S.view === 'guide') m.innerHTML = guideView();
  else if (S.guest && !inApp()) m.innerHTML = guestView(S.guest);
  else if (!inApp()) m.innerHTML = gateView();
  else m.innerHTML = { home: homeView, mine: mineView, ai: aiView, me: meView }[S.view]();
  watchPhotos(m);
  if (inApp() && S.view === 'home') drawList();
  if (S.view === 'ai' && inApp() && S.chat.length) { const q = $$('.log .me').pop(); if (q) q.scrollIntoView({ block: 'start' }); } // 長い返答も、質問のところから読めます
}
function go(v, noPush) {
  S.view = v; if (!noPush && location.hash !== '#' + v) history.pushState(null, '', location.pathname + location.search + '#' + v);
  render(); if (!(v === 'ai' && S.chat.length)) window.scrollTo(0, 0);
  if (inApp() && (v === 'home' || v === 'mine') && S.loadedAt && Date.now() - S.loadedAt > 45000) loadAll(); // ほかの人の更新を取り込みます
}
window.addEventListener('popstate', () => { closeAll(); go(viewOf(), true); });
const viewOf = () => { const h = location.hash.slice(1); return ['home', 'mine', 'ai', 'me', 'guide'].indexOf(h) >= 0 ? h : 'home'; };
function dropParam() { S.pending = ''; if (location.search) history.replaceState(null, '', location.pathname + location.hash); }

function signOut() { closeAll(); S.token = ''; S.me = null; S.events = null; S.contacts = []; S.chat = []; S.guest = null; pics.clear(); store.del('token'); S.gate = 'login'; S.view = 'home'; render(); }

/* ============================================================
 * ログイン・会員登録
 * ========================================================== */
const pwField = (name, label, ac, hint) => `<label class="f" for="${name}"><span>${label}</span></label>${hint ? `<p class="sub">${hint}</p>` : ''}<div class="pw"><input id="${name}" name="${name}" type="password" autocomplete="${ac}" required maxlength="100"><button type="button" class="icon" data-a="eye" aria-pressed="false" aria-label="パスワードを表示">${ic('eye')}</button></div>`;
const AGREE = [
  ['notice', '利用上の注意書き', '企画の内容、日時、場所は主催する会員が入力したもので、変更や中止になることがあります。参加の前に主催者へ確認してください。住所や電話番号など、公開したくない情報は書き込まないでください。'],
  ['disclaimer', '免責事項', 'このアプリは個人が無償で提供しています。情報の正確さや、いつでも使えることは保証できません。利用によって生じた損害について、運営者は法令で認められる範囲で責任を負いません。'],
  ['selfResp', '自己責任の原則', '企画への参加、主催、会員どうしのやり取りは、ご自身の判断と責任で行ってください。体調、天候、会場の安全、必要な保険もご自身で確認してください。'],
  ['dispute', '参加者・当事者間での問題解決', '参加費、けが、物の破損、人間関係などのトラブルは、当事者どうしで話し合って解決してください。運営者は仲裁や補償を行いません。']
];

function gateView() {
  const demo = Array.from({ length: 26 }, () => ({}));
  const g = S.me && S.me.mustChange ? 'change' : S.gate;
  const form = {
    login: () => `<h2>ログイン</h2>${S.pending ? '<p class="msg info">この企画は会員限定か、非公開です。ログインすると見られる場合があります。</p>' : ''}<form data-f="login">
      <label class="f"><span>メールアドレス</span><input name="email" type="email" autocomplete="username" required></label>${pwField('password', 'パスワード', 'current-password')}
      <div data-msg></div><p style="margin-top:20px"><button class="btn main wide">ログイン</button></p></form>
      <div class="row" style="justify-content:space-between;margin-top:8px"><button type="button" class="link" data-a="gate" data-v="register">はじめての方（会員登録）</button><button type="button" class="link" data-a="gate" data-v="forgot">パスワードをお忘れの方</button></div>`,
    register: () => `<h2>会員登録</h2><p class="sub">登録したメールアドレスに仮パスワードをお送りします。</p><form data-f="register">
      <label class="f"><span>ニックネーム</span><input name="nickname" maxlength="20" autocomplete="nickname" required></label>
      <label class="f"><span>メールアドレス</span><input name="email" type="email" autocomplete="email" required></label>
      <fieldset class="f"><legend>同意していただくこと</legend>${AGREE.map((a) => `<label class="check"><input type="checkbox" name="${a[0]}" data-agree><span><b>${a[1]}</b><p>${a[2]}</p></span></label>`).join('')}</fieldset>
      <div data-msg></div><p style="margin-top:12px"><button class="btn main wide" disabled data-submit>同意して仮パスワードを受け取る</button></p></form>
      <button type="button" class="link" data-a="gate" data-v="login">ログインに戻る</button>`,
    forgot: () => `<h2>仮パスワードの再発行</h2><p class="sub">会員登録がお済みの方に、新しい仮パスワードをお送りします。</p><p class="msg info">はじめての方は、先に <button type="button" class="link" style="padding:0" data-a="gate" data-v="register">会員登録</button> をしてください。</p><form data-f="forgot">
      <label class="f"><span>メールアドレス</span><input name="email" type="email" autocomplete="email" required></label>
      <div data-msg></div><p style="margin-top:20px"><button class="btn main wide">仮パスワードを送る</button></p></form>
      <button type="button" class="link" data-a="gate" data-v="login">ログインに戻る</button>`,
    sent: () => `<h2>メールをご確認ください</h2><p style="margin-top:10px">入力されたアドレスあてに、ログインのご案内をお送りしました。仮パスワードは24時間使えます。</p><p class="sub" style="margin-top:10px">届かないときは、迷惑メールのフォルダとアドレスの入力まちがいをご確認ください。続けて送るには2分ほど間をあけてください。</p><p style="margin-top:20px"><button type="button" class="btn main wide" data-a="gate" data-v="login">ログインへ進む</button></p>`,
    resent: () => `<h2>再発行を受け付けました</h2><p style="margin-top:10px">このアドレスで会員登録されている場合だけ、仮パスワードのメールが届きます。</p><p class="msg info">まだ登録していないアドレスには届きません。はじめての方は会員登録をしてください。</p><p class="sub" style="margin-top:10px">届かないときは、迷惑メールのフォルダもご確認ください。続けて送るには2分ほど間をあけてください。</p><p style="margin-top:20px;display:grid;gap:8px"><button type="button" class="btn main wide" data-a="gate" data-v="login">ログインへ進む</button><button type="button" class="btn wide" data-a="gate" data-v="register">会員登録をする</button></p>`,
    change: () => `<h2>新しいパスワードを決めてください</h2><p class="sub">仮パスワードでログインしました。設定が終わると、すべての機能を使えます。</p><form data-f="change">
      ${pwField('newPassword', '新しいパスワード', 'new-password', '8文字以上で、英字と数字の両方を入れてください。')}${pwField('newPassword2', '新しいパスワード（確認）', 'new-password')}
      <div data-msg></div><p style="margin-top:20px"><button class="btn main wide">このパスワードに決める</button></p></form><button type="button" class="link" data-a="logout">ログアウト</button>`
  }[g];
  return `<div class="gate"><section class="sky"><div class="wrap"><h1>近くの集まりを、一緒に探します。</h1><p class="lead"><b>${esc(APP)}</b>：好きなことと都合を伝えるとAIが近くのイベントや趣味サークルを探してくれて、自分の企画も家族や友人、地域の人と気軽に共有できる、出会いの広場です。</p></div>${town(demo, false)}<div style="height:44px;background:#17122f"></div></section>
    <div class="card">${READY ? '' : '<p class="msg" style="margin:0 0 16px">接続先が未設定です。config.js の GAS_URL に、デプロイしたURLを貼り付けてください。</p>'}${form()}</div><p class="ver">${esc(APP)} ${esc(VER)}</p></div>`;
}

const forms = {
  async login(f) { const r = await api('login', { email: f.email.value, password: f.password.value }); await signedIn(r); },
  async register(f) { const agree = {}; AGREE.forEach((a) => { agree[a[0]] = f[a[0]].checked; }); await api('register', { nickname: f.nickname.value, email: f.email.value, agree }); S.gate = 'sent'; render(); window.scrollTo(0, 0); },
  async forgot(f) { await api('forgot', { email: f.email.value }); S.gate = 'resent'; render(); },
  async change(f) {
    if (f.newPassword.value !== f.newPassword2.value) throw new ApiError('INPUT', '確認用のパスワードが一致していません。');
    const forced = S.me.mustChange;
    const r = await api('changePassword', { newPassword: f.newPassword.value, currentPassword: f.currentPassword ? f.currentPassword.value : '' });
    if (forced) { await signedIn(r); } else { S.token = r.token; store.set('token', r.token); S.me = r.me; f.reset(); }
    toast('パスワードを変更しました。');
  },
  async profile(f) { S.me = (await api('updateProfile', { nickname: f.nickname.value, area: f.area.value, bio: f.bio.value })).me; toast('プロフィールを保存しました。'); }
};
async function signedIn(r) {
  S.token = r.token; store.set('token', r.token); S.me = r.me; S.guest = null;
  if (S.me.mustChange) { render(); window.scrollTo(0, 0); return; }
  S.view = viewOf(); if (S.view === 'guide') S.view = 'home'; render(); window.scrollTo(0, 0); await loadAll();
}
async function loadAll() {
  try {
    const [a, b] = await Promise.all([api('listEvents'), api('listContacts')]);
    S.events = a.events; S.today = a.today; S.loadedAt = Date.now(); S.contacts = b.contacts;
  } catch (e) { if (S.me) { S.events = S.events || []; toast(e.message); } else return; }
  if (S.view === 'home' || S.view === 'mine') render();
  if (S.pending) { const id = S.pending; dropParam(); openEvent(id); }
}

/* ============================================================
 * 見つける
 * ========================================================== */
const upcoming = () => (S.events || []).filter((e) => !isPast(e)).sort(byDate);
const byDate = (a, b) => (a.date && a.date < S.today ? S.today : a.date || '9999').localeCompare(b.date && b.date < S.today ? S.today : b.date || '9999') || (a.startTime || '').localeCompare(b.startTime || '');

function homeView() {
  const up = upcoming(), h = new Date().getHours();
  const hi = h < 4 || h >= 17 ? 'こんばんは' : h < 11 ? 'おはようございます' : 'こんにちは';
  const chip = (k, v, t) => `<button type="button" class="chip" data-a="filter" data-k="${k}" data-v="${esc(v)}" aria-pressed="${S.f[k] === v}">${esc(t)}</button>`;
  const sel = (k, all, list) => `<select data-sel="${k}" aria-label="${all}">${[''].concat(list).map((v) => `<option value="${esc(v)}" ${S.f[k] === v ? 'selected' : ''}>${esc(v || all)}</option>`).join('')}</select>`;
  const areas = Array.from(new Set(up.map((e) => e.area).filter(Boolean))).sort();
  return `<section class="sky"><div class="wrap"><p>${hi}、${esc(S.me.nickname)}さん</p><h1>どんな集まりを探していますか？</h1>
  <form class="heroask" data-f2="hero"><div>${vField('input', 'name="text" maxlength="300" autocomplete="off" aria-label="AIに相談する" placeholder="土曜に行ける会は？"', '')}</div><button class="btn coral">AIに相談</button></form>
  <p style="margin-top:10px"><button type="button" class="netbtn" data-a="net">${ic('search')}ネットから探して登録する</button></p>
  <p class="lead" style="margin-top:14px">${S.events === null ? '街のあかりを集めています…' : up.length ? `いま、街に${up.length}件のあかりが灯っています。光る窓を押すと開きます。` : 'まだあかりのない街です。最初のひとつを灯してみませんか。'}</p></div>${town(up, true)}</section>
  <div class="wrap"><div id="pick"></div><h2 class="lh">企画をさがす</h2><div class="find">${vField('input', 'id="q" type="search" placeholder="名前や場所で絞り込む" aria-label="企画を絞り込む"', S.f.q)}</div>
  <div class="sels">${sel('cat', '趣味', CATS)}${sel('area', 'エリア', areas)}${sel('freq', '頻度', FREQS)}</div>
  <div class="scroll" role="group" aria-label="絞り込み">${chip('tab', 'all', 'すべて')}${chip('tab', 'invited', 'あなたに届いた企画')}${chip('tab', 'joined', '参加・気になる')}${chip('kind', 'event', 'イベント')}${chip('kind', 'circle', 'サークル')}<button type="button" class="chip" data-a="near" aria-pressed="${!!S.f.near}">近い順</button></div>
  <div id="list" aria-live="polite"></div></div>`;
}
function km(e) { if (!S.f.near || e.lat === '' || !e.lat) return Infinity; const R = Math.PI / 180, a = S.f.near, d = Math.sin((e.lat - a.lat) * R / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(e.lat * R) * Math.sin((e.lng - a.lng) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(d)); }
function drawList() {
  const box = $('#list'); if (!box) return;
  if (S.events === null) { box.innerHTML = '<p class="sub" style="padding:24px 0">企画を読み込んでいます…</p>'; return; }
  const f = S.f, q = f.q.trim().toLowerCase();
  let L = upcoming().filter((e) => (!f.cat || e.category === f.cat) && (!f.kind || e.kind === f.kind) && (!f.freq || e.frequency === f.freq) && (!f.area || e.area === f.area) && (f.tab === 'all' || (f.tab === 'invited' ? e.invited : !!e.myStatus)) &&
    (!q || [e.title, e.place, e.address, e.description, e.category, e.host.nickname].join(' ').toLowerCase().indexOf(q) >= 0));
  if (f.near) L = L.sort((a, b) => km(a) - km(b) || 0);
  const any = q || f.cat || f.kind || f.freq || f.area || f.tab !== 'all';
  const pb = $('#pick'), pk = any ? null : todayPick(); pb.innerHTML = pk ? pickCard(pk) : ''; watchPhotos(pb);
  box.innerHTML = L.length ? `<div class="grid">${L.map(card).join('')}</div>` : any
    ? `<div class="empty"><h2>条件に合う企画はありません</h2><p>条件を減らすか、AIに相談して自分で企画してみませんか。</p><div class="row"><button type="button" class="btn" data-a="clear">条件をはずす</button><button type="button" class="btn main" data-a="go" data-v="ai">AIに相談する</button></div></div>`
    : `<div class="empty"><h2>最初の企画をつくってみましょう</h2><p>近所の散歩やお茶会のような、小さな集まりで十分です。つくった企画は非公開で保存されるので、試しに入れても誰にも見えません。</p><div class="row"><button type="button" class="btn main" data-a="new">企画をつくる</button><button type="button" class="btn" data-a="go" data-v="ai">AIに案を聞く</button></div></div>`;
  watchPhotos(box);
}
/** 空き状況。定員があるときだけ残りの人数で判断します */
function seat(e) {
  if (isPast(e) || e.source === 'web') return ''; // ほかの主催者の空き状況はわからないため出しません
  const left = e.capacity ? Number(e.capacity) - e.goingCount : Infinity;
  return left <= 0 ? '<span class="seat full">満員</span>' : left <= Math.max(1, Math.ceil(e.capacity * 0.2)) ? `<span class="seat few">残り${left}人</span>` : '<span class="seat">参加できます</span>';
}
/** 今日のひとつ：届いた企画、好みの分類、活動エリア、日の近さで1件だけ選びます（同じ日は同じ企画） */
function todayPick() {
  const all = S.events || [], liked = new Set(all.filter((e) => e.myStatus || e.mine).map((e) => e.category)), soon = Date.parse(S.today) + 14 * 864e5, home = (S.me.area || '').trim();
  let best = null, top = -1;
  upcoming().forEach((e) => {
    if (e.mine || e.myStatus || (e.source !== 'web' && e.capacity && e.goingCount >= Number(e.capacity))) return;
    const near = home && e.area && (home.indexOf(e.area) >= 0 || e.area.indexOf(home) >= 0), like = e.category !== 'その他' && liked.has(e.category), close = e.date && e.date >= S.today && Date.parse(e.date) <= soon;
    let h = 7; for (const c of S.today + e.id) h = (h * 31 + c.charCodeAt(0)) % 9973;
    const p = (e.invited ? 4 : 0) + (like ? 2 : 0) + (near ? 2 : 0) + (close ? 1 : 0) + h / 9973;
    if (p > top) { top = p; best = { e, why: e.invited ? `${e.host.nickname}さんから、あなたに届いた企画です。` : near ? `${e.area}で開かれる、${e.category}の集まりです。` : like ? `あなたが選んできた「${e.category}」の集まりです。` : close ? 'もうすぐ開かれる集まりです。' : 'まだ見ていない楽しみかもしれません。' }; }
  });
  return best;
}
const pickCard = ({ e, why }) => `<section class="pick"><button type="button" class="pic" data-a="open" data-id="${esc(e.id)}" tabindex="-1" aria-hidden="true">${picture(e)}</button><div><h2>今日のひとつ</h2><p class="why">${esc(why)}</p><h3>${esc(e.title)}</h3><p>${esc(whenText(e))}${e.place ? '<br>' + esc(e.place) : ''}</p><div class="row">${seat(e)}<button type="button" class="btn coral small" data-a="open" data-id="${esc(e.id)}">くわしく見る</button></div></div></section>`;
const HILL = '<svg viewBox="0 0 200 90" aria-hidden="true"><path d="M20 90V52l18-15 18 15v38M66 90V30h34v60M108 90V58l22-17 22 17v32M158 90V44h30v46" fill="#2a2350"/><path d="M32 58h11v12H32zM74 40h8v10h-8zM87 56h8v10h-8zM124 62h12v13h-12zM167 54h10v12h-10z" fill="#ffd479"/></svg>';
function picture(e) { return e.photos.length ? `<img data-p="${esc(e.photos[0])}" alt="">` : `<span class="blank c${Math.max(0, CATS.indexOf(e.category)) % 5}">${HILL}</span>`; }
function card(e) {
  const d = e.date && !(e.kind === 'circle' && e.date < S.today) ? dayOf(e.date) : null, far = km(e);
  return `<article class="ev"><button type="button" class="pic" data-a="open" data-id="${esc(e.id)}" tabindex="-1" aria-hidden="true">${picture(e)}${d ? `<span class="day ${d.w === 0 ? 'sun' : d.w === 6 ? 'sat' : ''}"><span>${d.m}月</span><b>${d.d}</b><span>${YOBI[d.w]}曜</span></span>` : ''}</button>
  <div class="in"><p class="tagline"><span>${e.kind === 'circle' ? 'サークル' : 'イベント'}</span><span>${esc(e.category)}</span>${e.invited ? '<b>あなたに届きました</b>' : ''}${e.mine ? '<b>自分の企画</b>' : ''}${e.source === 'web' ? '<span>ネットから紹介</span>' : ''}</p><h3><button type="button" data-a="open" data-id="${esc(e.id)}">${esc(e.title)}</button></h3>
  <div class="meta"><div>${ic('cal')}<span>${esc(whenText(e))}</span></div>${e.place ? `<div>${ic('pin')}<span>${esc(e.place)}${far < Infinity ? `（約${far < 10 ? far.toFixed(1) : Math.round(far)}km）` : ''}</span></div>` : ''}</div>${e.tags.length || e.frequency ? `<div class="tags" style="margin-top:10px">${[e.frequency].concat(e.tags).filter(Boolean).slice(0, 3).map((t) => `<span class="tag plain">${esc(t)}</span>`).join('')}</div>` : ''}</div>
  <div class="foot"><span>${seat(e)} ${e.goingCount ? `${e.goingCount}人が参加予定` : e.interestedCount ? `${e.interestedCount}人が気になる` : ''}</span><button type="button" class="btn small line" data-a="share" data-id="${esc(e.id)}">${ic('share')}LINEで共有</button></div></article>`;
}

/* ============================================================
 * 自分の企画：一覧から1タップで公開範囲を変更
 * ========================================================== */
const visButtons = (e) => `<div class="vis" role="group" aria-label="「${esc(e.title)}」の公開範囲">${Object.keys(VIS).map((k) => `<button type="button" data-a="vis" data-id="${esc(e.id)}" data-v="${k}" aria-pressed="${e.visibility === k}">${ic(VIS[k].icon)}${VIS[k].name}</button>`).join('')}</div>`;
function visNote(e) {
  if (e.blocked) return '<p class="msg">管理者が公開を止めています。今は自分だけが見られます。</p>';
  if (e.visibility !== 'selected') return `<p class="visnote">${VIS[e.visibility].note}</p>`;
  return `<div class="row" style="margin-top:8px"><div class="tags">${(e.sharedWith || []).map((m) => `<span class="tag plain">${esc(m.nickname)}</span>`).join('') || '<span class="sub">まだ誰も選んでいません</span>'}</div><button type="button" class="btn small" data-a="pickfor" data-id="${esc(e.id)}">見られる人を変更</button></div>`;
}
function mineView() {
  const L = (S.events || []).filter((e) => e.mine), now = L.filter((e) => !isPast(e)).sort(byDate), old = L.filter(isPast).sort((a, b) => byDate(b, a));
  const item = (e) => `<article class="mine" data-mine="${esc(e.id)}"><div class="hd"><div class="th">${picture(e)}</div><div style="min-width:0;flex:1"><h3>${esc(e.title)}</h3><p class="sub">${esc(whenText(e))}</p><p class="sub">参加 ${e.goingCount}人、気になる ${e.interestedCount}人</p></div></div>
    <div>${visButtons(e)}${visNote(e)}</div><div class="row"><button type="button" class="btn small" data-a="open" data-id="${esc(e.id)}">開く</button><button type="button" class="btn small" data-a="edit" data-id="${esc(e.id)}">${ic('edit')}編集</button><button type="button" class="btn small line" data-a="share" data-id="${esc(e.id)}">${ic('share')}LINEで共有</button></div></article>`;
  return `<div class="wrap page"><h1>自分の企画</h1><p class="sub">ボタンを押すだけで、見られる人を切り替えられます。</p>${S.events === null ? '<p style="padding:24px 0">読み込んでいます…</p>' : L.length ? `<div class="grid g2" style="margin-top:16px">${now.map(item).join('')}</div>${old.length ? `<details><summary>終わった企画（${old.length}件）</summary><div class="grid g2">${old.map(item).join('')}</div></details>` : ''}`
    : '<div class="empty"><h2>まだ企画がありません</h2><p>チラシの写真を撮るだけでも、AIが内容を読み取って下書きを作ります。</p><div class="row"><button type="button" class="btn main" data-a="new">企画をつくる</button></div></div>'}</div>`;
}
const eventBy = (id) => (S.events || []).find((e) => e.id === id) || (S.guest && S.guest.id === id ? S.guest : null) || (S.open && S.open.id === id ? S.open : null);
function put(e) {
  if (!S.events) S.events = [];
  const i = S.events.findIndex((x) => x.id === e.id); if (i >= 0) S.events[i] = e; else S.events.push(e);
  const y = window.scrollY; if (S.view === 'home' || S.view === 'mine') render(); window.scrollTo(0, y);
  if (S.open && S.open.id === e.id) { S.open = e; const b = $('[data-det]'); if (b) { b.innerHTML = detail(e); watchPhotos(b); loadFull(e); } }
}
async function changeVis(id, v, shared, undo) {
  const e = eventBy(id), before = { v: e.visibility, s: (e.sharedWith || []).map((m) => m.id) };
  const r = await api('setVisibility', { id, visibility: v, sharedWith: shared });
  put(r.event);
  toast(undo ? '元に戻しました。' : `「${VIS[v].name}」に変更しました。`, undo ? null : { label: '元に戻す', run: () => busy(null, () => changeVis(id, before.v, before.s, true)) });
}
function pickFor(id) { const e = eventBy(id); picker(e.sharedWith || [], (list) => busy(null, () => changeVis(id, 'selected', list.map((m) => m.id)))); }

/* ---------- 会員えらび ---------- */
function picker(selected, done) {
  let sel = selected.slice(), found = [], asked = '';
  const d = dialog(`${head('見られる人を選ぶ')}<div class="db"><div class="tags" data-sel aria-live="polite"></div><div data-groups class="row" style="margin-top:12px"></div><div data-contacts></div>
    <form data-find><label class="f"><span>会員を探す</span><small>ニックネーム、または相手のマイページにある会員コード（6文字）</small></label><div class="row" style="flex-wrap:nowrap"><input name="q" maxlength="30" aria-label="ニックネームまたは会員コード"><button class="btn">探す</button></div></form><div data-found aria-live="polite"></div></div>
    <div class="df"><button type="button" class="btn" data-a="shut">やめる</button><button type="button" class="btn main" data-ok></button></div>`, { sheet: true });
  const has = (id) => sel.some((m) => m.id === id);
  const line = (m, isC) => `<div class="mem"><input type="checkbox" id="m${m.id}${isC}" data-m="${m.id}" ${has(m.id) ? 'checked' : ''}><label class="nm" for="m${m.id}${isC}"><b>${esc(m.nickname)}</b><br><span class="sub">${[m.area, 'コード ' + m.code].filter(Boolean).map(esc).join('、')}</span></label><select data-lb="${m.id}" aria-label="${esc(m.nickname)}さんの分類"><option value="">${isC ? 'リストから外す' : 'リストに追加'}</option>${LABELS.map((l) => `<option ${m.label === l ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`;
  function draw() {
    $('[data-sel]', d).innerHTML = sel.map((m) => `<span class="tag">${esc(m.nickname)}<button type="button" data-rm="${m.id}" aria-label="${esc(m.nickname)}さんを外す">${ic('x')}</button></span>`).join('') || '<span class="sub">まだ誰も選んでいません</span>';
    $('[data-groups]', d).innerHTML = LABELS.filter((l) => S.contacts.some((c) => c.label === l)).map((l) => `<button type="button" class="btn small" data-g="${l}">${l}を全員選ぶ</button>`).join('');
    $('[data-contacts]', d).innerHTML = S.contacts.length ? `<div class="f"><span>家族・友人リスト</span>${LABELS.map((l) => S.contacts.filter((c) => c.label === l).map((c) => line(c, 1)).join('')).join('')}</div>` : '';
    const rest = found.filter((m) => !S.contacts.some((c) => c.id === m.id));
    $('[data-found]', d).innerHTML = rest.map((m) => line(m, 0)).join('') || (asked ? `<p class="sub" style="padding:10px 0">${found.length ? '見つかった会員は、上のリストにいます。' : '見つかりませんでした。相手に会員コードを聞いてみてください。'}</p>` : '');
    $('[data-ok]', d).textContent = `${sel.length}人に決める`;
  }
  const add = (id, on) => { sel = sel.filter((m) => m.id !== id); if (on) { const m = S.contacts.concat(found).find((x) => x.id === id); if (m) sel.push(m); } };
  d.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.m) { add(t.dataset.m, t.checked); draw(); }
    if (t.dataset.lb) busy(null, async () => { try { S.contacts = (await api('setContact', { memberId: t.dataset.lb, label: t.value })).contacts; } finally { draw(); } });
  });
  d.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.rm) { add(t.dataset.rm, false); draw(); }
    if (t.dataset.g) { S.contacts.filter((c) => c.label === t.dataset.g).forEach((c) => add(c.id, true)); draw(); }
    if (t.hasAttribute('data-ok')) { d.shut(true); done(sel); }
  });
  $('[data-find]', d).addEventListener('submit', (e) => { e.preventDefault(); const q = e.target.q.value.trim(); if (!q) return; busy($('button', e.target), async () => { found = (await api('searchMembers', { q })).members; asked = q; draw(); }); });
  draw();
}

/* ============================================================
 * 詳細
 * ========================================================== */
const shareUrl = (id) => location.origin + location.pathname + '?e=' + encodeURIComponent(id);
const mapSrc = (e, sat) => `https://www.google.com/maps?q=${encodeURIComponent(e.lat ? e.lat + ',' + e.lng : e.address || e.place)}&z=${sat ? 17 : 15}&t=${sat ? 'k' : 'm'}&hl=ja&output=embed`;
function embed(url) {
  let m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(url); if (m) return `https://www.youtube-nocookie.com/embed/${m[1]}`;
  m = /drive\.google\.com\/file\/d\/([\w-]+)/.exec(url) || /drive\.google\.com\/(?:open|uc)\?(?:.*&)?id=([\w-]+)/.exec(url); if (m) return `https://drive.google.com/file/d/${m[1]}/preview`;
  m = /vimeo\.com\/(\d+)/.exec(url); if (m) return `https://player.vimeo.com/video/${m[1]}`;
  return '';
}
function detail(e) {
  const guest = !S.me, em = e.earthUrl ? embed(e.earthUrl) : '';
  return `${e.photos.length ? `<div class="gal">${e.photos.map((p, i) => `<div><img data-p="${esc(p)}" data-full="${esc(p)}" alt="${esc(e.title)}の写真${i + 1}"></div>`).join('')}</div>` : ''}<div class="db det">
  <p class="tagline"><span>${e.kind === 'circle' ? 'サークル' : 'イベント'}</span><span>${esc(e.category)}</span>${e.invited ? '<b>あなたに届きました</b>' : ''}</p><h1>${esc(e.title)}</h1>
  <div class="meta"><div>${ic('cal')}<span>${esc(whenText(e))}${isPast(e) ? '（終了しました）' : ''}</span></div>${e.place || e.address ? `<div>${ic('pin')}<span>${esc(e.place)}${e.address ? `<br><span class="sub">${esc(e.address)}</span>` : ''}</span></div>` : ''}${e.fee ? `<div>${ic('yen')}<span>${esc(e.fee)}</span></div>` : ''}<div>${ic('people')}<span>参加予定 ${e.goingCount}人${e.capacity ? `（定員 ${esc(e.capacity)}人）` : ''}、気になる ${e.interestedCount}人</span></div><div>${ic('user')}<span>${e.source === 'web' ? '紹介した人' : '主催'} ${esc(e.host.nickname)}</span></div></div>
  <div class="tags" style="margin-top:12px">${seat(e)}${[e.frequency].concat(e.tags).filter(Boolean).map((t) => `<span class="tag plain">${esc(t)}</span>`).join('')}</div>
  ${e.mine ? `<div style="margin-top:18px"><b>公開範囲</b>${visButtons(e)}${visNote(e)}</div>` : ''}
  <div class="act">${!guest && !e.mine && !isPast(e) ? `<button type="button" class="btn ${e.myStatus === 'going' ? 'lamp' : 'main'}" data-a="join" data-v="going">${e.myStatus === 'going' ? '参加予定です（取り消す）' : '参加する'}</button><button type="button" class="btn ${e.myStatus === 'interested' ? 'lamp' : ''}" data-a="join" data-v="interested">${e.myStatus === 'interested' ? '気になる登録中（外す）' : '気になる'}</button>` : ''}
  <button type="button" class="btn" data-a="narrate">${ic('sound')}紹介を聞く</button><button type="button" class="btn line" data-a="share" data-id="${esc(e.id)}">${ic('share')}LINEなどで共有</button>${e.mine ? `<button type="button" class="btn" data-a="edit" data-id="${esc(e.id)}">${ic('edit')}編集</button>` : ''}</div>
  ${e.source === 'web' ? `<p class="msg info">ネットで見つけた催しの紹介です。日時や申し込みは、必ず${e.link ? `<a href="${esc(e.link)}" target="_blank" rel="noopener noreferrer">元のページ</a>` : '主催者の案内'}で確かめてください。ここで「参加する」を押しても、主催者への申し込みにはなりません。</p>` : ''}
  ${guest ? '<p class="msg info">参加やコメントをするには、無料の会員登録が必要です。 <button type="button" class="link" data-a="gate" data-v="register" style="padding:0">会員登録へ</button></p>' : ''}
  ${e.description ? `<p class="text">${esc(e.description)}</p>` : ''}${e.link ? `<p style="margin-top:12px"><a href="${esc(e.link)}" target="_blank" rel="noopener noreferrer">参考リンクを開く</a></p>` : ''}
  ${e.earthUrl ? `<h3>空から見る</h3>${em ? `<iframe class="frame" src="${esc(em)}" title="会場の空撮動画" allow="fullscreen" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>` : `<a class="btn" href="${esc(e.earthUrl)}" target="_blank" rel="noopener noreferrer">${ic('globe')}Google Earthで見る</a>`}` : ''}
  ${e.place || e.address || e.lat ? `<h3>会場の場所</h3><div class="row"><button type="button" class="chip" data-a="map" data-v="" aria-pressed="true">地図</button><button type="button" class="chip" data-a="map" data-v="1" aria-pressed="false">上空から</button><a class="btn small" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.address || e.place || e.lat + ',' + e.lng)}">地図アプリで開く</a></div><iframe class="frame" data-map src="${esc(mapSrc(e))}" title="会場の地図" loading="lazy"></iframe>` : ''}
  ${e.mine ? earthTools(e) : ''}
  ${!guest ? `<h3>参加する人</h3>${e.members && e.members.length ? `<div class="tags">${e.members.map((m) => `<span class="tag plain">${esc(m.nickname)}${m.status === 'interested' ? '（気になる）' : ''}</span>`).join('')}</div>` : '<p class="sub">まだいません。</p>'}
  <h3>ひとこと</h3>${(e.comments || []).map((c) => `<div class="cm"><div><b>${esc(c.nickname)}</b>${c.isHost ? ` <span class="badge">${e.source === 'web' ? '紹介' : '主催'}</span>` : ''} <span class="sub">${esc(new Date(c.createdAt).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }))}</span><p>${esc(c.body)}</p></div>${c.canDelete ? `<button type="button" class="icon" data-a="uncomment" data-id="${esc(c.id)}" aria-label="コメントを削除">${ic('trash')}</button>` : ''}</div>`).join('') || '<p class="sub">質問や参加の一言を書いてみましょう。</p>'}
  <form data-comment style="margin-top:10px">${vField('textarea', 'name="body" maxlength="500" style="min-height:76px" aria-label="コメント" placeholder="はじめてですが参加できますか？"', '')}<p style="margin-top:8px"><button class="btn main">コメントする</button></p></form>` : ''}
  ${e.mine ? '' : `<p style="margin-top:24px"><button type="button" class="link sub" data-a="report" data-id="${esc(e.id)}">この企画を通報する</button></p>`}</div>`;
}
async function openEvent(id) {
  const quick = eventBy(id);
  S.open = quick || null;
  const d = dialog(`${head(quick && quick.kind === 'circle' ? 'サークル' : 'イベント')}<div data-det>${quick ? detail(quick) : '<p class="boot">読み込んでいます…</p>'}</div>`, { onClose() { S.open = null; } });
  try {
    const r = await api('getEvent', { id }); if (!d.isConnected) return;
    S.today = r.today; S.open = r.event; const box = $('[data-det]', d), draft = $('[name=body]', box), keep = draft ? draft.value : '';
    voice.stop(); box.innerHTML = detail(r.event); if (keep) $('[name=body]', box).value = keep; watchPhotos(box); loadFull(r.event);
  } catch (e) { if (d.isConnected) { d.shut(true); toast(e.message); } }
}
function loadFull(e) { e.photos.forEach((p) => fullPhoto(p).then((src) => { if (src) $$('img[data-full]').forEach((i) => { if (i.dataset.full === p) i.src = src; }); }).catch(() => {})); }
function guestView(e) { return `<div class="wrap narrow page" style="padding:0;background:#fff" data-det>${detail(e)}</div>`; }

/* ---------- Google Earth Studio ---------- */
function earthTools(e) {
  return `<details data-earth><summary>Google Earth Studioで空撮動画をつくる</summary><p class="sub">パソコンのChromeで使います。会場の位置と、まわりをゆっくり一周するカメラの目安を書き出せます。</p>
  ${e.lat ? `<div class="act"><button type="button" class="btn small" data-a="kml">会場データ（KML）を保存</button><button type="button" class="btn small" data-a="cam">${ic('copy')}カメラ設定をコピー</button><a class="btn small" href="${esc(C.EARTH_STUDIO_URL || 'https://earth.google.com/studio/')}" target="_blank" rel="noopener noreferrer">Earth Studioを開く</a></div>` : '<p class="msg info">会場の位置がまだわかりません。編集画面の「会場の位置」で設定してください。</p>'}
  ${e.earthProjectUrl ? `<p style="margin-top:10px"><a href="${esc(e.earthProjectUrl)}" target="_blank" rel="noopener noreferrer">保存したプロジェクトを開く</a></p>` : ''}<p class="sub" style="margin-top:10px">できた動画はYouTubeかGoogle Driveに置き、編集画面の「空撮動画のリンク」に貼ると、この画面で再生できます。</p></details>`;
}
const CAM = { radius: 600, alt: 400, sec: 15 };
function orbit(e, n) { const la = Number(e.lat), lo = Number(e.lng), k = CAM.radius / 111320; return Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 2 * Math.PI; return [(lo + k * Math.sin(a) / Math.cos(la * Math.PI / 180)).toFixed(6), (la - k * Math.cos(a)).toFixed(6)]; }); }
function kml(e) {
  const tilt = (Math.atan2(CAM.radius, CAM.alt) * 180 / Math.PI).toFixed(1), range = Math.round(Math.hypot(CAM.radius, CAM.alt));
  const look = (h) => `<LookAt><longitude>${e.lng}</longitude><latitude>${e.lat}</latitude><altitude>0</altitude><heading>${h}</heading><tilt>${tilt}</tilt><range>${range}</range><altitudeMode>relativeToGround</altitudeMode></LookAt>`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2"><Document><name>${esc(e.title)}</name>\n<Style id="p"><LineStyle><color>ff79d4ff</color><width>3</width></LineStyle></Style>\n<Placemark><name>${esc(e.place || e.title)}</name>${look(0)}<Point><coordinates>${e.lng},${e.lat},0</coordinates></Point></Placemark>\n<Placemark><name>カメラの軌道（目安）</name><styleUrl>#p</styleUrl><LineString><altitudeMode>relativeToGround</altitudeMode><coordinates>${orbit(e, 36).map((c) => c.join(',') + ',' + CAM.alt).join(' ')}</coordinates></LineString></Placemark>\n<gx:Tour><name>会場を一周</name><gx:Playlist>${Array.from({ length: 13 }, (_, i) => `<gx:FlyTo><gx:duration>${i ? (CAM.sec / 12).toFixed(2) : 2}</gx:duration><gx:flyToMode>smooth</gx:flyToMode>${look(i * 30 % 360)}</gx:FlyTo>`).join('')}</gx:Playlist></gx:Tour>\n</Document></kml>`;
}
function save(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const camText = (e) => `${e.title}\n注視点（会場） 緯度: ${e.lat}\n注視点（会場） 経度: ${e.lng}\nカメラの高さ: ${CAM.alt} m（地面から）\n回る半径: ${CAM.radius} m\n長さ: ${CAM.sec} 秒\nおすすめ: 新規プロジェクトの Quick Start で「Orbit」を選び、上の値を入力`;

/* ---------- 共有 ---------- */
async function copy(text, ok) {
  try { await navigator.clipboard.writeText(text); toast(ok); }
  catch (e) { const t = document.createElement('textarea'); t.value = text; const o = $$('dialog[open]'); (o[o.length - 1] || document.body).append(t); t.select(); const r = document.execCommand && document.execCommand('copy'); t.remove(); if (r) toast(ok); else window.prompt('この内容をコピーしてください', text); }
}
function share(id) {
  const e = eventBy(id); if (!e) return;
  const url = shareUrl(id);
  const body = (x) => `<p><b>${esc(x.title)}</b></p>${x.mine ? `<div style="margin-top:12px"><b>いまの公開範囲</b>${visButtons(x)}${visNote(x)}</div>` : ''}
    ${x.visibility === 'private' ? '<p class="msg info">非公開のままだと、リンクを送っても相手は開けません。先に公開範囲を選んでください。</p>' : x.visibility === 'selected' ? '<p class="msg info">選ばれた会員だけが、ログインして見られます。</p>' : x.visibility === 'members' ? '<p class="msg info">相手が見るには、会員登録とログインが必要です。</p>' : ''}
    <div class="act" style="display:grid"><a class="btn line" style="background:#04803a;color:#fff" target="_blank" rel="noopener noreferrer" href="https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}">LINEで送る</a>${navigator.share ? `<button type="button" class="btn" data-native>${ic('share')}ほかのアプリで送る</button>` : ''}<button type="button" class="btn" data-copy>${ic('link')}リンクをコピー</button></div>`;
  const d = dialog(`${head('この企画を共有')}<div class="db" data-share="${esc(id)}">${body(e)}</div>`, { sheet: true });
  d.redraw = () => { const x = eventBy(id); if (x) $('.db', d).innerHTML = body(x); };
  d.addEventListener('click', (ev) => {
    const x = eventBy(id);
    if (ev.target.closest('[data-copy]')) copy(url, 'リンクをコピーしました。');
    if (ev.target.closest('[data-native]')) navigator.share({ title: x.title, text: `${x.title}\n${whenText(x)}${x.place ? '\n' + x.place : ''}`, url }).catch(() => {});
  });
}
const redrawShare = () => $$('dialog').forEach((d) => d.redraw && d.redraw());

/* ============================================================
 * 企画をつくる・編集
 * ========================================================== */
const BLANK = { kind: 'event', title: '', category: '', date: '', startTime: '', endDate: '', endTime: '', schedule: '', place: '', address: '', lat: '', lng: '', fee: '', capacity: '', description: '', link: '', earthUrl: '', earthProjectUrl: '', frequency: '', tags: [], source: '', visibility: 'private', photos: [], sharedWith: [] };
function editor(src, fromAi) {
  const e = Object.assign({}, BLANK, src); let photos = e.photos.map((id) => ({ id })), shared = (e.sharedWith || []).slice(), dirty = !!fromAi, placeWas = e.place + '|' + e.address;
  const fld = (n, label, attr, hint) => `<label class="f"><span>${label}${hint ? ` <small>${hint}</small>` : ''}</span><input name="${n}" value="${esc(e[n])}" ${attr || ''}></label>`;
  const d = dialog(`${head(e.id ? '企画を編集' : '企画をつくる')}<form class="db" data-ed novalidate>
    <div class="photoai"><h3>写真から自動で入力</h3><p>チラシや会場の写真を選ぶと、AIがタイトルや日時を読み取って下の欄に入れます。</p><div class="row"><label class="btn lamp">${ic('cam')}撮影する<input type="file" accept="image/*" capture="environment" data-read></label><label class="btn">${ic('img')}写真を選ぶ<input type="file" accept="image/*" data-read></label></div><p style="margin-top:12px"><button type="button" class="netbtn" data-net>${ic('search')}ネットから探して入力する</button></p></div><div data-aimsg aria-live="polite"></div>
    <fieldset class="f"><legend>種類</legend><div class="row"><label class="row"><input type="radio" name="kind" value="event">イベント</label><label class="row" style="margin-left:16px"><input type="radio" name="kind" value="circle">趣味サークル</label></div></fieldset>
    <label class="f" for="edtitle"><span>タイトル <small>必須</small></span></label>${vField('input', 'id="edtitle" name="title" maxlength="80" required', e.title)}
    <label class="f"><span>分類</span><select name="category"><option value="">選んでください</option>${CATS.map((c) => `<option ${c === e.category ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <div class="two">${fld('date', '開始日', 'type="date"')}${fld('startTime', '開始時刻', 'type="time"')}${fld('endDate', '終了日', 'type="date"', '同じ日なら不要')}${fld('endTime', '終了時刻', 'type="time"')}</div>
    <label class="f"><span>頻度</span><select name="frequency"><option value="">選んでください</option>${FREQS.map((c) => `<option ${c === e.frequency ? 'selected' : ''}>${c}</option>`).join('')}</select></label>${fld('schedule', 'くり返しの予定', 'maxlength="80" placeholder="毎週土曜の午前など"')}
    <fieldset class="f"><legend>どんな集まり？</legend><div class="row">${TAGS.map((t) => `<label class="tg"><input type="checkbox" name="tags" value="${t}" ${e.tags.indexOf(t) >= 0 ? 'checked' : ''}>${t}</label>`).join('')}</div></fieldset>
    ${fld('place', '場所の名前', 'maxlength="100" placeholder="中央公園の噴水前"')}${fld('address', '住所', 'maxlength="200"', '公開すると閲覧者にも見えます')}
    <div class="two">${fld('fee', '参加費', 'maxlength="60" placeholder="無料"')}${fld('capacity', '定員', 'type="number" min="1" inputmode="numeric"')}</div>
    <label class="f" for="eddesc"><span>紹介文</span></label>${vField('textarea', 'id="eddesc" name="description" maxlength="4000" rows="6"', e.description)}<p style="margin-top:8px"><button type="button" class="btn small" data-desc>AIに紹介文を書いてもらう</button></p>
    <div class="f"><span>写真 <small>4枚まで</small></span><div class="pics" data-pics></div><p style="margin-top:8px"><label class="btn small">${ic('plus')}写真を追加<input type="file" accept="image/*" multiple data-add></label></p></div>
    <fieldset class="f"><legend>見られる人</legend><div class="vis">${Object.keys(VIS).map((k) => `<label><input type="radio" name="visibility" value="${k}">${ic(VIS[k].icon)}${VIS[k].name}</label>`).join('')}</div><p class="visnote" data-vn></p><div data-shared></div></fieldset>
    <label class="check" style="margin-top:18px"><input type="checkbox" name="source" value="web" ${e.source === 'web' ? 'checked' : ''}><span><b>ほかの人が主催する催しを紹介する</b><p>自分は「主催」ではなく「紹介した人」と表示されます。</p></span></label>
    <details ${fromAi && e.link ? 'open' : ''}><summary>リンク、会場の位置、空撮動画</summary>${fld('link', '参考リンク', 'type="url" placeholder="https://"')}
      <p class="f"><span>会場の位置</span></p><p class="sub">空欄なら、住所や場所の名前から自動で調べます。</p><div class="two">${fld('lat', '緯度', 'inputmode="decimal"')}${fld('lng', '経度', 'inputmode="decimal"')}</div><div class="row" style="margin-top:8px"><button type="button" class="btn small" data-geo>住所から調べる</button><button type="button" class="btn small" data-here>いまいる場所</button></div>
      ${fld('earthUrl', '空撮動画のリンク', 'type="url" placeholder="https://youtu.be/..."', 'YouTube、Drive、Vimeo、Google Earth')}${fld('earthProjectUrl', 'Earth Studioプロジェクトのリンク', 'type="url" placeholder="https://drive.google.com/..."', '自分だけに表示')}</details>
    ${e.id ? '<p style="margin-top:24px"><button type="button" class="btn warn" data-del>この企画を削除</button></p>' : ''}</form>
    <div class="df"><button type="button" class="btn" data-a="shut">やめる</button><button type="button" class="btn main" data-save></button></div>`,
  { guard: () => !dirty || window.confirm('入力した内容を保存せずに閉じますか？') });
  const f = $('[data-ed]', d);
  f.kind.value = e.kind; f.visibility.value = e.visibility;
  const drawPics = () => { $('[data-pics]', d).innerHTML = photos.map((p, i) => `<div><img alt="写真${i + 1}" ${p.id ? `data-p="${esc(p.id)}"` : `src="${p.thumb}"`}><button type="button" data-rmp="${i}" aria-label="写真${i + 1}を外す">${ic('x')}</button></div>`).join(''); watchPhotos($('[data-pics]', d)); };
  const drawVis = () => {
    const v = f.visibility.value; $('[data-vn]', d).textContent = VIS[v].note;
    $('[data-shared]', d).innerHTML = v === 'selected' ? `<div class="row" style="margin-top:8px"><div class="tags">${shared.map((m) => `<span class="tag">${esc(m.nickname)}<button type="button" data-rms="${m.id}" aria-label="${esc(m.nickname)}さんを外す">${ic('x')}</button></span>`).join('') || '<span class="sub">まだ誰も選んでいません</span>'}</div><button type="button" class="btn small" data-pick>会員を選ぶ</button></div>` : '';
    $('[data-save]', d).textContent = v === 'private' ? '非公開で保存' : `「${VIS[v].name}」に公開して保存`;
  };
  const values = () => { const o = {}; Object.keys(BLANK).forEach((k) => { if (f.elements[k]) o[k] = f.elements[k].value; }); o.tags = $$('[name=tags]:checked', f).map((i) => i.value); o.source = f.source.checked ? 'web' : ''; return o; };
  const say = (t, c) => { $('[data-aimsg]', d).innerHTML = t ? `<p class="msg ${c || 'info'}">${esc(t)}</p>` : ''; };
  drawPics(); drawVis();
  if (fromAi) { say((!src.title ? '場所を入れました。タイトルや日時を決めてください。' : src.source === 'web' ? '元のページから下書きを入れました。日時や申込方法を、ページと見比べてください。' : 'AIの下書きを入れました。日時や場所を確認し、足りないところを補ってください。') + (src.notes || '')); $$('input,select,textarea', f).forEach((i) => { if (i.name in BLANK && src[i.name] && i.type !== 'radio' && i.type !== 'checkbox') i.classList.add('filled'); }); }

  f.addEventListener('submit', (ev) => ev.preventDefault());
  f.addEventListener('input', (ev) => { dirty = true; if (ev.isTrusted) ev.target.classList.remove('filled'); if ((ev.target.name === 'place' || ev.target.name === 'address') && f.place.value + '|' + f.address.value !== placeWas) { f.lat.value = ''; f.lng.value = ''; } });
  f.addEventListener('change', async (ev) => {
    const t = ev.target;
    if (t.name === 'visibility') { drawVis(); if (t.value === 'selected' && !shared.length) pick(); }
    if (t.hasAttribute('data-add')) { const files = Array.from(t.files); t.value = ''; dirty = true; await busy(null, async () => { for (const x of files) { if (photos.length >= 4) { toast('写真は4枚までです。'); break; } photos.push(await readImage(x)); drawPics(); } }); }
    if (t.hasAttribute('data-read')) { const file = t.files[0]; t.value = ''; if (file) readFlyer(file); }
  });
  /** 読み取った下書きをフォームへ。入力済みの欄は、本人に確かめてから置き換えます */
  function fill(draft, from) {
    const cur = values(), clash = Object.keys(draft).some((k) => k !== 'kind' && k !== 'category' && k !== 'tags' && k !== 'source' && draft[k] && cur[k] && cur[k] !== draft[k]);
    const over = !clash || window.confirm(`入力済みの欄を、${from}から読み取った内容で置き換えますか？\n「キャンセル」を選ぶと、空いている欄だけに入れます。`);
    let n = 0;
    Object.keys(draft).forEach((k) => { const el = f.elements[k], v = draft[k]; if (!el || !v) return; if (k === 'source') { el.checked = v === 'web'; return; } if (k === 'tags') { $$('[name=tags]', f).forEach((i) => { if (v.indexOf(i.value) >= 0) i.checked = true; }); return; } if (k === 'kind') { el.value = v; return; } if (el.value && el.value !== v && !over) return; el.value = v; el.classList.add('filled'); n++; });
    if (f.place.value + '|' + f.address.value !== placeWas) { f.lat.value = ''; f.lng.value = ''; }
    dirty = true; return n;
  }
  async function readFlyer(file) {
    const labels = $$('.photoai .btn', d); labels.forEach((b) => { b.style.pointerEvents = 'none'; b.style.opacity = .5; });
    dirty = true; say('写真を読み取っています。少しお待ちください…');
    try {
      const p = await readImage(file); if (photos.length < 4) { photos.push(p); drawPics(); }
      const r = await api('aiReadPhoto', { image: p.full, mode: S.mode, thinking: S.think }); if (!d.isConnected) return;
      const n = fill(r.draft, '写真');
      say(n ? `${n}か所に入力しました。色のついた欄を確認してください。${r.notes}` : 'この写真からは内容を読み取れませんでした。文字がはっきり写るように撮ってみてください。');
    } catch (x) { say(x instanceof ApiError ? x.message : '写真を読み取れませんでした。', ' '); }
    finally { labels.forEach((b) => { b.style.pointerEvents = ''; b.style.opacity = ''; }); }
  }
  const pick = () => picker(shared, (l) => { shared = l; dirty = true; drawVis(); });
  d.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.rmp) { photos.splice(Number(b.dataset.rmp), 1); dirty = true; drawPics(); }
    if (b.dataset.rms) { shared = shared.filter((m) => m.id !== b.dataset.rms); dirty = true; drawVis(); }
    if (b.hasAttribute('data-pick')) pick();
    if (b.hasAttribute('data-net')) explorer({ q: f.title.value }, (x) => { const n = fill(x, '選んだページ'); say(`${n}か所に入力しました。元のページと見比べて確認してください。${x.notes || ''}`); d.scrollTop = 0; });
    if (b.hasAttribute('data-desc')) busy(b, async () => { const r = await api('aiDescribe', { event: values(), mode: S.mode, thinking: S.think }); f.description.value = r.description; f.description.classList.add('filled'); dirty = true; });
    if (b.hasAttribute('data-geo')) busy(b, async () => { const r = await api('geocode', { q: f.address.value || f.place.value }); f.lat.value = r.lat; f.lng.value = r.lng; placeWas = f.place.value + '|' + f.address.value; dirty = true; toast(`見つかりました: ${r.address}`); });
    if (b.hasAttribute('data-here')) busy(b, async () => { const p = await here(); f.lat.value = p.lat.toFixed(6); f.lng.value = p.lng.toFixed(6); placeWas = f.place.value + '|' + f.address.value; dirty = true; });
    if (b.hasAttribute('data-del')) { if (window.confirm('この企画を削除しますか？写真、参加者、コメントも消え、元に戻せません。')) busy(b, async () => { await api('deleteEvent', { id: e.id }); S.events = S.events.filter((x) => x.id !== e.id); closeAll(); render(); toast('企画を削除しました。'); }); }
    if (b.hasAttribute('data-save')) busy(b, async () => {
      voice.stop(); if (!f.title.value.trim()) { f.title.focus(); throw new ApiError('INPUT', 'タイトルを入力してください。'); }
      if (f.visibility.value === 'selected' && !shared.length) throw new ApiError('INPUT', '見せたい会員を選ぶか、「非公開」にしてください。');
      if ([f.date, f.endDate, f.startTime, f.endTime, f.capacity].some((i) => i.validity.badInput)) throw new ApiError('INPUT', '日付、時刻、定員の入力を確認してください。');
      const r = await api('saveEvent', { event: Object.assign(values(), { id: e.id, sharedWith: shared.map((m) => m.id), keepPhotos: photos.filter((p) => p.id).map((p) => p.id), newPhotos: photos.filter((p) => !p.id) }) });
      dirty = false; d.shut(true); if (!e.id) { S.view = 'mine'; history.pushState(null, '', location.pathname + '#mine'); }
      put(r.event); if (!e.id) window.scrollTo(0, 0);
      toast(r.event.visibility === 'private' ? '保存しました。今は自分だけが見られます。' : '保存しました。', { label: '共有する', run: () => share(r.event.id) });
    });
  });
}
/* ============================================================
 * ネットから探して登録（Google検索 / Googleマップ / URL）
 * 検索結果は保存せず、選んだ1件だけを下書きにします
 * ========================================================== */
function explorer(init, done) {
  let where = 'web', pos = null, res = null, run = 0;
  const d = dialog(`${head('ネットから探して登録')}<div class="db"><div class="vis v3" role="group" aria-label="探し方">${[['web', 'globe', 'Webサイト'], ['maps', 'pin', 'Googleマップ'], ['url', 'link', 'URLから']].map((x) => `<button type="button" data-w="${x[0]}">${ic(x[1])}${x[2]}</button>`).join('')}</div>
    <form data-ex></form><div data-res aria-live="polite"></div></div>`, { onClose() { run++; } });
  const f = $('[data-ex]', d), box = $('[data-res]', d); let q = init.q || '', area = S.me.area || '', url = '', period = '';
  const keep = () => { if (f.q) { q = f.q.value; area = f.area.value; } if (f.period) period = f.period.value; if (f.url) url = f.url.value; };
  function form() {
    voice.stop(); $$('[data-w]', d).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.w === where))); box.innerHTML = ''; res = null;
    f.innerHTML = where === 'url' ? `<label class="f"><span>催しのページのURL</span><input name="url" type="url" inputmode="url" required maxlength="1500" placeholder="https://" value="${esc(url)}"></label><p class="sub" style="margin-top:6px">チラシのPDFや、催しの一覧ページも読めます。会員限定のページとSNSは読めないことがあります。</p><p style="margin-top:14px"><button class="btn coral wide" data-go>ページを読み取る</button></p>`
      : `<label class="f" for="exq"><span>${where === 'maps' ? 'どんな場所？' : '探したいこと'}</span></label>${vField('input', `id="exq" name="q" required maxlength="200" placeholder="${where === 'maps' ? '読書会ができる静かなカフェ' : '親子で参加できる星空観察会'}"`, q)}
      <div class="${where === 'web' ? 'two' : ''}"><label class="f"><span>エリア</span><input name="area" maxlength="60" placeholder="市区町村や駅名" value="${esc(area)}"></label>${where === 'web' ? `<label class="f"><span>時期</span><select name="period">${[['', '3か月以内'], ['weekend', '今週末'], ['month', '今月中'], ['next', '来月']].map((x) => `<option value="${x[0]}" ${x[0] === period ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label>` : ''}</div>
      ${where === 'maps' ? `<p style="margin-top:8px"><button type="button" class="btn small" data-pos>${ic('pin')}${pos ? 'いまいる場所のまわりを探します' : 'いまいる場所を使う'}</button></p>` : ''}<p style="margin-top:14px"><button class="btn coral wide" data-go>${where === 'maps' ? 'Googleマップで探す' : 'Webサイトから探す'}</button></p>`;
  }
  const src = (s, m) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a>${m ? '<span class="gm" translate="no">Google Maps</span>' : ''}`;
  function draw() {
    const m = res.where === 'maps';
    box.innerHTML = (res.items.length ? `<p class="msg info">AIが探した候補です。まちがいや古い情報が混ざることがあるので、登録する前に元のページを確かめてください。</p>${res.items.map((x, i) => `<article class="found"><h3>${esc(x.title)}</h3><div class="meta">${x.when ? `<div>${ic('cal')}<span>${esc(x.when)}</span></div>` : ''}${x.place ? `<div>${ic('pin')}<span>${esc(x.place)}</span></div>` : ''}</div>${x.about ? `<p>${esc(x.about)}</p>` : ''}<p class="src">出典 ${(x.sources.length ? x.sources : [{ url: x.url, title: x.url.replace(/^https?:\/\/([^/]+).*$/, '$1') }]).map((s) => src(s, m)).join('、')}</p>
      <div class="row">${m ? `<button type="button" class="btn small main" data-pl="${i}">この場所で企画する</button><button type="button" class="btn small" data-at="${i}">ここの催しを探す</button>` : x.url ? `<button type="button" class="btn small main" data-rd="${i}">この催しを登録する</button>` : ''}</div></article>`).join('')}` : '<p class="msg info">条件に合うものは見つかりませんでした。言葉を短くするか、エリアや時期を広げてみてください。</p>')
      + (res.suggestions.length ? '<p class="sub" style="margin-top:18px">Googleで続けて検索</p><div data-sug></div>' : '');
    // Googleの検索候補は規約で表示が必要です。安全のため、隔離した枠の中に表示します
    res.suggestions.forEach((h) => { const fr = document.createElement('iframe'); fr.className = 'sug'; fr.title = 'Googleの検索候補'; fr.setAttribute('sandbox', 'allow-popups allow-popups-to-escape-sandbox'); fr.srcdoc = `<base target="_blank"><body style="margin:0">${h}</body>`; $('[data-sug]', box).append(fr); });
  }
  const finish = (x) => { d.shut(true); done(x); };
  function choose(r) {
    if (r.drafts.length === 1) return finish(Object.assign(r.drafts[0], { notes: r.notes }));
    box.innerHTML = `<p style="margin-top:20px"><b>${r.drafts.length}件見つかりました。登録するものを選んでください。</b></p>${r.drafts.map((x, i) => `<article class="found"><h3>${esc(x.title)}</h3><p class="sub">${esc(whenText(x))}${x.place ? '、' + esc(x.place) : ''}${isPast(x) ? '（終了しています）' : ''}</p><div class="row"><button type="button" class="btn small main" data-dr="${i}">これを登録する</button></div></article>`).join('')}`;
    $$('[data-dr]', box).forEach((b) => { b.onclick = () => finish(Object.assign(r.drafts[b.dataset.dr], { notes: r.notes })); });
  }
  const read = (b, u, hint) => busy(b, async () => { const id = ++run; const r = await api('readPage', { url: u, hint, mode: S.mode, thinking: S.think }); if (id === run) choose(r); });
  function search(b) {
    return busy(b, async () => {
      const id = ++run; voice.stop(); box.innerHTML = '<p class="sub" style="padding:20px 0">探しています。30秒ほどかかることがあります…</p>';
      try { const r = await api('explore', Object.assign({ where, q, area, period, mode: S.mode, thinking: S.think }, where === 'maps' && pos ? pos : {})); if (id !== run) return; res = r; draw(); }
      catch (e) { if (id === run) box.innerHTML = `<p class="msg" role="alert">${esc(e instanceof ApiError ? e.message : '検索できませんでした。')}</p>`; if (!(e instanceof ApiError)) throw e; }
    });
  }
  f.addEventListener('submit', (e) => { e.preventDefault(); keep(); const b = $('[data-go]', f); if (where === 'url') read(b, url.trim(), ''); else search(b); });
  d.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.w) { keep(); run++; where = b.dataset.w; form(); }
    if (b.hasAttribute('data-pos')) busy(b, async () => { pos = pos ? null : await here(); keep(); form(); });
    if (b.dataset.rd) { const x = res.items[b.dataset.rd]; read(b, x.url, x.title); }
    if (b.dataset.pl) { const x = res.items[b.dataset.pl]; finish({ place: x.title, link: x.url.length <= 500 ? x.url : '' }); }
    if (b.dataset.at) { q = res.items[b.dataset.at].title + 'の催し'; where = 'web'; form(); search($('[data-go]', f)); }
  });
  form();
}
const here = () => new Promise((ok, ng) => { if (!navigator.geolocation) return ng(new ApiError('GEO', 'この端末では位置情報を使えません。')); navigator.geolocation.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude }), () => ng(new ApiError('GEO', '位置情報を使えませんでした。ブラウザの設定で許可してください。')), { timeout: 15000, maximumAge: 300000 }); });

/* ============================================================
 * AI相談
 * ========================================================== */
const EG = ['近くで参加できる集まりはありますか？', '土日に、ひとりで行っても大丈夫な会は？', '近所で気軽にできるお茶会を企画したい'];
const modeLabel = () => `<button type="button" class="modebtn" data-a="modes">${ic('chat')}<span><b>${MODES[S.mode].name}</b><br><span class="sub">${S.mode === 'auto' ? '' : MODES[S.mode].note + '、'}思考レベル ${THINK[S.think][0]}</span></span>${ic('down')}</button>`;
function aiView() {
  return `<div class="dusk"><div class="wrap narrow ai"><div class="aibar">${modeLabel()}</div><div class="log" id="log" aria-live="polite">${S.chat.length ? S.chat.map(bubble).join('') : `<div><h1 style="font-size:1.4rem">どんな集まりを探していますか？</h1><p>趣味、エリア、都合のいい日を教えてください。合う集まりを3つまで選びます。自分で企画する相談もできます。</p><div class="eg">${EG.map((t) => `<button type="button" data-a="eg">${t}</button>`).join('')}</div></div>`}${S.thinkingNow ? '<p class="bot" role="status">考えています…</p>' : ''}</div>
  <div class="ask"><form data-f2="ask">${`<div style="flex:1;min-width:0">${vField('textarea', 'id="ask" name="text" rows="1" maxlength="3000" aria-label="相談内容" placeholder="相談したいことを入力"', S.draftAsk || '')}</div>`}<button class="btn coral" aria-label="送信" ${S.thinkingNow ? 'disabled' : ''}>${ic('send')}</button></form></div></div></div>`;
}
function bubble(m, i) {
  if (m.role === 'user') return `<div class="me">${esc(m.text)}</div>`;
  return `<div class="bot">${m.conditions && m.conditions.length ? `<p class="cond">${m.conditions.map(esc).join('、')} で探しました</p>` : ''}${md(m.text)}${(m.events || []).map((e) => `<button type="button" class="hit" data-a="open" data-id="${esc(e.id)}"><span class="th">${picture(e)}</span><span class="tx"><b>${esc(e.title)}</b><span>${esc(whenText(e))}${e.place ? '<br>' + esc(e.place) : ''}</span>${e.reason ? `<span class="rs">${esc(e.reason)}</span>` : ''}${seat(e)}</span></button>`).join('')}
  <div class="foot">${m.draft ? `<button type="button" class="btn small lamp" data-a="usedraft" data-i="${i}">「${esc(m.draft.title)}」を企画にする</button>` : ''}<button type="button" class="btn small" data-a="readchat" data-i="${i}">${ic('sound')}読み上げ</button><button type="button" class="btn small" data-a="net" data-i="${i}">${ic('search')}ネットでも探す</button>${m.note ? `<span class="sub">${esc(m.note)}</span>` : ''}</div></div>`;
}
/** 返答の表示用。文字をすべてエスケープしてから、最低限の書式だけを付けます */
function md(src) {
  const codes = [];
  const t = esc(src).replace(/```[\w-]*\n?([\s\S]*?)```/g, (_, c) => { codes.push(c.replace(/\n$/, '')); return `\n\u0001${codes.length - 1}\u0001\n`; });
  const inl = (s) => s.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  let out = '', list = '', para = [], tb = [];
  const flush = () => { if (para.length) { out += `<p>${para.join('<br>')}</p>`; para = []; } if (list) { out += `</${list}>`; list = ''; } if (tb.length) { out += `<table>${tb.map((r, i) => `<tr>${r.map((c) => i ? `<td>${inl(c)}</td>` : `<th>${inl(c)}</th>`).join('')}</tr>`).join('')}</table>`; tb = []; } };
  t.split('\n').forEach((l) => {
    let m;
    if ((m = /^\u0001(\d+)\u0001$/.exec(l))) { flush(); out += `<pre><code>${codes[m[1]]}</code></pre>`; }
    else if (/^\s*\|.*\|\s*$/.test(l)) { if (!tb.length) flush(); if (!/^[\s|:-]+$/.test(l)) tb.push(l.trim().slice(1, -1).split('|').map((c) => c.trim())); }
    else if ((m = /^#{1,6}\s+(.*)/.exec(l))) { flush(); out += `<h4>${inl(m[1])}</h4>`; }
    else if ((m = /^\s*(?:([-*•])|(\d+)[.)])\s+(.*)/.exec(l))) { const k = m[1] ? 'ul' : 'ol'; if (list !== k) { flush(); out += `<${k}>`; list = k; } out += `<li>${inl(m[3])}</li>`; }
    else if (!l.trim()) flush();
    else { if (list || tb.length) flush(); para.push(inl(l)); }
  });
  flush(); return out;
}
async function ask(text) {
  text = text.trim(); if (!text || S.thinkingNow) return;
  voice.stop(); S.draftAsk = ''; S.chat.push({ role: 'user', text }); S.thinkingNow = true; render();
  const chat = S.chat;
  try {
    const r = await api('aiChat', { messages: chat.map((m) => ({ role: m.role, text: m.text })), mode: S.mode, thinking: S.think });
    chat.push({ role: 'model', text: r.reply, events: r.events, conditions: r.conditions, draft: r.draft, note: r.fellBack ? `${MODES[S.mode].name}を使えなかったため、${r.modelMode === 'helium' ? 'ヘリウム' : '予備のモデル'}が答えました` : S.mode === 'auto' && MODES[r.modelMode] ? `${MODES[r.modelMode].note}が答えました` : '' });
  } catch (e) { chat.pop(); S.draftAsk = text; toast(e instanceof ApiError ? e.message : '送信できませんでした。'); }
  S.thinkingNow = false; if (S.view === 'ai' && inApp()) render();
}
function modeSheet() {
  const lockd = S.me && S.me.carbonLocked;
  const d = dialog(`${head('AIの答え方')}<div class="db"><fieldset><legend><h3>モード</h3></legend>${Object.keys(MODES).map((k) => { const m = MODES[k]; return `<label class="opt"><input type="radio" name="mode" value="${k}" ${S.mode === k ? 'checked' : ''} ${k === 'carbon' && lockd ? 'disabled' : ''}><span><b>${m.name}</b> ${m.isNew ? '<b class="badge">New</b>' : ''}<br><span class="sub">${m.note}${k === 'carbon' && lockd ? '（管理者がロックしています）' : ''}</span></span>${m.lock ? ic('lock') : ''}</label>`; }).join('')}</fieldset>
  <fieldset style="margin-top:24px"><legend><h3>思考レベル</h3></legend>${Object.keys(THINK).map((k) => `<label class="opt"><input type="radio" name="think" value="${k}" ${S.think === k ? 'checked' : ''}><span><b>${THINK[k][0]}</b><br><span class="sub">${THINK[k][1]}</span></span></label>`).join('')}</fieldset><p class="sub" style="margin-top:14px">写真の読み取りと紹介文づくりにも使われます。レベルを上げると、答えるまでの時間が長くなります。</p></div><div class="df"><button type="button" class="btn main" data-a="shut">決める</button></div>`, { sheet: true });
  d.addEventListener('change', (e) => { S[e.target.name === 'mode' ? 'mode' : 'think'] = e.target.value; store.set('mode', S.mode); store.set('think', S.think); const b = $('.aibar'); if (b) b.innerHTML = modeLabel(); });
}

/* ============================================================
 * マイページ
 * ========================================================== */
function meView() {
  const m = S.me;
  return `<div class="wrap narrow page"><h1>マイページ</h1>
  <section class="sec"><h2>会員コード</h2><p class="code">${esc(m.code)}</p><p class="sub">家族や友人に伝えると、「指定した人」に選んでもらえます。</p><p style="margin-top:8px"><button type="button" class="btn small" data-a="mycode">${ic('copy')}コードをコピー</button></p></section>
  <section class="sec"><h2>プロフィール</h2><form data-f="profile"><label class="f"><span>ニックネーム</span><input name="nickname" maxlength="20" required value="${esc(m.nickname)}"></label><label class="f"><span>活動エリア <small>会員検索で表示されます</small></span><input name="area" maxlength="40" value="${esc(m.area)}" placeholder="市区町村まで"></label><label class="f"><span>好きなこと <small>自分用のメモです</small></span><textarea name="bio" maxlength="300" style="min-height:80px">${esc(m.bio)}</textarea></label><div data-msg></div><p style="margin-top:14px"><button class="btn main">プロフィールを保存</button></p></form></section>
  <section class="sec"><h2>家族・友人リスト</h2><div class="tags" style="margin-top:10px">${S.contacts.map((c) => `<span class="tag">${esc(c.nickname)}（${esc(c.label)}）<button type="button" data-a="uncontact" data-id="${esc(c.id)}" aria-label="${esc(c.nickname)}さんをリストから外す">${ic('x')}</button></span>`).join('') || '<p class="sub">まだ登録がありません。</p>'}</div><form data-f2="contact" class="row" style="margin-top:12px;flex-wrap:nowrap"><input name="q" maxlength="30" aria-label="ニックネームまたは会員コード" placeholder="ニックネームか会員コード"><button class="btn">探す</button></form><div id="cfound"></div></section>
  <section class="sec"><h2>パスワードの変更</h2><form data-f="change">${pwField('currentPassword', '現在のパスワード', 'current-password')}${pwField('newPassword', '新しいパスワード', 'new-password', '8文字以上で、英字と数字の両方を入れてください。')}${pwField('newPassword2', '新しいパスワード（確認）', 'new-password')}<div data-msg></div><p style="margin-top:14px"><button class="btn main">パスワードを変更</button></p></form></section>
  ${m.isAdmin ? '<section class="sec"><h2>管理</h2><p class="sub">通報の確認、会員の利用停止ができます。</p><p style="margin-top:10px"><button type="button" class="btn" data-a="admin">管理画面を開く</button></p></section>' : ''}
  <section class="sec"><h2>アプリについて</h2><p>画面 ${esc(VER)}、サーバー ${esc(m.apiVersion)}</p><p class="sub">AIの利用は1日${m.aiLimit}回までです。</p><div class="row" style="margin-top:12px"><button type="button" class="btn" data-a="logout">ログアウト</button><button type="button" class="btn warn" data-a="quit">退会する</button></div></section></div>`;
}
function adminDialog(r) {
  const d = dialog(`${head('管理')}<div class="db" data-ad></div>`);
  const draw = (x) => {
    $('[data-ad]', d).innerHTML = `<h3>通報（${x.reports.length}件）</h3>${x.reports.map((p) => `<div class="cm"><div><b>${esc(p.title)}</b><p class="sub">主催 ${esc(p.host)}</p><p>${esc(p.description)}</p><p class="msg">${esc(p.reason)}</p><div class="row" style="margin-top:8px"><button type="button" class="btn small warn" data-ev="${esc(p.eventId)}" data-b="1">公開を止める</button><button type="button" class="btn small" data-ev="${esc(p.eventId)}" data-b="">問題なし</button></div></div></div>`).join('') || '<p class="sub">未対応の通報はありません。</p>'}
    <h3 style="margin-top:28px">会員（${x.members.length}人）</h3>${x.members.map((m) => `<div class="mem"><div class="nm"><b>${esc(m.nickname)}</b><br><span class="sub">コード ${esc(m.code)}、登録 ${esc(m.createdAt.slice(0, 10))}</span></div>${m.admin ? '<span class="sub">管理者</span>' : `<button type="button" class="btn small ${m.status === 'active' ? 'warn' : ''}" data-mb="${esc(m.id)}" data-s="${m.status === 'active' ? '1' : ''}">${m.status === 'active' ? '利用を止める' : '再開する'}</button>`}</div>`).join('')}`;
  };
  d.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.ev) busy(b, async () => draw(await api('adminSetEvent', { id: b.dataset.ev, block: !!b.dataset.b }))); if (b.dataset.mb) { if (b.dataset.s && !window.confirm('この会員の利用を止めますか？')) return; busy(b, async () => draw(await api('adminSetMember', { id: b.dataset.mb, suspend: !!b.dataset.s }))); } });
  draw(r);
}

/* ============================================================
 * 使い方ガイド
 * ========================================================== */
const GUIDE = [
  ['はじめる（会員登録）', '<ol><li>ログイン画面の「はじめての方」を押します。</li><li>ニックネームとメールアドレスを入れ、4つの項目を読んで同意のチェックを入れます。</li><li>メールで届いた仮パスワードでログインします。使えるのは24時間です。</li><li>新しいパスワードを決めると、すべての機能を使えます。</li></ol><p>パスワードを忘れたときは「パスワードをお忘れの方」から、新しい仮パスワードを受け取れます。目のマークを押すと、入力中のパスワードを確認できます。</p>'],
  ['企画をつくる', '<ol><li>「つくる」（パソコンでは「企画をつくる」）を押します。</li><li>タイトルを入れます。ほかの欄は、決まっているものだけで大丈夫です。</li><li>下の「非公開で保存」を押します。</li></ol><p>つくった企画は、自分で変えるまで誰にも見えません。</p>'],
  ['写真から自動で入力する', '<ol><li>企画をつくる画面の一番上で「撮影する」か「写真を選ぶ」を押します。</li><li>AIがチラシの文字を読み、タイトル、日時、場所、紹介文などを入れます。</li><li>色のついた欄を見て、まちがいを直してから保存します。</li></ol><p>読み取りは完全ではありません。特に日付と時刻は、必ず写真と見比べてください。</p>'],
  ['ネットから探して登録する', '<ol><li>「見つける」の上か、企画をつくる画面の「ネットから探して」を押します。</li><li>探し方を選びます。<b>Webサイト</b>は催しやサークル、<b>Googleマップ</b>は会場にできる場所、<b>URLから</b>は見たいページが決まっているときに使います。</li><li>候補の「出典」を開いて内容を確かめ、「この催しを登録する」を押します。</li><li>元のページを読み取った下書きが入ります。日時や申込方法を見比べ、直してから保存します。</li></ol><p>登録した催しも、最初は非公開です。ほかの人が主催する催しには「紹介した人」としてあなたの名前が出ます。アプリの「参加する」は仲間への意思表示なので、申し込みは元のページで行ってください。</p>'],
  ['声で入力する', '<p>マイクのマークがある欄では、話した言葉がそのまま文字になります。考えて黙っていても終わりません。<b>「停止」を押すまで聞き続けます。</b></p><p>はじめて使うときは、マイクの使用を許可してください。LINEの中で開いているときは使えないことがあるので、ChromeやSafariで開き直してください。</p>'],
  ['見られる人を選ぶ', '<table class="vt"><tr><th>非公開</th><td>自分だけ。最初はこの状態です。</td></tr><tr><th>指定した人</th><td>選んだ会員だけ。家族や友人など、何人でも選べます。</td></tr><tr><th>会員全体</th><td>登録会員なら誰でも。</td></tr><tr><th>誰でも</th><td>URLを知っていれば、会員でない人もログインなしで見られます。</td></tr></table><p style="margin-top:10px">「自分の企画」の一覧にある4つのボタンを押すと、すぐに切り替わります。まちがえたら「元に戻す」を押してください。</p>'],
  ['家族や友人だけに見せる', '<ol><li>相手にも会員登録をしてもらい、マイページの「会員コード」を教えてもらいます。</li><li>自分の企画で「指定した人」を押し、ニックネームかコードで探します。</li><li>相手にチェックを入れて「決める」を押します。</li></ol><p>「リストに追加」で家族、友人、仲間に分けておくと、次からは「家族を全員選ぶ」のようにまとめて選べます。名前の横の×で外せます。</p>'],
  ['LINEで共有する', '<ol><li>企画のカードか詳細画面で「共有」のボタンを押します。</li><li>公開範囲を確かめます。非公開のままでは、相手は開けません。</li><li>「LINEで送る」を押し、送る相手を選びます。</li></ol><p>会員でない人に見せたいときは、公開範囲を「誰でも」にします。「リンクをコピー」でメールなどにも貼れます。</p>'],
  ['AIに相談する', '<p>「見つける」の上の欄か「AI相談」で、「土曜に近くで、初心者でも入れる会」のように話しかけてください。合う集まりを3つまで選び、空き状況と一緒に出します。新しい集まりの案ももらえます。案が気に入ったら「企画にする」を押すと、登録画面に下書きが入ります。</p><table class="vt"><tr><th>自動モード</th><td>相談の内容に合わせて切り替えます。</td></tr><tr><th>日々の暮らしをサポート</th><td>ふだんの相談に。最初はこれです。</td></tr><tr><th>詳細な分析</th><td>候補を比べたり、じっくり検討したいときに。</td></tr><tr><th>コードと複雑な作業</th><td>細かい段取り表やプログラムに。</td></tr></table><p style="margin-top:10px">思考レベルは「低」が最も速く、「高」にするほど時間をかけて考えます。</p>'],
  ['声で聞く', '<p>企画の詳細で「紹介を聞く」、AIの返事で「読み上げ」を押すと、音声で聞けます。もう一度押すと止まります。最初の声が出るまで、数秒から十数秒かかることがあります。</p>'],
  ['Google Earth Studioで空撮動画をつける', '<p>パソコンのChromeと、Earth Studioを使えるGoogleアカウントが必要です。</p><ol><li>企画に住所を入れて保存し、詳細画面の「Google Earth Studioで空撮動画をつくる」を開きます。</li><li>「カメラ設定をコピー」と「会場データ（KML）を保存」を押します。</li><li>Earth Studioで新しいプロジェクトをつくり、Quick Startの「Orbit」を選んで、コピーした値を入れます。</li><li>KMLはEarth Studioの読み込み機能で重ねると、会場の目印になります。目印を動画に入れたくないときは、書き出す前に非表示にします。</li><li>書き出した動画をYouTubeかGoogle Driveに置き、見る人に合わせて共有設定をします。</li><li>編集画面の「リンク、会場の位置、空撮動画」にリンクを貼ります。</li></ol><p>動画には「Google Earth」などの権利表示を残してください。プロジェクトファイル（.esp）をDriveに置いてリンクを貼っておくと、あとで続きから直せます。</p>'],
  ['安心して使うために', '<ul><li>自宅の住所や電話番号は、紹介文に書かないでください。</li><li>はじめての人と会うときは、明るい時間の、人が多い場所を選んでください。</li><li>気になる企画を見つけたら、詳細画面の一番下から通報できます。</li></ul>']
];
function guideView() {
  return `<div class="wrap narrow page guide"><h1>使い方ガイド</h1><div class="toc" style="margin-top:10px">${GUIDE.map((g, i) => `<button type="button" class="link" data-a="toc" data-i="${i}">${g[0]}</button>`).join('')}</div>${GUIDE.map((g, i) => `<section class="sec" id="g${i}"><h2>${g[0]}</h2>${g[1]}</section>`).join('')}<p class="sub" style="margin-top:20px">${esc(APP)} ${esc(VER)}</p></div>`;
}

/* ============================================================
 * 操作の受け口
 * ========================================================== */
const act = {
  shut: (b) => b.closest('dialog').shut(),
  go: (b) => { if (b.dataset.v !== 'guide' && !inApp()) S.guest = S.guest || null; go(b.dataset.v); },
  gate: (b) => { closeAll(); S.guest = null; S.view = 'home'; S.gate = b.dataset.v || 'login'; if (location.hash) history.replaceState(null, '', location.pathname + location.search); render(); window.scrollTo(0, 0); },
  eye: (b) => { const i = $('input', b.parentElement), on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.innerHTML = ic(on ? 'eyeoff' : 'eye'); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'パスワードを隠す' : 'パスワードを表示'); },
  mic: (b) => voice.toggle($('textarea,input', b.parentElement)),
  micstop: () => voice.stop(),
  new: () => editor(BLANK),
  net: (b) => explorer({ q: b.dataset.i ? S.chat.slice(0, b.dataset.i).filter((m) => m.role === 'user').map((m) => m.text).pop() : '' }, (d) => editor(d, true)),
  open: (b) => openEvent(b.dataset.id),
  edit: (b) => busy(b, async () => { const r = await api('getEvent', { id: b.dataset.id }); $$('dialog').forEach((d) => { if ($('[data-det]', d)) d.shut(true); }); editor(r.event); }),
  share: (b) => share(b.dataset.id),
  vis: (b) => { const e = eventBy(b.dataset.id), v = b.dataset.v; if (v === 'selected' && (e.visibility === 'selected' || !(e.sharedWith || []).length)) return pickFor(e.id); if (e.visibility !== v) return busy(b, () => changeVis(e.id, v).then(redrawShare)); },
  pickfor: (b) => pickFor(b.dataset.id),
  filter: (b) => { const { k, v } = b.dataset; S.f[k] = S.f[k] === v && k !== 'tab' ? '' : v; $$(`[data-a=filter][data-k=${k}]`).forEach((x) => x.setAttribute('aria-pressed', String(S.f[k] === x.dataset.v))); drawList(); },
  clear: () => { S.f = { q: '', cat: '', kind: '', freq: '', area: '', tab: 'all', near: null }; render(); },
  near: (b) => busy(b, async () => { S.f.near = S.f.near ? null : await here(); b.setAttribute('aria-pressed', String(!!S.f.near)); drawList(); }),
  join: (b) => busy(b, async () => { const e = S.open; put((await api('setJoin', { id: e.id, status: e.myStatus === b.dataset.v ? '' : b.dataset.v })).event); }),
  narrate: (b) => player.toggle(b, async () => { const e = S.open || S.guest; if (!S.me) return [e.title, whenText(e).replace(/（.）/g, ''), e.place && '場所は、' + e.place, e.description].filter(Boolean).join('。\n'); return (await api('narration', { id: e.id })).text; }),
  map: (b) => { const e = S.open || S.guest, box = b.closest('.det'); $('[data-map]', box).src = mapSrc(e, b.dataset.v); $$('[data-a=map]', box).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); },
  kml: () => { const e = S.open; save(`${e.title.replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40)}.kml`, kml(e), 'application/vnd.google-earth.kml+xml'); },
  cam: () => copy(camText(S.open), 'カメラ設定をコピーしました。'),
  uncomment: (b) => { if (window.confirm('このコメントを削除しますか？')) busy(b, async () => { const r = await api('deleteComment', { commentId: b.dataset.id }); if (r.event) put(r.event); }); },
  report: (b) => { const t = window.prompt('気になった点を教えてください。管理者が確認します。'); if (t && t.trim()) busy(b, async () => { await api('report', { id: b.dataset.id, reason: t }); toast('通報を受け付けました。'); }); },
  modes: modeSheet,
  eg: (b) => ask(b.textContent),
  usedraft: (b) => editor(S.chat[b.dataset.i].draft, true),
  readchat: (b) => player.toggle(b, async () => S.chat[b.dataset.i].text),
  mycode: () => copy(S.me.code, '会員コードをコピーしました。'),
  uncontact: (b) => busy(b, async () => { S.contacts = (await api('setContact', { memberId: b.dataset.id, label: '' })).contacts; render(); }),
  addcontact: (b) => busy(b, async () => { S.contacts = (await api('setContact', { memberId: b.dataset.id, label: $('select', b.parentElement).value })).contacts; render(); toast('リストに追加しました。'); }),
  admin: (b) => busy(b, async () => adminDialog(await api('adminOverview'))),
  logout: (b) => busy(b, async () => { try { await api('logout', {}, true); } catch (e) { /* 通信できなくても、この端末からは必ずログアウトします */ } signOut(); toast('ログアウトしました。'); }),
  quit: () => { const d = dialog(`${head('退会する')}<form class="db" data-quit><p>自分の企画、写真、コメント、参加の記録をすべて削除します。元に戻せません。</p>${pwField('quitpw', 'パスワード', 'current-password')}<p style="margin-top:20px"><button class="btn warn wide">すべて削除して退会する</button></p></form>`, { sheet: true }); $('form', d).addEventListener('submit', (e) => { e.preventDefault(); busy($('.btn', e.target), async () => { await api('deleteAccount', { password: e.target.quitpw.value }); signOut(); toast('退会しました。ご利用ありがとうございました。'); }); }); },
  toc: (b) => $('#g' + b.dataset.i).scrollIntoView({ behavior: 'smooth', block: 'center' })
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && act[b.dataset.a]) act[b.dataset.a](b); });
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('g[data-a]')) { e.preventDefault(); act.open(e.target); } });
document.addEventListener('input', (e) => {
  if (e.target.id === 'q') { S.f.q = e.target.value; drawList(); }
  if (e.target.id === 'ask') { S.draftAsk = e.target.value; e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 2 + 'px'; }
});
document.addEventListener('change', (e) => { if (e.target.dataset.sel) { S.f[e.target.dataset.sel] = e.target.value; drawList(); } if (e.target.hasAttribute('data-agree')) { const f = e.target.form; $('[data-submit]', f).disabled = !$$('[data-agree]', f).every((c) => c.checked); } });
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (f.dataset.f) {
    e.preventDefault(); const box = $('[data-msg]', f), b = $('.btn', f); box.innerHTML = '';
    busy(b, async () => { try { await forms[f.dataset.f](f); } catch (x) { if (x instanceof ApiError && box.isConnected) box.innerHTML = `<p class="msg" role="alert">${esc(x.message)}</p>`; else throw x; } });
  } else if (f.dataset.f2 === 'ask') { e.preventDefault(); ask(f.text.value); }
  else if (f.dataset.f2 === 'hero') { e.preventDefault(); const t = f.text.value.trim(); go('ai'); if (t) ask(t); else $('#ask').focus(); }
  else if (f.dataset.f2 === 'contact') { e.preventDefault(); const q = f.q.value.trim(); if (q) busy($('button', f), async () => { const L = (await api('searchMembers', { q })).members; $('#cfound').innerHTML = L.map((m) => `<div class="mem"><div class="nm"><b>${esc(m.nickname)}</b><br><span class="sub">コード ${esc(m.code)}</span></div><select aria-label="分類">${LABELS.map((l) => `<option>${l}</option>`).join('')}</select><button type="button" class="btn small" data-a="addcontact" data-id="${esc(m.id)}">追加</button></div>`).join('') || '<p class="sub" style="padding:10px 0">見つかりませんでした。相手に会員コードを聞いてみてください。</p>'; }); }
  else if (f.hasAttribute('data-comment')) { e.preventDefault(); const t = f.body.value.trim(); if (t) { voice.stop(); busy($('.btn.main', f), async () => put((await api('addComment', { id: S.open.id, body: t })).event)); } }
});

/* ============================================================
 * 開始
 * ========================================================== */
(async function start() {
  document.title = document.title.replace('まちあかり', APP);
  S.view = viewOf();
  if (S.token && READY) {
    try { S.me = (await api('me', {}, true)).me; }
    catch (e) { if (e.code === 'AUTH') { S.token = ''; store.del('token'); } else { $('#main').innerHTML = `<div class="boot"><p>${esc(e.message)}</p><p style="margin-top:16px"><button type="button" class="btn main">もう一度つなぐ</button></p></div>`; $('#main .btn').onclick = () => location.reload(); return; } }
  }
  if (!S.me && S.pending && READY) {
    try { const r = await api('getEvent', { id: S.pending }, true); S.today = r.today; S.guest = r.event; document.title = r.event.title + '｜' + APP; } catch (e) { if (e.code !== 'NOT_FOUND') toast(e.message); }
  }
  render();
  if (S.guest) { S.open = null; loadFull(S.guest); }
  if (inApp()) loadAll();
})();
})();
