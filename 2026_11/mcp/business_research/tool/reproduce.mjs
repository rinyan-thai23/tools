// 再現チェック（APIなし・無料）：保存済みの024の生データから、前回レポートの数字が仕組みで出るかを確かめる。
// 使い方：node tool/reproduce.mjs sauna_tokyo   ／   node tool/reproduce.mjs padel_pickle_tokyo
import path from 'node:path';
import {parseArgs, loadConfig, readJson, MCP_ROOT, areaOf} from './lib.mjs';
import {areaTable} from './analyze.mjs';

const args = parseArgs(); const cfg = loadConfig(args._[0]); let ng = 0;
const chk = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) ng++; console.log(`${ok ? 'OK' : 'NG'}\t${name}\t得た=${JSON.stringify(got)}\t期待=${JSON.stringify(want)}`); };
if (cfg.type === 'A') {
  const shops = readJson(path.join(MCP_ROOT, cfg.reproduce_from)); const exp = readJson(path.join(MCP_ROOT, cfg.expect_from));
  const T = areaTable(shops, cfg.areas);
  for (const e of exp.filter(e => !/^他県/.test(e.w))) {
    const r = T.rows.find(x => x.key === e.w); if (!r) { chk('区が見つからない ' + e.w, null, e.w); continue; }
    chk(`${e.w} 店数/10万人/加重★/★1〜2%`, [r.n, r.per10, r.wr, r.low], [e.n, e.per10, e.wr, e.low]);
  }
  console.log(`INFO\t区に入らない店 ${T.other_n}（${T.other_regions.join(',')}）`);
} else {
  const d = readJson(path.join(MCP_ROOT, cfg.reproduce_from_demand));
  const k = d.sv.find(x => x.kw === 'ピックルボール'); const m = k.monthly.slice().reverse().slice(-12).map(y => y[2]);
  console.log(`INFO\tピックルボール 12か月前→直近：${m[0]} → ${m[m.length - 1]}（024：約9.1万→36.8万）`);
}
console.log(ng ? `\n再現できない項目が ${ng} あります` : '\n再現できました');
process.exit(ng ? 1 : 0);
