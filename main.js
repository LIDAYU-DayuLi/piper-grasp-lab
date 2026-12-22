'use strict';
const $=id=>document.getElementById(id), $$=(css,el=document)=>Array.from(el.querySelectorAll(css));
const fmt=n=>Number(n).toLocaleString('en-US'), pc=(a,b,d=1)=>b?(a*100/b).toFixed(d)+'%':'—';
const val=(n,d=2)=>Number(n).toLocaleString('zh-CN',{maximumFractionDigits:d});
const pad=(n,w=4)=>String(n).padStart(w,'0');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const uniq=x=>[...new Set(x)];
const options=arr=>arr.map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('');
function props(d,c='meta'){return '<dl class="'+c+'">'+d.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>'}
const photo=(src,alt,cl='')=>'<img loading="lazy" class="'+cl+'" src="'+esc(src)+'" alt="'+esc(alt)+'">';
const figure=(src,cap)=>'<figure>'+photo(src,cap)+'<figcaption>'+esc(cap)+'</figcaption></figure>';
const stat=(n,t)=>'<div><div class="digits">'+n+'</div><div class="small dim">'+t+'</div></div>';
const rail=(p,q=0,cls='')=>'<div class="rail '+cls+'"><i style="width:'+p+'%"></i><i style="width:'+q+'%"></i></div>';
function setOn(id,attr,key){$$('button',$(id)).forEach(el=>{let on=el.dataset[attr]===String(key);el.classList.toggle('on',on);el.setAttribute('aria-pressed',on)})}
function modal(title,html){
  $('mtitle').textContent=title;$('mcontent').innerHTML=html;
  if(!$('modal').open)$('modal').showModal();
  $('modal').scrollTop=0
}
$('close').onclick=()=>$('modal').close();
$('modal').onclick=e=>{if(e.target===$('modal')&&e.target===e.currentTarget){let b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close()}};
const zoom=(src,title,desc='')=>modal(title,photo(src,title)+'<p class="footnote">'+esc(desc)+'</p>');
function sectionFocus(){
 let links=$$('nav a'), current=links[0];for (let link of links)if($(link.hash.slice(1)).getBoundingClientRect().top<window.innerHeight*.33) current=link;
 links.forEach(l=>l.classList.toggle('active',l===current));
}
addEventListener('scroll',sectionFocus,{passive:true});sectionFocus();
const io = async name=>{let r=await fetch('data/'+name+'.json');if(!r.ok)throw Error('数据文件加载失败 '+name);return r.json()};
const camera={top:'顶视',left:'左腕',right:'右腕',scene:'同一轨迹的全景重放'};
function demo(){
 const film=$('film'),timeline=$('seek'),play=$('play'),cache=new Map();
 const ext=film.canPlayType('video/mp4; codecs="avc1.640028"')?'mp4':'webm';
 let want=!matchMedia('(prefers-reduced-motion: reduce)').matches,visible=true,loading=false,goal=0,sequence=0;
 film.muted=true;film.playsInline=true;film.preload='auto';
 const sync=()=>{
  let dur=film.duration||9.75,t=loading?goal:film.currentTime;
  timeline.value=1000*t/dur;$('clock').textContent=t.toFixed(2)+' / '+dur.toFixed(2)+' s';
  play.className=want?'pause':'';play.setAttribute('aria-label',want?'暂停示范':'播放示范');
 };
 const playback=()=>{
  if(!want||!visible||loading)film.pause();
  else film.play().catch(err=>{if(err.name!=='AbortError'){want=false;sync()}});
  sync()
 };
 for(let ev of ['play','pause','timeupdate','durationchange'])film.addEventListener(ev,sync);
 play.onclick=()=>{want=!want;playback()};
 timeline.oninput=()=>{goal=timeline.value/1000*(film.duration||9.75);if(film.readyState&&!loading)film.currentTime=goal;sync()};
 $('expand').onclick=()=>film.requestFullscreen?film.requestFullscreen().catch(()=>{}):film.webkitEnterFullscreen?.();
 // Full short clips remain seekable on static hosts that respond 200 to a byte range.
 async function acquire(cam){
   const url='media/'+cam+'.'+ext;
   if(!cache.has(cam))cache.set(cam,fetch(url).then(r=>{if(!r.ok)throw Error('clip');return r.blob()}).then(b=>URL.createObjectURL(b)));
   try{return await cache.get(cam)}catch{cache.delete(cam);return url}
 }
 async function change(cam){
   const token=++sequence;
   if(!loading)goal=film.currentTime;
   loading=true;film.pause();film.style.opacity=0;film.onloadedmetadata=null;film.onloadeddata=null;film.onerror=null;
   setOn('cams','cam',cam);$('poster').src='media/'+(cam==='scene'?'poster':cam)+'.webp';film.poster=$('poster').src;
   const caption='示范 0014 · 橙汁饮料瓶 · '+camera[cam]+(cam==='scene'?'':'训练画面');
   $('filmInfo').textContent=caption+' · 载入中';sync();
   const url=await acquire(cam);
   if(token!==sequence)return;
   film.onloadedmetadata=()=>{film.currentTime=Math.min(film.duration-.001,goal)};
   film.onloadeddata=()=>{
    if(token!==sequence)return;
    loading=false;film.style.opacity=1;
    $('filmInfo').textContent=caption;
    if(Math.abs(film.currentTime-goal)>.04)film.currentTime=goal;
    playback();
   };
   film.onerror=()=>{
    if(token!==sequence)return;
    if(film.src.startsWith('blob:')){film.src='media/'+cam+'.'+ext;return}
    loading=false;want=false;sync();$('filmInfo').textContent='视频未能播放，当前展示对应示范的抓取帧。';
   };
   film.src=url;film.load()
 }
 $('cams').onclick=e=>{
   const b=e.target.closest('button');if(!b||b.classList.contains('on'))return;change(b.dataset.cam)
 };
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;playback()},{threshold:.02}).observe(film);
 change('scene')
}
demo();
let C,T,group='',expanded=false,pointType='object',activeAsset=0;
function initCollection(data){
 C=data;let groups=uniq(C.assets.map(a=>a.group));
 $('inventory').innerHTML=[['','全部 22 种'],...groups.map(g=>[g,g==='饼干、巧克力、火腿肠'?'零食与肉制品':g])].map(([g,label])=>'<button data-group="'+g+'">'+label+'</button>').join('');
 $('inventory').onclick=e=>{const b=e.target.closest('button');if(!b)return;group=b.dataset.group;expanded=false;activeAsset=0;inventory()};
 $('pointmode').onclick=e=>{let b=e.target.closest('button');if(!b)return;pointType=b.dataset.type;setOn('pointmode','type',pointType);plotPoints()};
 $('products').onclick=e=>{let b=e.target.closest('[data-asset]');if(b)assetCard(Number(b.dataset.asset))};
 inventory();initDR();
}
function inventory(){
 let aa=C.assets.filter(a=>!group||a.group===group);
 let page=group||expanded?aa:aa.slice(0,matchMedia('(max-width:740px)').matches?6:matchMedia('(max-width:1130px)').matches?12:8);
 setOn('inventory','group',group);
 $('products').innerHTML=page.map(a=>'<button data-asset="'+a.id+'" class="'+(a.id===activeAsset?'on':'')+'">'+photo(a.image,a.name)+'<b>'+a.name+'</b><span>'+a.count+' 条</span></button>').join('');
 $('assetline').innerHTML='<span>已展示 '+page.length+' / '+aa.length+' 种 · 选择商品查看标称物性与着地面</span>'+(group?'':'<button class="link" id="more">'+(expanded?'收起商品':'展开全部 22 种')+'</button>');
 if($('more'))$('more').onclick=()=>{expanded=!expanded;inventory()};
 let list=C.assets.filter(a=>!group||a.group===group);
 $('pointinfo').innerHTML='<select aria-label="筛选商品" id="pointasset">'+options([[0,group?'当前类别的全部商品':'全部训练商品'],...list.map(a=>[a.id,a.name])])+'</select><div id="pointstats"></div>';
 $('pointasset').value=activeAsset;
 $('pointasset').onchange=e=>{activeAsset=+e.target.value;plotPoints()};
 plotPoints()
}
function assetCard(id){
 let a=C.assets.find(x=>x.id===id);
 modal(a.name,'<div class="row assetheader">'+photo(a.image,a.name)+'<div><h4>'+a.en+'</h4><p class="dim">'+esc(a.group)+' · '+a.count+' 条</p></div><button class="plain right" id="assetview">查看位置分布</button></div>'+props([['标称质量',a.massG+' g'],['尺寸 (mm)',a.sizeMM.join(' × ')],['左臂 / 右臂',a.left+' / '+a.right],['默认 / 随机外观',a.clean+' / '+a.random]])+'<h3 class="minor">着地面分布</h3><div class="drgrid two">'+a.faces.map(x=>'<div class="sample">'+photo(x.image,x.name)+'<div class="caption">'+esc(x.name)+' · '+x.count+' 条</div></div>').join('')+'</div>');
 $('assetview').onclick=()=>{$('modal').close();activeAsset=id;$('pointasset').value=id;plotPoints();document.querySelector('.distribution').scrollIntoView({block:'center'})}
}
function plotPoints(){
 if(!C||!$('pointstats'))return;
 const assets=new Set(C.assets.filter(x=>(!activeAsset||activeAsset===x.id)&&(!group||group===x.group)).map(x=>x.id));
 const points=C.rows.map((r,index)=>({r,index})).filter(({r})=>assets.has(r[0]));
 const n=points.length,total=f=>points.filter(({r})=>f(r)).length;
 const left=total(r=>!r[5]),random=total(r=>r[6]),near=total(r=>r[11]);
 const meter=(s,n1,n2)=>'<div class="measure"><div><span>'+s+'</span><b>'+fmt(n1)+' / '+fmt(n2)+'</b></div>'+rail(100*n1/n,100*n2/n)+'</div>';
 $('pointstats').innerHTML='<p class="small dim" style="margin-top:10px">'+fmt(n)+' 条示范 · 每条一个初始布局</p>'+meter('左臂 / 右臂',left,n-left)+meter('随机 / 默认外观',random,n-random)+meter('近侧臂 / 另一侧',near,n-near)+'<p class="small dim">原点在两臂基座中点。'+(pointType==='both'?'线段连接同一条示范的物体和篮子中心。':'选择图中的点，查看该条示范的初态参数。')+'</p>';
 const el=$('scatter'),g=el.getContext('2d'),w=el.clientWidth,h=el.clientHeight,dpr=Math.min(devicePixelRatio,2);
 el.width=w*dpr;el.height=h*dpr;g.scale(dpr,dpr);
 const X=x=>43+(w-59)*(x+50)/100,Y=y=>12+(h-49)*(65-y)/40;
 g.font='12px Arial';g.fillStyle='#536b78';g.lineWidth=1;g.strokeStyle='#e4ecee';
 for(let i=-40;i<=40;i+=20){g.beginPath();g.moveTo(X(i),12);g.lineTo(X(i),Y(25));g.stroke();g.textAlign='center';g.fillText(i,X(i),h-16)}
 for(let i=30;i<=60;i+=10){g.beginPath();g.moveTo(43,Y(i));g.lineTo(w-16,Y(i));g.stroke();g.textAlign='right';g.fillText(i,34,Y(i)+4)}
 g.textAlign='center';g.fillText('X',w-15,h-16);g.fillText('Y',16,18);
 const paired=pointType==='both',target=pointType==='basket';
 const density=n>1000?.4:.72;
 if(paired)for(let {r} of points){g.strokeStyle=r[5]?'#497ac9':'#007867';g.globalAlpha=n>1000?.016:.09;g.beginPath();g.moveTo(X(r[1]),Y(r[2]));g.lineTo(X(r[3]),Y(r[4]));g.stroke()}
 let xy=[];
 function dot(x,y,v,sz){g.globalAlpha=density;g.fillStyle=v.r[5]?'#497ac9':'#008975';g.beginPath();g.arc(X(x),Y(y),sz,0,Math.PI*2);g.fill();xy.push([X(x),Y(y),v])}
 for(let v of points){let r=v.r;if(!target)dot(r[1],r[2],v,n>1000?1.85:3.2);if(paired||target)dot(r[3],r[4],v,paired?1.4:n>1000?1.9:3.2)}
 g.globalAlpha=1;
 const tip=$('pointtip');tip.hidden=true;
 function pick(e){const rect=el.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;let near,dist=18*18;for(let p of xy){const d=(x-p[0])**2+(y-p[1])**2;if(d<dist){dist=d;near=p[2]}}return near}
 const dataOf=v=>[C.assets.find(a=>a.id===v.r[0]),v.r,pad(v.index)];
 el.onpointermove=e=>{let v=pick(e);if(!v){tip.hidden=true;return}let [a,r,id]=dataOf(v);tip.innerHTML=a.name+' · '+id+'<br>'+ (r[5]?'右臂':'左臂')+' · '+(r[6]?'随机':'默认')+'外观';showTip(tip,e.offsetX,e.offsetY,w)};
 el.onpointerleave=()=>tip.hidden=true;
 el.onclick=e=>{let v=pick(e);if(!v)return;let [a,r,id]=dataOf(v);modal('示范 '+id+' · '+a.name,'<div class="assetheader">'+photo(a.image,a.name)+'</div>'+props([['执行臂',r[5]?'右臂':'左臂'],['物体 X / Y (cm)',r[1]+' / '+r[2]],['篮子 X / Y (cm)',r[3]+' / '+r[4]],['物体 / 篮子偏航角',r[7]+'° / '+r[8]+'°'],['物体 / 篮子质量',r[13]+' / '+r[14]+' g'],['轮廓间距',r[12]+' mm'],['着地面',r[9]],['时长',(r[10]/20).toFixed(2)+' s']]))}
}
function showTip(el,x,y,w){el.hidden=false;el.style.left=Math.max(0,Math.min(w-el.offsetWidth-2,x+12))+'px';el.style.top=Math.max(0,y-el.offsetHeight-9)+'px'}
let drIndex=2,drItem=0;
function initDR(){
 const names=['摆放与选臂','物理属性','灯光','桌面','墙面','篮子','三路成像'];
 $('drtabs').innerHTML=C.sections.map((s,i)=>'<button data-dr="'+i+'">'+names[i]+'</button>').join('');
 $('drtabs').onclick=e=>{let b=e.target.closest('button');if(!b)return;drIndex=+b.dataset.dr;drItem=0;renderDR()};renderDR();
}
function renderDR(){
 const s=C.sections[drIndex],q=s.items[drItem],unit=q.unit?' '+q.unit:'';
 setOn('drtabs','dr',drIndex);
 const number=q.type==='numeric';
 const cap=ex=>number?val(ex.value,6)+unit:q.type==='fixed'?q.constant+unit:fmt(ex.count)+' 条 · '+pc(ex.count,q.count);
 $('drpanel').innerHTML='<div class="drtop disthead"><div class="row"><select id="field" aria-label="随机化参数">'+options(s.items.map((x,i)=>[i,x.name]))+'</select><span class="dim small">本项覆盖 '+fmt(q.count)+' 条示范</span></div><span class="small dim">本组 '+s.items.length+' 项 · 共 100 项</span></div><p class="dim">'+esc(s.note)+'</p>'+
 (number?'<div class="histo" role="img" aria-label="采样直方图">'+q.bins.map((n,i)=>'<i title="'+val(q.range[0]+(q.range[1]-q.range[0])*i/q.bins.length,5)+' 至 '+val(q.range[0]+(q.range[1]-q.range[0])*(i+1)/q.bins.length,5)+unit+' · '+n+' 条" style="height:'+100*n/Math.max(...q.bins)+'%"></i>').join('')+'</div><div class="range"><span>'+val(q.range[0],5)+unit+'</span><span>均值 '+val(q.mean,5)+unit+'</span><span>'+val(q.range[1],5)+unit+'</span></div>':'')+
 '<div class="drgrid '+(q.examples.length<=2?'two':'')+'">'+q.examples.map((ex,i)=>'<button class="sample" data-idx="'+i+'">'+photo(ex.image,ex.name)+'<div class="caption"><div class="disthead"><strong>'+esc(ex.name)+'</strong><span class="count">'+cap(ex)+'</span></div><p>示范 '+pad(ex.episode)+' · '+camera[ex.camera]+' · 第 '+(ex.frame+1)+' 帧</p></div></button>').join('')+'</div>'+
 (q.distribution?'<details><summary>查看 '+q.textures+' 张纹理的使用次数</summary><div class="texturelist">'+Object.entries(q.distribution).sort((a,b)=>b[1]-a[1]).map(([name,n])=>'<div>'+esc(name)+' <b>'+n+'</b></div>').join('')+'</div></details>':'')+
 '<p class="footnote">图片来自实际渲染的训练示范，点击可放大。各图可同时存在其他变化，数值来自对应轨迹的仿真记录。</p>';
 $('field').value=drItem;$('field').onchange=e=>{drItem=+e.target.value;renderDR();$('field').focus({preventScroll:true})};
 $$('.sample',$('drpanel')).forEach((b,i)=>b.onclick=()=>{const x=q.examples[i];let a=C.assets.find(a=>a.id===C.rows[x.episode][0]);zoom(x.image,q.name+' · '+x.name+' · '+cap(x),'示范 '+pad(x.episode)+' · '+a.name+' · '+camera[x.camera]+' · 第 '+(x.frame+1)+' 帧')});
}


