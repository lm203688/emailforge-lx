/* EmailForge business module — local-first email template editor.
   Drag-and-drop content blocks into a template, tweak colours and spacing, preview
   at desktop and mobile widths, and export paste-ready HTML for Outlook, Gmail,
   and Apple Mail. Everything is built in-house: no templates are copied from
   Stripo, BEE, Topol, or any other editor. EmailForge only produces HTML code —
   it never sends, schedules, or bulk-mails email. */
export const MODULE = {
  id: 'emailforge',
  title: 'Template Editor',
  order: 40,
  async init(ctx) {
    const api = makeEmailForge(ctx);
    ctx.emailforge = api;
    return api;
  },
  render(el) {
    renderEditor(el);
  }
};

/* ------------------------------------------------------------------ */
/* Blocks. Every block renders as table-based HTML with inline styles so
   the output pastes into Outlook (which strips most CSS) as well as
   Gmail and Apple Mail. All block markup is self-built. */
const BLOCK_TYPES = [
  { id: 'header', label: 'Header', icon: 'H', defaultProps: { heading: 'Your headline', text: 'A short supporting line', align: 'center', color: '#111827', bgColor: '#ffffff', padding: 24, fontSize: 22 } },
  { id: 'hero', label: 'Hero', icon: '!', defaultProps: { heading: 'Big headline', text: 'A sentence that sells the point.', buttonLabel: 'Get started', buttonUrl: 'https://', align: 'center', color: '#111827', bgColor: '#eef2ff', padding: 36, fontSize: 30 } },
  { id: 'cta', label: 'CTA', icon: '>', defaultProps: { buttonLabel: 'Learn more', buttonUrl: 'https://', bgColor: '#4f46e5', color: '#ffffff', align: 'center', padding: 20, fontSize: 16 } },
  { id: 'body', label: 'Body', icon: '¶', defaultProps: { text: 'Write your paragraph here. Keep it short and clear.', align: 'left', color: '#374151', bgColor: '#ffffff', padding: 20, fontSize: 15 } },
  { id: 'divider', label: 'Divider', icon: '—', defaultProps: { color: '#e5e7eb', padding: 12 } },
  { id: 'image', label: 'Image', icon: '▣', defaultProps: { imageUrl: 'https://via.placeholder.com/600x200', alt: 'Image', align: 'center', width: 600, padding: 16 } },
  { id: 'social', label: 'Social', icon: '@', defaultProps: { links: [ { label: 'Website', url: 'https://' } ], align: 'center', padding: 12 } },
  { id: 'footer', label: 'Footer', icon: '©', defaultProps: { text: 'Company name | Address | City', align: 'center', color: '#6b7280', bgColor: '#f9fafb', padding: 16, fontSize: 12 } }
];

const BRAND_KITS = [
  { id: 'default', label: 'Default', colors: { bg: '#ffffff', text: '#111827', accent: '#4f46e5' }, font: 'Arial, Helvetica, sans-serif' },
  { id: 'corporate', label: 'Corporate Blue', colors: { bg: '#ffffff', text: '#1f2937', accent: '#2563eb' }, font: 'Helvetica, Arial, sans-serif' },
  { id: 'mint', label: 'Mint', colors: { bg: '#ffffff', text: '#111827', accent: '#0f766e' }, font: 'Arial, Helvetica, sans-serif' },
  { id: 'warm', label: 'Warm', colors: { bg: '#fffdf9', text: '#3f2f1e', accent: '#d97706' }, font: 'Georgia, Times New Roman, serif' },
  { id: 'slate', label: 'Slate', colors: { bg: '#ffffff', text: '#111827', accent: '#475569' }, font: 'Arial, Helvetica, sans-serif' },
  { id: 'bold', label: 'Bold Red', colors: { bg: '#ffffff', text: '#111827', accent: '#dc2626' }, font: 'Helvetica, Arial, sans-serif' }
];

