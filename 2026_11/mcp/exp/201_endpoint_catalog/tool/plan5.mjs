// 第5弾：同じ場所で、日本語の客と英語の客に見える店は違うか（地図検索・上位100まで）
const C={sapporo:'43.0555,141.3530',asakusa:'35.7119,139.7967',kanazawa:'36.5710,136.6560',kyoto:'35.0037,135.7750',fukuoka:'33.5902,130.4070'};
const K={stay:['旅館','ryokan'],eat:['ラーメン','ramen'],exp:['着物レンタル','kimono rental']};
export const PLAN2=[];
for(const [c,ll] of Object.entries(C)) for(const [s,[ja,en]] of Object.entries(K)) for(const [l,k] of [['ja',ja],['en',en]])
  PLAN2.push({id:`w_${c}_${s}_${l}`,seg:s,area:'地図の言語差',path:'serp/google/maps/live/advanced',body:{keyword:k,location_coordinate:ll+',14z',language_code:l,depth:100},est:0.002});
