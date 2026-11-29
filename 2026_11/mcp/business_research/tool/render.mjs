// レポートを組み立てる（無料）：template ＋ pack.json（数字・表・図）＋ narrative.json（文章。読んで書いたもの）
// 使い方：node tool/render.mjs <設定名> [--out <出力フォルダ>]   既定の出力：<exp_dir>/report/<slug>/index.html（なければ data/<slug>/report/）
// narrative.json の書き方は template/narrative_A.example.json / narrative_B.example.json
import fs from 'node:fs';
import path from 'node:path';
import {parseArgs, loadConfig, dataPath, readJson, ROOT, MCP_ROOT, esc} from './lib.mjs';

const args = parseArgs(); const cfg = loadConfig(args._[0]);
const P = readJson(dataPath(cfg, 'pack.json')), N = readJson(dataPath(cfg, 'narrative.json'));
if (!P) { console.log('先に pack.mjs'); process.exit(1); } if (!N) { console.log('narrative.json がありません（template/narrative_*.example.json を写して書く）'); process.exit(1); }
const li = a => (a || []).map(x => `<li>${x}</li>`).join(''), box = a => (a || []).map(x => `<div class="box"><b>${x.title}</b><br>${x.body}${x.so_what ? `<span class="note">→${x.so_what}</span>` : ''}</div>`).join('\n');
const spec = (N.spec || []).map(s => `<li><span class="${s.level}">${{must: '必須', should: '推奨', could: 'あると差がつく'}[s.level] || s.level}</span>　${s.text}</li>`).join('');
const plays = (N.plays || []).map(p => `<div class="box"><h3>${p.name}</h3><p>${p.body}</p>${p.basis ? `<span class="tag">根拠：${p.basis}</span>` : ''}</div>`).join('\n');
const method = P.method + li(N.limits_extra);
const tok = {CSS: fs.readFileSync(path.join(ROOT, 'template/style.css'), 'utf8'), TITLE: N.title || `${P.genre} 参入前調査レポート`, DATE: P.date, CITY: P.city, GENRE: P.genre, LEAD: N.lead, KPIS: P.kpis,
  CONCLUSIONS: li(N.conclusions), END_USER: N.end_user, DEF_NOTE: P.definition, SPEC: spec, PLAYS: plays, AVOID: li(N.avoid), CHECKS: li(N.checks), METHOD: method, COST: P.cost_text,
  THEME_TOTAL: P.theme_total, UNCLASS: P.unclass, THEME_NOTE: N.theme_note || '', SCENES: box(N.scenes), MARKET_BULLETS: P.market_bullets, MAP: P.map_svg, MAP_NOTE: N.map_note || '', AREA_NOTE: P.area_note || cfg.area_note || '', AREA_ROWS: P.area_rows, AREA_BULLETS: li(N.area_bullets), THEME_ROWS: P.theme_rows,
  CHART: P.chart, TREND_NOTE: N.trend_note || '', KW_ROWS: P.kw_rows, DEMAND_NOTE: N.demand_note || '', SHOP_ROWS: P.shop_rows, SUPPLY_NOTE: N.supply_note || '', REV_ROWS: P.rev_rows, LIKES: box(N.likes), PAINS: box(N.pains), THEME_LINE: P.theme_line, SUB_ROWS: P.sub_rows, SUB_NOTE: N.sub_note || ''};
tok.AREA_NOTE = `${cfg.area_note || ''}`;
let html = fs.readFileSync(path.join(ROOT, `template/report_${cfg.type}.html`), 'utf8');
html = html.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (tok[k] !== undefined && tok[k] !== null ? tok[k] : m));
const out = args.out ? path.resolve(args.out) : (cfg.exp_dir ? path.join(MCP_ROOT, cfg.exp_dir, 'report', cfg.slug) : path.join(cfg.dataDir, 'report'));
fs.mkdirSync(out, {recursive: true}); fs.writeFileSync(path.join(out, 'index.html'), html);
const left = [...new Set(html.match(/\{\{[A-Z_]+\}\}/g) || [])];
console.log('出力', path.join(out, 'index.html'), html.length, '文字', left.length ? '／未置換：' + left.join(' ') : '');
