#!/usr/bin/env node
'use strict';

const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { exec } = require('child_process');

const PORT = Number(process.env.EDIT_UI_PORT) || 4545;
const VIDEO_EXTENSIONS = new Set(['.mp4', '.mov']);
const MAX_BODY_BYTES = 100 * 1024 * 1024; // 100 MB for base64 image uploads

const CATEGORY_LABELS_PT = {
  'Edit & Documentary': 'Edição & Documentário',
  'Painting & Illustration': 'Pintura & Ilustração',
  'Sketch & Board': 'Esboço & Quadro',
  'Traditional Crafts': 'Artesanato Tradicional',
  'Print & Printmaking': 'Impressão & Gravura',
  'Graphic & Type': 'Gráfico & Tipografia',
  'Line Diagrams': 'Diagramas & Linhas',
  'Cartoons': 'Cartoons & Animação',
  'Games': 'Jogos & Pixel',
  'Film & Tape': 'Filme & Fita',
  'Screens & Interfaces': 'Telas & Interfaces',
  'Light & Lines': 'Luz & Linhas',
  '3D & Miniature': '3D & Miniaturas',
  'Instruments & Evidence': 'Instrumentos & Ciência',
  'Data & Maps': 'Dados & Mapas',
};

function resolveProjectRoot() {
  const cwd = process.cwd();
  if (fs.existsSync(path.join(cwd, 'package.json'))) {
    return cwd;
  }
  const parentRoot = path.resolve(__dirname, '..', '..', '..');
  if (fs.existsSync(path.join(parentRoot, 'package.json'))) {
    return parentRoot;
  }
  return cwd;
}

const ROOT_DIR = resolveProjectRoot();

function resolveLemoHome() {
  if (process.env.LEMO_OPUSCAR_HOME) {
    return path.resolve(process.env.LEMO_OPUSCAR_HOME);
  }
  return path.join(os.homedir(), 'lemo-opuscar');
}

function resolveMyStylesDir() {
  return path.join(os.homedir(), 'lemo-my-styles');
}

function normalizeLemoStyle(raw, slugFallback, source) {
  const slug = String(raw.slug || slugFallback || '').trim();
  if (!slug) return null;
  const numValue = Number.parseInt(raw.num, 10);
  const categoryEn = source === 'lemo-my-styles'
    ? 'My Styles'
    : String(raw.category_en || 'Other');
  const categoryPt = source === 'lemo-my-styles'
    ? 'Meus Estilos'
    : (CATEGORY_LABELS_PT[categoryEn] || categoryEn);
  const needs = Array.isArray(raw.needs) ? raw.needs.map(String) : [];
  const uses = Array.isArray(raw.uses) ? raw.uses.map(String) : [];

  return {
    slug,
    num: Number.isFinite(numValue) ? String(numValue).padStart(2, '0') : '',
    order: Number.isFinite(numValue) ? numValue : 999,
    en: String(raw.en || slug),
    cn: String(raw.cn || ''),
    categoryEn,
    categoryPt,
    film: String(raw.film || ''),
    line: String(raw.line || ''),
    uses,
    needs,
    dur: typeof raw.dur === 'number' ? raw.dur : null,
    basedOn: raw.based_on ? String(raw.based_on) : null,
    source,
    isCustom: source === 'lemo-my-styles',
    galleryUrl: source === 'lemo-my-styles'
      ? null
      : `https://lemomo-ai.github.io/lemo-opuscar/styles/${encodeURIComponent(slug)}/`,
    thumbUrl: source === 'lemo-my-styles'
      ? `/api/my-style-thumb/${encodeURIComponent(slug)}`
      : `https://raw.githubusercontent.com/lemomo-ai/lemo-opuscar/main/docs/readme/cards/${encodeURIComponent(slug)}-poster.webp`,
  };
}

function readStylesFromDir(stylesRoot, source) {
  const items = [];
  if (!fs.existsSync(stylesRoot)) return items;
  let entries = [];
  try {
    entries = fs.readdirSync(stylesRoot, { withFileTypes: true });
  } catch {
    return items;
  }

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith('_') || entry.name.startsWith('.')) continue;
    const styleDir = path.join(stylesRoot, entry.name);
    const jsonPath = path.join(styleDir, 'style.json');
    const mdPath = path.join(styleDir, 'STYLE.md');
    if (!fs.existsSync(jsonPath) || !fs.existsSync(mdPath)) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      if (source === 'lemo-opuscar' && !parsed.num) continue;
      const normalized = normalizeLemoStyle(parsed, entry.name, source);
      if (normalized) items.push(normalized);
    } catch {
      // ignore invalid style.json
    }
  }
  return items;
}

function loadLemoCatalog() {
  const lemoHome = resolveLemoHome();
  const lemoStylesDir = path.join(lemoHome, 'styles');
  const myStylesDir = resolveMyStylesDir();

  let liveStyles = readStylesFromDir(lemoStylesDir, 'lemo-opuscar');
  const lemoInstalled = liveStyles.length > 0;
  let fromCache = false;

  if (!lemoInstalled) {
    const fallbackPath = path.join(__dirname, 'lemo-styles.json');
    if (fs.existsSync(fallbackPath)) {
      try {
        const cached = JSON.parse(fs.readFileSync(fallbackPath, 'utf8'));
        if (Array.isArray(cached.styles)) {
          liveStyles = cached.styles;
          fromCache = true;
        }
      } catch {
        // ignore broken cache
      }
    }
  }

  liveStyles.sort((a, b) => (a.order - b.order) || a.en.localeCompare(b.en));

  const customStyles = readStylesFromDir(myStylesDir, 'lemo-my-styles');
  customStyles.sort((a, b) => a.en.localeCompare(b.en));

  const allStyles = [...customStyles, ...liveStyles];

  const categoryCounts = new Map();
  for (const st of allStyles) {
    const key = st.categoryEn;
    if (!categoryCounts.has(key)) {
      categoryCounts.set(key, {
        id: key,
        label: st.categoryPt,
        labelEn: st.categoryEn,
        count: 0,
        isCustom: st.isCustom,
      });
    }
    categoryCounts.get(key).count += 1;
  }

  return {
    lemoInstalled,
    fromCache,
    lemoHome: lemoInstalled ? '~/lemo-opuscar' : null,
    count: allStyles.length,
    libraryCount: liveStyles.length,
    customCount: customStyles.length,
    categories: Array.from(categoryCounts.values()),
    styles: allStyles,
  };
}

function exportCatalogToFile() {
  const lemoHome = resolveLemoHome();
  const liveStyles = readStylesFromDir(path.join(lemoHome, 'styles'), 'lemo-opuscar');
  liveStyles.sort((a, b) => (a.order - b.order) || a.en.localeCompare(b.en));
  if (liveStyles.length === 0) {
    console.error(`Nenhum style.json encontrado em ${path.join(lemoHome, 'styles')}`);
    process.exit(1);
  }
  const dest = path.join(__dirname, 'lemo-styles.json');
  const payload = {
    generatedAt: new Date().toISOString(),
    count: liveStyles.length,
    styles: liveStyles,
  };
  fs.writeFileSync(dest, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`Catálogo exportado com ${liveStyles.length} estilos em ${dest}`);
}

if (process.argv.includes('--export-catalog')) {
  exportCatalogToFile();
  process.exit(0);
}

function scanVideos(rootDir) {
  const found = [];
  const seen = new Set();

  function addIfVideo(fullPath) {
    const ext = path.extname(fullPath).toLowerCase();
    if (!VIDEO_EXTENSIONS.has(ext)) return;
    const rel = path.relative(rootDir, fullPath).replace(/\\/g, '/');
    if (seen.has(rel)) return;
    seen.add(rel);
    let sizeBytes = 0;
    try {
      sizeBytes = fs.statSync(fullPath).size;
    } catch {
      return;
    }
    found.push({
      path: rel,
      name: path.basename(fullPath),
      sizeMB: Number((sizeBytes / (1024 * 1024)).toFixed(2)),
    });
  }

  // 1. Scan project root (non-recursive)
  try {
    const entries = fs.readdirSync(rootDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isFile()) {
        addIfVideo(path.join(rootDir, entry.name));
      }
    }
  } catch {
    // ignore unreadable root entries
  }

  // 2. Scan assets/ and raw-media/ recursively
  function walkDir(dir) {
    if (!fs.existsSync(dir)) return;
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name === '.git') continue;
        walkDir(full);
      } else if (entry.isFile()) {
        addIfVideo(full);
      }
    }
  }

  walkDir(path.join(rootDir, 'assets'));
  walkDir(path.join(rootDir, 'raw-media'));

  found.sort((a, b) => a.path.localeCompare(b.path));
  return found;
}

