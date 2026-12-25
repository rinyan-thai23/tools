// 第2弾：①県別に絞れるか ②ゆれ（同じ条件でもう1回）。1回あたり$0.10未満。
import {PLAN} from './plan.mjs';
const AND=(region)=>[['address_info.country_code','=','JP'],'and',['address_info.region','like','%'+region]];
const again=['s01a','s02a','s07','i02','i03','i04'];
export const PLAN2=[
 // 県別：群馬（あなたの例）。集計（サイトありの数・近い業種・属性）
 {id:'v01',seg:'stay',area:'県別',path:'business_data/business_listings/categories_aggregation/live',body:{categories:['japanese_inns'],filters:AND('Gunma')},est:0.048,note:'群馬の旅館の集計'},
 {id:'v02',seg:'buy',area:'県別',path:'business_data/business_listings/categories_aggregation/live',body:{categories:['candy_store'],filters:AND('Gunma')},est:0.048,note:'群馬のお菓子屋の集計（駄菓子の例）'},
 // 県別の「数だけ」：limit 1 で total_count を見る（安い）
 {id:'v03',seg:'stay',area:'県別',path:'business_data/business_listings/search/live',body:{categories:['japanese_inns'],filters:AND('Kyoto'),limit:1},est:0.0124,note:'京都の旅館の数だけ'},
 {id:'v04',seg:'stay',area:'県別',path:'business_data/business_listings/search/live',body:{categories:['japanese_inns'],filters:AND('Nagano'),limit:1},est:0.0124,note:'長野の旅館の数だけ'},
 {id:'v05',seg:'stay',area:'県別',path:'business_data/business_listings/search/live',body:{categories:['japanese_inns'],filters:AND('Gunma'),limit:1},est:0.0124,note:'群馬の旅館の数だけ（v01の数と照合）'},
 // ゆれ：同じ条件でもう1回
 ...PLAN.filter(p=>again.includes(p.id)).map(p=>({...p,id:p.id+'_2',note:'ゆれの確認（2回目）'})),
];