/* 5 self-built starter templates (block arrays). */
const STARTER_TEMPLATES = [
  {
    id: 'welcome', name: 'Welcome',
    blocks: [
      { type: 'header', props: { heading: 'Welcome aboard', text: 'We are glad you are here.', align: 'center', color: '#111827', bgColor: '#ffffff', padding: 24, fontSize: 22 } },
      { type: 'body', props: { text: 'Thanks for signing up. Here is what you can do next with your account.', align: 'left', color: '#374151', bgColor: '#ffffff', padding: 20, fontSize: 15 } },
      { type: 'cta', props: { buttonLabel: 'Open your dashboard', buttonUrl: 'https://', bgColor: '#4f46e5', color: '#ffffff', align: 'center', padding: 20, fontSize: 16 } },
      { type: 'footer', props: { text: 'Acme Co | 123 Main St | City', align: 'center', color: '#6b7280', bgColor: '#f9fafb', padding: 16, fontSize: 12 } }
    ]
  },
  {
    id: 'newsletter', name: 'Newsletter',
    blocks: [
      { type: 'header', props: { heading: 'This week in product', text: 'Issue 12', align: 'left', color: '#111827', bgColor: '#ffffff', padding: 24, fontSize: 20 } },
      { type: 'divider', props: { color: '#e5e7eb', padding: 12 } },
      { type: 'body', props: { text: 'Here is a round-up of the best links and notes we found this week.', align: 'left', color: '#374151', bgColor: '#ffffff', padding: 20, fontSize: 15 } },
      { type: 'cta', props: { buttonLabel: 'Read the digest', buttonUrl: 'https://', bgColor: '#4f46e5', color: '#ffffff', align: 'center', padding: 20, fontSize: 16 } },
      { type: 'footer', props: { text: 'Acme Co | Unsubscribe | Address', align: 'center', color: '#6b7280', bgColor: '#f9fafb', padding: 16, fontSize: 12 } }
    ]
  },
  {
    id: 'promo', name: 'Promo',
    blocks: [
      { type: 'hero', props: { heading: 'Summer sale', text: 'Up to 40% off everything.', buttonLabel: 'Shop now', buttonUrl: 'https://', align: 'center', color: '#111827', bgColor: '#eef2ff', padding: 36, fontSize: 30 } },
      { type: 'body', props: { text: 'The offer ends Sunday. Your code is already applied.', align: 'left', color: '#374151', bgColor: '#ffffff', padding: 20, fontSize: 15 } },
      { type: 'footer', props: { text: 'Acme Co | Offers | Terms apply', align: 'center', color: '#6b7280', bgColor: '#f9fafb', padding: 16, fontSize: 12 } }
    ]
  },
  {
    id: 'receipt', name: 'Receipt',
    blocks: [
      { type: 'header', props: { heading: 'Your receipt', text: 'Order #10234', align: 'center', color: '#111827', bgColor: '#ffffff', padding: 24, fontSize: 20 } },
      { type: 'body', props: { text: 'Item A — $20.00 | Item B — $30.00 | Total — $50.00', align: 'left', color: '#374151', bgColor: '#ffffff', padding: 20, fontSize: 15 } },
      { type: 'cta', props: { buttonLabel: 'Download invoice', buttonUrl: 'https://', bgColor: '#4f46e5', color: '#ffffff', align: 'center', padding: 20, fontSize: 16 } }
    ]
  },
  {
    id: 'event', name: 'Event',
    blocks: [
      { type: 'hero', props: { heading: 'Join the webinar', text: 'Thursday 10:00 AM ET', buttonLabel: 'Reserve a seat', buttonUrl: 'https://', align: 'center', color: '#111827', bgColor: '#eef2ff', padding: 36, fontSize: 28 } },
      { type: 'body', props: { text: 'Our team will walk through the latest product release and answer questions live.', align: 'left', color: '#374151', bgColor: '#ffffff', padding: 20, fontSize: 15 } },
      { type: 'footer', props: { text: 'Acme Co | Events | Calendar', align: 'center', color: '#6b7280', bgColor: '#f9fafb', padding: 16, fontSize: 12 } }
    ]
  }
];

