// 品質チェック（無料）：公開前に機械でできる所。使い方：node tool/lint.mjs <設定名> [<report.html>]
// NG＝直す（終了コード1）／要確認＝人が目で見る。CHECKLIST.md の ☆ の項目。
import fs from 'node:fs';
import path from 'node:path';
import {parseArgs, loadConfig, dataPath, rawPath, readJson, MCP_ROOT} from './lib.mjs';

const args = parseArgs(); const cfg = loadConfig(args._[0]);
const file = args._[1] || (cfg.exp_dir ? path.join(MCP_ROOT, cfg.exp_dir, 'report', cfg.slug, 'index.html') : path.join(cfg.dataDir, 'report/index.html'));
const html = fs.readFileSync(file, 'utf8'); const text = html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&');
const norm = s => s.replace(/\s+/g, '').toLowerCase();
const T = norm(text); let ng = 0, warn = 0;
const NG = (m) => { ng++; console.log('NG\t' + m); }, WARN = m => { warn++; console.log('要確認\t' + m); }, OK = m => console.log('OK\t' + m);

// 1. 書き残し・未置換
const left = html.match(/\{\{[A-Z_]+\}\}/g); left ? NG(`未置換のトークン ${[...new Set(left)].join(' ')}`) : OK('未置換なし');
/（書く）|TODO|XXX|…（略）/.test(text) ? NG('「（書く）」などの書きかけが残っている') : OK('書きかけなし');
// 2. 実名（店名）が出ていないか
const shops = readJson(dataPath(cfg, 'shops.json'), []); const allow = new Set(cfg.name_allowlist || []);
const names = [...new Set(shops.flatMap(s => [s.title, s.original_title]).filter(Boolean).map(t => norm(t.replace(/[\s【】\[\]（）()｜|]+.*$/, '') || t)).filter(n => n.length >= 4 && !allow.has(n)))];
const hit = names.filter(n => T.includes(n)); hit.length ? NG(`店名らしき文字列が本文にある：${hit.slice(0, 8).join(' / ')}`) : OK(`店名（${names.length}件）は本文に出ていない`);
// 3. 口コミのコピペ（18文字の連続一致）
const rv = readJson(rawPath(cfg, 'reviews_raw.json'));
if (rv) { let copy = 0, ex = ''; for (const d of rv) for (const r of d.items) { const t = norm(r.text || ''); for (let i = 0; i + 18 <= t.length; i += 6) if (T.includes(t.slice(i, i + 18))) { copy++; ex = t.slice(i, i + 18); break; } }
  copy ? NG(`口コミ本文と18文字以上同じ並びが${copy}件（例：${ex}）。言い換える`) : OK('口コミ本文のコピペなし（18文字一致）'); } else WARN('口コミ生データがない（_local_raw）ためコピペ検査を省略');
// 4. 必須の記載
const need = cfg.type === 'A' ? [['分類不能', /どの分類にも当たらなかった低評価が約\d+%|分類不能/], ['人口は概算', /概算/], ['対象の定義', /定義/]] : [['検索の限界', /流行の定着|関心の目安/], ['総合施設の切り分け', /総合施設|切り分け/]];
for (const [n, r] of [...need, ['調査の方法と限界の章', /調査の方法と限界/], ['品質を断定しない', /断定するものではありません/], ['仮説の明記', /仮説/], ['実費の記載', /実費/]]) r.test(text) ? OK(n) : NG(`${n}の記載がない`);
// 5. 断定・煽り表現
const bad = text.match(/最悪|劣悪|ひどい店|質が悪い|詐欺|必ず儲かる|確実に(勝|成功)/g); bad ? NG(`断定・煽りの表現：${[...new Set(bad)].join(' ')}`) : OK('断定・煽り表現なし');
// 6. 数字の照合（本文中の数字が、材料パックのどこかに無い＝手で書いた数字。人が元データと突き合わせる）
const pack = readJson(dataPath(cfg, 'pack.json')); const N = readJson(dataPath(cfg, 'narrative.json'));
if (pack && N) {
  const hay = (JSON.stringify(pack) + JSON.stringify(readJson(dataPath(cfg, 'analysis.json')))).replace(/,/g, '');
  const nt = JSON.stringify(N).replace(/<[^>]+>/g, ' '); const nums = [...new Set((nt.match(/\d[\d,]*\.?\d*/g) || []).map(x => x.replace(/,/g, '')).filter(x => x.length >= 2 && !/^20\d\d$/.test(x)))];
  const miss = nums.filter(x => !hay.includes(x));
  console.log(`INFO\t文章中の数字 ${nums.length}個のうち、材料パックに見つからない ${miss.length}個`);
  if (miss.length) WARN(`材料パックにない数字（手で書いた／計算した数字）：${miss.join(' ')} → 元データと1つずつ照合し、「約」を付けるか材料パックに根拠を足す`);
}
// 7. 発見3つ
if (cfg.exp_dir) { const rd = path.join(MCP_ROOT, cfg.exp_dir, 'README.md'); const t = fs.existsSync(rd) ? fs.readFileSync(rd, 'utf8') : '';
  const m = t.match(/記事化しやすい発見[\s\S]*?(?=\n## |$)/); const n = m ? (m[0].match(/^\s*[-\d]/gm) || []).length : 0; n >= 3 ? OK('README に「記事化しやすい発見」3つ以上') : WARN('exp の README に「記事化しやすい発見（数字つき）」を3つ書く'); }
console.log(ng ? `\nNG ${ng}件／要確認 ${warn}件` : `\nNGなし／要確認 ${warn}件（CHECKLIST.md の人が見る項目も忘れず）`);
process.exit(ng ? 1 : 0);
