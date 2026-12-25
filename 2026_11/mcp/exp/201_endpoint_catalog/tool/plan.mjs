// 図鑑の叩く候補（1本1回・最小条件）。費用は appendix/user_data（無料）の単価表から見積り。
// 題材：インバウンド（訪日客）向けの事業者・全国。4つの棚＝泊まる(stay)・食べる(eat)・体験する(exp)・買う(buy)。
// 外国人客は海外から自国語で検索 → 米国(2840)・英語が基本。群馬の駄菓子屋などは、最後の「個別相談の見本」用で、ここでは絞らない。
// needs: '@id.field' は前の結果から借りる。'@cat:xxx' は無料のカテゴリ辞書で確認してから入れる。mode: live=即時 / task=task_post→待つ→task_get
const US={location_code:2840,language_code:'en'};
const JPN={location_code:2392,language_code:'en'};   // 日本国内から、英語で（訪日客が現地で見る画面）
const D='japan-guide.com', D2='japan.travel';
export const SEG={
  stay:['ryokan','japan ryokan','minshuku guesthouse japan'],
  eat:['japan ramen','izakaya japan','best sushi japan'],
  exp:['kimono rental japan','tea ceremony japan','japan cooking class'],
  buy:['japan souvenirs','dagashi japanese snacks','tax free shopping japan'],
};
const ALL=Object.values(SEG).flat();   // 12語（1回の呼び出しにまとめる＝料金は同じ）
const J=(a)=>a.map(x=>x);
export const PLAN=[
// ---- SERP（棚ごと） ----
{id:'s01a',seg:'stay',area:'SERP',path:'serp/google/organic/live/advanced',body:{keyword:'best ryokan in japan',...US,depth:10},est:0.002},
{id:'s01b',seg:'eat',area:'SERP',path:'serp/google/organic/live/advanced',body:{keyword:'best ramen in japan',...US,depth:10},est:0.002},
{id:'s01c',seg:'exp',area:'SERP',path:'serp/google/organic/live/advanced',body:{keyword:'kimono rental japan',...US,depth:10},est:0.002},
{id:'s01d',seg:'buy',area:'SERP',path:'serp/google/organic/live/advanced',body:{keyword:'japanese souvenirs to buy',...US,depth:10},est:0.002},
{id:'s02a',seg:'stay',area:'SERP',path:'serp/google/maps/live/advanced',body:{keyword:'ryokan',...JPN,depth:20},est:0.002,note:'地図検索（日本全体・英語）'},
{id:'s02b',seg:'exp',area:'SERP',path:'serp/google/maps/live/advanced',body:{keyword:'kimono rental',...JPN,depth:20},est:0.002},
{id:'s03',seg:'eat',area:'SERP',path:'serp/google/local_finder/live/advanced',body:{keyword:'ramen',location_coordinate:'35.6812,139.7671,15z',language_code:'en',depth:20},est:0.002},
{id:'s04',seg:'all',area:'SERP',path:'serp/google/news/live/advanced',body:{keyword:'インバウンド 地方',location_code:2392,language_code:'ja',depth:10},est:0.002},
{id:'s05',seg:'buy',area:'SERP',path:'serp/google/images/live/advanced',body:{keyword:'dagashi',...US,depth:10},est:0.002},
{id:'s06',seg:'all',area:'SERP',path:'serp/google/autocomplete/live/advanced',body:{keyword:'japan trip',...US},est:0.002},
{id:'s07',seg:'all',area:'SERP',path:'serp/google/ai_mode/live/advanced',body:{keyword:'first trip to Japan, avoiding crowds: which regional towns, where to stay and eat',...US},est:0.004,verify:true},
// ---- Keywords Data（12語を1回にまとめる） ----
{id:'k01',seg:'all',area:'Keywords Data',path:'keywords_data/google_ads/search_volume/live',body:{keywords:ALL,...US},est:0.09,note:'米国からの検索回数（12語＝4棚×3）'},
{id:'k02',seg:'all',area:'Keywords Data',path:'keywords_data/dataforseo_trends/explore/live',body:{keywords:['ryokan','japan ramen','kimono rental japan','dagashi'],location_code:2840,type:'web',time_range:'past_12_months'},est:0.0012},
{id:'k03',seg:'all',area:'Keywords Data',path:'keywords_data/dataforseo_trends/demography/live',body:{keywords:['ryokan','japan ramen','kimono rental japan','dagashi'],location_code:2840,type:'web',time_range:'past_12_months'},est:0.0024},
{id:'k04',seg:'all',area:'Keywords Data',path:'keywords_data/dataforseo_trends/subregion_interests/live',body:{keywords:['ryokan','japan ramen','kimono rental japan','dagashi'],location_code:2840,type:'web',time_range:'past_12_months'},est:0.0024},
{id:'k05',seg:'all',area:'Keywords Data',path:'keywords_data/google_trends/explore/live',body:{keywords:['ryokan','japan ramen','kimono rental japan','dagashi'],location_code:2840,time_range:'past_12_months'},est:0.011,verify:true},
{id:'k06',seg:'all',area:'Keywords Data',path:'keywords_data/clickstream_data/bulk_search_volume/live',body:{keywords:ALL,location_code:2840,language_code:'en'},est:0.0132,verify:true},
// ---- DataForSEO Labs ----
{id:'l01',seg:'all',area:'Labs',path:'dataforseo_labs/google/keyword_overview/live',body:{keywords:ALL,...US},est:0.0134},
{id:'l02',seg:'stay',area:'Labs',path:'dataforseo_labs/google/keyword_suggestions/live',body:{keyword:'ryokan',...US,limit:10},est:0.0132},
{id:'l03',seg:'all',area:'Labs',path:'dataforseo_labs/google/keyword_ideas/live',body:{keywords:['ryokan','japan ramen','kimono rental japan','dagashi'],...US,limit:20},est:0.0144,note:'4棚まとめて'},
{id:'l04',seg:'exp',area:'Labs',path:'dataforseo_labs/google/related_keywords/live',body:{keyword:'kimono rental japan',...US,limit:10,depth:1},est:0.0132},
{id:'l05',seg:'all',area:'Labs',path:'dataforseo_labs/google/ranked_keywords/live',body:{target:D,...US,limit:10},est:0.0132},
{id:'l06',seg:'all',area:'Labs',path:'dataforseo_labs/google/competitors_domain/live',body:{target:D,...US,limit:10},est:0.0132},
{id:'l07',seg:'all',area:'Labs',path:'dataforseo_labs/google/domain_rank_overview/live',body:{target:D,...US},est:0.0122},
{id:'l08',seg:'all',area:'Labs',path:'dataforseo_labs/google/serp_competitors/live',body:{keywords:ALL,...US,limit:10},est:0.0132},
{id:'l09',seg:'all',area:'Labs',path:'dataforseo_labs/google/search_intent/live',body:{keywords:ALL,language_code:'en'},est:0.0134},
{id:'l10',seg:'all',area:'Labs',path:'dataforseo_labs/google/historical_keyword_data/live',body:{keywords:['ryokan','japan ramen','kimono rental japan','dagashi'],...US},est:0.0126},
{id:'l11',seg:'all',area:'Labs',path:'dataforseo_labs/google/domain_intersection/live',body:{target1:D,target2:D2,...US,limit:10},est:0.0132},
{id:'l12',seg:'all',area:'Labs',path:'dataforseo_labs/google/bulk_traffic_estimation/live',body:{targets:[D,D2],...US},est:0.0124},
// ---- Backlinks（購読が要るかも。1本目が通らなければ止める） ----
{id:'b01',seg:'all',area:'Backlinks',path:'backlinks/summary/live',body:{target:D},est:0.024,verify:true},
{id:'b02',seg:'all',area:'Backlinks',path:'backlinks/referring_domains/live',body:{target:D,limit:5},est:0.0242,after:'b01'},
// ---- On-Page ----
{id:'o01',seg:'all',area:'On-Page',path:'on_page/instant_pages',body:{url:'https://www.japan.travel/en/'},est:0.00015},
{id:'o02',seg:'all',area:'On-Page',path:'on_page/content_parsing/live',body:{url:'https://www.japan.travel/en/'},est:0.00015},
{id:'o03',seg:'all',area:'On-Page',path:'on_page/lighthouse/live/json',body:{url:'https://www.japan.travel/en/'},est:0.005},
// ---- Domain Analytics ----
{id:'d01',seg:'all',area:'Domain Analytics',path:'domain_analytics/technologies/domain_technologies/live',body:{target:D},est:0.012,note:'相手サイトが何で作られているか'},
{id:'d02',seg:'stay',area:'Domain Analytics',path:'domain_analytics/technologies/domains_by_technology/live',body:{keywords:['ryokan'],limit:5},est:0.0156,note:'タイトル・説明に ryokan を含むサイト一覧'},
// ---- Content Analysis ----
{id:'c01',seg:'stay',area:'Content Analysis',path:'content_analysis/search/live',body:{keyword:'ryokan',limit:5},est:0.0242},
{id:'c02',seg:'eat',area:'Content Analysis',path:'content_analysis/sentiment_analysis/live',body:{keyword:'ramen japan'},est:0.024},
{id:'c03',seg:'exp',area:'Content Analysis',path:'content_analysis/phrase_trends/live',body:{keyword:'kimono rental',date_from:'2025-12-01'},est:0.0242},
// ---- Business Data（全国＝国コードJPで絞る。通らなければ主要都市の座標で代用） ----
{id:'e01a',seg:'stay',area:'Business Data',path:'business_data/business_listings/search/live',body:{categories:['@cat:ryokan'],filters:['address_info.country_code','=','JP'],limit:5},est:0.0138,verify:true,note:'店リスト5件'},
{id:'e01b',seg:'eat',area:'Business Data',path:'business_data/business_listings/search/live',body:{categories:['@cat:ramen'],filters:['address_info.country_code','=','JP'],limit:5},est:0.0138,verify:true},
{id:'e01c',seg:'exp',area:'Business Data',path:'business_data/business_listings/search/live',body:{categories:['@cat:kimono_rental'],filters:['address_info.country_code','=','JP'],limit:5},est:0.0138,verify:true},
{id:'e01d',seg:'buy',area:'Business Data',path:'business_data/business_listings/search/live',body:{categories:['@cat:candy_store'],filters:['address_info.country_code','=','JP'],limit:5},est:0.0138,verify:true},
{id:'e02a',seg:'stay',area:'Business Data',path:'business_data/business_listings/categories_aggregation/live',body:{categories:['@cat:ryokan'],filters:['address_info.country_code','=','JP']},est:0.012,verify:true,note:'全国の集計'},
{id:'e02b',seg:'buy',area:'Business Data',path:'business_data/business_listings/categories_aggregation/live',body:{categories:['@cat:candy_store'],filters:['address_info.country_code','=','JP']},est:0.012,verify:true},
{id:'e03',seg:'stay',area:'Business Data',path:'business_data/google/my_business_info/live',body:{keyword:'cid:@e01a.cid',location_code:2392,language_code:'en'},est:0.0054,after:'e01a',note:'e01aの1件目の旅館'},
{id:'e04',seg:'stay',area:'Business Data',path:'business_data/google/questions_and_answers/live',body:{keyword:'cid:@e01a.cid',location_code:2392,language_code:'en',depth:5},est:0.0054,after:'e01a'},
{id:'e05',seg:'all',area:'Business Data',path:'business_data/trustpilot/search/task_post',mode:'task',body:{keyword:'japanican'},est:0.0015,verify:true,note:'他社系口コミ（形の確認）'},
{id:'e06',seg:'stay',area:'Business Data',path:'business_data/tripadvisor/search/task_post',mode:'task',body:{keyword:'ryokan',location_code:2392,language_code:'en',depth:10},est:0.0015,verify:true,note:'他社系口コミ（形の確認）'},
{id:'e07',seg:'stay',area:'Business Data',path:'business_data/tripadvisor/reviews/task_post',mode:'task',body:{url_path:'@e06.url_path',depth:10},est:0.0015,after:'e06',verify:true,note:'他社系口コミ（形の確認・本文は保存しない）'},
{id:'e08',seg:'stay',area:'Business Data',path:'business_data/google/hotel_searches/live',body:{keyword:'ryokan kyoto',location_code:2392,language_code:'en',depth:5},est:0.004,verify:true},
{id:'e09',seg:'stay',area:'Business Data',path:'business_data/google/hotel_info/live/advanced',body:{hotel_identifier:'@e08.hotel_identifier',location_code:2392,language_code:'en'},est:0.004,after:'e08',verify:true},
// ---- Merchant ----
{id:'m01',seg:'buy',area:'Merchant',path:'merchant/amazon/products/live/advanced',body:{keyword:'japanese dagashi candy',location_code:2840,language_code:'en_US',depth:10},est:0.0033,verify:true,note:'海外でも売れるか'},
{id:'m02',seg:'buy',area:'Merchant',path:'merchant/amazon/asin/live/advanced',body:{asin:'@m01.data_asin',location_code:2840,language_code:'en_US'},est:0.005,after:'m01'},
{id:'m03',seg:'buy',area:'Merchant',path:'merchant/google/products/task_post',mode:'task',body:{keyword:'japanese candy gift',location_code:2840,language_code:'en',depth:10},est:0.002,verify:true},
// ---- App Data ----
{id:'a01',seg:'all',area:'App Data',path:'app_data/google/app_searches/task_post',mode:'task',body:{keyword:'japan travel',location_code:2840,language_code:'en',depth:10},est:0.0024},
{id:'a02',seg:'all',area:'App Data',path:'app_data/apple/app_searches/task_post',mode:'task',body:{keyword:'japan travel',location_code:2840,language_code:'en',depth:10},est:0.0024},
{id:'a03',seg:'all',area:'App Data',path:'app_data/google/app_reviews/task_post',mode:'task',body:{app_id:'@a01.app_id',location_code:2840,language_code:'en',depth:10},est:0.0015,after:'a01',note:'アプリ口コミ（形の確認）'},
// ---- AI Optimization ----
{id:'i01',seg:'all',area:'AI Optimization',path:'ai_optimization/ai_keyword_data/keywords_search_volume/live',body:{keywords:ALL,...US},est:0.0112,verify:true},
{id:'i02',seg:'all',area:'AI Optimization',path:'ai_optimization/chat_gpt/llm_responses/live',body:{user_prompt:"I'm planning my first trip to Japan and want to avoid crowds. Which regional towns, where should I stay and eat, and what experiences or souvenirs? Keep it short.",model_name:'@model'},est:0.01,verify:true},
{id:'i03',seg:'all',area:'AI Optimization',path:'ai_optimization/perplexity/llm_responses/live',body:{user_prompt:"I'm planning my first trip to Japan and want to avoid crowds. Which regional towns, where should I stay and eat, and what experiences or souvenirs? Keep it short.",model_name:'@model',max_output_tokens:300},est:0.01,verify:true},
{id:'i04',seg:'all',area:'AI Optimization',path:'ai_optimization/chat_gpt/llm_scraper/live/advanced',body:{keyword:'best regional towns in Japan to avoid crowds',location_code:2840,language_code:'en'},est:0.004,verify:true},
];
// 任意の2回目（オーナーが「やって」と言ったときだけ）：国による違いを見る
export const OPTIONAL=[
 {id:'k01b',seg:'all',area:'Keywords Data',path:'keywords_data/google_ads/search_volume/live',body:{keywords:['日本 旅館','日本 ラーメン','和服 レンタル 日本','日本 お土産'],location_code:2158,language_code:'zh_TW'},est:0.09,note:'台湾から、中国語（繁体）で'},
];
// 叩く前に止めて聞くもの（1回0.10ドル超の見込み）。今回は叩かない。
export const SKIPPED=[
 ['dataforseo_labs/google/historical_rank_overview/live',0.1212,'1回$0.12超'],
 ['domain_analytics/whois/overview/live',0.1212,'1回$0.12超'],
 ['app_data/google/app_listings/search/live',0.101,'1回$0.10超'],
 ['ai_optimization/llm_mentions/top_mentioned_domains/live',0.101,'1回$0.10超・購読が要る可能性'],
 ['keywords_data/clickstream_data/dataforseo_search_volume/live',0.18,'1回$0.18'],
];