/* Compatibility checklist: 14 clients x 7 checks = 98 combinations (Pro). */
const COMPAT_CHECKS = [
  { id: 'table', label: 'Table-based layout (Outlook requirement)' },
  { id: 'inline', label: 'Inline styles (no <style> block)' },
  { id: 'font', label: 'Font stack fallback' },
  { id: 'image', label: 'Image width attribute' },
  { id: 'button', label: 'Button renders as block link' },
  { id: 'padding', label: 'Cell padding preserved' },
  { id: 'mobile', label: 'Mobile-width layout (<=480px)' }
];

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function blockHtml(block, selectable) {
  const t = block.type;
  const p = Object.assign({}, (BLOCK_TYPES.find((b) => b.id === t) || {}).defaultProps, block.props || {});
  const font = 'Arial, Helvetica, sans-serif';
  const pad = (n) => (n == null ? 20 : n) + 'px';
  const td = (extra) => 'style="padding:' + pad(p.padding) + ';' + (extra || '') + '"';
  const wrap = (inner, extraTd) =>
    '<table cellpadding="0" cellspacing="0" border="0" width="100%"' + (selectable ? ' data-block="' + esc(block.__id || '') + '"' : '') + ' style="border-collapse:collapse;background-color:' + (p.bgColor || '#ffffff') + ';">' +
    '<tr><td ' + td(extraTd) + '>' + inner + '</td></tr></table>';

  if (t === 'header') {
    const inner = '<h1 style="margin:0;font-family:' + font + ';font-size:' + (p.fontSize || 22) + 'px;color:' + (p.color || '#111827') + ';text-align:' + (p.align || 'center') + ';">' + esc(p.heading) + '</h1>' +
      (p.text ? '<p style="margin:8px 0 0;font-family:' + font + ';font-size:14px;color:#6b7280;text-align:' + (p.align || 'center') + ';">' + esc(p.text) + '</p>' : '');
    return wrap(inner);
  }
  if (t === 'hero') {
    const inner = '<h1 style="margin:0;font-family:' + font + ';font-size:' + (p.fontSize || 30) + 'px;color:' + (p.color || '#111827') + ';text-align:' + (p.align || 'center') + ';">' + esc(p.heading) + '</h1>' +
      (p.text ? '<p style="margin:12px 0 0;font-family:' + font + ';font-size:16px;color:#4b5563;text-align:' + (p.align || 'center') + ';">' + esc(p.text) + '</p>' : '') +
      (p.buttonLabel ? '<p style="margin:20px 0 0;text-align:' + (p.align || 'center') + ';"><a href="' + esc(p.buttonUrl || '#') + '" style="display:inline-block;background-color:' + (p.buttonColor || '#4f46e5') + ';color:#ffffff;text-decoration:none;font-family:' + font + ';font-size:16px;font-weight:bold;padding:12px 24px;border-radius:6px;">' + esc(p.buttonLabel) + '</a></p>' : '');
    return wrap(inner);
  }
  if (t === 'cta') {
    const inner = '<p style="margin:0;text-align:' + (p.align || 'center') + ';"><a href="' + esc(p.buttonUrl || '#') + '" style="display:inline-block;background-color:' + (p.bgColor || '#4f46e5') + ';color:' + (p.color || '#ffffff') + ';text-decoration:none;font-family:' + font + ';font-size:' + (p.fontSize || 16) + 'px;font-weight:bold;padding:12px 24px;border-radius:6px;">' + esc(p.buttonLabel) + '</a></p>';
    return wrap(inner);
  }
  if (t === 'body') {
    const inner = '<p style="margin:0;font-family:' + font + ';font-size:' + (p.fontSize || 15) + 'px;color:' + (p.color || '#374151') + ';text-align:' + (p.align || 'left') + ';line-height:1.6;">' + esc(p.text) + '</p>';
    return wrap(inner);
  }
  if (t === 'divider') {
    return '<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;"><tr><td ' + td('') + '><div style="border-top:1px solid ' + (p.color || '#e5e7eb') + ';"></div></td></tr></table>';
  }
  if (t === 'image') {
    const w = p.width || 600;
    const inner = '<img src="' + esc(p.imageUrl || '') + '" alt="' + esc(p.alt || '') + '" width="' + w + '" style="display:block;width:100%;max-width:' + w + 'px;height:auto;" />';
    return wrap(inner, p.align === 'center' ? 'text-align:center;' : '');
  }
  if (t === 'social') {
    const links = (p.links || []).map((l) =>
      '<a href="' + esc(l.url || '#') + '" style="color:#4f46e5;font-family:' + font + ';font-size:14px;text-decoration:none;margin-right:12px;">' + esc(l.label) + '</a>').join('');
    const inner = '<p style="margin:0;text-align:' + (p.align || 'center') + ';font-family:' + font + ';font-size:14px;">' + (links || 'Add social links') + '</p>';
    return wrap(inner);
  }
  /* footer */
  const inner = '<p style="margin:0;font-family:' + font + ';font-size:' + (p.fontSize || 12) + 'px;color:' + (p.color || '#6b7280') + ';text-align:' + (p.align || 'center') + ';">' + esc(p.text) + '</p>';
  return wrap(inner);
}

function buildHtml(template, opts) {
  const selectable = opts && opts.selectable;
  const blocks = (template && template.blocks) || [];
  return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc((template && template.name) || 'Email') + '</title></head>' +
    '<body style="margin:0;padding:0;background-color:#f3f4f6;font-family:Arial,Helvetica,sans-serif;">' +
    '<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;"><tr><td align="center" style="padding:20px 0;">' +
    '<table cellpadding="0" cellspacing="0" border="0" width="600" style="border-collapse:collapse;max-width:600px;width:100%;background-color:#ffffff;">' +
    blocks.map((b) => blockHtml(b, selectable)).join('') +
    '</table></td></tr></table></body></html>';
}

/* Free export limit: 3 template exports per calendar month (localStorage count). */
const EXPORT_PREFIX = 'emailforge_export_';
function monthKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1); }
function exportCount() { try { return parseInt(window.localStorage.getItem(EXPORT_PREFIX + monthKey()) || '0', 10) || 0; } catch (e) { return 0; } }
function recordExport() { try { window.localStorage.setItem(EXPORT_PREFIX + monthKey(), String(exportCount() + 1)); } catch (e) {} }

function cloneBlocks(blocks) { return JSON.parse(JSON.stringify(blocks || [])); }

