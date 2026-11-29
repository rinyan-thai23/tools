// 再現チェック（APIなし・無料）：保存済みの生データから、前回レポートの数字が出るか確かめる。
// 使い方：node tool/reproduce.mjs cat_litter
import path from 'node:path';
import {parseArgs, loadConfig, readJson, MCP_ROOT} from './lib.mjs';
import {analyze} from './analyze.mjs';

const args = parseArgs(); const cfg = loadConfig(args._[0]);
if (!cfg.reproduce_from || !cfg.expect) { console.log('この設定には reproduce_from / expect がありません'); process.exit(0); }
const rawPath = path.join(MCP_ROOT, cfg.reproduce_from);
let ng = 0; const chk = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) ng++; console.log(`${ok ? 'OK' : 'NG'}\t${name}\t得た=${JSON.stringify(got)}\t期待=${JSON.stringify(want)}`); };

// 1) 旧条件（legacy）で前回の数字が出るか
const {counts: c1} = analyze(cfg, {legacy: true, rawPath});
chk('本体の商品数（旧条件）', c1.body_count, cfg.expect.body_count);
chk('価格帯の商品数（旧条件）', Object.fromEntries(Object.entries(c1.bands).map(([k, v]) => [k, v.n])), cfg.expect.bands);

// 2) 今の条件との差（半自動・砂セットが混ざっていた分）
const {counts: c2} = analyze(cfg, {legacy: false, rawPath});
console.log(`INFO\t今の条件の本体=${c2.body_count}（旧より${c1.body_count - c2.body_count}商品少ない＝本体ではないものを除いた）`);

// 3) 検索：023の search_volume.json（新しい月から並ぶ）を時系列に直して、前回の数字と合うか
const vol = readJson(path.join(path.dirname(rawPath), 'search_volume.json'));
if (vol) {
  const a = analyze(cfg, {legacy: true, rawPath, volumePath: path.join(path.dirname(rawPath), 'search_volume.json')}).counts.search;
  const k = a.find(x => x.kw === '猫トイレ 自動');
  console.log(`INFO\t猫トイレ 自動：最古${JSON.stringify(k.first)} → 最新${JSON.stringify(k.latest)}（前回レポート：9,900→12,100）`);
}
console.log(ng ? `\n再現できない項目が ${ng} あります` : '\n再現できました（絞り込み・価格帯の集計）');
process.exit(ng ? 1 : 0);
