// レポートの機械チェック（APIなし・無料）。 使い方：node tool/lint.mjs <report.html> [設定名]
// 見るのは「機械で分かること」だけ。数字の照合・言い換えの質は CHECKLIST.md の通り人が見る。
import fs from 'node:fs';
import {parseArgs, loadConfig, dataPath, readJson} from './lib.mjs';
const args = parseArgs(); const file = args._[0];
const html = fs.readFileSync(file, 'utf8'); const text = html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
let ng = 0; const bad = m => { ng++; console.log('NG\t' + m); }, ok = m => console.log('OK\t' + m);

(html.includes('【未記入') ? bad('未記入スロットが残っている') : ok('未記入スロットなし'));
for (const h of ['方法と限界', '追加で確認', '勝ち筋', '要求仕様', '不満の優先順位']) (text.includes(h) ? ok(`見出し：${h}`) : bad(`見出しが無い：${h}`));
(html.includes('noindex') ? ok('noindex あり') : bad('noindex が無い'));
// 第三者の口コミの長い引用（「」内が40字以上）は、コピペの疑い
const longQuotes = [...text.matchAll(/「([^」]{40,})」/g)].map(m => m[1].slice(0, 30) + '…');
(longQuotes.length ? bad('「」内が長い（口コミのコピペ疑い）：' + longQuotes.join(' / ')) : ok('長い引用なし'));
// 品質の断定になりやすい語
const words = ['欠陥商品', '粗悪', '詐欺', '危険な商品', '買ってはいけない', '最悪の', '偽物', 'ダメな商品'];
const hit = words.filter(w => text.includes(w));
(hit.length ? bad('断定語：' + hit.join('、')) : ok('断定語なし'));
// 口コミで言われたことの出典明記（「口コミ」「声」のどちらかが本文にある）
(/口コミ|声/.test(text) ? ok('出典（口コミ・声）の言及あり') : bad('出典の言及が無い'));
// 保存データに口コミ本文が混ざっていないか（_local_raw 以外にレビュー本文のキーがある）
if (args._[1]) {
  const cfg = loadConfig(args._[1]); const pack = readJson(dataPath(cfg, 'material_pack.json'), {});
  const s = JSON.stringify(pack); const leak = /reviewDescription|reviewText|"review":/.test(s);
  (leak ? bad('material_pack に口コミ本文のキーがある') : ok('material_pack に口コミ本文なし'));
}
console.log(ng ? `\n要修正 ${ng} 件` : '\n機械チェックは通りました（人のチェックは CHECKLIST.md）');
process.exit(ng ? 1 : 0);