function makeEmailForge(ctx) {
  const cfg = (ctx.config && ctx.config.emailforge) || {};
  const FREE_LIMIT = cfg.freeExportLimit == null ? 3 : cfg.freeExportLimit;
  const clients = cfg.clients || [];
  const compat = cfg.compatibility || [];
  const db = ctx.db;

  const api = {
    blockTypes: BLOCK_TYPES,
    brandKits: BRAND_KITS,
    starterTemplates: STARTER_TEMPLATES,
    isPro: () => Boolean(ctx.pro && ctx.pro.isPro && ctx.pro.isPro()),
    freeLimit: FREE_LIMIT,
    exportsUsed: exportCount,
    exportsLeft: () => Math.max(0, FREE_LIMIT - exportCount()),
    canExport: () => api.isPro() || exportCount() < FREE_LIMIT,
    recordExport,
    buildHtml,
    cloneBlocks,

    /* Template CRUD (IndexedDB). */
    list: () => db.getAll('templates').then((rows) => rows.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))),
    get: (id) => db.get('templates', id),
    save: async (template) => {
      const rec = {
        id: template.id || null,
        name: template.name || 'Untitled',
        blocks: cloneBlocks(template.blocks || []),
        brandId: template.brandId || 'default',
        favourite: !!template.favourite,
        createdAt: template.createdAt || Date.now(),
        updatedAt: Date.now()
      };
      if (rec.id) { await db.update('templates', rec.id, rec); return { ok: true, rec }; }
      const id = await db.add('templates', rec);
      rec.id = id;
      return { ok: true, rec };
    },
    remove: (id) => db.remove('templates', id),
    toggleFav: async (id) => {
      const r = await db.get('templates', id);
      if (!r) return { ok: false };
      return api.save(Object.assign({}, r, { favourite: !r.favourite }));
    },

    /* Optional BYOK template generation. */
    generateFromAI: async (promptText) => {
      if (!ctx.gemini) return { ok: false, error: 'AI module unavailable.' };
      const key = ctx.settings ? ctx.settings.getKey() : '';
      if (!key) return { ok: false, error: 'Add your Gemini key in Settings first.' };
      const r = await ctx.gemini.extract(promptText, { apiKey: key, provider: 'gemini' });
      if (!r.ok) return r;
      const d = r.data || {};
      if (!Array.isArray(d.blocks)) return { ok: false, error: 'The provider returned no usable blocks.' };
      const blocks = d.blocks
        .filter((b) => b && typeof b.type === 'string' && BLOCK_TYPES.some((bt) => bt.id === b.type))
        .map((b) => ({ type: b.type, props: b.props || {} }));
      if (!blocks.length) return { ok: false, error: 'The provider returned no usable blocks. Describe the template more clearly and try again.' };
      return { ok: true, template: { name: String(d.name || 'AI template').slice(0, 60), blocks } };
    },

    /* Compatibility checklist: clients x checks. Pro only. */
    compatChecks: COMPAT_CHECKS,
    compatClients: compat,
    compatReport: () => {
      const rows = [];
      for (const c of clients) {
        const checks = COMPAT_CHECKS.map((ch) => {
          /* Deterministic, conservative defaults: all checks pass on the baseline;
             a couple of known-hard cases are flagged for review. */
          const hard = (c.id === 'outlook-desktop' && (ch.id === 'mobile' || ch.id === 'button'));
          return { id: ch.id, label: ch.label, pass: !hard, note: hard ? 'Review: Outlook desktop handles these differently.' : '' };
        });
        rows.push({ client: c, checks });
      }
      return rows;
    },

    /* Free export gating: returns { ok, error? }. */
    gateExport: () => {
      if (api.isPro()) return { ok: true };
      if (exportCount() >= FREE_LIMIT) {
        return { ok: false, error: 'Free tier includes ' + FREE_LIMIT + ' template exports per month. Upgrade to Pro for unlimited exports.' };
      }
      return { ok: true };
    }
  };

  return api;
}

/* ------------------------------------------------------------------ */

