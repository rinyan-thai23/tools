// 図鑑の叩く候補（1本1回・最小条件）。費用は appendix/user_data（無料）の単価表から見積り。
// needs: 前のエンドポイントの結果から値を借りるもの（chain）。mode: live=即時 / task=task_post→待つ→task_get
const JP={location_code:2392,language_code:'ja'};
const D='sauna-ikitai.com';           // 公開されている日本のサウナ情報サイト（ドメイン系の共通の相手）
const T='東京駅周辺', LL='35.6812,139.7671,15z';
export const PLAN=[
// ---- SERP ----
{id:'s01',area:'SERP',path:'serp/google/organic/live/advanced',body:{keyword:'サウナ 東京',...JP,depth:10},est:0.002,note:'検索結果10件'},
{id:'s02',area:'SERP',path:'serp/google/maps/live/advanced',body:{keyword:'サウナ',location_coordinate:LL,language_code:'ja',depth:20},est:0.002,note:'地図検索'},
{id:'s03',area:'SERP',path:'serp/google/local_finder/live/advanced',body:{keyword:'サウナ',location_coordinate:LL,language_code:'ja',depth:20},est:0.002},
{id:'s04',area:'SERP',path:'serp/google/news/live/advanced',body:{keyword:'サウナ',...JP,depth:10},est:0.002},
{id:'s05',area:'SERP',path:'serp/google/images/live/advanced',body:{keyword:'サウナ',...JP,depth:10},est:0.002},
{id:'s06',area:'SERP',path:'serp/google/autocomplete/live/advanced',body:{keyword:'サウナ',...JP},est:0.002},
{id:'s07',area:'SERP',path:'serp/google/ai_mode/live/advanced',body:{keyword:'東京でおすすめのサウナの選び方',...JP},est:0.004,verify:true},
// ---- Keywords Data ----
{id:'k01',area:'Keywords Data',path:'keywords_data/google_ads/search_volume/live',body:{keywords:['サウナ','サウナ 東京','ととのう'],...JP},est:0.09,note:'検索回数（Google広告）'},
{id:'k02',area:'Keywords Data',path:'keywords_data/dataforseo_trends/explore/live',body:{keywords:['サウナ'],location_code:2392,type:'web',time_range:'past_12_months'},est:0.0012},
{id:'k03',area:'Keywords Data',path:'keywords_data/dataforseo_trends/demography/live',body:{keywords:['サウナ'],location_code:2392,type:'web',time_range:'past_12_months'},est:0.0024},
{id:'k04',area:'Keywords Data',path:'keywords_data/dataforseo_trends/subregion_interests/live',body:{keywords:['サウナ'],location_code:2392,type:'web',time_range:'past_12_months'},est:0.0024},
{id:'k05',area:'Keywords Data',path:'keywords_data/google_trends/explore/live',body:{keywords:['サウナ'],location_code:2392,time_range:'past_12_months'},est:0.011,verify:true},
{id:'k06',area:'Keywords Data',path:'keywords_data/clickstream_data/bulk_search_volume/live',body:{keywords:['サウナ','sauna'],location_code:2392,language_code:'ja'},est:0.0124,verify:true},
// ---- DataForSEO Labs ----
{id:'l01',area:'Labs',path:'dataforseo_labs/google/keyword_overview/live',body:{keywords:['サウナ'],...JP},est:0.0122},
{id:'l02',area:'Labs',path:'dataforseo_labs/google/keyword_suggestions/live',body:{keyword:'サウナ',...JP,limit:10},est:0.0132},
{id:'l03',area:'Labs',path:'dataforseo_labs/google/keyword_ideas/live',body:{keywords:['サウナ'],...JP,limit:10},est:0.0132},
{id:'l04',area:'Labs',path:'dataforseo_labs/google/related_keywords/live',body:{keyword:'サウナ',...JP,limit:10,depth:1},est:0.0132},
{id:'l05',area:'Labs',path:'dataforseo_labs/google/ranked_keywords/live',body:{target:D,...JP,limit:10},est:0.0132},
{id:'l06',area:'Labs',path:'dataforseo_labs/google/competitors_domain/live',body:{target:D,...JP,limit:10},est:0.0132},
{id:'l07',area:'Labs',path:'dataforseo_labs/google/domain_rank_overview/live',body:{target:D,...JP},est:0.0122},
{id:'l08',area:'Labs',path:'dataforseo_labs/google/serp_competitors/live',body:{keywords:['サウナ','サウナ 東京'],...JP,limit:10},est:0.0132},
{id:'l09',area:'Labs',path:'dataforseo_labs/google/search_intent/live',body:{keywords:['サウナ 東京','サウナ 効果'],language_code:'ja'},est:0.0124},
{id:'l10',area:'Labs',path:'dataforseo_labs/google/historical_keyword_data/live',body:{keywords:['サウナ'],...JP},est:0.0122},
{id:'l11',area:'Labs',path:'dataforseo_labs/google/domain_intersection/live',body:{target1:D,target2:'saunaichi.net',...JP,limit:10},est:0.0132},
{id:'l12',area:'Labs',path:'dataforseo_labs/google/bulk_traffic_estimation/live',body:{targets:[D,'saunaichi.net'],...JP},est:0.0124},
// ---- Backlinks（購読が要るかも。1本目が通らなければ止める） ----
{id:'b01',area:'Backlinks',path:'backlinks/summary/live',body:{target:D},est:0.024,verify:true},
{id:'b02',area:'Backlinks',path:'backlinks/referring_domains/live',body:{target:D,limit:5},est:0.0242,after:'b01'},
// ---- On-Page ----
{id:'o01',area:'On-Page',path:'on_page/instant_pages',body:{url:'https://'+D+'/'},est:0.00015},
{id:'o02',area:'On-Page',path:'on_page/content_parsing/live',body:{url:'https://'+D+'/'},est:0.00015},
{id:'o03',area:'On-Page',path:'on_page/lighthouse/live/json',body:{url:'https://'+D+'/'},est:0.005},
// ---- Domain Analytics ----
{id:'d01',area:'Domain Analytics',path:'domain_analytics/technologies/domain_technologies/live',body:{target:D},est:0.012},
{id:'d02',area:'Domain Analytics',path:'domain_analytics/technologies/domains_by_technology/live',body:{technologies:['WordPress'],limit:5},est:0.018,verify:true},
// ---- Content Analysis ----
{id:'c01',area:'Content Analysis',path:'content_analysis/search/live',body:{keyword:'サウナ',limit:5},est:0.0242},
{id:'c02',area:'Content Analysis',path:'content_analysis/sentiment_analysis/live',body:{keyword:'サウナ'},est:0.024},
{id:'c03',area:'Content Analysis',path:'content_analysis/phrase_trends/live',body:{keyword:'サウナ',date_from:'2025-12-01'},est:0.0242},
// ---- Business Data ----
{id:'e01',area:'Business Data',path:'business_data/business_listings/search/live',body:{categories:['sauna'],location_coordinate:'35.6812,139.7671,3',limit:5},est:0.0138,note:'店リスト5件'},
{id:'e02',area:'Business Data',path:'business_data/business_listings/categories_aggregation/live',body:{categories:['sauna'],location_coordinate:'35.6812,139.7671,3'},est:0.0138},
{id:'e03',area:'Business Data',path:'business_data/google/my_business_info/live',body:{keyword:'東京スカイツリー',location_code:2392,language_code:'ja'},est:0.0054},
{id:'e04',area:'Business Data',path:'business_data/google/questions_and_answers/live',body:{keyword:'東京スカイツリー',location_code:2392,language_code:'ja',depth:5},est:0.0054},
{id:'e05',area:'Business Data',path:'business_data/trustpilot/search/task_post',mode:'task',body:{keyword:'rakuten'},est:0.0015,verify:true,note:'他社系口コミ（形の確認）'},
{id:'e06',area:'Business Data',path:'business_data/tripadvisor/search/task_post',mode:'task',body:{keyword:'sauna',location_code:2392,language_code:'ja',depth:10},est:0.0015,verify:true,note:'他社系口コミ（形の確認）'},
{id:'e07',area:'Business Data',path:'business_data/google/hotel_searches/live',body:{keyword:'東京 ホテル',...JP,depth:5},est:0.004,verify:true},
// ---- Merchant ----
{id:'m01',area:'Merchant',path:'merchant/amazon/products/live/advanced',body:{keyword:'サウナハット',location_code:2392,language_code:'ja_JP',depth:10},est:0.0033,verify:true},
{id:'m02',area:'Merchant',path:'merchant/amazon/asin/live/advanced',body:{asin:'@m01.asin',location_code:2392,language_code:'ja_JP'},est:0.005,after:'m01'},
{id:'m03',area:'Merchant',path:'merchant/google/products/task_post',mode:'task',body:{keyword:'サウナハット',location_code:2392,language_code:'ja',depth:10},est:0.002,verify:true},
// ---- App Data ----
{id:'a01',area:'App Data',path:'app_data/google/app_searches/task_post',mode:'task',body:{keyword:'サウナ',location_code:2392,language_code:'ja',depth:10},est:0.0024},
{id:'a02',area:'App Data',path:'app_data/apple/app_searches/task_post',mode:'task',body:{keyword:'サウナ',location_code:2392,language_code:'ja',depth:10},est:0.0024},
{id:'a03',area:'App Data',path:'app_data/google/app_reviews/task_post',mode:'task',body:{app_id:'@a01.app_id',location_code:2392,language_code:'ja',depth:10},est:0.0015,after:'a01',note:'アプリ口コミ（形の確認）'},
// ---- AI Optimization ----
{id:'i01',area:'AI Optimization',path:'ai_optimization/ai_keyword_data/keywords_search_volume/live',body:{keywords:['サウナ'],...JP},est:0.0101,verify:true},
{id:'i02',area:'AI Optimization',path:'ai_optimization/chat_gpt/llm_responses/live',body:{user_prompt:'東京でサウナ初心者が最初に行くなら、どんな施設がよいですか？短く。',model_name:'@model',max_output_tokens:300},est:0.01,verify:true},
{id:'i03',area:'AI Optimization',path:'ai_optimization/perplexity/llm_responses/live',body:{user_prompt:'東京でサウナ初心者が最初に行くなら、どんな施設がよいですか？短く。',model_name:'@model',max_output_tokens:300},est:0.01,verify:true},
{id:'i04',area:'AI Optimization',path:'ai_optimization/chat_gpt/llm_scraper/live/advanced',body:{keyword:'東京 サウナ おすすめ',location_code:2392,language_code:'ja'},est:0.004,verify:true},
];
// 叩く前に止めて聞くもの（1回0.10ドル超の見込み）。今回は叩かない。
export const SKIPPED=[
 ['dataforseo_labs/google/historical_rank_overview/live',0.12+0.0012,'1回$0.12超'],
 ['domain_analytics/whois/overview/live',0.1212,'1回$0.12超'],
 ['app_data/google/app_listings/search/live',0.101,'1回$0.10超'],
 ['ai_optimization/llm_mentions/top_mentioned_domains/live',0.101,'1回$0.10超・購読が要る可能性'],
 ['keywords_data/clickstream_data/dataforseo_search_volume/live',0.18,'1回$0.18'],
];
