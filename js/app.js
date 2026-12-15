/* 期权学习通 —— 主逻辑(路由/学习/刷题/模考/错题本/词典/公式/大纲) */
(function(){
"use strict";
var K=window.KNOWLEDGE, QB=window.QBANK, CHKEYS=["ch1","ch2","ch3","ch4","ch5"];
var app=document.getElementById("app"), sidebar=document.getElementById("sidebar"), mask=document.getElementById("mask");

/* ---------- 存储 ---------- */
function LS(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}}
function SV(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
var learned=LS("opx_learned")||{};      // {"1-3":1,...}
var wrongBook=LS("opx_wrong")||{};      // {"c1-01":{c:2,ts:123}}
var examHist=LS("opx_exam")||[];        // [{lv,date,score,total}]
function saveLearned(){SV("opx_learned",learned)}
function saveWrong(){SV("opx_wrong",wrongBook)}
function saveExam(){SV("opx_exam",examHist)}

/* ---------- 工具 ---------- */
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function byId(id){for(var i=0;i<QB.length;i++)if(QB[i].id===id)return QB[i];return null}
function chOf(n){return K["ch"+n]}
function ansText(q){
  if(Array.isArray(q.ans))return q.ans.map(function(i){return "ABCD"[i]}).join("、");
  return "ABCD"[q.ans];
}
function isRight(q,sel){
  if(Array.isArray(q.ans)){ if(!Array.isArray(sel)||sel.length!==q.ans.length)return false;
    var a=q.ans.slice().sort(),b=sel.slice().sort();
    return a.every(function(v,i){return v===b[i]}); }
  return sel===q.ans;
}
function hasAns(v){return v!==undefined&&(Array.isArray(v)?v.length>0:true)}
var TYPE_NAME={single:"单选题",multi:"多选题",judge:"判断题"};
function qCard(q,opts){
  opts=opts||{};
  var h='<div class="q-card" data-qid="'+q.id+'">';
  h+='<div class="q-meta"><span class="badge gray">'+TYPE_NAME[q.type]+'</span><span class="badge gray">第'+q.ch+'章</span>';
  if(q.src)h+='<span class="badge red">'+q.src+'</span>';
  h+='</div><div class="q-stem">'+esc(q.stem)+'</div><div class="q-opts">';
  q.opts.forEach(function(o,i){
    h+='<div class="q-opt" data-i="'+i+'"><span class="opt-key">'+"ABCD"[i]+'</span><span>'+esc(o)+'</span></div>';
  });
  h+='</div><div class="q-explain" id="ex-'+q.id+'"></div>';
  if(opts.footer!==false)h+='<div style="margin-top:12px;display:flex;gap:10px" class="q-foot"></div>';
  h+='</div>';
  return h;
}
/* 通用交互式单题渲染:容器,反馈回调 */
function renderInteractive(container,q,onDone,footerBtns){
  var sel=Array.isArray(q.ans)?[]:null;
  var locked=false;
  container.innerHTML=qCard(q);
  var foot=container.querySelector(".q-foot");
  if(Array.isArray(q.ans)){
    var cb=document.createElement("button");cb.className="btn primary small";cb.textContent="确认答案";
    cb.title="多选题:请选择全部正确选项后再确认";
    cb.disabled=true;
    cb.onclick=function(){lock(null)};
    foot.appendChild(cb);
  }
  container.querySelectorAll(".q-opt").forEach(function(el){
    el.onclick=function(){
      if(locked)return;
      var i=+el.dataset.i;
      if(Array.isArray(q.ans)){
        var p=sel.indexOf(i);
        if(p>=0){sel.splice(p,1);el.classList.remove("sel")}
        else{sel.push(i);el.classList.add("sel")}
        if(foot.firstChild)foot.firstChild.disabled=sel.length<2; /* 多选题至少选2项方可确认 */
      }else{
        lock(i);
      }
    };
  });
  function lock(choice){
    locked=true;
    if(Array.isArray(q.ans))choice=sel;
    var right=isRight(q,choice);
    container.querySelectorAll(".q-opt").forEach(function(el){
      var i=+el.dataset.i;el.classList.add("locked");
      var inAns=Array.isArray(q.ans)?q.ans.indexOf(i)>=0:i===q.ans;
      if(inAns)el.classList.add("correct");
      else if(Array.isArray(q.ans)?sel.indexOf(i)>=0:i===choice)el.classList.add("wrong");
    });
    showExplain(container,q);
    foot.innerHTML="";
    if(!right){wrongBook[q.id]=wrongBook[q.id]?{c:wrongBook[q.id].c+1,ts:Date.now()}:{c:1,ts:Date.now()};saveWrong();}
    if(onDone)onDone(right);
  }
}
function showExplain(container,q){
  var ex=container.querySelector(".q-explain");
  ex.innerHTML='<span class="ans-tag">答案:'+ansText(q)+'</span><br>'+esc(q.exp||"");
  ex.classList.add("show");
}

/* ---------- 路由 ---------- */
var routes={};
function nav(){window.location.hash=window.location.hash||"#/home";render();}
window.addEventListener("hashchange",render);
function render(){
  var h=(location.hash||"#/home").replace(/^#\//,"").split("/");
  var page=h[0]||"home", arg=h[1];
  var fn=routes[page]||routes.home;
  if(page==="learn"&&arg)fn=routes.learn_ch;
  sidebar.querySelectorAll(".nav-link").forEach(function(a){a.classList.toggle("active",a.dataset.route===page||(page==="learn"&&a.dataset.route==="learn"));});
  closeSidebar();
  if(EX&&page!=="exam"){
    /* 暂停并暂存进行中的考试(不作答不丢,返回考试页可继续);放弃需在考试界面显式点击 */
    EX.paused=true;
  }
  stopTimer();
  fn(arg);
  renderMini();
}
function closeSidebar(){sidebar.classList.remove("open");mask.classList.remove("show")}
document.getElementById("menuBtn").onclick=function(){sidebar.classList.toggle("open");mask.classList.toggle("show")};
mask.onclick=closeSidebar;

/* ---------- 侧栏进度 ---------- */
function renderMini(){
  var total=0,got=0;
  CHKEYS.forEach(function(k){var c=K[k];c.points.forEach(function(p){total++;var id=c.no+"-"+p.n;if(learned[id])got++;})});
  var pct=total?Math.round(got/total*100):0;
  var best=0;examHist.forEach(function(e){if(e.score>best)best=e.score});
  document.getElementById("progressMini").innerHTML=
    '<div>知识点已掌握 <b>'+got+'/'+total+'</b></div>'+
    '<div class="progress-bar" style="margin:6px 0"><i style="width:'+pct+'%"></i></div>'+
    '<div>模考最高分 <b>'+best+'</b> · 错题 <b>'+Object.keys(wrongBook).length+'</b></div>';
}

/* ---------- 首页 ---------- */
routes.home=function(){
  var total=0,got=0,qn=QB.length;
  CHKEYS.forEach(function(k){K[k].points.forEach(function(p){total++;if(learned[K[k].no+"-"+p.n])got++})});
  var html='<div class="hero"><h2>上交所期权资格考试 · 一站式学习</h2>'+
  '<p>基于《上海证券交易所期权投资者资格考试辅导读本》全文 117 页制作,覆盖全部 5 章 '+total+' 个知识点、'+qn+' 道习题(含官方样题)。通俗讲解 + 互动盈亏图 + 分级模考,助你一次通过期权知识考试。</p>'+
  '<div class="hero-btns"><button class="btn" onclick="location.hash=\'#/learn\'">开始学习</button><button class="btn o" onclick="location.hash=\'#/exam\'">模拟考试</button><button class="btn o" onclick="location.hash=\'#/diagrams\'">盈亏图解</button></div></div>';
  html+='<div class="level-cards">';
  window.OUTLINE.levels.forEach(function(l){
    html+='<div class="level-card '+l.color+'"><div class="lv-tag">'+l.lv+'</div><h3>'+l.name+'</h3><p><b>权限:</b>'+l.perm+'</p><p><b>'+l.exam+'</b></p></div>';
  });
  html+='</div>';
  html+='<div class="grid c3">'+
   '<div class="stat"><div class="num">'+got+'/'+total+'</div><div class="lbl">知识点已掌握</div><div style="margin-top:8px"><button class="btn primary small" onclick="location.hash=\'#/learn\'">继续学习</button></div></div>'+
   '<div class="stat"><div class="num">'+Object.keys(wrongBook).length+'</div><div class="lbl">错题本待攻克</div><div style="margin-top:8px"><button class="btn blue small" onclick="location.hash=\'#/wrong\'">错题重做</button></div></div>'+
   '<div class="stat"><div class="num">'+(examHist.length?examHist[examHist.length-1].score+"分":"—")+'</div><div class="lbl">最近一次模考</div><div style="margin-top:8px"><button class="btn primary small" onclick="location.hash=\'#/exam\'">再考一次</button></div></div>'+
  '</div>';
  html+='<div class="card"><h3 style="color:var(--blue);margin-bottom:10px">📋 学习路径建议</h3><ol class="keys" style="margin-left:18px">'+
   '<li><b>先通读知识点</b>:按章学习,重点理解\"权利义务不对称\"和\"损益结构\";</li>'+
   '<li><b>配合盈亏图</b>:每个策略都去看一眼图形,数字会变得直观;</li>'+
   '<li><b>章节刷题</b>:学完一章立即刷该章题,错题自动进错题本;</li>'+
   '<li><b>模拟考试</b>:按你的目标级别做整套模考,60分合格线反复练;</li>'+
   '<li><b>考前突击</b>:公式速查 + 术语词典 + 错题本三件套。</li></ol>'+
   '<p style="margin-top:10px;font-size:13px;color:var(--sub)">⚠️ 本应用为学习辅助工具,内容依据官方辅导读本整理,考试规则与数值以交易所最新公告为准。</p></div>';
  app.innerHTML=html;
};

/* ---------- 知识点学习 ---------- */
routes.learn=function(){
  var html='<div class="page-head"><h1>知识点学习</h1><div class="desc">共5章,按官方读本考点编排。点击章节进入;每个考点含通俗讲解、考点要点、示例与记忆口诀。</div></div><div class="grid c2">';
  CHKEYS.forEach(function(k){
    var c=K[k],got=0;
    c.points.forEach(function(p){if(learned[c.no+"-"+p.n])got++});
    var pct=Math.round(got/c.points.length*100);
    var lv=c.level;
    html+='<div class="card chap-card" onclick="location.hash=\'#/learn/'+c.no+'\'">'+
      '<div class="chap-num" style="background:'+c.color+'">'+c.no+'</div>'+
      '<div class="chap-info" style="flex:1"><h3>'+c.icon+' '+esc(c.title)+'</h3><p>'+esc(c.intro.slice(0,56))+'…</p>'+
      '<div class="chap-meta"><span class="badge l'+lv+'">'+["","一级","二级","三级"][lv]+'考试</span><span class="badge gray">'+c.points.length+'个考点</span>'+
      '<div class="progress-bar"><i style="width:'+pct+'%"></i></div><span style="font-size:12px;color:var(--sub)">'+pct+'%</span></div></div></div>';
  });
  html+='</div>';
  app.innerHTML=html;
};
routes.learn_ch=function(no){
  var c=chOf(+no);
  if(!c){routes.learn();return}
  var html='<div class="crumb"><a onclick="location.hash=\'#/learn\'">知识点学习</a> / 第'+c.no+'章</div>'+
  '<div class="page-head"><h1>'+c.icon+' 第'+c.no+'章 '+esc(c.title)+'</h1><div class="desc">'+esc(c.intro)+'</div></div>';
  html+='<div style="display:flex;gap:10px;margin-bottom:14px;flex-wrap:wrap">'+
   '<button class="btn primary small" onclick="markAll('+c.no+')">全部标记已掌握</button>'+
   '<button class="btn blue small" onclick="location.hash=\'#/practice/'+c.no+'\'">本章刷题</button>'+
   '<span class="badge gray" style="align-self:center">点击考点卡片展开 / 收起</span></div>';
  c.points.forEach(function(p){
    var id=c.no+"-"+p.n;
    html+='<div class="kp-item" id="kp-'+id+'"><div class="kp-head" onclick="toggleKp(\''+id+'\')">'+
    '<span class="kp-no">'+p.n+'</span><span class="kp-title">'+esc(p.t)+'</span>'+
    '<span class="badge l'+c.level+'" style="font-size:10.5px">'+["","一级","二级","三级"][c.level]+'</span>'+
    '<span class="learn-mark" id="lm-'+id+'">'+(learned[id]?'<span class="badge l2">已掌握</span>':'')+'</span>'+
    '<span class="arrow">▶</span></div><div class="kp-body">';
    html+='<div class="kp-section"><h4>💡 通俗讲解</h4><div class="plain">'+esc(p.plain)+'</div></div>';
    if(p.keys&&p.keys.length){html+='<div class="kp-section"><h4>📌 考点要点</h4><ul class="keys">';
      p.keys.forEach(function(x){html+='<li>'+esc(x)+'</li>'});html+='</ul></div>';}
    if(p.ex)html+='<div class="kp-section"><h4>🧾 示例</h4><div class="example"><span class="ex-tag">例</span>'+esc(p.ex)+'</div></div>';
    if(p.mem)html+='<div class="kp-section"><h4>🧠 记忆口诀</h4><div class="mem"><span class="mem-tag">口诀</span>'+esc(p.mem)+'</div></div>';
    if(p.tip)html+='<div class="kp-section"><h4>⚡ 易考提示</h4><div class="tip"><span class="tip-tag">考点</span>'+esc(p.tip)+'</div></div>';
    html+='<div style="margin-top:14px"><button class="btn small '+(learned[id]?"gray":"primary")+'" onclick="markLearned(\''+id+'\',this)">'+(learned[id]?"✓ 已掌握(取消)":"标记为已掌握")+'</button>'+
    '<button class="btn small ghost" style="margin-left:8px" onclick="location.hash=\'#/practice/'+c.no+'\'">本章刷题</button></div>';
    html+='</div></div>';
  });
  app.innerHTML=html;
};
window.toggleKp=function(id){document.getElementById("kp-"+id).classList.toggle("open")};
window.markLearned=function(id,btn){
  if(learned[id]){delete learned[id];btn.textContent="标记为已掌握";btn.className="btn small primary";
    var lm=document.getElementById("lm-"+id);if(lm)lm.innerHTML="";}
  else{learned[id]=1;btn.textContent="✓ 已掌握(取消)";btn.className="btn small gray";
    var lm=document.getElementById("lm-"+id);if(lm)lm.innerHTML='<span class="badge l2">已掌握</span>';}
  saveLearned();renderMini();
};
window.markAll=function(no){
  var c=chOf(no);c.points.forEach(function(p){learned[c.no+"-"+p.n]=1});saveLearned();routes.learn_ch(no);
};

/* ---------- 盈亏图解 ---------- */
var curStrat=null,curParams=null;
routes.diagrams=function(arg){
  curStrat=window.STRATEGIES[0];if(arg){var s=window.STRATEGIES.find(function(x){return x.id===arg});if(s)curStrat=s;}
  curParams=Object.assign({},curStrat.params);
  var html='<div class="page-head"><h1>盈亏图解</h1><div class="desc">拖动滑块改变行权价、权利金与当前股价,直观理解每个策略的到期损益结构。绿色实线=组合到期盈亏,虚线=各腿损益。</div></div><div class="strat-tabs">';
  window.STRATEGIES.forEach(function(s){
    html+='<button class="strat-tab'+(s.id===curStrat.id?" on":"")+'" onclick="location.hash=\'#/diagrams/'+s.id+'\'">'+esc(s.name)+'</button>';
  });
  html+='</div><div class="card"><div class="chart-wrap"><div class="chart-svg" id="payoffSvg"></div><div class="ctrl" id="ctrlBox"></div></div>'+
  '<div class="strat-note" id="stratNote"></div>'+
  '<div class="legend"><span><i style="background:#1a7f37"></i>组合到期盈亏</span><span><i style="background:#e74c3c"></i>腿1(虚线)</span><span><i style="background:#3498db"></i>腿2(虚线)</span><span><i style="background:#f39c12"></i>腿3(虚线)</span></div></div>';
  app.innerHTML=html;
  drawStrategy();
};
window.setParam=function(k,v){curParams[k]=+v;window.drawPayoff(document.getElementById("payoffSvg"),curStrat,curParams);updateNote();};
function drawStrategy(){
  var st=curStrat;
  window.drawPayoff(document.getElementById("payoffSvg"),st,curParams);
  var ctrl='<h4 style="margin-bottom:2px">参数调节</h4>';
  Object.keys(st.params).forEach(function(k){
    var v=curParams[k];
    var min=Math.max(0.01,Math.round((v*0.3)*100)/100),max=Math.round((v*2.2)*100)/100;
    var step=max<=3?0.01:(max<=20?0.05:0.5);
    ctrl+='<label><span>'+esc(st.labels[k]||k)+'</span><b id="pv-'+k+'">'+v+'</b></label>'+
    '<input type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'" oninput="setParam(\''+k+'\',this.value)">';
  });
  document.getElementById("ctrlBox").innerHTML=ctrl;
  updateNote();
}
function updateNote(){
  var st=curStrat;
  document.getElementById("stratNote").innerHTML='<b>'+esc(st.name)+'</b> — '+esc(st.note)+
  '<br><b>构建:</b>'+esc(st.build)+'　<b>最大收益:</b>'+esc(st.maxProfit)+'　<b>最大损失:</b>'+esc(st.maxLoss)+'　<b>盈亏平衡点:</b>'+esc(st.be);
}

/* ---------- 章节刷题 ---------- */
var PR=null;
routes.practice=function(arg){
  if(arg){startPractice(+arg,{mode:"chapter"});return}
  if(PR){renderPracticeQ();return} /* 错题重做等场景:恢复进行中的练习 */
  var html='<div class="page-head"><h1>章节刷题</h1><div class="desc">逐题作答、即时判分并显示解析;答错自动加入错题本。</div></div><div class="grid c2">';
  CHKEYS.forEach(function(k){
    var c=K[k],qs=QB.filter(function(q){return q.ch===c.no});
    var wc=qs.filter(function(q){return wrongBook[q.id]}).length;
    html+='<div class="card chap-card" onclick="location.hash=\'#/practice/'+c.no+'\'">'+
      '<div class="chap-num" style="background:'+c.color+'">'+c.no+'</div>'+
      '<div class="chap-info"><h3>'+esc(c.title)+'</h3><p>'+qs.length+' 道题'+(wc?' · <span style="color:var(--bad)">'+wc+' 道曾答错</span>':'')+'</p>'+
      '<div class="chap-meta"><span class="badge l'+c.level+'">'+["","一级","二级","三级"][c.level]+'</span><span class="badge gray">含官方样题</span></div></div></div>';
  });
  html+='</div>';
  app.innerHTML=html;
};
function startPractice(no,opts){
  var qs;
  if(opts.mode==="wrong")qs=opts.list.slice();
  else qs=QB.filter(function(q){return q.ch===no});
  if(!qs.length){PR=null;routes.practice();return} /* 空题组(如非法章号)回到章节列表 */
  qs=shuffle(qs);
  PR={qs:qs,idx:0,right:0,wrong:0,no:no,mode:opts.mode};
  renderPracticeQ();
}
window.startPractice=function(no,opts){startPractice(no,opts||{mode:"chapter"})};
function renderPracticeQ(){
  var q=PR.qs[PR.idx];
  if(!q){finishPractice();return}
  var html='<div class="crumb"><a onclick="exitPractice()">刷题</a> / 第'+(PR.mode==="chapter"?PR.no:"错题")+'组</div>'+
  '<div class="quiz-bar"><span>第 '+(PR.idx+1)+' / '+PR.qs.length+' 题</span>'+
  '<span>✅ '+PR.right+' ❌ '+PR.wrong+'</span>'+
  '<div class="progress-bar" style="max-width:300px"><i style="width:'+(PR.idx/PR.qs.length*100)+'%"></i></div>'+
  '<button class="btn gray small" onclick="exitPractice()" style="margin-left:auto">退出练习</button></div>';
  html+='<div id="qzone"></div>';
  app.innerHTML=html;
  var zone=document.getElementById("qzone");
  renderInteractive(zone,q,function(right){
    if(right)PR.right++;else PR.wrong++;
    var foot=zone.querySelector(".q-foot");
    var bt=document.createElement("button");bt.className="btn primary small";bt.textContent=PR.idx+1<PR.qs.length?"下一题 →":"查看小结";
    bt.onclick=function(){PR.idx++;renderPracticeQ()};foot.appendChild(bt);
  });
}
window.exitPractice=function(){PR=null;location.hash="#/practice"};
function finishPractice(){
  var pct=Math.round(PR.right/PR.qs.length*100),no=PR.no,mode=PR.mode;
  var again=mode==="wrong"?"redoWrong()":"startPractice("+no+",{mode:'chapter'})";
  app.innerHTML='<div class="card result-hero"><div class="score '+(pct>=60?"pass":"fail")+'">'+pct+'分</div>'+
  '<div class="verdict '+(pct>=60?"pass":"fail")+'">'+(pct>=60?"不错!继续保持":"别灰心,错题已进入错题本")+'</div>'+
  '<p style="margin-top:8px;color:var(--sub)">共 '+PR.qs.length+' 题 · 答对 '+PR.right+' · 答错 '+PR.wrong+'</p>'+
  '<div style="margin-top:16px;display:flex;gap:10px;justify-content:center">'+
  '<button class="btn primary" onclick="'+again+'">再来一轮</button>'+
  '<button class="btn blue" onclick="location.hash=\'#/wrong\'">去错题本</button>'+
  '<button class="btn gray" onclick="exitPractice()">返回</button></div></div>';
  PR=null;
}

/* ---------- 模拟考试 ---------- */
var EX=null,TIMER=null;
routes.exam=function(){
  if(EX){renderExamQ();return}
  var html='<div class="page-head"><h1>模拟考试</h1><div class="desc">模拟真实考试流程:统一作答、交卷后统一评分与解析。成绩计入历史记录。</div></div>';
  if(examHist.length){
    html+='<div class="card"><h3 style="color:var(--blue)">📊 考试历史</h3><table class="simple"><tr><th>时间</th><th>级别</th><th>得分</th><th>题数</th><th>结果</th></tr>';
    examHist.slice(-8).reverse().forEach(function(e){
      html+='<tr><td>'+new Date(e.ts).toLocaleString("zh-CN",{hour12:false})+'</td><td>'+["","一级","二级","三级"][e.lv]+'</td><td><b>'+e.score+'</b></td><td>'+e.total+'</td><td>'+(e.score>=60?'<span class="pass">合格</span>':'<span class="fail">不合格</span>')+'</td></tr>';
    });
    html+='</table></div>';
  }
  html+='<div class="card"><h3 style="color:var(--blue);margin-bottom:12px">考试设置</h3>'+
  '<div class="level-cards" style="margin-bottom:10px">';
  window.OUTLINE.levels.forEach(function(l){
    html+='<div class="level-card '+l.color+'" style="cursor:pointer" onclick="startExam('+l.lv+')"><div class="lv-tag">'+l.lv+'</div><h3>'+l.name+'模拟卷</h3><p>'+l.exam+'</p></div>';
  });
  html+='</div><p style="font-size:13px;color:var(--sub)">默认 30 题 / 30 分钟,满分 100 分,60 分合格(模拟设置,实际考试以交易所公告为准)。题目从对应级别范围题库随机抽取。</p></div>';
  app.innerHTML=html;
};
window.startExam=function(lv){
  var pool=[];
  var maxCh=lv===1?[1,2]:lv===2?[1,2,3]:[1,2,3,4,5];
  QB.forEach(function(q){if(maxCh.indexOf(q.ch)>=0)pool.push(q)});
  var qs=shuffle(pool).slice(0,Math.min(30,pool.length));
  EX={lv:lv,qs:qs,idx:0,answers:{},remain:30*60,total:qs.length};
  renderExamQ();
  startTimer();
};
function startTimer(){
  stopTimer();
  TIMER=setInterval(function(){
    EX.remain--;
    var t=document.getElementById("examTimer");
    if(t){t.textContent=fmtTime(EX.remain);t.className="timer"+(EX.remain<120?" warn":"");}
    if(EX.remain<=0){submitExam(true)}
  },1000);
}
function stopTimer(){if(TIMER){clearInterval(TIMER);TIMER=null}}
function fmtTime(s){var m=Math.floor(s/60),ss=s%60;return (m<10?"0":"")+m+":"+(ss<10?"0":"")+ss}
function renderExamQ(){
  if(EX.paused||!TIMER){EX.paused=false;startTimer();} /* 从暂存恢复或页面重绘:确保倒计时运行 */
  var q=EX.qs[EX.idx];
  var html='<div class="quiz-bar"><span>'+["","一级","二级","三级"][EX.lv]+'模拟卷</span>'+
  '<span class="timer" id="examTimer">'+fmtTime(EX.remain)+'</span>'+
  '<span>第 '+(EX.idx+1)+'/'+EX.total+' 题</span><div class="nav-dots">';
  EX.qs.forEach(function(qq,i){
    html+='<button class="dot'+(hasAns(EX.answers[qq.id])?" answered":"")+(i===EX.idx?" current":"")+'" onclick="jumpExam('+i+')">'+(i+1)+'</button>';
  });
  html+='</div><button class="btn gray small" onclick="abandonExam()">放弃</button>'+
  '<button class="btn primary small" style="margin-left:auto" onclick="submitExam()">交卷</button></div>';
  html+='<div class="card" id="qzone2"></div><div style="display:flex;gap:10px;justify-content:space-between">'+
  '<button class="btn gray" onclick="jumpExam('+(EX.idx-1)+')" '+(EX.idx===0?"disabled":"")+'>← 上一题</button>'+
  '<button class="btn blue" onclick="jumpExam('+(EX.idx+1)+')" '+(EX.idx===EX.total-1?"disabled":"")+'>下一题 →</button></div>';
  app.innerHTML=html;
  var zone=document.getElementById("qzone2");
  zone.innerHTML=qCard(q,{footer:false});
  var sel=EX.answers[q.id];
  zone.querySelectorAll(".q-opt").forEach(function(el){
    var i=+el.dataset.i;
    if(Array.isArray(q.ans)?(Array.isArray(sel)&&sel.indexOf(i)>=0):sel===i)el.classList.add("sel");
    el.onclick=function(){
      if(Array.isArray(q.ans)){
        EX.answers[q.id]=EX.answers[q.id]||[];
        var arr=EX.answers[q.id],p=arr.indexOf(i);
        if(p>=0){arr.splice(p,1);el.classList.remove("sel")}else{arr.push(i);el.classList.add("sel")}
      }else{EX.answers[q.id]=i;
        zone.querySelectorAll(".q-opt").forEach(function(e2){e2.classList.remove("sel")});el.classList.add("sel");
      }
      renderExamQ();
    };
  });
}
window.jumpExam=function(i){if(!EX)return;if(i<0)i=0;if(i>=EX.total)i=EX.total-1;EX.idx=i;renderExamQ()};
window.abandonExam=function(){EX=null;stopTimer();render();};
window.submitExam=function(auto){
  if(!EX)return;
  if(!auto){
    var un=EX.total-EX.qs.filter(function(q){return hasAns(EX.answers[q.id])}).length;
    if(un>0&&!confirm("还有 "+un+" 题未作答,确定交卷吗?"))return;
  }
  stopTimer();
  var right=0;
  EX.qs.forEach(function(q){if(isRight(q,EX.answers[q.id]!==undefined?EX.answers[q.id]:null))right++});
  var score=Math.round(right/EX.total*100);
  examHist.push({ts:Date.now(),lv:EX.lv,score:score,total:EX.total});
  saveExam();
  EX.qs.forEach(function(q){if(!isRight(q,EX.answers[q.id])){wrongBook[q.id]=wrongBook[q.id]?{c:wrongBook[q.id].c+1,ts:Date.now()}:{c:1,ts:Date.now()}}});
  saveWrong();
  var passed=score>=60;
  var html='<div class="card result-hero"><div style="font-size:15px;color:var(--sub)">'+["","一级","二级","三级"][EX.lv]+'模拟卷'+(auto?"(时间到自动交卷)":"")+'</div>'+
  '<div class="score '+(passed?"pass":"fail")+'">'+score+'分</div>'+
  '<div class="verdict '+(passed?"pass":"fail")+'">'+(passed?"🎉 合格!":"未达60分合格线")+'</div>'+
  '<p style="color:var(--sub);margin-top:6px">答对 '+right+' / '+EX.total+' 题 · 用时 '+fmtTime(30*60-EX.remain)+'</p>'+
  '<div style="margin-top:16px;display:flex;gap:10px;justify-content:center">'+
  '<button class="btn primary" onclick="location.hash=\'#/examresult\'">查看逐题解析</button>'+
  '<button class="btn blue" onclick="location.hash=\'#/exam\'">再考一次</button>'+
  '<button class="btn gray" onclick="location.hash=\'#/wrong\'">错题本</button></div></div>';
  LASTR={qs:EX.qs,answers:EX.answers};
  EX=null;
  app.innerHTML=html;
};
var LASTR=null;
routes.examresult=function(){
  var r=LASTR;
  if(!r){routes.exam();return}
  var html='<div class="crumb"><a onclick="location.hash=\'#/exam\'">模拟考试</a> / 逐题解析</div><div class="page-head"><h1>逐题解析</h1><div class="desc">绿色=正确答案,红色=你的错误选择。</div></div>';
  r.qs.forEach(function(q,i){
    var sel=r.answers[q.id];
    var right=isRight(q,sel!==undefined?sel:null);
    html+='<div class="q-card"><div class="q-meta"><span class="badge '+(right?"l2":"red")+'">第'+(i+1)+'题 · '+(right?"答对":"答错")+'</span><span class="badge gray">'+TYPE_NAME[q.type]+'</span></div>';
    html+='<div class="q-stem">'+esc(q.stem)+'</div><div class="q-opts">';
    q.opts.forEach(function(o,j){
      var cls="";
      var inAns=Array.isArray(q.ans)?q.ans.indexOf(j)>=0:j===q.ans;
      var mine=Array.isArray(q.ans)?(Array.isArray(sel)&&sel.indexOf(j)>=0):sel===j;
      if(inAns)cls="correct";else if(mine)cls="wrong";
      html+='<div class="q-opt locked '+cls+'"><span class="opt-key">'+"ABCD"[j]+'</span><span>'+esc(o)+'</span></div>';
    });
    html+='</div><div class="q-explain show"><span class="ans-tag">答案:'+ansText(q)+'</span><br>'+esc(q.exp||"")+'</div></div>';
  });
  html+='<div style="text-align:center"><button class="btn gray" onclick="location.hash=\'#/exam\'">返回</button></div>';
  app.innerHTML=html;
};

/* ---------- 错题本 ---------- */
routes.wrong=function(){
  var ids=Object.keys(wrongBook);
  var html='<div class="page-head"><h1>错题本</h1><div class="desc">刷题与模考中的错题自动收集。答对后可手动移除。</div></div>';
  if(!ids.length){html+='<div class="card result-hero"><div style="font-size:40px">🎉</div><p>错题本是空的,继续保持!</p><button class="btn primary" style="margin-top:12px" onclick="location.hash=\'#/practice\'">去刷题</button></div>';app.innerHTML=html;return}
  html+='<div style="margin-bottom:14px"><button class="btn primary" onclick="redoWrong()">🔁 错题重做('+ids.length+'题)</button> '+
  '<button class="btn gray" onclick="clearWrong()">清空错题本</button></div><div class="card">';
  ids.sort(function(a,b){return wrongBook[b].ts-wrongBook[a].ts}).forEach(function(id){
    var q=byId(id);if(!q)return;
    html+='<div style="padding:10px 0;border-bottom:1px dashed var(--line)">'+
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="badge gray">第'+q.ch+'章</span><span class="badge red">错'+wrongBook[id].c+'次</span></div>'+
    '<div style="margin-top:6px;font-size:14.5px">'+esc(q.stem.slice(0,60))+(q.stem.length>60?"…":"")+'</div>'+
    '<div style="margin-top:6px"><button class="btn small ghost" onclick="wrongDetail(\''+id+'\')">查看详情</button></div></div>';
  });
  html+='</div>';
  app.innerHTML=html;
};
window.wrongDetail=function(id){
  var q=byId(id);if(!q)return;
  openModal('<h3 style="color:var(--red);margin-bottom:10px">错题详情</h3>'+qCard(q,{footer:false})+
  '<div class="q-explain show" style="margin-top:-6px"><span class="ans-tag">答案:'+ansText(q)+'</span><br>'+esc(q.exp||"")+'</div>'+
  '<div style="text-align:center;margin-top:14px"><button class="btn primary" onclick="removeWrong(\''+id+'\')">我已掌握,移出错题本</button></div>');
};
window.removeWrong=function(id){delete wrongBook[id];saveWrong();closeModal();routes.wrong()};
window.clearWrong=function(){if(confirm("确定清空全部错题记录吗?")){wrongBook={};saveWrong();routes.wrong()}};
window.redoWrong=function(){
  var list=Object.keys(wrongBook).map(byId).filter(Boolean);
  if(!list.length)return;
  startPractice(0,{mode:"wrong",list:list});
  if(location.hash!=="#/practice")location.hash="#/practice";
};

/* ---------- 词典 ---------- */
routes.glossary=function(){
  app.innerHTML='<div class="page-head"><h1>术语词典</h1><div class="desc">'+window.GLOSSARY.length+' 个核心术语,输入关键词即时筛选。</div></div>'+
  '<input class="search-box" id="gSearch" placeholder="🔍 搜索术语,如:保证金、Delta、备兑…" oninput="renderGlossary()">'+
  '<div class="card" id="gList"></div>';
  renderGlossary();
};
window.renderGlossary=function(){
  var kw=(document.getElementById("gSearch").value||"").trim().toLowerCase();
  var html="";
  window.GLOSSARY.forEach(function(g){
    if(kw&&(g.t.toLowerCase().indexOf(kw)<0&&g.d.toLowerCase().indexOf(kw)<0))return;
    html+='<div class="g-item"><div class="g-term">'+esc(g.t)+'</div><div class="g-def">'+esc(g.d)+'</div></div>';
  });
  if(!html)html='<p style="color:var(--sub);text-align:center;padding:20px">没有匹配的术语</p>';
  document.getElementById("gList").innerHTML=html;
};

/* ---------- 公式速查 ---------- */
routes.formulas=function(){
  var groups={};
  window.FORMULAS.forEach(function(f){(groups[f.g]=groups[f.g]||[]).push(f)});
  var html='<div class="page-head"><h1>公式速查</h1><div class="desc">考前突击必备,按主题分组。</div></div>';
  Object.keys(groups).forEach(function(g){
    html+='<h3 style="color:var(--red);margin:14px 0 8px">'+esc(g)+'</h3>';
    groups[g].forEach(function(f){
      html+='<div class="formula-card"><h4>'+esc(f.title)+'</h4><div class="fx">'+esc(f.fx)+'</div><div class="fnote">'+esc(f.note)+'</div></div>';
    });
  });
  app.innerHTML=html;
};

/* ---------- 考试大纲 ---------- */
routes.outline=function(){
  var o=window.OUTLINE;
  var html='<div class="page-head"><h1>考试大纲</h1><div class="desc">'+esc(o.basis)+'</div></div>';
  html+='<div class="level-cards">';
  o.levels.forEach(function(l){html+='<div class="level-card '+l.color+'"><div class="lv-tag">'+l.lv+'</div><h3>'+l.name+'</h3><p><b>权限:</b>'+l.perm+'</p><p>'+l.exam+'</p></div>'});
  html+='</div>';
  o.chapters.forEach(function(c){
    html+='<div class="card"><h3 style="color:var(--blue)">'+esc(c.title)+' <span class="badge l'+c.lv.replace("一级","1").replace("二级","2").replace("三级","3")+'">'+c.lv+'</span></h3>';
    c.sections.forEach(function(s){
      html+='<div class="kp-section"><h4>'+esc(s.name)+'</h4><ul class="keys">';
      s.items.forEach(function(i){html+='<li>'+esc(i)+'</li>'});
      html+='</ul></div>';
    });
    html+='</div>';
  });
  app.innerHTML=html;
};

/* ---------- 弹层 ---------- */
function openModal(html){document.getElementById("modalContent").innerHTML=html;document.getElementById("modal").hidden=false}
window.closeModal=function(){document.getElementById("modal").hidden=true};
window.showAbout=function(){
  openModal('<h2 style="color:var(--red)">关于期权学习通</h2>'+
  '<p style="margin-top:10px">本应用依据《上海证券交易所期权投资者资格考试辅导读本》(全117页)制作,覆盖其全部5章共123个知识点及考试大纲,并收录官方样题与配套自编题共 '+QB.length+' 道。</p>'+
  '<ul class="keys" style="margin:10px 0 10px 18px"><li>📚 知识点学习:通俗讲解+考点要点+示例+口诀</li><li>📊 盈亏图解:16种策略交互式到期损益图</li><li>✏️ 章节刷题 / 🎯 分级模考 / 🔁 错题本</li><li>📖 术语词典 · 🧮 公式速查 · 🗂️ 考试大纲</li></ul>'+
  '<p style="font-size:13px;color:var(--sub)">免责声明:本应用仅为学习辅助工具,不构成投资建议;相关规则、参数与考试安排以上海证券交易所及中国结算最新公告为准。</p>'+
  '<div style="text-align:center;margin-top:14px"><button class="btn primary" onclick="closeModal()">我知道了</button></div>');
};

/* ---------- 启动 ---------- */
render();
})();
