/* 盈亏图解引擎:SVG 交互式到期损益图 */
window.STRATEGIES = [
 {id:"buyCall",name:"买入认购期权",level:2,build:"成本=权利金",maxProfit:"无上限",maxLoss:"权利金",be:"行权价+权利金",
  note:"看涨时买入:涨得越多赚得越多;到期价≤行权价则损失全部权利金。",
  params:{S:45,K1:44,p1:0.28},labels:{S:"当前股价",K1:"行权价 K",p1:"权利金"},legs:[{type:"call",dir:1,K:"K1",p:"p1",name:"买入认购"}]},
 {id:"sellCall",name:"卖出认购期权",level:3,build:"成本≈交易费用+保证金利息",maxProfit:"权利金",maxLoss:"无下限(风险可能无限)",be:"行权价+权利金",
  note:"预计不涨时卖出收权利金;到期价>行权价+权利金开始亏损。",
  params:{S:10,K1:11,p1:0.2},labels:{S:"当前股价",K1:"行权价 K",p1:"权利金"},legs:[{type:"call",dir:-1,K:"K1",p:"p1",name:"卖出认购"}]},
 {id:"buyPut",name:"买入认沽期权",level:2,build:"成本=权利金",maxProfit:"行权价-权利金",maxLoss:"权利金",be:"行权价-权利金",
  note:"看跌或为持股买保险;跌得越深赚得越多,但最多赚(行权价-权利金)。",
  params:{S:42,K1:40,p1:1.5},labels:{S:"当前股价",K1:"行权价 K",p1:"权利金"},legs:[{type:"put",dir:1,K:"K1",p:"p1",name:"买入认沽"}]},
 {id:"sellPut",name:"卖出认沽期权",level:3,build:"成本≈交易费用+保证金利息",maxProfit:"权利金",maxLoss:"行权价-权利金(股价跌至0)",be:"行权价-权利金",
  note:"预计不大跌时卖出收权利金,或为股票锁定较低买入价。",
  params:{S:10,K1:9.5,p1:0.1},labels:{S:"当前股价",K1:"行权价 K",p1:"权利金"},legs:[{type:"put",dir:-1,K:"K1",p:"p1",name:"卖出认沽"}]},
 {id:"coveredCall",name:"备兑开仓(持股卖认购)",level:1,build:"构建成本=股票成本-权利金",maxProfit:"行权价-股票成本+权利金(有限)",maxLoss:"股票成本-权利金(股价跌至0)",be:"股票买入成本-权利金",
  note:"持有标的证券+卖出认购期权,用标的100%担保,不需额外现金保证金。",
  params:{S:46,K1:48,p1:1,cost:46.12},labels:{S:"当前股价",K1:"行权价 K",p1:"权利金",cost:"股票买入成本"},legs:[{type:"stock",dir:1,K:"cost",name:"持有股票"},{type:"call",dir:-1,K:"K1",p:"p1",name:"卖出认购"}]},
 {id:"protectivePut",name:"保险策略(持股买认沽)",level:1,build:"构建成本=股票成本+权利金",maxProfit:"无上限",maxLoss:"股票成本-行权价+权利金",be:"股票买入成本+权利金",
  note:"持有股票+买入认沽期权,为持股提供下跌保险,亏损有底。",
  params:{S:46,K1:46,p1:2,cost:46.12},labels:{S:"当前股价",K1:"认沽行权价 K",p1:"权利金",cost:"股票买入成本"},legs:[{type:"stock",dir:1,K:"cost",name:"持有股票"},{type:"put",dir:1,K:"K1",p:"p1",name:"买入认沽"}]},
 {id:"synthLong",name:"合成股票多头",level:3,build:"构建成本=认购权利金-认沽权利金",maxProfit:"无上限",maxLoss:"行权价+构建成本",be:"行权价+构建成本",
  note:"买认购+卖同价认沽,复制买入股票的损益,成本更低。",
  params:{S:50,K1:50,p1:1.78,p2:1.82},labels:{S:"当前股价",K1:"行权价 K",p1:"认购权利金",p2:"认沽权利金"},legs:[{type:"call",dir:1,K:"K1",p:"p1",name:"买入认购"},{type:"put",dir:-1,K:"K1",p:"p2",name:"卖出认沽"}]},
 {id:"synthShort",name:"合成股票空头",level:3,build:"构建成本=认沽权利金-认购权利金",maxProfit:"行权价-构建成本(有限)",maxLoss:"无下限(股价上涨无限亏)",be:"行权价-构建成本",
  note:"买认沽+卖同价认购,复制融券卖出股票的损益。",
  params:{S:50,K1:50,p1:1.82,p2:1.78},labels:{S:"当前股价",K1:"行权价 K",p1:"认沽权利金",p2:"认购权利金"},legs:[{type:"put",dir:1,K:"K1",p:"p1",name:"买入认沽"},{type:"call",dir:-1,K:"K1",p:"p2",name:"卖出认购"}]},
 {id:"bullCall",name:"牛市认购价差",level:3,build:"构建成本=低K认购权利金-高K认购权利金",maxProfit:"K₂-K₁-构建成本(有限)",maxLoss:"构建成本",be:"较低行权价+构建成本",
  note:"适度看涨:买低行权价认购+卖高行权价认购,以有限收益换取更低成本。",
  params:{S:39,K1:40,K2:44,p1:1.07,p2:0.19},labels:{S:"当前股价",K1:"低行权价 K₁",K2:"高行权价 K₂",p1:"K₁权利金",p2:"K₂权利金"},legs:[{type:"call",dir:1,K:"K1",p:"p1",name:"买入低K认购"},{type:"call",dir:-1,K:"K2",p:"p2",name:"卖出高K认购"}]},
 {id:"bullPut",name:"牛市认沽价差",level:3,build:"构建收益=高K认沽权利金-低K认沽权利金",maxProfit:"构建收益(有限)",maxLoss:"K₂-K₁-构建收益",be:"较高行权价-构建收益",
  note:"适度看涨:买低行权价认沽+卖高行权价认沽(两K均低于现价),先收权利金。",
  params:{S:41,K1:36,K2:40,p1:0.13,p2:1.01},labels:{S:"当前股价",K1:"低行权价 K₁",K2:"高行权价 K₂",p1:"K₁权利金",p2:"K₂权利金"},legs:[{type:"put",dir:1,K:"K1",p:"p1",name:"买入低K认沽"},{type:"put",dir:-1,K:"K2",p:"p2",name:"卖出高K认沽"}]},
 {id:"bearCall",name:"熊市认购价差",level:3,build:"构建收益=低K认购权利金-高K认购权利金",maxProfit:"构建收益(有限)",maxLoss:"K₂-K₁-构建收益",be:"较高行权价-构建收益",
  note:"适度看跌:买高行权价认购+卖低行权价认购(两K均高于现价),先收权利金。",
  params:{S:17.5,K1:20,K2:18,p1:0.04,p2:0.38},labels:{S:"当前股价",K1:"高行权价 K₁",K2:"低行权价 K₂",p1:"K₁(高)权利金",p2:"K₂(低)权利金"},legs:[{type:"call",dir:1,K:"K1",p:"p1",name:"买入高K认购"},{type:"call",dir:-1,K:"K2",p:"p2",name:"卖出低K认购"}]},
 {id:"bearPut",name:"熊市认沽价差",level:3,build:"构建成本=高K认沽权利金-低K认沽权利金",maxProfit:"K₂-K₁-构建成本(有限)",maxLoss:"构建成本",be:"较高行权价-构建成本",
  note:"适度看跌:买高行权价认沽+卖低行权价认沽。",
  params:{S:40.5,K1:40,K2:36,p1:1.21,p2:0.16},labels:{S:"当前股价",K1:"高行权价 K₁",K2:"低行权价 K₂",p1:"K₁权利金",p2:"K₂权利金"},legs:[{type:"put",dir:1,K:"K1",p:"p1",name:"买入高K认沽"},{type:"put",dir:-1,K:"K2",p:"p2",name:"卖出低K认沽"}]},
 {id:"straddle",name:"跨式策略(买入)",level:3,build:"构建成本=认购权利金+认沽权利金",maxProfit:"无上限",maxLoss:"构建成本",be:"向上:行权价+成本;向下:行权价-成本",
  note:"买同行权价认购+认沽:大涨大跌都赚,横盘损失权利金。",
  params:{S:69,K1:70,p1:4.2,p2:3.8},labels:{S:"当前股价",K1:"行权价 K",p1:"认购权利金",p2:"认沽权利金"},legs:[{type:"call",dir:1,K:"K1",p:"p1",name:"买入认购"},{type:"put",dir:1,K:"K1",p:"p2",name:"买入认沽"}]},
 {id:"strangle",name:"勒式策略(买入宽跨式)",level:3,build:"构建成本=认购权利金+认沽权利金",maxProfit:"无上限",maxLoss:"构建成本",be:"向上:认购行权价+成本;向下:认沽行权价-成本",
  note:"买虚值认购+虚值认沽:比跨式成本低,但两个平衡点距离更大。",
  params:{S:80,K1:82,K2:78,p1:1.5,p2:1.4},labels:{S:"当前股价",K1:"认购行权价",K2:"认沽行权价",p1:"认购权利金",p2:"认沽权利金"},legs:[{type:"call",dir:1,K:"K1",p:"p1",name:"买入虚值认购"},{type:"put",dir:1,K:"K2",p:"p2",name:"买入虚值认沽"}]},
 {id:"collar",name:"领口策略",level:3,build:"构建成本=购股价+认沽权利金-认购权利金",maxProfit:"认购行权价-购股价-认沽权利金+认购权利金(有限)",maxLoss:"购股价-认沽行权价+认沽权利金-认购权利金",be:"购股价+认沽权利金-认购权利金",
  note:"持股+买认沽(保险)+卖虚值认购(降保费):风险与保险成本都较低。",
  params:{S:61,K1:56,K2:66,p1:1.0,p2:1.3,cost:40},labels:{S:"当前股价",K1:"认沽行权价",K2:"认购行权价",p1:"认沽权利金",p2:"认购权利金",cost:"股票买入成本"},legs:[{type:"stock",dir:1,K:"cost",name:"持有股票"},{type:"put",dir:1,K:"K1",p:"p1",name:"买入认沽"},{type:"call",dir:-1,K:"K2",p:"p2",name:"卖出认购"}]},
 {id:"butterflyCall",name:"蝶式认购策略",level:3,build:"构建成本=K₁权利金+K₃权利金-2×K₂权利金",maxProfit:"K₂-K₁-构建成本(有限)",maxLoss:"构建成本",be:"向上:2K₂-K₁-成本;向下:K₁+成本",
  note:"买K₁、K₃认购+卖2份K₂认购:横盘获利,大涨大跌都亏损有限。",
  params:{S:61,K1:55,K2:60,K3:65,p1:10,p2:7,p3:5},labels:{S:"当前股价",K1:"K₁",K2:"K₂(中间)",K3:"K₃",p1:"K₁权利金",p2:"K₂权利金",p3:"K₃权利金"},legs:[{type:"call",dir:1,K:"K1",p:"p1",name:"买入K₁认购"},{type:"call",dir:1,K:"K3",p:"p3",name:"买入K₃认购"},{type:"call",dir:-1,K:"K2",p:"p2",name:"卖出2份K₂认购"}],legMult:[1,1,2]},
 {id:"butterflyPut",name:"蝶式认沽策略",level:3,build:"构建成本=K₁权利金+K₃权利金-2×K₂权利金",maxProfit:"K₃-K₂-构建成本(有限)",maxLoss:"构建成本",be:"向上:K₃-成本;向下:2K₂-K₃+成本",
  note:"买K₁、K₃认沽+卖2份K₂认沽:横盘获利,大涨大跌都亏损有限。",
  params:{S:61,K1:55,K2:60,K3:65,p1:2,p2:3.6,p3:6.3},labels:{S:"当前股价",K1:"K₁",K2:"K₂(中间)",K3:"K₃",p1:"K₁权利金",p2:"K₂权利金",p3:"K₃权利金"},legs:[{type:"put",dir:1,K:"K1",p:"p1",name:"买入K₁认沽"},{type:"put",dir:1,K:"K3",p:"p3",name:"买入K₃认沽"},{type:"put",dir:-1,K:"K2",p:"p2",name:"卖出2份K₂认沽"}],legMult:[1,1,2]}
];