let metric='loss';
const numExp=n=>Number(n).toExponential(3).replace(/\.?0+e/,'e');
const dateMark=d=>d?d.slice(0,16).replace('T',' '):'—';
const rate=(n,d)=>val(n,d);
function initTraining(data){
 T={...data,checkpoints:data.checkpoints.filter(c=>c.saved&&c.step<=data.step)};
 $('trainintro').textContent='使用 StarVLA 训练框架，4 张 A100 80 GB 同步微调约 '+(T.trainableParamsMillions/100).toFixed(2)+' 亿个参数。训练时按 '+pc(T.stateDropout,1,0)+' 的概率遮蔽机器人状态。数据截至 '+dateMark(T.updatedAt)+'（北京时间）。';
 $('trainingStats').innerHTML='<div class="strip">'+stat(fmt(T.step)+' <small>/ '+fmt(T.totalSteps)+'</small>','快照步数 / 计划总步数')+stat(fmt(T.globalBatch),'全局批量')+stat(T.latestLoss.toFixed(6),'末次记录的 Loss')+stat(numExp(T.latestLR),'末次主干学习率')+'</div>'+rail(100*T.step/T.totalSteps)+'<div class="disthead small dim"><span>训练进度 '+pc(T.step,T.totalSteps)+' · '+fmt(T.stepsPerEpoch)+' 步 / 轮</span><span>计划 '+T.epochs+' 轮 · 已保存 '+T.checkpoints.filter(x=>x.saved).length+' 个检查点</span></div>';
 $('pointcount').textContent=T.points.length+' 个记录点 · 每 '+T.logInterval+' 步一条 · 最新记录 '+fmt(T.latestLossStep)+' 步';
 $('lossexplain').textContent='每 '+T.logInterval+' 步记录主卡 10 个微批次的平均动作损失。学习率曲线分组显示调度后的数值。'
 $('cps').innerHTML=T.checkpoints.map(x=>'<div class="cp saved"><b>'+fmt(x.step)+' 步</b><span>'+runLabel(x.step)+'</span></div>').join('');
 $('hparams').outerHTML=props([['模型 / 训练方式',T.model+' · 全量微调'],['训练框架',T.framework],['计算资源',T.gpuCount+' × A100 80 GB'],['并行策略','DeepSpeed ZeRO-'+T.zeroStage],['单卡微批量',T.microBatch],['梯度累积',T.gradientAccumulation+' 次'],['全局批量',T.microBatch+' × '+T.gpuCount+' × '+T.gradientAccumulation+' = '+T.globalBatch],['数值精度',T.precision],['优化器',T.optimizer],['β₁ / β₂',T.betas.join(' / ')],['ε',numExp(T.eps)],['权重衰减',numExp(T.weightDecay)],['起始权重','第 4,508 步'],['主干峰值学习率',numExp(T.learningRate)],['动作头峰值学习率',numExp(T.actionPeak)],['时间编码峰值学习率',numExp(T.timePeak)],['调度器',T.scheduler==='cosine'?'余弦衰减':T.scheduler],['预热步数',T.warmupSteps],['梯度裁剪',T.gradClip],['随机种子',T.seed],['状态遮蔽概率',pc(T.stateDropout,1,0)],['动作预测窗口',T.actionHorizon+' 步'],['训练数据','4,400 条 · LeRobot']],'params').replace('<dl ','<dl id="hparams" ');
 $('metric').onclick=e=>{const b=e.target.closest('button');if(!b)return;metric=b.dataset.metric;setOn('metric','metric',metric);$('scale').value=metric==='lr'?'linear':'log';trainPlot()};
 $('scale').onchange=trainPlot;trainPlot();
}
function linePath(points,xf,yf){return points.map((v,i)=>(i?'L':'M')+xf(v,i).toFixed(2)+' '+yf(v,i).toFixed(2)).join('')}
function line(x1,y1,x2,y2,c='#e2eaec',w=1,opt=''){return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+c+'" stroke-width="'+w+'" '+opt+'/>'}
function txt(x,y,s,align='middle'){return '<text x="'+x+'" y="'+y+'" text-anchor="'+align+'">'+s+'</text>'}
function trainPlot(){
 if(!T)return;
 let svg=$('curve'),w=$('plot').clientWidth,h=$('plot').clientHeight,x0=metric==='lr'?72:62,x1=w-20,y0=24,y1=h-35;
 if(w<110)return;
 const log=$('scale').value==='log',tf=v=>log?Math.log10(Math.max(1e-12,v)):v;
 const p=T.points,n=T.step,vals=p.map(x=>tf(x[metric]));
 if(metric==='lr') for(const q of p)vals.push(tf(q.actionLR),tf(q.timeLR));
 $('lrKey').hidden=metric!=='lr';
 document.querySelector('.forkline .keyline').style.borderColor=metric==='loss'?'#058475':'#496eca';
 const top=Math.max(...vals),lo=log?Math.min(...vals)-.08:0,hi=top+(top-lo)*.1;
 const x=v=>x0+(x1-x0)*v/n,y=v=>y1-(y1-y0)*(v-lo)/(hi-lo);
 const col=metric==='loss'?'#058475':'#496eca';
 let content='<defs><linearGradient id="fillCurve" x1="0" y1="0" x2="0" y2="1"><stop stop-color="'+col+'" stop-opacity=".19"/><stop offset="1" stop-color="'+col+'" stop-opacity=".018"/></linearGradient></defs>';
 for(let j=0;j<=5;j++){
  let v=lo+j*(hi-lo)/5,raw=log?10**v:v;
  content+=line(x0,y(v),x1,y(v))+txt(x0-10,y(v)+5,metric==='lr'?raw.toExponential(1):raw.toFixed(4),'end')
 }
 const spacing=(w<500?4:8),marks=Math.ceil((n/spacing)/100)*100;
 for(let v=0;v<=n;v+=marks)content+=txt(x(v),h-10,fmt(v));
 for(let k of T.checkpoints.filter(k=>k.saved&&k.step<=n)){
  let cx=x(k.step);content+=line(cx,19,cx,y1,'#94a8b4',1.25,'stroke-dasharray="5 5"')+txt(Math.max(94,Math.min(w-45,cx)),14,fmt(k.step)+' 步')
 }
 if(metric==='lr')for(const [id,colour] of [['actionLR','#058475'],['timeLR','#8852a5']]){
   content+='<path d="'+linePath(p.filter(d=>d.step>=4500),d=>x(d.step),d=>y(tf(d[id])))+'" fill="none" stroke="'+colour+'" stroke-width="2"/>';
 }
 let path=linePath(p,d=>x(d.step),d=>y(tf(d[metric])));
 content+='<path d="'+path+' L'+x(p.at(-1).step)+' '+y1+' L'+x(p[0].step)+' '+y1+'Z" fill="url(#fillCurve)"/><path fill="none" stroke="'+col+'" stroke-width="2.1" stroke-linejoin="round" d="'+path+'"/><g id="cursor"></g>';
 svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.innerHTML=content;
 $('chartname').textContent=metric==='loss'?'动作损失 Loss':'学习率 Learning rate';
 let tip=$('traintip');tip.hidden=true;
 function hover(e){
 let xx=e.clientX-svg.getBoundingClientRect().left;
 const point=p.reduce((b,v)=>Math.abs(x(v.step)-xx)<Math.abs(x(b.step)-xx)?v:b,p[0]);
 let xx1=x(point.step),yy1=y(tf(point[metric]));
 $('cursor').innerHTML=line(xx1,y0,xx1,y1,col,1,'stroke-dasharray="3 3"')+'<circle cx="'+xx1+'" cy="'+yy1+'" r="5" fill="'+col+'" stroke="white" stroke-width="2"/>';
 tip.innerHTML='第 '+fmt(point.step)+' 步'+'<br>Loss　'+point.loss.toFixed(7)+'<br>主干　'+point.lr.toExponential(3);
 if(point.step>T.forkStep){
   tip.innerHTML+='<br>动作头　'+point.actionLR.toExponential(3)+'<br>时间编码　'+point.timeLR.toExponential(3);
 }
 showTip(tip,xx1,yy1,w)
 }
 svg.onpointermove=hover;svg.onclick=hover;svg.onpointerleave=()=>{tip.hidden=true;$('cursor').innerHTML=''};
}
function fail(e){console.error(e);$('loaderror').hidden=false;$('loaderror').textContent='有一部分实验记录加载失败，请刷新后重试。'}
let resizeTimer;
addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{plotPoints();trainPlot()},110)});
let paired={runs:[],progress:[],version:0},modeScore='placed',suite=location.hash==='#many'?'many':'multi',layouts;
function runLabel(step){
 if(paired.runs.some(r=>r.step===step))return '两组已评测';
 if(paired.progress[0]===step)return '评测中';
 return '已保存 · 待评测'
}
function allWeights(){
 return paired.runs.map(run=>({run}))
}
function stepLabel(entry){
 return '<span class="stepLabel">'+fmt(entry.run.step)+' 步</span>'
}
function statRatio(g){
 return '<b>'+pc(g.won,g.n)+'</b><small>'+g.won+' / '+g.n+'</small>'
}
function statsTable(title,heads,rows){
 const head=heads.map(s=>'<th scope="col">'+esc(s)+'</th>').join('');
 return '<div class="summary-scroll" tabindex="0" role="region" aria-label="'+esc(title)+'"><table class="summary-table"><thead><tr>'+head+'</tr></thead><tbody>'+rows+'</tbody></table></div>';
}
function renderDetails(){
 const multi=suite==='multi';
 setOn('bench','suite',suite);
 const weights=allWeights().map(e=>({...e,s:summarizeBench(e.run[suite],layouts[suite],modeScore)}));
 const cols=['权重步数','入篮率','抬升率','默认外观','随机外观','成功用时'];
 const rows=weights.map(e=>{
  const a=e.s,vals=[statRatio(a),statRatio({won:a.lifted,n:a.n}),
    statRatio(a.clean),statRatio(a.random),a.median==null?'—':val(a.median,2)+' 秒'];
  return '<tr><th scope="row">'+stepLabel(e)+'</th>'+
    vals.map((v,i)=>'<td data-title="'+cols[i+1]+'">'+v+'</td>').join('')+'</tr>';
 }).join('');
 $('detailStats').innerHTML=statsTable(multi?'多摆放评测':'单摆放评测',cols,rows);
}
function outcomeBar(s){
 return '<div class="outcome-bar" aria-hidden="true">'+[s.won,s.afterLift,s.noLift].map(n=>'<i style="width:'+n*100/s.n+'%"></i>').join('')+'</div>'
}
function groupRows(weights){
 return [...weights[0].s.byGroup].sort((a,b)=>b[1].n-a[1].n);
}
function renderGroups(key,weights){
 const multi=key==='multi',column=multi?'物体':'类别',title=multi?'10 件物体各 30 次':'500 件物体各 1 次';
 const heading=weights.map(e=>'<th scope="colgroup" colspan="4">'+fmt(e.run.step)+' 步</th>').join('');
 const labels=['入篮率','成功入篮','拿起未放入','没拿起来'];
 const columns=weights.map(()=>labels.map(label=>'<th scope="col">'+label+'</th>').join('')).join('');
 const row=(name,total)=>{
  let cells=weights.map(e=>{
   const g=total?e.s:e.s.byGroup.get(name);
   const unit=fmt(e.run.step)+' 步';
   return '<td data-step="'+unit+'" data-label="入篮率"><b>'+pc(g.won,g.n,2)+'</b>'+outcomeBar(g)+'</td>'+
    [g.won,g.afterLift,g.noLift].map((value,i)=>'<td data-label="'+labels[i+1]+'">'+value+'</td>').join('');
  }).join('');
  const n=total?weights[0].s.n:weights[0].s.byGroup.get(name).n;
  return '<tr><th scope="row">'+esc(name)+'<small>'+n+' 次</small></th>'+cells+'</tr>';
 };
 const root=$(key+'Groups'),offset=root.firstElementChild?.scrollLeft||0;
 root.innerHTML='<div class="group-scroll" role="region" tabindex="0" aria-label="'+title+'"><table class="outcomes"><thead><tr><th scope="col" rowspan="2">'+column+' / 次数</th>'+heading+'</tr><tr>'+columns+'</tr></thead>'+
  '<tbody>'+groupRows(weights).map(([name])=>row(name,false)).join('')+'</tbody><tfoot>'+row('合计',true)+'</tfoot></table></div>';
 root.firstElementChild.scrollLeft=offset;
}
function byWeight(key){
 return paired.runs.map(run=>({run,s:summarizeBench(run[key],layouts[key],modeScore)}));
}
$('categoryCSV').onclick=()=>{
 const rows=[['权重步数','评测组','物体或类别','评测次数','成功入篮','拿起未放入','没拿起来','入篮率','判定口径']];
 for(const key of ['multi','many']){
  const weights=byWeight(key);
  for(const [name] of groupRows(weights))for(const {run,s} of weights){
   const g=s.byGroup.get(name);
   rows.push([run.step,key==='multi'?'10 件 × 30 次':'500 件 × 1 次',name,g.n,g.won,g.afterLift,g.noLift,pc(g.won,g.n,2),modeScore==='placed'?'复核后':'原判'])
  }
 }
 downloadRows('categories_'+modeScore,rows)
};
function renderHistory(){
 const latest=paired.runs.at(-1);
 if(!latest)return;
 for(const [key,id,unit] of [['multi','tenfact','10 件'],['many','manyfact','500 件']]){
   const a=latest[key];
   $(id).innerHTML='<strong>'+pc(a.placed,a.n).slice(0,-1)+'<small>%</small></strong><span>'+unit+' · '+fmt(latest.step)+' 步复核 '+a.placed+' / '+a.n+'</span>'
 }
 const [step,a,b]=paired.progress;
 const next=T.checkpoints.find(c=>c.step>latest.step);
 $('evalProgress').textContent=step?fmt(step)+' 步 · 多摆放已完成 '+a+' / 300，单摆放已完成 '+b+' / 500'+(a+b===800?'，复核中':''):
   (next?fmt(next.step)+' 步已保存，等待评测。':(latest.step<T.totalSteps?'已完成 '+paired.runs.length+' 个权重的评测，等待下一个权重。':'全部权重均已完成两组评测。'));
 const multi=byWeight('multi'),many=byWeight('many');
 const cell=s=>'<div class="scorecell"><div><b>'+pc(s.won,s.n,2)+'</b><span>'+s.won+' / '+s.n+'</span></div>'+outcomeBar(s)+
   '<div class="outcome-counts">'+[s.won,s.afterLift,s.noLift].map((n,i)=>'<span><em>'+['成功','拿起未放入','没拿起'][i]+'</em>'+n+'</span>').join('')+'</div></div>';
 $('evalHistory').innerHTML='<div class="historyrow historylabel"><div>权重步数</div><div>10 件 × 30 次</div><div>500 件 × 1 次</div></div>'+
 multi.map((e,i)=>'<div class="historyrow"><strong>'+stepLabel(e)+'</strong>'+cell(e.s)+cell(many[i].s)+'</div>').join('');
 $('groupLabel').textContent=(modeScore==='placed'?'复核后':'原判')+' · '+multi.length+' 个权重 · 共 '+fmt(multi.length*800)+' 次评测';
 renderGroups('multi',multi);renderGroups('many',many);
 $('evalMethod').textContent=modeScore==='placed'?'复核剔除篮子终态倾角超过 90° 的误报。仅展示两组均已完成的权重。':'原判包含篮子倒扣的误报。仅展示两组均已完成的权重。';
 $$('#cps .cp span').forEach((el,i)=>{if(T.checkpoints[i]?.saved)el.textContent=runLabel(T.checkpoints[i].step)});
 renderDetails()
}
$('reviewToggle').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 modeScore=b.dataset.mode;setOn('reviewToggle','mode',modeScore);renderHistory()
};
$('bench').onclick=e=>{
 const b=e.target.closest('button');if(!b||!layouts)return;
 suite=b.dataset.suite;history.replaceState(null,'',suite==='many'?'#many':'#evaluation');renderDetails()
};
$('pairedCSV').onclick=()=>{
 const rows=[['权重步数','评测组','总次数','原判入篮','倒扣误报','复核入篮','复核入篮率','持续抬升','持续抬升率','未抬升失败','抬升后失败','默认外观入篮','默认外观次数','默认外观入篮率','随机外观入篮','随机外观次数','随机外观入篮率','成功耗时中位数（仿真秒）']];
 for(const {run} of allWeights())for(const key of ['multi','many']){
  const s=summarizeBench(run[key],layouts[key],'placed'),d=s.clean,r=s.random;
  rows.push([run.step,key==='multi'?'10×30':'500×1',s.n,s.raw,s.overturned,s.won,pc(s.won,s.n,2),s.lifted,pc(s.lifted,s.n,2),s.noLift,s.afterLift,d.won,d.n,pc(d.won,d.n,2),r.won,r.n,pc(r.won,r.n,2),s.median?.toFixed(3)??''])
 }
 downloadRows('checkpoint_summary',rows)
};
let liveBusy=false,lastLiveBody='';
async function syncHistory(){
 if(liveBusy||document.hidden)return;
 liveBusy=true;
 const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),15000);
 try{
   const endpoint='data/live.json?v='+Math.floor(Date.now()/60000);
   const res=await fetch(endpoint,{cache:'no-store',signal:abort.signal});
   if(!res.ok)return;
   const body=await res.text();
   if(body===lastLiveBody)return;
   const info=JSON.parse(body);
   if(info.training?.forkStep!==4508||!Number.isSafeInteger(info.version)||info.version<paired.version||
      !Array.isArray(info.runs)||info.runs.length<paired.runs.length||info.training.step<T.step)return;
   paired=info;
   initTraining(info.training);
   renderHistory();
   lastLiveBody=body
 }catch(err){console.warn('暂时无法刷新，保留上次结果',err.name)}
 finally{clearTimeout(timeout);liveBusy=false}
}
async function startHistory(){
 const [base,training,shared,index]=await Promise.all([io('baseline'),io('training'),io('shared-4508'),io('layouts')]);
 layouts=index;
 paired.runs=[base,shared];
 initTraining(training);renderHistory();
 await syncHistory();
 setInterval(syncHistory,60000);
 document.addEventListener('visibilitychange',syncHistory);
 window.addEventListener('pageshow',e=>{if(e.persisted)syncHistory()})
}

