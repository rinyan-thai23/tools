// 第4弾：台湾の「歪み」は本物か？（言い回しを広げて確認＋上位に誰がいるか）
const TWK=['日本藥妝','日本藥妝店','日本藥妝推薦','日本藥妝必買','日本溫泉','日本溫泉旅館','日本溫泉推薦','日本住宿','日本住宿推薦','日本民宿','日本旅館','日本飯店','箱根溫泉','草津溫泉','別府溫泉','日本拉麵','日本拉麵推薦','日本伴手禮','日本免稅','日本和服體驗','日本自由行','日本旅遊'];
const TW={location_code:2158,language_code:'zh-TW'};
export const PLAN2=[
 {id:'z01',seg:'all',area:'台湾SEO',path:'dataforseo_labs/google/keyword_overview/live',body:{keywords:TWK,...TW},est:0.0146,note:'台湾の言い回し22語（検索回数・難易度・単価）'},
 {id:'z02',seg:'stay',area:'台湾SEO',path:'serp/google/organic/live/advanced',body:{keyword:'日本溫泉旅館',...TW,depth:10},est:0.004,note:'台湾で「日本溫泉旅館」の上位に誰がいるか'},
 {id:'z03',seg:'buy',area:'台湾SEO',path:'serp/google/organic/live/advanced',body:{keyword:'日本藥妝',...TW,depth:10},est:0.004},
 {id:'z04',seg:'stay',area:'台湾SEO',path:'dataforseo_labs/google/keyword_suggestions/live',body:{keyword:'日本溫泉',...TW,limit:20},est:0.0144,note:'「日本溫泉」から広がる語'},
];
