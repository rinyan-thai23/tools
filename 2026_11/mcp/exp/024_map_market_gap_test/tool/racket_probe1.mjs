// パデル／ピックルボールの実在確認：地図の店名検索（東京中心）。depth100でも$0.002/回
import fs from 'node:fs'; import path from 'node:path';
import {connect} from '../../../lib/mcp.mjs';
const out = path.resolve(path.dirname(process.argv[1]), '../data'); const m = await connect(); const all = {};
for (const kw of ['パデル', 'パデルコート', 'ピックルボール', 'ピックルボール コート']) {
  const r = await m.api('/v3/serp/google/maps/live/advanced', [{keyword: kw, location_coordinate: '35.68,139.76,11z', language_code: 'ja', depth: 100}]);
  const items = (r.tasks?.[0]?.result?.[0]?.items || []).filter(i => i.cid);
  all[kw] = items.map(i => ({cid: i.cid, title: i.original_title || i.title, cat: i.category, rating: i.rating?.value, votes: i.rating?.votes_count, address: i.address, lat: i.latitude, lng: i.longitude}));
  console.log(kw, '→', items.length, '件'); }
fs.writeFileSync(path.join(out, 'racket_maps_raw.json'), JSON.stringify({cost: m.cost, all}));
const re = /パデル|padel|ピックル|pickle/i; const hit = {};
for (const [kw, a] of Object.entries(all)) for (const s of a) if (re.test(s.title) || re.test(s.cat || '')) hit[s.cid] = {...s, kw: [...(hit[s.cid]?.kw || []), kw]};
const H = Object.values(hit); console.log('名前・カテゴリに該当', H.length, '費用', m.cost.toFixed(4));
for (const s of H.sort((a, b) => (b.votes || 0) - (a.votes || 0))) console.log(`${s.title.slice(0, 26)}｜${s.cat}｜★${s.rating}(${s.votes})｜${(s.address || '').slice(0, 28)}`);
await m.close();