function sanitizeImageFilename(originalName, mimeType, index) {
  const mimeToExt = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/webp': '.webp',
    'image/gif': '.gif',
    'image/svg+xml': '.svg',
    'image/avif': '.avif',
  };
  const base = path.basename(String(originalName || `image-${index + 1}`)).replace(/[^a-zA-Z0-9._-]/g, '_');
  const parsed = path.parse(base);
  const ext = parsed.ext && /^\.[a-z0-9]{2,5}$/i.test(parsed.ext)
    ? parsed.ext.toLowerCase()
    : (mimeToExt[mimeType] || '.png');
  const stem = (parsed.name || `image-${index + 1}`).replace(/^\.+/, '') || `image-${index + 1}`;
  return `${stem}${ext}`;
}

function saveCustomImages(rootDir, images) {
  if (!Array.isArray(images) || images.length === 0) return [];
  const customDir = path.join(rootDir, 'assets', 'custom');
  fs.mkdirSync(customDir, { recursive: true });

  const savedPaths = [];
  images.forEach((img, index) => {
    if (!img || typeof img.dataUrl !== 'string') return;
    const match = img.dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/);
    if (!match) return;

    const mimeType = match[1].toLowerCase();
    const buffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
    if (buffer.length === 0) return;

    const initialName = sanitizeImageFilename(img.name, mimeType, index);
    const parsed = path.parse(initialName);
    let candidateName = initialName;
    let counter = 1;
    while (fs.existsSync(path.join(customDir, candidateName))) {
      candidateName = `${parsed.name}-${counter}${parsed.ext}`;
      counter += 1;
    }

    const destPath = path.join(customDir, candidateName);
    fs.writeFileSync(destPath, buffer);
    savedPaths.push(path.relative(rootDir, destPath).replace(/\\/g, '/'));
  });

  return savedPaths;
}

function openBrowser(url) {
  if (process.argv.includes('--no-open')) return;
  const cmd =
    process.platform === 'win32'
      ? `start ${url}`
      : process.platform === 'darwin'
      ? `open "${url}"`
      : `xdg-open "${url}"`;

  exec(cmd, { windowsHide: true }, (err) => {
    if (err) {
      console.error(`Aviso: não foi possível abrir o navegador automaticamente (${err.message}). Acesse: ${url}`);
    }
  });
}