window.drawPayoff = function(svg, st, params){
  var W=680,H=400,L=64,R=64,T=28,B=56;
  var iw=W-L-R, ih=H-T-B;
  var legs=st.legs, mult=st.legMult||legs.map(function(){return 1;});
  function legPayoff(leg,dir,s){
    var K=+params[leg.K]||0, p=(leg.p!==undefined)?(+params[leg.p]||0):0;
    if(leg.type==="stock") return s-K;
    if(leg.type==="call") return Math.max(s-K,0)-p;
    return Math.max(K-s,0)-p;
  }
  function totalPayoff(s){var t=0;legs.forEach(function(l,i){t+=dirSign(l)*mult[i]*legPayoff(l,dirSign(l),s);});return t;}
  function dirSign(l){return l.dir;}
  // x 轴范围:覆盖所有 K 与现价
  var ks=[+params.S];
  legs.forEach(function(l){if(l.K!==undefined&&params[l.K]!==undefined)ks.push(+params[l.K]);});
  var kmin=Math.min.apply(null,ks), kmax=Math.max.apply(null,ks);
  var span=Math.max((kmax-kmin)*0.55,(kmax+kmin)*0.16, 2);
  var x0=Math.max(0.01,kmin-span*0.8), x1=kmax+span*0.8;
  var N=240, xs=[], ys=[];
  for(var i=0;i<=N;i++){var x=x0+(x1-x0)*i/N; xs.push(x); ys.push(totalPayoff(x));}
  var ymin=Math.min.apply(null,ys), ymax=Math.max.apply(null,ys);
  var ypad=(ymax-ymin)*0.12+0.5; ymin-=ypad; ymax+=ypad;
  if(ymin<0&&ymax>0){/* keep zero inside */}
  function X(x){return L+(x-x0)/(x1-x0)*iw;}
  function Y(y){return T+(1-(y-ymin)/(ymax-ymin))*ih;}
  function fmt(v){return (Math.abs(v)>=100?Math.round(v*10)/10:Math.round(v*1000)/1000);}
  var s=[];
  s.push('<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto;display:block">');
  s.push('<rect x="'+L+'" y="'+T+'" width="'+iw+'" height="'+ih+'" fill="#fbfcfe" stroke="#dfe5ee"/>');
  // 网格
  for(var g=1;g<4;g++){var gy=T+ih*g/4;s.push('<line x1="'+L+'" y1="'+gy+'" x2="'+(W-R)+'" y2="'+gy+'" stroke="#eef1f6"/>');}
  // 零线
  if(ymin<0&&ymax>0){var zy=Y(0);s.push('<line x1="'+L+'" y1="'+zy+'" x2="'+(W-R)+'" y2="'+zy+'" stroke="#98a2b3" stroke-width="1.2"/>');s.push('<text x="'+(L-6)+'" y="'+(zy+4)+'" text-anchor="end" font-size="11" fill="#5a6472">0</text>');}
  // 分段线(各腿)
  var colors=["#e74c3c","#3498db","#f39c12","#9b59b6"];
  legs.forEach(function(l,i){
    var pts=[];
    for(var j=0;j<=N;j++){var x=xs[j];var v=dirSign(l)*mult[i]*legPayoff(l,dirSign(l),x);pts.push(X(x).toFixed(1)+","+(Y(Math.max(ymin,Math.min(ymax,v)))).toFixed(1));}
    s.push('<polyline points="'+pts.join(' ')+'" fill="none" stroke="'+colors[i%4]+'" stroke-width="1.6" stroke-dasharray="5 4" opacity="0.75"/>');
  });
  // 总损益(绿色)
  var pts=[];
  for(var j2=0;j2<=N;j2++){pts.push(X(xs[j2]).toFixed(1)+","+Y(ys[j2]).toFixed(1));}
  s.push('<polyline points="'+pts.join(' ')+'" fill="none" stroke="#1a7f37" stroke-width="3"/>');
  // 行权价竖线
  legs.forEach(function(l){
    if(l.K!==undefined&&params[l.K]!==undefined){
      var kx=X(+params[l.K]);
      s.push('<line x1="'+kx+'" y1="'+T+'" x2="'+kx+'" y2="'+(T+ih)+'" stroke="#c8102e" stroke-width="1" stroke-dasharray="2 3" opacity="0.6"/>');
      s.push('<text x="'+kx+'" y="'+(T+12)+'" text-anchor="middle" font-size="11" fill="#c8102e">'+fmt(+params[l.K])+'</text>');
    }
  });
  // 盈亏平衡点(数值求解零点)
  var bes=[];
  for(var m=1;m<=N;m++){ if(Math.abs(ys[m-1])<1e-9) bes.push(xs[m-1]); else if(ys[m-1]*ys[m]<0){ var t0=ys[m-1]/(ys[m-1]-ys[m]); bes.push(xs[m-1]+t0*(xs[m]-xs[m-1])); } }
  if(Math.abs(ys[N])<1e-9) bes.push(xs[N]);
  bes.forEach(function(b){
    if(ymin<0&&ymax>0){var bx=X(b),by=Y(0);
      s.push('<circle cx="'+bx+'" cy="'+by+'" r="4" fill="#fff" stroke="#c8102e" stroke-width="2"/>');
      s.push('<text x="'+bx+'" y="'+(by+16)+'" text-anchor="middle" font-size="11" fill="#c8102e" font-weight="bold">'+fmt(b)+'</text>');
    }
  });
  // 当前价标记
  var curX=X(+params.S), curY=Y(totalPayoff(+params.S));
  s.push('<line x1="'+curX+'" y1="'+T+'" x2="'+curX+'" y2="'+(T+ih)+'" stroke="#1c3d6e" stroke-width="1.5" opacity="0.8"/>');
  s.push('<circle cx="'+curX+'" cy="'+Math.max(T+2,Math.min(T+ih-2,curY))+'" r="5" fill="#1c3d6e"/>');
  s.push('<text x="'+Math.min(W-R,curX+6)+'" y="'+(Math.max(T+14,Math.min(T+ih-4,curY-8)))+'" font-size="11.5" fill="#1c3d6e" font-weight="bold">现价'+fmt(+params.S)+' | 盈亏 '+fmt(totalPayoff(+params.S))+'</text>');
  // 轴
  s.push('<text x="'+(L+iw/2)+'" y="'+(H-8)+'" text-anchor="middle" font-size="12" fill="#5a6472">标的价格 →</text>');
  s.push('<text x="14" y="'+(T+ih/2)+'" font-size="12" fill="#5a6472" transform="rotate(-90 14 '+(T+ih/2)+')" text-anchor="middle">盈亏</text>');
  s.push('<text x="'+(W-R)+'" y="'+(T-8)+'" text-anchor="end" font-size="11" fill="#5a6472">纵轴:到期日盈亏(元/股)</text>');
  s.push('</svg>');
  svg.innerHTML=s.join("");
};
