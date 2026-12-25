// 図鑑の叩く候補（1本1回・最小条件）。費用は appendix/user_data（無料）の単価表から見積り。
// needs: 前のエンドポイントの結果から値を借りるもの（chain）。mode: live=即時 / task=task_post→待つ→task_get
// 題材：インバウンド向けの地方の店（宿・飲食・駄菓子屋など）。例の地域＝群馬（草津・伊香保）。
// 外国人客は「海外から・自国語で」検索する → 米国(2840)・英語を基本にする。
const US={location_code:2840,language_code:'en'};
const JP={location_code:2392,language_code:'ja'};
const D='japan-guide.com';            // 訪日客向けの大手情報サイト（ドメイン系の共通の相手）
const LL='36.6228,138.5964,15z';       // 草津温泉
export const PLAN=[
// ---- SERP ----
{id:'s01',area:'SERP',path:'serp/google/organic/live/advanced',body:{keyword:'kusatsu onsen ryokan',...US,depth:10},est:0.002,note:'海外から見える検索結果'},
{id:'s02',area:'SERP',path:'serp/google/maps/live/advanced',body:{keyword:'ryokan',location_coordinate:LL,language_code:'en',depth:20},est:0.002,note:'草津の地図検索（英語）'},
{id:'s03',area:'SERP',path:'serp/google/local_finder/live/advanced',body:{keyword:'restaurant',location_coordinate:LL,language_code:'en',depth:20},est:0.002},
{id:'s04',area:'SERP',path:'serp/google/news/live/advanced',body:{keyword:'インバウンド 地方',...JP,depth:10},est:0.002},
{id:'s05',area:'SERP',path:'serp/google/images/live/advanced',body:{keyword:'kusatsu onsen',...US,depth:10},est:0.002},
{id:'s06',area:'SERP',path:'serp/google/autocomplete/live/advanced',body:{keyword:'kusatsu',...US},est:0.002},
{id:'s07',area:'SERP',path:'serp/google/ai_mode/live/advanced',body:{keyword:'quiet onsen town near Tokyo for a first trip to Japan, where to stay',...US},est:0.004,verify:true},
// ---- Keywords Data ----
{id:'k01',area:'Keywords Data',path:'keywords_data/google_ads/search_volume/live',body:{keywords:['kusatsu onsen','ikaho onsen','ryokan gunma'],...US},est:0.09,note:'米国からの検索回数'},
{id:'k02',area:'Keywords Data',path:'keywords_data/dataforseo_trends/explore/live',body:{keywords:['kusatsu onsen'],location_code:2840,type:'web',time_range:'past_12_months'},est:0.0012},
{id:'k03',area:'Keywords Data',path:'keywords_data/dataforseo_trends/demography/live',body:{keywords:['kusatsu onsen'],location_code:2840,type:'web',time_range:'past_12_months'},est:0.0024},
{id:'k04',area:'Keywords Data',path:'keywords_data/dataforseo_trends/subregion_interests/live',body:{keywords:['kusatsu onsen'],location_code:2840,type:'web',time_range:'past_12_months'},est:0.0024},
{id:'k05',area:'Keywords Data',path:'keywords_data/google_trends/explore/live',body:{keywords:['kusatsu onsen'],location_code:2840,time_range:'past_12_months'},est:0.011,verify:true},
{id:'k06',area:'Keywords Data',path:'keywords_data/clickstream_data/bulk_search_volume/live',body:{keywords:['kusatsu onsen','ikaho onsen'],location_code:2840,language_code:'en'},est:0.0124,verify:true},
// ---- DataForSEO Labs ----
{id:'l01',area:'Labs',path:'dataforseo_labs/google/keyword_overview/live',body:{keywords:['kusatsu onsen'],...US},est:0.0122},
{id:'l02',area:'Labs',path:'dataforseo_labs/google/keyword_suggestions/live',body:{keyword:'kusatsu onsen',...US,limit:10},est:0.0132},
{id:'l03',area:'Labs',path:'dataforseo_labs/google/keyword_ideas/live',body:{keywords:['japanese ryokan'],...US,limit:10},est:0.0132},
{id:'l04',area:'Labs',path:'dataforseo_labs/google/related_keywords/live',body:{keyword:'japanese ryokan',...US,limit:10,depth:1},est:0.0132},
{id:'l05',area:'Labs',path:'dataforseo_labs/google/ranked_keywords/live',body:{target:D,...US,limit:10},est:0.0132},
{id:'l06',area:'Labs',path:'dataforseo_labs/google/competitors_domain/live',body:{target:D,...US,limit:10},est:0.0132},
{id:'l07',area:'Labs',path:'dataforseo_labs/google/domain_rank_overview/live',body:{target:D,...US},est:0.0122},
{id:'l08',area:'Labs',path:'dataforseo_labs/google/serp_competitors/live',body:{keywords:['kusatsu onsen','ikaho onsen'],...US,limit:10},est:0.0132},
{id:'l09',area:'Labs',path:'dataforseo_labs/google/search_intent/live',body:{keywords:['kusatsu onsen ryokan','kusatsu onsen day trip'],language_code:'en'},est:0.0124},
{id:'l10',area:'Labs',path:'dataforseo_labs/google/historical_keyword_data/live',body:{keywords:['kusatsu onsen'],...US},est:0.0122},
{id:'l11',area:'Labs',path:'dataforseo_labs/google/domain_intersection/live',body:{target1:D,target2:'japan.travel',...US,limit:10},est:0.0132},
{id:'l12',area:'Labs',path:'dataforseo_labs/google/bulk_traffic_estimation/live',body:{targets:[D,'japan.travel'],...US},est:0.0124},
// ---- Backlinks（購読が要るかも。1本目が通らなければ止める） ----
{id:'b01',area:'Backlinks',path:'backlinks/summary/live',body:{target:D},est:0.024,verify:true},
{id:'b02',area:'Backlinks',path:'backlinks/referring_domains/live',body:{target:D,limit:5},est:0.0242,after:'b01'},
// ---- On-Page ----
{id:'o01',area:'On-Page',path:'on_page/instant_pages',body:{url:'https://www.japan.travel/en/'},est:0.00015},
{id:'o02',area:'On-Page',path:'on_page/content_parsing/live',body:{url:'https://www.japan.travel/en/'},est:0.00015},
{id:'o03',area:'On-Page',path:'on_page/lighthouse/live/json',body:{url:'https://www.japan.travel/en/'},est:0.005},
// ---- Domain Analytics ----
{id:'d01',area:'Domain Analytics',path:'domain_analytics/technologies/domain_technologies/live',body:{target:D},est:0.012,note:'相手サイトが何で作られているか'},
{id:'d02',area:'Domain Analytics',path:'domain_analytics/technologies/domains_by_technology/live',body:{technologies:['Beds24'],limit:5},est:0.018,verify:true,note:'宿の予約システムを使うサイト'},
// ---- Content Analysis ----
{id:'c01',area:'Content Analysis',path:'content_analysis/search/live',body:{keyword:'Kusatsu onsen',limit:5},est:0.0242},
{id:'c02',area:'Content Analysis',path:'content_analysis/sentiment_analysis/live',body:{keyword:'Kusatsu onsen'},est:0.024},
{id:'c03',area:'Content Analysis',path:'content_analysis/phrase_trends/live',body:{keyword:'Kusatsu onsen',date_from:'2025-12-01'},est:0.0242},
// ---- Business Data ----
{id:'e01',area:'Business Data',path:'business_data/business_listings/search/live',body:{categories:['@cat:ryokan'],location_coordinate:'36.6228,138.5964,10',limit:5},est:0.0138,note:'草津10km圏の旅館5件。カテゴリ名は無料の辞書で確認してから'},
{id:'e02',area:'Business Data',path:'business_data/business_listings/categories_aggregation/live',body:{categories:['@cat:ryokan'],location_coordinate:'36.39,139.06,60'},est:0.0138,note:'群馬ぜんたいの集計'},
{id:'e03',area:'Business Data',path:'business_data/google/my_business_info/live',body:{keyword:'草津温泉 湯畑',...JP},est:0.0054},
{id:'e04',area:'Business Data',path:'business_data/google/questions_and_answers/live',body:{keyword:'草津温泉 湯畑',...JP,depth:5},est:0.0054},
{id:'e05',area:'Business Data',path:'business_data/trustpilot/search/task_post',mode:'task',body:{keyword:'japanican'},est:0.0015,verify:true,note:'他社系口コミ（形の確認）'},
{id:'e06',area:'Business Data',path:'business_data/tripadvisor/search/task_post',mode:'task',body:{keyword:'Kusatsu ryokan',location_code:2392,language_code:'en',depth:10},est:0.0015,verify:true,note:'他社系口コミ（形の確認）'},
{id:'e07',area:'Business Data',path:'business_data/tripadvisor/reviews/task_post',mode:'task',body:{url_path:'@e06.url_path',depth:10},est:0.0015,after:'e06',verify:true,note:'他社系口コミ（形の確認・本文は保存しない）'},
{id:'e08',area:'Business Data',path:'business_data/google/hotel_searches/live',body:{keyword:'Kusatsu onsen hotel',location_code:2392,language_code:'en',depth:5},est:0.004,verify:true},
{id:'e09',area:'Business Data',path:'business_data/google/hotel_info/live/advanced',body:{hotel_identifier:'@e08.hotel_identifier',location_code:2392,language_code:'en'},est:0.004,after:'e08',verify:true},
// ---- Merchant ----
{id:'m01',area:'Merchant',path:'merchant/amazon/products/live/advanced',body:{keyword:'japanese dagashi candy',location_code:2840,language_code:'en_US',depth:10},est:0.0033,verify:true,note:'駄菓子は海外でも売れるか'},
{id:'m02',area:'Merchant',path:'merchant/amazon/asin/live/advanced',body:{asin:'@m01.asin',location_code:2840,language_code:'en_US'},est:0.005,after:'m01'},
{id:'m03',area:'Merchant',path:'merchant/google/products/task_post',mode:'task',body:{keyword:'japanese candy gift',location_code:2840,language_code:'en',depth:10},est:0.002,verify:true},
// ---- App Data ----
{id:'a01',area:'App Data',path:'app_data/google/app_searches/task_post',mode:'task',body:{keyword:'japan travel',location_code:2840,language_code:'en',depth:10},est:0.0024},
{id:'a02',area:'App Data',path:'app_data/apple/app_searches/task_post',mode:'task',body:{keyword:'japan travel',location_code:2840,language_code:'en',depth:10},est:0.0024},
{id:'a03',area:'App Data',path:'app_data/google/app_reviews/task_post',mode:'task',body:{app_id:'@a01.app_id',location_code:2840,language_code:'en',depth:10},est:0.0015,after:'a01',note:'アプリ口コミ（形の確認）'},
// ---- AI Optimization ----
{id:'i01',area:'AI Optimization',path:'ai_optimization/ai_keyword_data/keywords_search_volume/live',body:{keywords:['kusatsu onsen'],...US},est:0.0101,verify:true},
{id:'i02',area:'AI Optimization',path:'ai_optimization/chat_gpt/llm_responses/live',body:{user_prompt:'I want a quiet onsen town near Tokyo for my first trip to Japan. Where should I go and what kind of place should I stay? Keep it short.',model_name:'@model',max_output_tokens:300},est:0.01,verify:true},
{id:'i03',area:'AI Optimization',path:'ai_optimization/perplexity/llm_responses/live',body:{user_prompt:'I want a quiet onsen town near Tokyo for my first trip to Japan. Where should I go and what kind of place should I stay? Keep it short.',model_name:'@model',max_output_tokens:300},est:0.01,verify:true},
{id:'i04',area:'AI Optimization',path:'ai_optimization/chat_gpt/llm_scraper/live/advanced',body:{keyword:'best onsen town near Tokyo',location_code:2840,language_code:'en'},est:0.004,verify:true},
];
// 叩く前に止めて聞くもの（1回0.10ドル超の見込み）。今回は叩かない。
export const SKIPPED=[
 ['dataforseo_labs/google/historical_rank_overview/live',0.12+0.0012,'1回$0.12超'],
 ['domain_analytics/whois/overview/live',0.1212,'1回$0.12超'],
 ['app_data/google/app_listings/search/live',0.101,'1回$0.10超'],
 ['ai_optimization/llm_mentions/top_mentioned_domains/live',0.101,'1回$0.10超・購読が要る可能性'],
 ['keywords_data/clickstream_data/dataforseo_search_volume/live',0.18,'1回$0.18'],
];