function renderHtml() {
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Estúdio de Vídeo — Herk Edit Kit + HyperFrames + Lemo-Opuscar</title>
  <style>
    :root {
      --bg: #080b10;
      --surface: #111620;
      --surface-2: #171e2b;
      --surface-3: #1d2636;
      --border: rgba(255, 255, 255, 0.1);
      --border-hover: rgba(255, 255, 255, 0.22);
      --text: #f3f6fb;
      --muted: #98a4b8;
      --accent: #FF6B00;
      --accent-soft: rgba(255, 107, 0, 0.14);
      --radius: 14px;
    }

    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background:
        radial-gradient(900px 500px at 85% -10%, rgba(255, 107, 0, 0.10), transparent 65%),
        radial-gradient(700px 450px at 10% 0%, rgba(56, 189, 248, 0.08), transparent 60%),
        var(--bg);
      color: var(--text);
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      line-height: 1.5;
      min-height: 100vh;
    }

    .container {
      max-width: 1060px;
      margin: 0 auto;
      padding: 36px 20px 64px;
    }

    header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 24px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--border);
    }

    .badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--accent);
      background: var(--accent-soft);
      border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent);
      padding: 5px 12px;
      border-radius: 999px;
      margin-bottom: 10px;
    }

    h1 {
      margin: 0;
      font-size: clamp(24px, 3vw, 32px);
      font-weight: 700;
      letter-spacing: -0.02em;
    }

    .subtitle {
      margin: 6px 0 0;
      color: var(--muted);
      font-size: 14px;
    }

    .section {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 22px;
      margin-bottom: 18px;
    }

    .section.hidden {
      display: none;
    }

    .section-title {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      margin: 0 0 14px;
      font-size: 15px;
      font-weight: 600;
      color: var(--text);
    }

    .section-step {
      font-size: 12px;
      font-weight: 700;
      color: var(--accent);
      background: var(--accent-soft);
      padding: 2px 9px;
      border-radius: 999px;
      margin-right: 8px;
    }

    .video-row {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    select, input[type="text"], input[type="number"], input[type="search"], textarea {
      width: 100%;
      background: var(--surface-2);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 11px 14px;
      font-size: 14px;
      font-family: inherit;
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    select:focus, input[type="text"]:focus, input[type="number"]:focus, input[type="search"]:focus, textarea:focus {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 22%, transparent);
    }

    .video-select-wrap {
      flex: 1 1 320px;
    }

    .field-grid-3 {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
      margin-top: 12px;
    }

    .field-label {
      display: block;
      font-size: 12.5px;
      font-weight: 600;
      color: var(--muted);
      margin-bottom: 6px;
    }

    .btn-secondary {
      background: var(--surface-2);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 0 16px;
      height: 44px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: border-color 0.15s ease, background 0.15s ease;
    }

    .btn-secondary:hover {
      border-color: var(--border-hover);
      background: var(--surface-3);
    }

    .helper-text {
      margin-top: 8px;
      font-size: 12.5px;
      color: var(--muted);
    }

    .cards-grid-2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    .cards-grid-4 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    @media (max-width: 720px) {
      .cards-grid-2, .cards-grid-4, .field-grid-3 {
        grid-template-columns: 1fr;
      }
    }

    .option-card {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 8px;
      text-align: left;
      background: var(--surface-2);
      border: 1.5px solid var(--border);
      border-radius: 12px;
      padding: 16px;
      color: var(--text);
      cursor: pointer;
      transition: border-color 0.16s ease, transform 0.12s ease, background 0.16s ease, box-shadow 0.16s ease;
    }

    .option-card:hover {
      border-color: var(--border-hover);
      transform: translateY(-1px);
    }

    .option-card.selected {
      border-color: var(--accent);
      background: color-mix(in srgb, var(--accent) 10%, var(--surface-2));
      box-shadow: 0 0 0 1px var(--accent) inset;
    }

    .option-card .card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .option-card .card-title {
      font-size: 14.5px;
      font-weight: 600;
    }

    .option-card .card-desc {
      font-size: 12.5px;
      color: var(--muted);
    }

    .pill-tag {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 11px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid var(--border);
      color: var(--muted);
    }

    .pill-tag.accent {
      color: var(--accent);
      background: var(--accent-soft);
      border-color: color-mix(in srgb, var(--accent) 45%, transparent);
    }

    .pill-tag.warn {
      color: #fde68a;
      background: rgba(245, 158, 11, 0.16);
      border-color: rgba(245, 158, 11, 0.4);
    }

    .check-dot {
      width: 18px;
      height: 18px;
      border-radius: 999px;
      border: 2px solid var(--border-hover);
      flex: 0 0 auto;
      display: grid;
      place-items: center;
      transition: all 0.15s ease;
    }

    .option-card.selected .check-dot {
      border-color: var(--accent);
      background: var(--accent);
    }

    .option-card.selected .check-dot::after {
      content: "";
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: #080b10;
    }

    .swatch-bar {
      display: flex;
      gap: 6px;
      margin-top: 2px;
    }

    .swatch-bar span {
      height: 8px;
      border-radius: 999px;
      flex: 1;
    }

    /* Style source tabs */
    .tab-bar {
      display: inline-flex;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 4px;
      gap: 4px;
      margin-bottom: 16px;
      flex-wrap: wrap;
    }

    .tab-btn {
      background: transparent;
      color: var(--muted);
      border: none;
      border-radius: 8px;
      padding: 8px 14px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s ease, color 0.15s ease;
    }

    .tab-btn:hover {
      color: var(--text);
    }

    .tab-btn.active {
      background: var(--accent);
      color: #080b10;
    }

    .selected-style-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 11px;
      background: color-mix(in srgb, var(--accent) 12%, var(--surface-2));
      border: 1px solid color-mix(in srgb, var(--accent) 42%, transparent);
      margin-bottom: 14px;
      font-size: 13px;
    }

    .selected-style-banner a {
      color: var(--accent);
      text-decoration: none;
      font-weight: 600;
    }

    .selected-style-banner a:hover {
      text-decoration: underline;
    }

    /* Lemo-Opuscar browser */
    .lemo-controls {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-bottom: 14px;
    }

    .lemo-search-row {
      display: flex;
      gap: 10px;
      align-items: center;
      flex-wrap: wrap;
    }

    .lemo-search-wrap {
      flex: 1 1 260px;
    }

    .lemo-count {
      font-size: 12.5px;
      color: var(--muted);
      white-space: nowrap;
    }

    .cat-pills {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }

    .cat-pill {
      background: var(--surface-2);
      color: var(--muted);
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 5px 11px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.14s ease;
    }

    .cat-pill:hover {
      border-color: var(--border-hover);
      color: var(--text);
    }

    .cat-pill.active {
      background: var(--accent-soft);
      border-color: var(--accent);
      color: var(--accent);
    }

    .lemo-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
      max-height: 540px;
      overflow-y: auto;
      padding: 2px 4px 6px 2px;
    }

    @media (max-width: 920px) {
      .lemo-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 600px) {
      .lemo-grid {
        grid-template-columns: 1fr;
      }
    }

    .lemo-card {
      padding: 0;
      overflow: hidden;
      gap: 0;
    }

    .lemo-thumb {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 9;
      background: linear-gradient(135deg, #162033 0%, #0d131f 55%, #1d1a2c 100%);
      overflow: hidden;
      border-bottom: 1px solid var(--border);
    }

    .lemo-thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .lemo-thumb-num {
      position: absolute;
      top: 8px;
      left: 8px;
      font-size: 11px;
      font-weight: 700;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      color: #f3f6fb;
      background: rgba(8, 11, 16, 0.78);
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 6px;
      padding: 2px 6px;
    }

    .lemo-thumb-dot {
      position: absolute;
      top: 8px;
      right: 8px;
      background: rgba(8, 11, 16, 0.78);
      border-radius: 999px;
      padding: 2px;
    }

    .lemo-body {
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      flex: 1;
    }

    .lemo-meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      flex-wrap: wrap;
    }

    .lemo-cat-label {
      font-size: 11px;
      font-weight: 600;
      color: var(--accent);
      letter-spacing: 0.02em;
    }

    .lemo-demo-link {
      font-size: 11.5px;
      font-weight: 600;
      color: #7dd3fc;
      text-decoration: none;
      padding: 2px 7px;
      border-radius: 6px;
      background: rgba(56, 189, 248, 0.12);
      border: 1px solid rgba(56, 189, 248, 0.25);
    }

    .lemo-demo-link:hover {
      background: rgba(56, 189, 248, 0.24);
    }

    .lemo-line {
      font-size: 12px;
      color: var(--muted);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .lemo-uses {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin-top: auto;
      padding-top: 4px;
    }

    .lemo-uses span {
      font-size: 10.5px;
      color: #c2ccdd;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 6px;
      padding: 1px 6px;
    }

    .color-picker-row {
      display: flex;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
    }

    input[type="color"] {
      -webkit-appearance: none;
      appearance: none;
      width: 54px;
      height: 44px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface-2);
      padding: 4px;
      cursor: pointer;
    }

    input[type="color"]::-webkit-color-swatch-wrapper { padding: 0; }
    input[type="color"]::-webkit-color-swatch { border: none; border-radius: 7px; }

    .hex-input {
      max-width: 150px;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      text-transform: uppercase;
    }

    .preset-colors {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .preset-btn {
      width: 28px;
      height: 28px;
      border-radius: 999px;
      border: 2px solid rgba(255, 255, 255, 0.2);
      cursor: pointer;
      transition: transform 0.12s ease;
    }

    .preset-btn:hover { transform: scale(1.1); }

    .dropzone {
      border: 1.5px dashed var(--border-hover);
      border-radius: 12px;
      padding: 20px;
      text-align: center;
      background: var(--surface-2);
      cursor: pointer;
      display: block;
      transition: border-color 0.15s ease, background 0.15s ease;
    }

    .dropzone.dragover {
      border-color: var(--accent);
      background: var(--accent-soft);
    }

    .dropzone input[type="file"] {
      display: none;
    }

    .thumbs {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
      gap: 10px;
      margin-top: 14px;
    }

    .thumb-item {
      position: relative;
      background: #0c1018;
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
      padding: 6px;
    }

    .thumb-item img {
      width: 100%;
      height: 78px;
      object-fit: cover;
      border-radius: 6px;
      display: block;
    }

    .thumb-name {
      font-size: 11px;
      color: var(--muted);
      margin-top: 5px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .thumb-remove {
      position: absolute;
      top: 8px;
      right: 8px;
      width: 22px;
      height: 22px;
      border-radius: 999px;
      border: none;
      background: rgba(8, 11, 16, 0.85);
      color: #fff;
      cursor: pointer;
      font-size: 13px;
      line-height: 1;
    }

    textarea {
      min-height: 96px;
      resize: vertical;
    }

    .actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      margin-top: 24px;
    }

    .btn-primary {
      background: var(--accent);
      color: #0b0e14;
      border: none;
      border-radius: 12px;
      padding: 14px 28px;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      transition: filter 0.15s ease, transform 0.1s ease;
      margin-left: auto;
    }

    .btn-primary:hover { filter: brightness(1.08); }
    .btn-primary:active { transform: scale(0.99); }
    .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }

    .error-banner {
      display: none;
      background: rgba(239, 68, 68, 0.14);
      border: 1px solid rgba(239, 68, 68, 0.45);
      color: #fecaca;
      padding: 12px 14px;
      border-radius: 10px;
      font-size: 13.5px;
      margin-bottom: 16px;
    }

    .success-screen {
      display: none;
      text-align: center;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 48px 24px;
      margin-top: 32px;
    }

    .success-icon {
      width: 60px;
      height: 60px;
      border-radius: 999px;
      background: rgba(34, 197, 94, 0.16);
      border: 1px solid rgba(34, 197, 94, 0.45);
      color: #4ade80;
      display: inline-grid;
      place-items: center;
      font-size: 28px;
      margin-bottom: 16px;
    }

    .summary-box {
      text-align: left;
      max-width: 620px;
      margin: 22px auto 0;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 16px;
      font-size: 13px;
      color: var(--muted);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div>
        <div class="badge">Herk Edit Kit • HyperFrames • Lemo-Opuscar</div>
        <h1>Configurar Produção de Vídeo</h1>
        <p class="subtitle">Edite um vídeo gravado ou crie um vídeo 100% em código escolhendo entre os estilos do Herk Edit Kit e os 99 estilos do Lemo-Opuscar.</p>
      </div>
    </header>

    <div id="errorBanner" class="error-banner"></div>

    <form id="editForm">
      <!-- Modo de Produção -->
      <section class="section">
        <h2 class="section-title">
          <span><span class="section-step">00</span>Modo de Produção</span>
        </h2>
        <div class="cards-grid-2" data-group="mode">
          <button type="button" class="option-card selected" data-id="herk-edit" data-label="Editar Vídeo Gravado (Herk Edit Kit + HyperFrames)">
            <div class="card-top">
              <span class="card-title">Editar Vídeo Gravado</span>
              <span class="check-dot"></span>
            </div>
            <span class="card-desc">Transcreve, corta silêncios e aplica motion graphics sobre sua gravação (.mp4/.mov). Aceita estilos do Herk Edit Kit ou direção visual do Lemo-Opuscar.</span>
            <div><span class="pill-tag accent">Herk Edit Kit + HyperFrames</span></div>
          </button>

          <button type="button" class="option-card" data-id="lemo-opuscar" data-label="Criar Vídeo em Código do Zero (Lemo-Opuscar)">
            <div class="card-top">
              <span class="card-title">Criar Vídeo em Código do Zero</span>
              <span class="check-dot"></span>
            </div>
            <span class="card-desc">Gera um filme/explicativo inteiro em código (Canvas, WebGL, 3D, som e trilha) a partir do seu tema em um dos 99 estilos do Lemo-Opuscar.</span>
            <div><span class="pill-tag accent">Lemo-Opuscar · 99 Estilos</span></div>
          </button>
        </div>
      </section>

      <!-- Vídeo Gravado (Modo herk-edit) -->
      <section class="section" id="videoSection">
        <h2 class="section-title">
          <span><span class="section-step" data-step>01</span>Vídeo para Editar</span>
        </h2>
        <div class="video-row">
          <div class="video-select-wrap">
            <select id="videoSelect"></select>
          </div>
          <button type="button" id="refreshVideosBtn" class="btn-secondary">Atualizar lista</button>
        </div>
        <div id="manualVideoWrap" style="margin-top: 10px; display: none;">
          <input type="text" id="manualVideoInput" placeholder="Ou informe o caminho relativo do vídeo (ex: raw-media/meu-video.mp4)" />
        </div>
        <p class="helper-text" id="videoHelper">Escaneando arquivos <code>.mp4</code> e <code>.mov</code> na raiz, em <code>assets/</code> e em <code>raw-media/</code>.</p>
      </section>

      <!-- Briefing / Roteiro (Modo lemo-opuscar) -->
      <section class="section hidden" id="lemoBriefSection">
        <h2 class="section-title">
          <span><span class="section-step" data-step>01</span>Tema, Roteiro &amp; Narração</span>
        </h2>
        <label class="field-label" for="topicInput">Sobre o que é o vídeo? (tema, história ou roteiro)</label>
        <textarea id="topicInput" placeholder="Ex: Explicar em 45 segundos como funciona o nosso sistema de automação de atendimento, mostrando o fluxo da mensagem até a venda fechada..."></textarea>

        <div class="field-grid-3">
          <div>
            <label class="field-label" for="durationSelect">Duração aproximada</label>
            <select id="durationSelect">
              <option value="30">30 segundos</option>
              <option value="45" selected>45 segundos</option>
              <option value="60">60 segundos (1 min)</option>
              <option value="90">90 segundos</option>
              <option value="120">2 minutos</option>
            </select>
          </div>

          <div>
            <label class="field-label" for="voiceSelect">Narração / Idioma</label>
            <select id="voiceSelect">
              <option value="pt-tts" selected>Português (TTS / legendas PT-BR)</option>
              <option value="en-kokoro">Inglês (Kokoro offline)</option>
              <option value="music-only">Sem voz (apenas música + SFX + texto)</option>
              <option value="custom-audio">Vou fornecer meu próprio áudio</option>
            </select>
          </div>

          <div>
            <label class="field-label" for="storyboardSelect">Aprovar Storyboard antes?</label>
            <select id="storyboardSelect">
              <option value="no" selected>Não — produzir vídeo direto</option>
              <option value="yes">Sim — parar e mostrar storyboard</option>
            </select>
          </div>
        </div>
        <p class="helper-text">Essas respostas já preenchem o briefing inicial do Lemo-Opuscar para o agente começar mais rápido.</p>
      </section>

      <!-- Formato -->
      <section class="section">
        <h2 class="section-title">
          <span><span class="section-step" data-step>02</span>Formato</span>
        </h2>
        <div class="cards-grid-2" data-group="format">
          <button type="button" class="option-card selected" data-id="9:16" data-label="Reels / Shorts (1080x1920 - 9:16)" data-width="1080" data-height="1920">
            <div class="card-top">
              <span class="card-title">Reels / Shorts (1080x1920 - 9:16)</span>
              <span class="check-dot"></span>
            </div>
            <span class="card-desc">Vertical 9:16 ideal para Instagram Reels, TikTok e YouTube Shorts.</span>
          </button>

          <button type="button" class="option-card" data-id="16:9" data-label="YouTube / Motion (1920x1080 - 16:9)" data-width="1920" data-height="1080">
            <div class="card-top">
              <span class="card-title">YouTube / Motion (1920x1080 - 16:9)</span>
              <span class="check-dot"></span>
            </div>
            <span class="card-desc">Horizontal Full HD 16:9 para YouTube, aulas, apresentações e filmes Lemo-Opuscar.</span>
          </button>
        </div>
      </section>

      <!-- Estrutura de Layout (somente herk-edit) -->
      <section class="section" id="layoutSection">
        <h2 class="section-title">
          <span><span class="section-step" data-step>03</span>Estrutura de Layout</span>
        </h2>
        <div class="cards-grid-2" data-group="layout">
          <button type="button" class="option-card selected" data-id="dinamico" data-label="Dinâmico (Tela Cheia + Tela Dividida + Zooms)">
            <div class="card-top">
              <span class="card-title">Dinâmico (Tela Cheia + Tela Dividida + Zooms)</span>
              <span class="check-dot"></span>
            </div>
            <span class="card-desc">Alterna apresentador em tela cheia, split-screen, takeovers e punch-ins ritmados.</span>
          </button>

          <button type="button" class="option-card" data-id="foco-apresentador" data-label="Foco no Apresentador (Tela Cheia + Cards Flutuantes)">
            <div class="card-top">
              <span class="card-title">Foco no Apresentador (Tela Cheia + Cards Flutuantes)</span>
              <span class="check-dot"></span>
            </div>
            <span class="card-desc">Mantém o apresentador visível com cards e legendas em áreas livres da tela.</span>
          </button>
        </div>
      </section>

      <!-- Estilo Visual -->
      <section class="section">
        <h2 class="section-title">
          <span><span class="section-step" data-step>04</span>Estilo Visual</span>
          <a href="https://lemomo-ai.github.io/lemo-opuscar/" target="_blank" rel="noopener noreferrer" class="lemo-demo-link">Abrir galeria completa Lemo-Opuscar ↗</a>
        </h2>

        <div class="tab-bar" id="styleTabs">
          <button type="button" class="tab-btn active" data-tab="herk">Herk Edit Kit (4 presets)</button>
          <button type="button" class="tab-btn" data-tab="lemo" id="lemoTabBtn">Lemo-Opuscar (99 estilos)</button>
        </div>

        <div class="selected-style-banner" id="selectedStyleBanner">
          <div>
            <strong>Estilo selecionado:</strong> <span id="selectedStyleLabel">Grade Escura &amp; Vidro (Dark Grid + Glass Popouts)</span>
            <span class="pill-tag" id="selectedStyleBadge" style="margin-left: 8px;">Herk Edit Kit</span>
          </div>
          <a id="selectedStyleLink" href="#" target="_blank" rel="noopener noreferrer" style="display: none;">Assistir demo ↗</a>
        </div>

        <!-- Painel Herk Edit Kit -->
        <div id="herkStylePane">
          <div class="cards-grid-4" data-group="herk-style">
            <button type="button" class="option-card selected" data-id="dark-grid-glass" data-label="Grade Escura & Vidro (Dark Grid + Glass Popouts)">
              <div class="card-top">
                <span class="card-title">Grade Escura &amp; Vidro (Dark Grid + Glass Popouts)</span>
                <span class="check-dot"></span>
              </div>
              <span class="card-desc">Papel quadriculado escuro, painéis translúcidos e tipografia moderna.</span>
              <div class="swatch-bar">
                <span style="background:#080c12"></span>
                <span style="background:#1c2a25"></span>
                <span style="background:#b9f27c"></span>
              </div>
            </button>

            <button type="button" class="option-card" data-id="clean-tech" data-label="Claro Tecnológico (Clean Tech White/Blue)">
              <div class="card-top">
                <span class="card-title">Claro Tecnológico (Clean Tech White/Blue)</span>
                <span class="check-dot"></span>
              </div>
              <span class="card-desc">Superfícies claras limpas, acentos azul-elétrico e visual editorial/SaaS.</span>
              <div class="swatch-bar">
                <span style="background:#f8fafc"></span>
                <span style="background:#0f172a"></span>
                <span style="background:#2563eb"></span>
              </div>
            </button>

            <button type="button" class="option-card" data-id="retro-pixel" data-label="Pixelado Gamificado (Retro Pixel / Arcade)">
              <div class="card-top">
                <span class="card-title">Pixelado Gamificado (Retro Pixel / Arcade)</span>
                <span class="check-dot"></span>
              </div>
              <span class="card-desc">Molduras arcade, tipografia monoespaçada/pixel e energia retrô vibrante.</span>
              <div class="swatch-bar">
                <span style="background:#120d26"></span>
                <span style="background:#22d3ee"></span>
                <span style="background:#f43f5e"></span>
              </div>
            </button>

            <button type="button" class="option-card" data-id="corporate-contrast" data-label="Corporativo / Negócios (Laranja & Alto Contraste)">
              <div class="card-top">
                <span class="card-title">Corporativo / Negócios (Laranja &amp; Alto Contraste)</span>
                <span class="check-dot"></span>
              </div>
              <span class="card-desc">Preto profundo, tipografia forte e destaques em laranja de alto impacto.</span>
              <div class="swatch-bar">
                <span style="background:#0b0b0d"></span>
                <span style="background:#f4f4f5"></span>
                <span style="background:#FF6B00"></span>
              </div>
            </button>
          </div>
        </div>

        <!-- Painel Lemo-Opuscar -->
        <div id="lemoStylePane" style="display: none;">
          <p class="helper-text" id="lemoModeHint" style="margin-top:0; margin-bottom:12px;">
            No modo <strong>Editar Vídeo Gravado</strong>, o estilo Lemo-Opuscar guia a estética das telas explicativas, B-rolls animados e gráficos inseridos sobre a gravação.
          </p>
          <div class="lemo-controls">
            <div class="lemo-search-row">
              <div class="lemo-search-wrap">
                <input type="search" id="lemoSearchInput" placeholder="Buscar entre os 99 estilos (ex: blueprint, watercolor, 3D, news, whiteboard, neon, anime...)" />
              </div>
              <span class="lemo-count" id="lemoCountLabel">Carregando estilos...</span>
            </div>
            <div class="cat-pills" id="lemoCategoryPills"></div>
          </div>
          <div class="lemo-grid" id="lemoStylesGrid"></div>
        </div>
      </section>

      <!-- Cor de Destaque -->
      <section class="section">
        <h2 class="section-title">
          <span><span class="section-step" data-step>05</span>Cor de Destaque</span>
        </h2>
        <div class="color-picker-row">
          <input type="color" id="accentColorPicker" value="#FF6B00" aria-label="Cor de destaque" />
          <input type="text" id="accentColorHex" class="hex-input" value="#FF6B00" maxlength="7" aria-label="Código hexadecimal da cor" />
          <div class="preset-colors">
            <button type="button" class="preset-btn" data-color="#FF6B00" style="background:#FF6B00" title="#FF6B00"></button>
            <button type="button" class="preset-btn" data-color="#B9F27C" style="background:#B9F27C" title="#B9F27C"></button>
            <button type="button" class="preset-btn" data-color="#3B82F6" style="background:#3B82F6" title="#3B82F6"></button>
            <button type="button" class="preset-btn" data-color="#FACC15" style="background:#FACC15" title="#FACC15"></button>
            <button type="button" class="preset-btn" data-color="#EC4899" style="background:#EC4899" title="#EC4899"></button>
          </div>
        </div>
      </section>

      <!-- Upload de Imagens Extras -->
      <section class="section">
        <h2 class="section-title">
          <span><span class="section-step" data-step>06</span>Imagens / Logos Extras (opcional)</span>
        </h2>
        <label class="dropzone" id="dropzone">
          <input type="file" id="imageInput" accept="image/*" multiple />
          <div><strong>Clique para selecionar</strong> ou arraste imagens aqui</div>
          <div class="helper-text">As imagens serão salvas em <code>assets/custom/</code> para uso no vídeo.</div>
        </label>
        <div id="thumbs" class="thumbs"></div>
      </section>

      <!-- Observações -->
      <section class="section">
        <h2 class="section-title">
          <span><span class="section-step" data-step>07</span>Observações de Produção</span>
        </h2>
        <textarea id="notesInput" placeholder="Ex: destacar o momento em que falo do resultado, usar trilha calma ao fundo, adicionar legenda com destaque na palavra-chave..."></textarea>
      </section>

      <div class="actions">
        <span class="helper-text" style="margin:0">Ao iniciar, o arquivo <code>edit-config.json</code> será salvo na raiz e o terminal será liberado.</span>
        <button type="submit" id="submitBtn" class="btn-primary">Iniciar Edição Automática</button>
      </div>
    </form>

    <div id="successScreen" class="success-screen">
      <div class="success-icon">✓</div>
      <h2>Configuração salva! Pode voltar para o agente.</h2>
      <p class="subtitle">O arquivo <code>edit-config.json</code> foi gravado na raiz do workspace e este servidor será encerrado automaticamente.</p>
      <div id="summaryBox" class="summary-box"></div>
    </div>
  </div>

  <script>
    const state = {
      mode: 'herk-edit',
      format: { id: '9:16', label: 'Reels / Shorts (1080x1920 - 9:16)', width: 1080, height: 1920 },
      formatTouched: false,
      layout: { id: 'dinamico', label: 'Dinâmico (Tela Cheia + Tela Dividida + Zooms)' },
      style: {
        source: 'herk-edit-kit',
        id: 'dark-grid-glass',
        slug: 'dark-grid-glass',
        label: 'Grade Escura & Vidro (Dark Grid + Glass Popouts)',
        category: 'Herk Edit Kit',
        needs: [],
        galleryUrl: null
      },
      lastLemoStyle: null,
      accentColor: '#FF6B00',
      images: [],
      lemoCatalog: [],
      lemoCategories: [],
      activeCategory: 'ALL',
      searchQuery: '',
      activeStyleTab: 'herk'
    };

    const errorBanner = document.getElementById('errorBanner');
    const videoSection = document.getElementById('videoSection');
    const lemoBriefSection = document.getElementById('lemoBriefSection');
    const layoutSection = document.getElementById('layoutSection');
    const videoSelect = document.getElementById('videoSelect');
    const manualVideoWrap = document.getElementById('manualVideoWrap');
    const manualVideoInput = document.getElementById('manualVideoInput');
    const videoHelper = document.getElementById('videoHelper');
    const refreshVideosBtn = document.getElementById('refreshVideosBtn');
    const topicInput = document.getElementById('topicInput');
    const durationSelect = document.getElementById('durationSelect');
    const voiceSelect = document.getElementById('voiceSelect');
    const storyboardSelect = document.getElementById('storyboardSelect');
    const styleTabs = document.getElementById('styleTabs');
    const lemoTabBtn = document.getElementById('lemoTabBtn');
    const herkStylePane = document.getElementById('herkStylePane');
    const lemoStylePane = document.getElementById('lemoStylePane');
    const lemoModeHint = document.getElementById('lemoModeHint');
    const lemoSearchInput = document.getElementById('lemoSearchInput');
    const lemoCountLabel = document.getElementById('lemoCountLabel');
    const lemoCategoryPills = document.getElementById('lemoCategoryPills');
    const lemoStylesGrid = document.getElementById('lemoStylesGrid');
    const selectedStyleLabel = document.getElementById('selectedStyleLabel');
    const selectedStyleBadge = document.getElementById('selectedStyleBadge');
    const selectedStyleLink = document.getElementById('selectedStyleLink');
    const colorPicker = document.getElementById('accentColorPicker');
    const colorHex = document.getElementById('accentColorHex');
    const imageInput = document.getElementById('imageInput');
    const dropzone = document.getElementById('dropzone');
    const thumbs = document.getElementById('thumbs');
    const editForm = document.getElementById('editForm');
    const submitBtn = document.getElementById('submitBtn');
    const successScreen = document.getElementById('successScreen');
    const summaryBox = document.getElementById('summaryBox');

    function showError(msg) {
      errorBanner.textContent = msg;
      errorBanner.style.display = 'block';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function clearError() {
      errorBanner.style.display = 'none';
      errorBanner.textContent = '';
    }

    function renumberSteps() {
      let step = 1;
      document.querySelectorAll('.section:not(.hidden) [data-step]').forEach((el) => {
        el.textContent = String(step).padStart(2, '0');
        step += 1;
      });
    }

    function updateSelectedStyleBanner() {
      selectedStyleLabel.textContent = state.style.label;
      if (state.style.source === 'herk-edit-kit') {
        selectedStyleBadge.textContent = 'Herk Edit Kit';
        selectedStyleLink.style.display = 'none';
      } else if (state.style.source === 'lemo-my-styles') {
        selectedStyleBadge.textContent = 'Meu Estilo (Lemo-Opuscar)';
        selectedStyleLink.style.display = 'none';
      } else {
        selectedStyleBadge.textContent = 'Lemo-Opuscar · ' + (state.style.category || 'Estilo');
        if (state.style.galleryUrl) {
          selectedStyleLink.href = state.style.galleryUrl;
          selectedStyleLink.style.display = 'inline';
        } else {
          selectedStyleLink.style.display = 'none';
        }
      }
    }

    function selectFormatById(formatId) {
      const group = document.querySelector('[data-group="format"]');
      if (!group) return;
      const target = group.querySelector('[data-id="' + formatId + '"]');
      if (!target) return;
      group.querySelectorAll('.option-card').forEach((c) => c.classList.remove('selected'));
      target.classList.add('selected');
      state.format = {
        id: target.dataset.id,
        label: target.dataset.label,
        width: Number(target.dataset.width),
        height: Number(target.dataset.height)
      };
    }

    function setStyleTab(tabName) {
      state.activeStyleTab = tabName;
      styleTabs.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
      });
      herkStylePane.style.display = tabName === 'herk' ? 'block' : 'none';
      lemoStylePane.style.display = tabName === 'lemo' ? 'block' : 'none';
    }

    function selectLemoStyle(item) {
      if (!item) return;
      state.style = {
        source: item.source || 'lemo-opuscar',
        id: item.slug,
        slug: item.slug,
        label: item.en,
        category: item.categoryPt || item.categoryEn,
        categoryEn: item.categoryEn,
        needs: Array.isArray(item.needs) ? item.needs : [],
        galleryUrl: item.galleryUrl || null
      };
      state.lastLemoStyle = item;
      document.querySelectorAll('[data-group="herk-style"] .option-card').forEach((c) => c.classList.remove('selected'));
      lemoStylesGrid.querySelectorAll('.lemo-card').forEach((c) => {
        c.classList.toggle('selected', c.dataset.slug === item.slug);
      });
      updateSelectedStyleBanner();
    }

    function applyMode(modeId) {
      state.mode = modeId;
      const isLemo = modeId === 'lemo-opuscar';

      videoSection.classList.toggle('hidden', isLemo);
      layoutSection.classList.toggle('hidden', isLemo);
      lemoBriefSection.classList.toggle('hidden', !isLemo);

      const herkTabBtn = styleTabs.querySelector('[data-tab="herk"]');
      if (herkTabBtn) {
        herkTabBtn.style.display = isLemo ? 'none' : 'inline-block';
      }

      if (isLemo) {
        setStyleTab('lemo');
        lemoModeHint.innerHTML = 'Escolha qualquer estilo abaixo. Clique em <strong>Ver demo ↗</strong> para assistir ao filme de referência na galeria oficial.';
        submitBtn.textContent = 'Iniciar Produção com Lemo-Opuscar';
        if (!state.formatTouched) {
          selectFormatById('16:9');
        }
        if (state.style.source === 'herk-edit-kit' && state.lemoCatalog.length > 0) {
          const fallback = state.lastLemoStyle || state.lemoCatalog.find((s) => s.slug === 'blueprint') || state.lemoCatalog[0];
          selectLemoStyle(fallback);
        }
      } else {
        lemoModeHint.innerHTML = 'No modo <strong>Editar Vídeo Gravado</strong>, o estilo Lemo-Opuscar guia a estética das telas explicativas, B-rolls animados e gráficos inseridos sobre a gravação.';
        submitBtn.textContent = 'Iniciar Edição Automática';
        if (!state.formatTouched) {
          selectFormatById('9:16');
        }
      }

      renumberSteps();
      updateSelectedStyleBanner();
    }

    function setAccentColor(hex) {
      if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return;
      const upper = hex.toUpperCase();
      state.accentColor = upper;
      colorPicker.value = upper;
      colorHex.value = upper;
      document.documentElement.style.setProperty('--accent', upper);
      document.documentElement.style.setProperty('--accent-soft', upper + '24');
    }

    colorPicker.addEventListener('input', (e) => setAccentColor(e.target.value));
    colorHex.addEventListener('input', (e) => {
      let val = e.target.value.trim();
      if (!val.startsWith('#')) val = '#' + val;
      if (/^#[0-9a-fA-F]{6}$/.test(val)) setAccentColor(val);
    });
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => setAccentColor(btn.dataset.color));
    });

    styleTabs.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => setStyleTab(btn.dataset.tab));
    });

    // Clickable card groups
    document.querySelectorAll('[data-group]').forEach((groupEl) => {
      const groupName = groupEl.dataset.group;
      groupEl.querySelectorAll('.option-card').forEach((card) => {
        card.addEventListener('click', () => {
          groupEl.querySelectorAll('.option-card').forEach((c) => c.classList.remove('selected'));
          card.classList.add('selected');
          if (groupName === 'mode') {
            applyMode(card.dataset.id);
          } else if (groupName === 'format') {
            state.formatTouched = true;
            state.format = {
              id: card.dataset.id,
              label: card.dataset.label,
              width: Number(card.dataset.width),
              height: Number(card.dataset.height)
            };
          } else if (groupName === 'layout') {
            state.layout = { id: card.dataset.id, label: card.dataset.label };
          } else if (groupName === 'herk-style') {
            state.style = {
              source: 'herk-edit-kit',
              id: card.dataset.id,
              slug: card.dataset.id,
              label: card.dataset.label,
              category: 'Herk Edit Kit',
              needs: [],
              galleryUrl: null
            };
            lemoStylesGrid.querySelectorAll('.lemo-card').forEach((c) => c.classList.remove('selected'));
            updateSelectedStyleBanner();
          }
        });
      });
    });

    function renderCategoryPills() {
      lemoCategoryPills.innerHTML = '';

      const allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = 'cat-pill' + (state.activeCategory === 'ALL' ? ' active' : '');
      allBtn.textContent = 'Todos (' + state.lemoCatalog.length + ')';
      allBtn.addEventListener('click', () => {
        state.activeCategory = 'ALL';
        renderCategoryPills();
        renderLemoGrid();
      });
      lemoCategoryPills.appendChild(allBtn);

      state.lemoCategories.forEach((cat) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cat-pill' + (state.activeCategory === cat.id ? ' active' : '');
        btn.textContent = cat.label + ' (' + cat.count + ')';
        btn.addEventListener('click', () => {
          state.activeCategory = cat.id;
          renderCategoryPills();
          renderLemoGrid();
        });
        lemoCategoryPills.appendChild(btn);
      });
    }

    function renderLemoGrid() {
      const q = state.searchQuery.trim().toLowerCase();
      const filtered = state.lemoCatalog.filter((item) => {
        if (state.activeCategory !== 'ALL' && item.categoryEn !== state.activeCategory) {
          return false;
        }
        if (!q) return true;
        const haystack = [
          item.en,
          item.slug,
          item.categoryEn,
          item.categoryPt,
          item.line,
          item.film,
          ...(item.uses || [])
        ].join(' ').toLowerCase();
        return haystack.includes(q);
      });

      lemoCountLabel.textContent = filtered.length + ' de ' + state.lemoCatalog.length + ' estilos';
      lemoStylesGrid.innerHTML = '';

      if (filtered.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'helper-text';
        empty.style.gridColumn = '1 / -1';
        empty.style.padding = '20px';
        empty.textContent = 'Nenhum estilo encontrado para esse filtro. Tente outro termo de busca.';
        lemoStylesGrid.appendChild(empty);
        return;
      }

      filtered.forEach((item) => {
        const isSelected = state.style.source !== 'herk-edit-kit' && state.style.slug === item.slug;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'option-card lemo-card' + (isSelected ? ' selected' : '');
        card.dataset.slug = item.slug;

        const thumb = document.createElement('div');
        thumb.className = 'lemo-thumb';

        if (item.thumbUrl) {
          const img = document.createElement('img');
          img.src = item.thumbUrl;
          img.alt = item.en;
          img.loading = 'lazy';
          img.addEventListener('error', () => { img.style.display = 'none'; });
          thumb.appendChild(img);
        }

        const numBadge = document.createElement('span');
        numBadge.className = 'lemo-thumb-num';
        numBadge.textContent = item.isCustom ? 'MEU' : ('#' + (item.num || '00'));
        thumb.appendChild(numBadge);

        const dotWrap = document.createElement('span');
        dotWrap.className = 'lemo-thumb-dot';
        const dot = document.createElement('span');
        dot.className = 'check-dot';
        dotWrap.appendChild(dot);
        thumb.appendChild(dotWrap);

        const body = document.createElement('div');
        body.className = 'lemo-body';

        const metaRow = document.createElement('div');
        metaRow.className = 'lemo-meta-row';

        const catLabel = document.createElement('span');
        catLabel.className = 'lemo-cat-label';
        catLabel.textContent = item.categoryPt || item.categoryEn;
        metaRow.appendChild(catLabel);

        if (item.galleryUrl) {
          const link = document.createElement('a');
          link.className = 'lemo-demo-link';
          link.href = item.galleryUrl;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.textContent = 'Ver demo ↗';
          link.addEventListener('click', (ev) => ev.stopPropagation());
          metaRow.appendChild(link);
        }

        const titleEl = document.createElement('div');
        titleEl.className = 'card-title';
        titleEl.textContent = item.en;

        body.appendChild(metaRow);
        body.appendChild(titleEl);

        if (Array.isArray(item.needs) && item.needs.includes('image-generation')) {
          const warnWrap = document.createElement('div');
          const warn = document.createElement('span');
          warn.className = 'pill-tag warn';
          warn.textContent = '✦ Requer gerador de imagem';
          warnWrap.appendChild(warn);
          body.appendChild(warnWrap);
        }

        if (item.line) {
          const lineEl = document.createElement('div');
          lineEl.className = 'lemo-line';
          lineEl.textContent = item.line;
          body.appendChild(lineEl);
        }

        if (Array.isArray(item.uses) && item.uses.length > 0) {
          const usesWrap = document.createElement('div');
          usesWrap.className = 'lemo-uses';
          item.uses.slice(0, 3).forEach((u) => {
            const tag = document.createElement('span');
            tag.textContent = u;
            usesWrap.appendChild(tag);
          });
          body.appendChild(usesWrap);
        }

        card.appendChild(thumb);
        card.appendChild(body);
        card.addEventListener('click', () => selectLemoStyle(item));
        lemoStylesGrid.appendChild(card);
      });
    }

    lemoSearchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value || '';
      renderLemoGrid();
    });

    async function loadLemoStyles() {
      try {
        const res = await fetch('/api/styles');
        const data = await res.json();
        state.lemoCatalog = Array.isArray(data.styles) ? data.styles : [];
        state.lemoCategories = Array.isArray(data.categories) ? data.categories : [];
        lemoTabBtn.textContent = 'Lemo-Opuscar (' + state.lemoCatalog.length + ' estilos)';
        renderCategoryPills();
        renderLemoGrid();
      } catch (err) {
        lemoCountLabel.textContent = 'Falha ao carregar catálogo Lemo-Opuscar';
      }
    }

    async function loadVideos() {
      try {
        const res = await fetch('/api/videos');
        const data = await res.json();
        const videos = Array.isArray(data.videos) ? data.videos : [];
        videoSelect.innerHTML = '';

        if (videos.length === 0) {
          const opt = document.createElement('option');
          opt.value = '';
          opt.textContent = 'Nenhum arquivo .mp4 ou .mov encontrado na raiz, assets/ ou raw-media/';
          videoSelect.appendChild(opt);
          const customOpt = document.createElement('option');
          customOpt.value = '__manual__';
          customOpt.textContent = 'Digitar caminho manualmente...';
          videoSelect.appendChild(customOpt);
          manualVideoWrap.style.display = 'block';
          videoHelper.textContent = 'Coloque um arquivo .mp4 ou .mov em raw-media/ ou assets/ e clique em "Atualizar lista", ou informe o caminho manualmente.';
        } else {
          videos.forEach((v) => {
            const opt = document.createElement('option');
            opt.value = v.path;
            opt.textContent = v.path + ' (' + v.sizeMB + ' MB)';
            videoSelect.appendChild(opt);
          });
          const customOpt = document.createElement('option');
          customOpt.value = '__manual__';
          customOpt.textContent = 'Outro caminho manual...';
          videoSelect.appendChild(customOpt);
          manualVideoWrap.style.display = 'none';
          videoHelper.textContent = videos.length + ' vídeo(s) encontrado(s). Selecione o arquivo principal para editar.';
        }
      } catch (err) {
        showError('Falha ao listar vídeos: ' + err.message);
      }
    }

    videoSelect.addEventListener('change', () => {
      manualVideoWrap.style.display = videoSelect.value === '__manual__' ? 'block' : 'none';
    });

    refreshVideosBtn.addEventListener('click', loadVideos);

    function renderThumbs() {
      thumbs.innerHTML = '';
      state.images.forEach((img, index) => {
        const item = document.createElement('div');
        item.className = 'thumb-item';

        const preview = document.createElement('img');
        preview.src = img.dataUrl;
        preview.alt = img.name;

        const nameEl = document.createElement('div');
        nameEl.className = 'thumb-name';
        nameEl.textContent = img.name;

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'thumb-remove';
        removeBtn.textContent = '×';
        removeBtn.title = 'Remover imagem';
        removeBtn.addEventListener('click', () => {
          state.images.splice(index, 1);
          renderThumbs();
        });

        item.appendChild(preview);
        item.appendChild(nameEl);
        item.appendChild(removeBtn);
        thumbs.appendChild(item);
      });
    }

    function readFilesAsBase64(fileList) {
      const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
      files.forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            state.images.push({ name: file.name, dataUrl: reader.result });
            renderThumbs();
          }
        };
        reader.readAsDataURL(file);
      });
    }

    imageInput.addEventListener('change', (e) => {
      readFilesAsBase64(e.target.files);
      imageInput.value = '';
    });

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      readFilesAsBase64(e.dataTransfer.files);
    });

    editForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearError();

      const isLemo = state.mode === 'lemo-opuscar';
      let selectedVideo = null;
      let topic = '';

      if (isLemo) {
        topic = topicInput.value.trim();
        if (!topic) {
          showError('Informe o tema ou roteiro do vídeo antes de iniciar a produção com Lemo-Opuscar.');
          return;
        }
        if (state.style.source === 'herk-edit-kit') {
          showError('Selecione um dos estilos do Lemo-Opuscar antes de iniciar.');
          setStyleTab('lemo');
          return;
        }
      } else {
        selectedVideo = videoSelect.value;
        if (!selectedVideo || selectedVideo === '__manual__') {
          selectedVideo = manualVideoInput.value.trim();
        }
        if (!selectedVideo) {
          showError('Selecione um arquivo de vídeo (.mp4 ou .mov) ou informe o caminho antes de iniciar.');
          return;
        }
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Salvando configuração...';

      try {
        const payload = {
          mode: state.mode,
          videoPath: selectedVideo,
          topic: isLemo ? topic : '',
          durationSeconds: isLemo ? Number(durationSelect.value) : null,
          voiceMode: isLemo ? voiceSelect.value : null,
          reviewStoryboard: isLemo ? storyboardSelect.value === 'yes' : false,
          format: state.format,
          layout: isLemo ? null : state.layout,
          style: state.style,
          accentColor: state.accentColor,
          images: state.images,
          notes: document.getElementById('notesInput').value.trim()
        };

        const res = await fetch('/api/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const result = await res.json();
        if (!res.ok || !result.ok) {
          throw new Error(result.error || 'Erro ao salvar configuração.');
        }

        editForm.style.display = 'none';
        successScreen.style.display = 'block';

        const cfg = result.config;
        const lines = [
          'Modo: ' + (cfg.mode === 'lemo-opuscar' ? 'Criar Vídeo em Código (Lemo-Opuscar)' : 'Editar Vídeo Gravado (Herk Edit Kit + HyperFrames)'),
          cfg.mode === 'lemo-opuscar'
            ? ('Tema: ' + cfg.topic)
            : ('Vídeo: ' + cfg.videoPath),
          'Formato: ' + cfg.format.label,
          cfg.layout ? ('Layout: ' + cfg.layout.label) : ('Duração alvo: ' + cfg.durationSeconds + 's · Voz: ' + cfg.voiceMode + ' · Storyboard: ' + (cfg.reviewStoryboard ? 'Sim' : 'Não')),
          'Estilo: ' + cfg.style.label + ' (' + cfg.style.source + ')',
          'Cor de destaque: ' + cfg.accentColor,
          'Imagens salvas: ' + (cfg.customImages.length ? cfg.customImages.join(', ') : 'nenhuma')
        ];
        summaryBox.innerHTML = '';
        lines.forEach((line) => {
          const p = document.createElement('div');
          p.textContent = line;
          summaryBox.appendChild(p);
        });
      } catch (err) {
        showError(err.message);
        submitBtn.disabled = false;
        submitBtn.textContent = state.mode === 'lemo-opuscar'
          ? 'Iniciar Produção com Lemo-Opuscar'
          : 'Iniciar Edição Automática';
      }
    });

    renumberSteps();
    updateSelectedStyleBanner();
    loadVideos();
    loadLemoStyles();
  </script>