function navigateSummary(){
 const hash=location.hash;
 if(hash==='#many'||hash==='#evaluation'){
   suite=hash==='#many'?'many':'multi';
   if(layouts)renderDetails();
   $('evaluation').scrollIntoView({behavior:'instant'});
 }
}
addEventListener('hashchange',navigateSummary);
Promise.all([io('fixed').then(initCompare),io('collection').then(initCollection),startHistory()]).then(()=>{
 if(['#many','#evaluation'].includes(location.hash))navigateSummary();
 else if(['#collection','#training','#notes','#randomization','#compare'].includes(location.hash))$(location.hash.slice(1)).scrollIntoView({behavior:'instant'});
 sectionFocus();
}).catch(fail)

// Additional QA renders use the same recorded pose for every lighting / material recipe.
function initCompare(fixed){
 const orig=fixed.find(f=>f.recipe===14), rows=fixed.filter(f=>f!==orig);
 let view='top',selected=1;
 const names={wood:'木纹',stone_tile_marble:'石材与瓷砖',concrete_plaster:'混凝土与灰泥',fabric_leather:'织物与皮革',metal:'金属',original:'原灯光',warm_left:'左侧暖光',neutral:'中性光',cool_right:'右侧冷光',random_rgb:'随机彩光',pbr_texture:'纹理材质',solid_material:'纯色材质',original_white:'原白色'};
 const describe=f=>names[f.light]+' · '+names[f.kind]+'桌面 · '+names[f.basket]+'篮子';
 $('thumbnails').innerHTML=rows.map((f,i)=>'<button data-look="'+i+'" aria-label="外观 '+pad(f.recipe,4)+' '+describe(f)+'" title="'+describe(f)+'">'+photo(f.top,'')+'</button>').join('');
 $('thumbnails').onclick=e=>{let b=e.target.closest('button');if(b){selected=+b.dataset.look;update()}};
 $('angle').onclick=e=>{let b=e.target.closest('button');if(b){view=b.dataset.angle;update()}};
 $('divider').oninput=e=>$('wipe').style.setProperty('--p',e.target.value+'%');
 function update(){
   const q=rows[selected];
   setOn('angle','angle',view);setOn('thumbnails','look',selected);
   $('before').src=orig[view];$('before').alt='默认外观 · '+camera[view];
   $('after').src=q[view];$('after').alt=describe(q)+' · '+camera[view];
   $('lookID').textContent='配方 '+pad(q.recipe);
   $('lookValues').innerHTML=[['灯光',names[q.light]],['桌面',names[q.kind]+' · '+q.table],['篮子',names[q.basket]+(q.surface?' · '+q.surface:'')]].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(v)+'</dd></div>').join('')
 }
 update()
}
function csvText(rows){
 const quote=value=>{let x=String(value??'');if(/^\s*[=+@\-\t\r]/.test(x)&&!Number.isFinite(Number(x)))x="'"+x;return '"'+x.replaceAll('"','""')+'"'};
 return '\ufeff'+rows.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n'
}
function downloadRows(label,rows){
 const blob=new Blob([csvText(rows)],{type:'text/csv;charset=utf-8;'}), a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download='PiPER_'+label+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('traincsv').onclick=()=>downloadRows('train_'+T.latestLossStep,[['step','loss','lr_base','lr_action','lr_time_mlp','epoch'],...T.points.map(p=>[p.step,p.loss,p.lr,p.actionLR,p.timeLR,p.epoch])]);
$('collectcsv').onclick=()=>downloadRows('dataset_4400',[['示范序号','商品','编号','物体 X cm','物体 Y cm','篮子 X cm','篮子 Y cm','右臂执行','随机外观','物体偏航角 °','篮子偏航角 °','初始支撑','控制帧数','近臂执行','两物体轮廓间距 mm','物体质量 g','篮子质量 g','灯光','篮子材质','桌面材质'],...C.rows.map((row,i)=>[i,C.assets.find(a=>a.id===row[0]).name,...row])]);