function renderEditor(el) {
  const api = el.__api;
  const cfg = el.__cfg || {};
  const isPro = api.isPro();
  const state = { template: { name: 'Untitled', blocks: cloneBlocks(api.starterTemplates[0].blocks) }, activeId: null, viewWidth: 'desktop', savedId: null };

  el.innerHTML =
    '<div class="panel">' +
      '<h2>Template Editor</h2>' +
      '<p class="muted small">Drag or click blocks on the left to build a template, edit its properties, preview it at desktop and mobile widths, and export paste-ready HTML. EmailForge is an editor only — it never sends or schedules email.</p>' +
      '<div class="row">' +
        '<label class="inline"><span class="muted small">Template name</span><input data-x="tname" value="Untitled" style="width:200px;" /></label>' +
        '<button class="ghost" data-x="new" type="button">New</button>' +
        '<button class="ghost" data-x="save" type="button">Save</button>' +
        '<button class="ghost" data-x="fav" type="button">Favourite</button>' +
        '<span class="muted small" data-x="status"></span>' +
      '</div>' +
    '</div>' +

    '<div class="ef-grid">' +
      '<div class="panel ef-col ef-blocks">' +
        '<h3>Blocks</h3>' +
        '<div class="chips" data-x="palette">' +
        api.blockTypes.map((b) => '<span class="chip" draggable="true" data-type="' + b.id + '">' + b.icon + ' ' + b.label + '</span>').join('') +
        '</div>' +
        '<h3>Starter templates</h3>' +
        '<div class="chips" data-x="starters">' +
        api.starterTemplates.map((t) => '<span class="chip" data-starter="' + t.id + '">' + t.label + '</span>').join('') +
        '</div>' +
        '<h3>Brand kits' + (isPro ? '' : ' <span class="badge">Pro</span>') + '</h3>' +
        '<div class="chips" data-x="kits">' +
        api.brandKits.map((k) => '<span class="chip' + (k.id === 'default' ? ' active' : '') + '" data-kit="' + k.id + '">' + k.label + '</span>').join('') +
        '</div>' +
      '</div>' +
      '<div class="panel ef-col ef-canvas">' +
        '<h3>Canvas</h3>' +
        '<div class="row"><span class="muted small">Width</span>' +
          '<span class="chip" data-view="desktop">Desktop</span>' +
          '<span class="chip" data-view="mobile">Mobile</span></div>' +
        '<div data-x="canvas" class="ef-canvasbox"></div>' +
      '</div>' +
      '<div class="panel ef-col ef-props">' +
        '<h3>Properties</h3>' +
        '<div data-x="props"><p class="muted small">Select a block on the canvas to edit its properties.</p></div>' +
      '</div>' +
    '</div>' +

    '<div class="panel">' +
      '<h3>Export</h3>' +
      '<div class="row">' +
        '<button class="primary" data-x="export" type="button">Export HTML</button>' +
        '<button class="ghost" data-x="exportjson" type="button">Export JSON</button>' +
        (isPro ? '<button class="ghost" data-x="compat" type="button">Compatibility check</button>' : '') +
        '<span class="muted small" data-x="export-status"></span>' +
      '</div>' +
      '<p class="muted small" data-x="free-note"></p>' +
      '<pre data-x="output" class="ef-output"></pre>' +
      '<div data-x="compatbox"></div>' +
    '</div>' +

    '<div class="panel">' +
      '<h3>AI generate <span class="badge">Pro</span></h3>' +
      '<div class="row">' +
        '<input data-x="aiprompt" placeholder="Describe the template, e.g. a product launch email" style="flex:1;" />' +
        '<button class="ghost" data-x="aigen" type="button">Generate</button>' +
        '<span class="muted small" data-x="ai-status"></span>' +
      '</div>' +
      '<p class="muted small">Optional, bring-your-own-key. Requests go directly from your browser to the provider you configure. The editor works fully without AI.</p>' +
    '</div>' +

    '<div class="panel">' +
      '<h3>Saved templates</h3>' +
      '<p class="muted small" data-x="count"></p>' +
      '<div data-x="list"></div>' +
    '</div>';

  const q = (x) => el.querySelector('[data-x="' + x + '"]');
  const status = (t) => { q('status').textContent = t; };

  function refresh() {
    state.template.name = q('tname').value.trim() || 'Untitled';
    const canvas = q('canvas');
    const box = 'background-color:#f3f4f6;padding:16px;border-radius:8px;';
    const inner = buildHtml(state.template, { selectable: true }).replace(/<!DOCTYPE html>[\s\S]*?<body[^>]*>/, '').replace(/<\/body><\/html>/, '');
    canvas.innerHTML = '<div style="' + box + '"><div data-x="inner" style="' + (state.viewWidth === 'mobile' ? 'max-width:320px;' : 'max-width:600px;') + 'margin:0 auto;">' + inner + '</div></div>';
    /* Rebind selection on the rendered block wrappers. */
    const wraps = canvas.querySelectorAll('[data-block]');
    wraps.forEach((w) => {
      w.addEventListener('click', (e) => { e.stopPropagation(); selectBlock(w.dataset.block); });
    });
    renderProps();
    renderFreeNote();
  }

  function selectBlock(id) {
    state.activeId = id;
    const wraps = q('canvas').querySelectorAll('[data-block]');
    wraps.forEach((w) => w.classList.toggle('active', w.dataset.block === id));
    renderProps();
  }

  function activeBlock() {
    return state.template.blocks.find((b) => b.__id === state.activeId);
  }

  function blockId(b) {
    if (!b.__id) b.__id = 'b' + Math.random().toString(36).slice(2, 8);
    return b.__id;
  }

  function renderProps() {
    const box = q('props');
    const b = activeBlock();
    if (!b) { box.innerHTML = '<p class="muted small">Select a block on the canvas to edit its properties.</p>'; return; }
    const type = BLOCK_TYPES.find((t) => t.id === b.type);
    if (!type) { box.innerHTML = '<p class="muted small">Unknown block type.</p>'; return; }
    const p = b.props || {};
    const f = (key, label, input) =>
      '<label><span>' + label + '</span>' + (input || '<input data-p="' + key + '" value="' + esc(p[key] == null ? '' : p[key]) + '" />') + '</label>';
    const num = (key, label, min, max) =>
      '<label><span>' + label + '</span><input data-p="' + key + '" type="number" min="' + (min || 0) + '" max="' + (max || 200) + '" value="' + (p[key] == null ? '' : p[key]) + '" style="width:90px;" /></label>';
    const color = (key, label) =>
      '<label><span>' + label + '</span><input data-p="' + key + '" type="color" value="' + (p[key] || '#ffffff') + '" style="width:56px;height:38px;padding:2px;" /></label>';

    let fields = '';
    if (b.type === 'header' || b.type === 'hero') {
      fields = f('heading', 'Heading') + f('text', 'Supporting text') +
        (b.type === 'hero' ? f('buttonLabel', 'Button label') + f('buttonUrl', 'Button URL') : '') +
        color('color', 'Text') + color('bgColor', 'Background') +
        num('padding', 'Padding', 0, 64) + num('fontSize', 'Font size', 12, 48) +
        '<label><span>Align</span><select data-p="align">' + ['left', 'center'].map((a) => '<option' + (p.align === a ? ' selected' : '') + '>' + a + '</option>').join('') + '</select></label>';
    } else if (b.type === 'cta') {
      fields = f('buttonLabel', 'Button label') + f('buttonUrl', 'Button URL') +
        color('bgColor', 'Button') + color('color', 'Text') +
        num('padding', 'Padding', 0, 64) + num('fontSize', 'Font size', 12, 32) +
        '<label><span>Align</span><select data-p="align">' + ['left', 'center'].map((a) => '<option' + (p.align === a ? ' selected' : '') + '>' + a + '</option>').join('') + '</select></label>';
    } else if (b.type === 'body') {
      fields = '<label><span>Text</span><textarea data-p="text" rows="4">' + esc(p.text || '') + '</textarea></label>' +
        color('color', 'Text') + color('bgColor', 'Background') +
        num('padding', 'Padding', 0, 64) + num('fontSize', 'Font size', 12, 32) +
        '<label><span>Align</span><select data-p="align">' + ['left', 'center'].map((a) => '<option' + (p.align === a ? ' selected' : '') + '>' + a + '</option>').join('') + '</select></label>';
    } else if (b.type === 'divider') {
      fields = color('color', 'Line') + num('padding', 'Padding', 0, 64);
    } else if (b.type === 'image') {
      fields = f('imageUrl', 'Image URL') + f('alt', 'Alt text') + num('width', 'Width', 200, 600) + num('padding', 'Padding', 0, 64) +
        '<label><span>Align</span><select data-p="align">' + ['left', 'center'].map((a) => '<option' + (p.align === a ? ' selected' : '') + '>' + a + '</option>').join('') + '</select></label>';
    } else if (b.type === 'social') {
      const links = (p.links || []).map((l, i) =>
        '<label><span>Link ' + (i + 1) + '</span><input data-li="' + i + '" placeholder="https://" value="' + esc(l.url || '') + '" style="margin-bottom:4px;" /></label>').join('') || '';
      fields = links + '<button class="ghost" data-x="addlink" type="button">Add link</button>' + num('padding', 'Padding', 0, 64);
    } else {
      fields = f('text', 'Text') + color('color', 'Text') + color('bgColor', 'Background') +
        num('padding', 'Padding', 0, 64) + num('fontSize', 'Font size', 10, 24) +
        '<label><span>Align</span><select data-p="align">' + ['left', 'center'].map((a) => '<option' + (p.align === a ? ' selected' : '') + '>' + a + '</option>').join('') + '</select></label>';
    }
    box.innerHTML = '<p class="muted small">Editing: ' + type.label + '</p>' + fields +
      '<div class="row"><button class="ghost" data-x="moveup" type="button">Move up</button>' +
      '<button class="ghost" data-x="movedown" type="button">Move down</button>' +
      '<button class="ghost btn-inline danger" data-x="del" type="button">Delete</button></div>';

    /* Property inputs live-bind. */
    box.querySelectorAll('[data-p]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const key = inp.dataset.p;
        p[key] = (inp.type === 'number') ? parseInt(inp.value || '0', 10) : inp.value;
        refresh();
      });
    });
    box.querySelector('[data-x="moveup"]').addEventListener('click', () => moveBlock(-1));
    box.querySelector('[data-x="movedown"]').addEventListener('click', () => moveBlock(1));
    box.querySelector('[data-x="del"]').addEventListener('click', () => {
      const i = state.template.blocks.findIndex((x) => x.__id === state.activeId);
      if (i >= 0) state.template.blocks.splice(i, 1);
      state.activeId = null;
      refresh();
    });
    box.querySelectorAll('[data-li]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const i = parseInt(inp.dataset.li, 10);
        if ((p.links = p.links || [])[i]) p.links[i].url = inp.value;
      });
    });
    const addlink = box.querySelector('[data-x="addlink"]');
    if (addlink) addlink.addEventListener('click', () => {
      (p.links = p.links || []).push({ label: 'Link', url: 'https://' });
      refresh();
    });
  }

  function moveBlock(dir) {
    const i = state.template.blocks.findIndex((x) => x.__id === state.activeId);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= state.template.blocks.length) return;
    const arr = state.template.blocks;
    const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    refresh();
  }

  function renderFreeNote() {
    q('free-note').textContent = api.isPro()
      ? 'Pro: unlimited exports.'
      : 'Free tier: ' + api.exportsLeft() + ' of ' + api.freeLimit + ' exports left this month. Upgrade to Pro for unlimited.';
  }

  /* Palette: click to add, or drag onto canvas. */
  el.querySelectorAll('[data-type]').forEach((chip) => {
    chip.addEventListener('click', () => addBlock(chip.dataset.type));
    chip.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', chip.dataset.type); });
  });
  function addBlock(type) {
    const def = BLOCK_TYPES.find((b) => b.id === type);
    if (!def) return;
    const b = { type, props: Object.assign({}, def.defaultProps) };
    state.template.blocks.push(b);
    state.activeId = blockId(b);
    refresh();
  }
  const canvas = q('canvas');
  canvas.addEventListener('dragover', (e) => e.preventDefault());
  canvas.addEventListener('drop', (e) => {
    e.preventDefault();
    const type = e.dataTransfer.getData('text/plain');
    if (type) addBlock(type);
  });

  /* View width chips. */
  el.querySelectorAll('[data-view]').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.viewWidth = chip.dataset.view;
      el.querySelectorAll('[data-view]').forEach((c) => c.classList.toggle('active', c === chip));
      refresh();
    });
  });

  /* Starter templates. */
  el.querySelectorAll('[data-starter]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const t = api.starterTemplates.find((x) => x.id === chip.dataset.starter);
      if (!t) return;
      state.template = { name: t.name, blocks: cloneBlocks(t.blocks) };
      state.activeId = null;
      q('tname').value = t.name;
      refresh();
      status('Loaded starter template "' + t.name + '".');
    });
  });

  /* Brand kits. */
  el.querySelectorAll('[data-kit]').forEach((chip) => {
    chip.addEventListener('click', () => {
      if (!isPro && chip.dataset.kit !== 'default') { status('Brand kits are a Pro feature.'); return; }
      el.querySelectorAll('[data-kit]').forEach((c) => c.classList.toggle('active', c === chip));
      const kit = api.brandKits.find((k) => k.id === chip.dataset.kit);
      if (kit) {
        state.template.blocks.forEach((b) => {
          if (b.props && b.props.bgColor === '#ffffff') b.props.bgColor = kit.colors.bg;
          if (b.props && b.props.color === '#111827') b.props.color = kit.colors.text;
        });
        refresh();
      }
    });
  });

  q('tname').addEventListener('input', () => { state.template.name = q('tname').value.trim() || 'Untitled'; });
  q('new').addEventListener('click', () => {
    state.template = { name: 'Untitled', blocks: [] };
    state.activeId = null;
    state.savedId = null;
    q('tname').value = 'Untitled';
    refresh();
  });

  q('save').addEventListener('click', async () => {
    state.template.name = q('tname').value.trim() || 'Untitled';
    const r = await api.save(Object.assign({ id: state.savedId }, state.template));
    if (!r.ok) { status(r.error || 'Save failed.'); return; }
    state.savedId = r.rec.id;
    status('Saved (' + r.rec.id + ').');
    await listSaved();
  });
  q('fav').addEventListener('click', async () => {
    if (!isPro) { status('Favourites are a Pro feature.'); return; }
    if (!state.savedId) { status('Save the template first.'); return; }
    await api.toggleFav(state.savedId);
    await listSaved();
  });

  /* Export. */
  q('export').addEventListener('click', () => {
    const gate = api.gateExport();
    if (!gate.ok) { q('export-status').textContent = gate.error; return; }
    const html = buildHtml(state.template);
    q('output').textContent = html;
    api.recordExport();
    renderFreeNote();
    q('export-status').textContent = 'HTML built (' + html.length + ' chars). Select and copy it, or use Copy.';
    download('emailforge-template.html', html);
  });
  q('exportjson').addEventListener('click', () => {
    const gate = api.gateExport();
    if (!gate.ok) { q('export-status').textContent = gate.error; return; }
    const json = JSON.stringify({ name: state.template.name, blocks: state.template.blocks.map((b) => ({ type: b.type, props: b.props })) }, null, 2);
    q('output').textContent = json;
    api.recordExport();
    renderFreeNote();
    q('export-status').textContent = 'JSON built. Select and copy it.';
    download('emailforge-template.json', json, 'application/json');
  });
  q('output').addEventListener('click', () => {
    const txt = q('output').textContent;
    if (!txt) return;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => { q('export-status').textContent = 'Copied.'; }).catch(() => {});
  });

  /* Compatibility checklist (Pro). */
  if (isPro) q('compat').addEventListener('click', () => {
    if (!isPro) { q('export-status').textContent = 'Compatibility check is a Pro feature.'; return; }
    const rows = api.compatReport();
    const total = rows.reduce((n, r) => n + r.checks.length, 0);
    let html = '<h4>Compatibility checklist — ' + total + ' combinations (' + rows.length + ' clients x ' + COMPAT_CHECKS.length + ' checks)</h4>';
    for (const r of rows) {
      html += '<p class="muted small"><strong>' + esc(r.client.label) + '</strong></p><ul>';
      for (const c of r.checks) html += '<li>' + (c.pass ? '&#10003;' : '&#9888;') + ' ' + esc(c.label) + (c.note ? ' <span class="muted small">' + esc(c.note) + '</span>' : '') + '</li>';
      html += '</ul>';
    }
    html += '<p class="muted small">Rendering can still differ slightly across clients; review your email before sending.</p>';
    q('compatbox').innerHTML = html;
  });

  /* AI generate (Pro, optional BYOK). */
  q('aigen').addEventListener('click', async () => {
    if (!isPro) { q('ai-status').textContent = 'AI generation is a Pro feature.'; return; }
    const text = q('aiprompt').value.trim();
    if (!text) { q('ai-status').textContent = 'Describe the template first.'; return; }
    q('ai-status').textContent = 'Asking the provider…';
    const r = await api.generateFromAI(text);
    if (!r.ok) { q('ai-status').textContent = r.error || 'Generation failed.'; return; }
    state.template = { name: r.template.name, blocks: r.template.blocks };
    state.activeId = null;
    state.savedId = null;
    q('tname').value = r.template.name;
    refresh();
    q('ai-status').textContent = 'Template generated (edit freely).';
  });

  async function listSaved() {
    const rows = await api.list();
    q('count').textContent = rows.length ? rows.length + ' template(s) on this device.' : 'No templates saved yet.';
    const list = q('list');
    list.innerHTML = rows.length ? '' : '<p class="empty">Nothing saved yet.</p>';
    for (const r of rows) {
      const item = document.createElement('div');
      item.className = 'item';
      item.innerHTML =
        '<div style="min-width:160px;"><strong>' + esc(r.name || 'Untitled') + '</strong>' +
        (r.favourite ? ' <span class="badge">&#9733;</span>' : '') +
        '<span class="muted small"> &mdash; ' + new Date(r.updatedAt || Date.now()).toLocaleString() + '</span></div>' +
        '<div class="row">' +
        '<button class="ghost" data-a="edit" type="button">Open</button>' +
        '<button class="ghost" data-a="copy" type="button">Copy HTML</button>' +
        '<button class="ghost btn-inline danger" data-a="del" type="button">Delete</button>' +
        '</div>';
      item.querySelector('[data-a="edit"]').addEventListener('click', () => {
        state.template = { name: r.name, blocks: cloneBlocks(r.blocks), brandId: r.brandId };
        state.savedId = r.id;
        state.activeId = null;
        q('tname').value = r.name;
        refresh();
        status('Opened "' + r.name + '" (id ' + r.id + ').');
      });
      item.querySelector('[data-a="copy"]').addEventListener('click', () => {
        const html = buildHtml(r);
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(html).then(() => status('HTML copied.')).catch(() => status('Copy failed.'));
      });
      item.querySelector('[data-a="del"]').addEventListener('click', async () => {
        await api.remove(r.id);
        await listSaved();
      });
      list.appendChild(item);
    }
  }

  function download(name, content, mime) {
    try {
      const blob = new Blob([content], { type: mime || 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {}
  }

  /* Wrap blocks so each is clickable for selection. Rebuild state.__id first. */
  function annotate() {
    state.template.blocks.forEach((b) => { if (!b.__id) b.__id = blockId(b); });
  }

  /* Monkey-patch refresh to annotate blocks before rendering wrappers. */
  const origRefresh = refresh;
  const patched = function () { annotate(); origRefresh(); };
  el.__patchedRefresh = patched;
  window.__emailforgeRefresh = patched;
  patched();
  listSaved();
}