</body>
</html>`;
}

function sendJson(res, statusCode, data, closeConnection = false) {
  const body = JSON.stringify(data);
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  };
  if (closeConnection) {
    headers.Connection = 'close';
  }
  res.writeHead(statusCode, headers);
  res.end(body);
}

const server = http.createServer((req, res) => {
  const reqUrl = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && reqUrl === '/') {
    const html = renderHtml();
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': Buffer.byteLength(html),
    });
    res.end(html);
    return;
  }

  if (req.method === 'GET' && reqUrl === '/api/videos') {
    const videos = scanVideos(ROOT_DIR);
    sendJson(res, 200, { videos });
    return;
  }

  if (req.method === 'GET' && reqUrl === '/api/styles') {
    const catalog = loadLemoCatalog();
    sendJson(res, 200, catalog);
    return;
  }

  if (req.method === 'GET' && reqUrl.startsWith('/api/my-style-thumb/')) {
    const slug = decodeURIComponent(reqUrl.slice('/api/my-style-thumb/'.length));
    if (!/^[a-z0-9-]+$/i.test(slug)) {
      res.writeHead(400);
      res.end();
      return;
    }
    const baseDir = path.join(resolveMyStylesDir(), slug);
    const candidates = ['styleframe.jpg', 'test.jpg', 'poster.jpg'];
    for (const name of candidates) {
      const full = path.join(baseDir, name);
      if (fs.existsSync(full)) {
        try {
          const bytes = fs.readFileSync(full);
          res.writeHead(200, {
            'Content-Type': 'image/jpeg',
            'Content-Length': bytes.length,
          });
          res.end(bytes);
          return;
        } catch {
          break;
        }
      }
    }
    res.writeHead(404);
    res.end();
    return;
  }

  if (req.method === 'POST' && reqUrl === '/api/save') {
    const chunks = [];
    let totalBytes = 0;
    let aborted = false;

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        aborted = true;
        sendJson(res, 413, { ok: false, error: 'Payload de imagens excedeu o limite de 100 MB.' }, true);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (aborted) return;
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        const body = JSON.parse(raw);
        const mode = body.mode === 'lemo-opuscar' ? 'lemo-opuscar' : 'herk-edit';

        if (mode === 'herk-edit') {
          if (!body.videoPath || typeof body.videoPath !== 'string' || !body.videoPath.trim()) {
            sendJson(res, 400, { ok: false, error: 'Caminho do vídeo é obrigatório no modo Editar Vídeo Gravado.' });
            return;
          }
        } else {
          if (!body.topic || typeof body.topic !== 'string' || !body.topic.trim()) {
            sendJson(res, 400, { ok: false, error: 'Tema ou roteiro é obrigatório no modo Lemo-Opuscar.' });
            return;
          }
        }

        const customImages = saveCustomImages(ROOT_DIR, body.images);
        const rawStyle = body.style && typeof body.style === 'object' ? body.style : {};
        const styleSource = ['herk-edit-kit', 'lemo-opuscar', 'lemo-my-styles'].includes(rawStyle.source)
          ? rawStyle.source
          : (mode === 'lemo-opuscar' ? 'lemo-opuscar' : 'herk-edit-kit');

        const style = {
          source: styleSource,
          id: String(rawStyle.id || rawStyle.slug || (mode === 'lemo-opuscar' ? 'blueprint' : 'dark-grid-glass')),
          slug: String(rawStyle.slug || rawStyle.id || (mode === 'lemo-opuscar' ? 'blueprint' : 'dark-grid-glass')),
          label: String(rawStyle.label || rawStyle.id || 'Grade Escura & Vidro (Dark Grid + Glass Popouts)'),
          category: rawStyle.category ? String(rawStyle.category) : null,
          needs: Array.isArray(rawStyle.needs) ? rawStyle.needs.map(String) : [],
          galleryUrl: rawStyle.galleryUrl ? String(rawStyle.galleryUrl) : null,
        };

        const config = {
          mode,
          videoPath: typeof body.videoPath === 'string' && body.videoPath.trim() ? body.videoPath.trim() : null,
          topic: typeof body.topic === 'string' ? body.topic.trim() : '',
          durationSeconds: mode === 'lemo-opuscar' ? (Number(body.durationSeconds) || 45) : null,
          voiceMode: mode === 'lemo-opuscar' ? String(body.voiceMode || 'pt-tts') : null,
          reviewStoryboard: mode === 'lemo-opuscar' ? Boolean(body.reviewStoryboard) : false,
          format: body.format || (mode === 'lemo-opuscar'
            ? { id: '16:9', label: 'YouTube / Motion (1920x1080 - 16:9)', width: 1920, height: 1080 }
            : { id: '9:16', label: 'Reels / Shorts (1080x1920 - 9:16)', width: 1080, height: 1920 }),
          layout: mode === 'lemo-opuscar'
            ? null
            : (body.layout || { id: 'dinamico', label: 'Dinâmico (Tela Cheia + Tela Dividida + Zooms)' }),
          style,
          accentColor: /^#[0-9a-fA-F]{6}$/.test(body.accentColor || '') ? body.accentColor.toUpperCase() : '#FF6B00',
          customImages,
          notes: typeof body.notes === 'string' ? body.notes.trim() : '',
          createdAt: new Date().toISOString(),
        };

        const configPath = path.join(ROOT_DIR, 'edit-config.json');
        fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n', 'utf8');

        const responsePayload = JSON.stringify({
          ok: true,
          message: 'Configuração salva! Pode voltar para o agente.',
          configPath: 'edit-config.json',
          config,
        });

        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Length': Buffer.byteLength(responsePayload),
          Connection: 'close',
        });

        res.end(responsePayload, () => {
          console.log('edit-config.json salvo com sucesso. Encerrando servidor...');
          setTimeout(() => {
            try {
              server.close();
              if (typeof server.closeAllConnections === 'function') {
                server.closeAllConnections();
              }
            } finally {
              process.exit(0);
            }
          }, 1000);
        });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: `Erro ao processar configuração: ${err.message}` });
      }
    });
    return;
  }

  sendJson(res, 404, { ok: false, error: 'Rota não encontrada.' });
});

server.on('error', (err) => {
  console.error(`Erro no servidor da interface (${err.code || err.message}): porta ${PORT}`);
  process.exit(1);
});

server.listen(PORT, () => {
  const url = `http://localhost:${PORT}`;
  console.log(`Interface de edição disponível em ${url}`);
  openBrowser(url);
});
