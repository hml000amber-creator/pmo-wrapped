function pmoRegions(R,kind) {
  const totals=new Map(), add=(k,n)=>{if(n)totals.set(k,(totals.get(k)||0)+n)};
  if(kind==='platform')for(const s of R.meta.sources){
    if(s.id==='api' && Object.keys(s.platforms||{}).length){
      for(const [k,n] of Object.entries(s.platforms))add(k,n);
    }else add(s.id==='api'?'平台未标明':s.name,s.tokens);
  }else for(const m of R.models)add(m.name,m.tokens);
  const classify=k=>{
    if(kind==='platform')return Object.keys(CONFIG.platforms).find(g=>Object.hasOwn(CONFIG.platforms[g],k))||'未归类';
    if(/^(?:deepseek|qwen|glm|kimi|hunyuan|ernie|minimax|doubao|moonshot|spark|yi|智谱|通义千问|豆包|混元|文心一言)(?:[._:\d -]|$)/i.test(k))return '国内';
    if(/^(?:gpt|claude|gemini|codex|openai|mistral|llama|grok|o[134]|sonnet|opus|haiku)(?:[._:\d -]|$)/i.test(k))return '国外';
    return '未归类';
  };
  return [...totals].map(([k,tokens])=>({name:kind==='model'?modelName(k):k,region:classify(k),tokens})).sort((a,b)=>b.tokens-a.tokens);
}
function regionBody(R,kind='platform',selected='全部'){
  const entries=pmoRegions(R,kind), all=R.totals.tokens;
  const groups=['国内','国外','未归类'].map((key,i)=>({key,color:['#00a88e','#416afa','#8292ac'][i],n:entries.reduce((s,x)=>s+(x.region===key?x.tokens:0),0)}));
  const rows=entries.filter(x=>selected==='全部'||x.region===selected);
  const button=(id,title)=>`<button data-dim="${id}" aria-pressed="${id===kind}">按${title}</button>`;
  const amount=rows.reduce((s,x)=>s+x.tokens,0);
  const paint=[['#52ecc2','#00a88e','#00897e'],['#64d9ff','#377eff','#5143e5'],['#c9d7ed','#97abca','#70809f']];
  let start=0;
  const arcs=groups.map(({key,n},i)=>{
    const part=n/all, end=start+part;
    const dash=`${part*100} ${(1-part)*100}`,off=-start*100;
    start=end;
    return `<circle data-arc="${i}" data-share="${part*100}" pathLength="100" stroke-dasharray="${dash}" stroke-dashoffset="${off}" transform="rotate(-90 150 150)" cx="150" cy="150" r="107" stroke="url(#zone-${i})" stroke-width="39" opacity="${key===selected||selected==='全部'?1:.23}" ${tip(key,fI(n)+' Tokens',fPct(part,2))}/>`;
  }).join('');
  const ring=`<div class="pmo-orbit" data-amount="${amount}">
    <svg viewBox="0 0 300 300" role="img" aria-label="${groups.map(g=>g.key+' '+fPct(g.n/all,2)).join('，')}">
    <defs>${paint.map((colors,i)=>`<linearGradient id="zone-${i}" x1=".14" y1="0" x2=".78" y2="1">${colors.map((c,j)=>`<stop offset="${j/2}" stop-color="${c}"/>`).join('')}</linearGradient>`).join('')}
    <radialGradient id="zone-lens" r=".591"><stop offset=".66" stop-color="#fff" stop-opacity=".15"/><stop offset=".693" stop-color="#142465" stop-opacity=".12"/><stop offset=".8" stop-color="#fff" stop-opacity=".015"/><stop offset=".93" stop-color="#fff" stop-opacity=".15"/><stop offset=".98" stop-color="white" stop-opacity=".5"/><stop offset="1" stop-color="white" stop-opacity=".13"/></radialGradient>
    </defs>
    <circle cx="150" cy="150" r="138" fill="#ffffff38" stroke="white" stroke-opacity=".8"/>
    <circle cx="150" cy="150" r="135" fill="none" stroke="#1e56a0" stroke-opacity=".35" pathLength="120" stroke-width="4" stroke-dasharray=".16 .84"/>
    <g fill="none">${arcs}<circle cx="150" cy="150" r="107" stroke="url(#zone-lens)" stroke-width="39" pointer-events="none"/></g>
    <circle cx="150" cy="150" r="82" fill="#ffffff73" stroke="#fff" pointer-events="none"/>
    </svg><div aria-live="polite" aria-atomic="true" aria-label="${selected} ${amount?fI(amount):'无记录'} Tokens"><span>${selected==='全部'?'累计用量':selected}</span><strong>${amount?fT(amount):'—'}</strong><span>Tokens</span></div></div>`;
  return `<div class="reghead"><div class="seg on-${kind}">${button('platform','平台')}${button('model','模型')}</div><button data-zone="全部" aria-pressed="${selected==='全部'}">查看全部</button></div>
  <div class="regviz">${ring}<div class="reggrid">${groups.map(g=>`<button data-zone="${g.key}" aria-pressed="${selected===g.key}" style="--zone:${g.color}"><span>${g.key}</span><b>${g.n?fT(g.n):'—'}</b><small>${g.n?fPct(g.n/all,2):'无记录'}</small><i aria-hidden="true"></i></button>`).join('')}</div></div>
  ${rows.length?matrix([kind==='model'?'模型':'平台','归属','Tokens','总量占比'],rows.map(x=>[x.name,x.region,fI(x.tokens),sourceShare(x.tokens/all)])):'<p>当前分类没有可核验的记录。</p>'}
  <p class="regnote">${kind==='platform'?'按工作台品牌或导入文件标注的平台归类，平台可调用不同地区的模型。':'按可识别的模型系列归类，缺少明确标识的用量单列为未归类。'}两种视角共用同一笔用量，不能相加。归属不代表访问地点或服务器位置。</p>`;
}

function regionChapter(R,D){
  return chapter('PMO','regions','使用分布','国内外平台与模型',card({body:'<div id="region-body">'+regionBody(R)+'</div>'}));
}
function hero(R,D) {
  const t=R.totals,p=fP(t.tokens),dates=R.meta.period?[R.meta.period.start,R.meta.period.end]:[t.firstDay,t.lastDay];
  const cells=[['活跃天数',t.activeDays],['主会话',t.sessions],['项目数',t.projects],['最长连击 · 天',t.longestStreak]];
  return `<section class="cover">${coverAura()}<div class="wrap"><div class="mast">
    <div class="mastcopy">
    <div class="yr" data-year="${D.year}">${D.year}</div><h1>AI 个人年度使用报告</h1>
    <div class="byline"><button id="by" title="修改署名">${esc(CONFIG.nick||'添加昵称')} <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m4 16-1 5 5-1L21 7l-4-4zm10-10 4 4"/></svg></button><span>统计期 ${dates.join(' — ').replaceAll('-','.')}</span></div>
    <div class="actions"><a class="btn primary" href="#share"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v3q0 2 2 2h12q2 0 2-2v-3"/></svg>年度海报</a><button class="btn" id="printnow">导出 PDF</button>
    <button id="pmo-motion" type="button" aria-label="关闭动效"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M3 11v2m4-6v10M12 3v18m5-14v10m4-6v2"/><path class="muteline" d="M3 3l18 18"/></svg></button></div></div>
    ${tideUI(R)}</div>
    <div class="soundboard">${journeyUI(R)}<div class="summary"><div><span>累计用量</span><strong><b data-count="${t.tokens}">${p.v}</b><small>${p.u} Tokens</small></strong></div>${cells.map(([k,v])=>`<div><span>${k}</span><strong>${v?fI(v):'—'}</strong></div>`).join('')}</div>
    </div><p class="sourcecap"><span>${R.meta.sources.map(s=>'<b>'+esc(s.name)+'</b>').join('　/　')}</span><span>含缓存读写和子线程，仅统计可核验记录。</span></p>
    </div></section>`;
}
function yearNotes(R,D){
  const t=R.totals;
  const s=R.meta.sources.slice().sort((x,y)=>y.tokens-x.tokens)[0];
  const notes=[
    [t.activeDays+' 天有用量记录','首笔记录在 '+md(t.firstDay)+'，末笔在 '+md(t.lastDay)+'。平均每个活跃日使用 '+fT(t.tokens/t.activeDays)+' Tokens。最长连续活跃 '+t.longestStreak+' 天，持续到 '+md(t.streakEnd||t.lastDay)+'。'],
    [md(D.busiest.date)+' 是归档用量最高的一天','当日归档 '+fT(D.busiest.tokens)+' Tokens，占总量的 '+fPct(D.busiest.tokens/t.tokens)+'。跨日会话按来源的记录日期归档。'],
    [s.name+' 占用量的 '+fPct(s.tokens/t.tokens),t.timed?'在带时间的指令样本中，'+D.peakHour+' 时到 '+D.peakHour+' 时 59 分的指令最多。':'共记录 '+fI(t.tokens)+' Tokens，未记录的时段留空。']
  ];
  return '<div class="yearnotes">'+notes.map(([h,p])=>`<div><h4>${esc(h)}</h4><p>${esc(p)}</p></div>`).join('')+'</div>';
}
document.addEventListener('click',event=>{
  const arc=event.target.closest('[data-arc]');
  if(arc){document.querySelectorAll('.reggrid [data-zone]')[Number(arc.dataset.arc)]?.click();return}
  const el=event.target.closest('button'); if(!el)return;
  const dlg=$('#nickname-dialog'),inp=$('#nickname');
  if(el.id==='by'){inp.value=CONFIG.nick||'';inp.setCustomValidity('');dlg.showModal();inp.select()}
  if(el.id==='nick-cancel')dlg.close();
  if(el.id==='printnow')window.print();
  if(el.dataset.dim||el.dataset.zone){
    const kind=el.dataset.dim||$('[data-dim][aria-pressed=true]').dataset.dim;
    const zone=el.dataset.zone&&el.getAttribute('aria-pressed')!=='true'?el.dataset.zone:'全部';
    showRegion(state.R,kind,zone);
    $('#region-body [data-'+(el.dataset.dim?'dim':'zone')+'][aria-pressed=true]').focus({preventScroll:true});
  }
});
document.getElementById('nickname').oninput=e=>e.target.setCustomValidity('');
document.getElementById('nick-form').onsubmit=e=>{
  e.preventDefault();
  const input=$('#nickname'),nick=input.value.normalize('NFC').trim().replace(/ +/g,' ');
  if(!nick||[...nick].length>20||/[\p{Cc}\p{Cf}]/u.test(nick)){
    input.setCustomValidity('请输入 1 至 20 字的昵称，不含控制字符'); input.reportValidity();return;
  }
  CONFIG.nick=nick;$('#nickname-dialog').close();mount(cur,$('#source-select')?.value||'');
};

// Local report motion. No clock, sound or network is needed to read the data.
const mediaMotion=matchMedia('(prefers-reduced-motion: reduce)');
let motionOff=mediaMotion.matches, disposeReplay, pauseReplay, releaseCharts, animateStats, regionFrame=0;
function motionPreference(){
  document.documentElement.classList.toggle('quiet',motionOff);
  const btn=document.getElementById('pmo-motion');
  if(!btn)return;
  btn.setAttribute('aria-pressed',String(!motionOff));
  btn.title=motionOff?'开启动效':'关闭动效';
  btn.setAttribute('aria-label',btn.title);
  
  if(motionOff){
    pauseReplay?.();animateStats?.();
    document.querySelectorAll('#app .reveal').forEach(n=>n.classList.add('in'));
    document.querySelectorAll('#app .card').forEach(n=>n.classList.remove('arrive'));
    document.querySelectorAll('#app .regviz *').forEach(n=>n.getAnimations().forEach(a=>a.finish()));
  }
}
mediaMotion.addEventListener('change',e=>{motionOff=e.matches;motionPreference()});
document.addEventListener('click',e=>{if(e.target.closest('#pmo-motion')){motionOff=!motionOff;motionPreference()}});
function journey(R){
  const rows=R.daily.filter(d=>d.tokens>0);
  if(!rows.length)return [];
  const byDay=new Map(rows.map(d=>[d.date,d.tokens])),start=pd(R.meta.period?.start||rows[0].date),last=pd(R.meta.period?.end||rows.at(-1).date);
  let cumulative=0,monthTotal=0;
  const data=[];
  for(const dt=new Date(start);dt<=last;dt.setDate(dt.getDate()+1)){
    if(dt.getDate()===1)monthTotal=0;
    const key=dk(dt),n=byDay.get(key)||0;
    cumulative+=n;monthTotal+=n;
    data.push({key,n,cumulative,monthTotal,month:dt.getMonth()+1,day:dt.getDate()});
  }
  return data;
}
function journeyUI(R){
  const ds=journey(R);if(ds.length<2)return '';
  const max=Math.max(...ds.map(p=>p.n)), last=ds.length-1;
  const bars=ds.map((p,i)=>{
    const value=42*p.n/max, x=(i+.5)*960/ds.length;
    return `<line x1="${x}" x2="${x}" y1="${49-(p.n?Math.max(2,value):0)}" y2="49" stroke-width="${Math.min(7,520/ds.length)}" stroke-linecap="round" opacity="${p.n?1:.23}"/>`;
  }).join('');
  return `<section class="journey" aria-label="年度用量回放">
  <button class="go-year" aria-label="播放年度回放"><i><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path class="jplay" d="M6 5.4C6 3.8 7.6 3 9 3.8l11 6.6c1.25.75 1.25 2.45 0 3.2L9 20.2C7.6 21 6 20.2 6 18.6z"/><path class="jpause" d="M5 5Q5 4 6 4H9Q10 4 10 5V19Q10 20 9 20H6Q5 20 5 19ZM14 5Q14 4 15 4H18Q19 4 19 5V19Q19 20 18 20H15Q14 20 14 19Z"/></svg></i><span>年度回放</span></button>
  <div class="music"><svg viewBox="0 0 960 60" preserveAspectRatio="none" aria-hidden="true"><defs>
  <linearGradient id="wave-color" gradientUnits="userSpaceOnUse" x1="0" x2="960"><stop stop-color="#67efcc"/><stop offset=".3" stop-color="#60f6ff"/><stop offset=".58" stop-color="#79bcff"/><stop offset=".85" stop-color="#ccb2ff"/><stop offset="1" stop-color="#ffb3f7"/></linearGradient>
  <g id="sound-steps">${bars}</g><clipPath id="time-crop"><rect id="travel" width="960" height="60"/></clipPath>
  </defs><use href="#sound-steps" stroke="#d3edff" opacity=".23"/><use href="#sound-steps" stroke="url(#wave-color)" clip-path="url(#time-crop)"/></svg>
  <i></i><input type="range" min="0" max="${last}" value="${last}" step="1" aria-label="拖动查看每天的归档用量"></div>
  <div class="journey-readout"><span></span><b></b></div></section>`;
}
function bindJourney(R){
  const hub=$('.journey');if(!hub)return;
  const ds=journey(R),last=ds.length-1,input=$('.music input'),clock=$('.journey-readout'),button=$('.go-year'),trail=$('#travel'),music=$('.music');
  const trend=$('.tide');
  let request=0,playing=false,started=0,startIndex=0,idx=last;
  const duration=Math.max(5000,Math.min(12000,ds.length*70));
  function update(i){
    const p=ds[i];idx=i;
    input.value=i;
    trend?.follow?.(p.key);
    const pos=(i+.5)/ds.length;
    music.style.setProperty('--pos',pos*100+'%');
    trail.setAttribute('width',(i+1)*960/ds.length);
    clock.children[0].textContent=pad(p.month)+'.'+pad(p.day)+'　当月累计 '+(p.monthTotal?fT(p.monthTotal):'—');
    clock.children[1].textContent=i===last?(p.n?'当日用量 '+fT(p.n):'当日无记录'):'年内累计 '+fT(p.cumulative);
    const label=p.key+'，'+(p.n?'当天 '+fI(p.n)+' Tokens':'当天无记录')+'，当月累计 '+fI(p.monthTotal)+'，年内累计 '+fI(p.cumulative)+' Tokens';
    input.setAttribute('aria-valuetext',label);
    music.dataset.t=p.key+'|'+(p.n?fI(p.n)+' Tokens':'当日无记录')+'|年内累计 '+fT(p.cumulative);
  }
  if(trend)trend.seek=key=>{
    const i=ds.findIndex(d=>d.key===key);
    if(i>=0){update(i);pause()}
  };
  function pause(){
    cancelAnimationFrame(request);playing=false;hub.classList.remove('playing');
    button.setAttribute('aria-label',idx===last?'播放年度回放':'继续年度回放');
    button.lastChild.textContent=idx===last?'年度回放':'继续播放';
  }
  function step(t){
    const i=Math.min(last,startIndex+Math.floor(Math.max(0,t-started)*last/duration));
    if(i!==idx)update(i);
    if(i>=last)pause();else request=requestAnimationFrame(step);
  }
  button.onclick=()=>{
    if(playing){pause();return}
    if(idx===last)update(0);
    startIndex=idx;started=performance.now();playing=true;hub.classList.add('playing');
    button.lastChild.textContent='暂停播放';button.setAttribute('aria-label','暂停年度回放');request=requestAnimationFrame(step);
  };
  music.style.setProperty('--barMargin',50/ds.length+'%');
  function previewDay(i){
    const r=music.getBoundingClientRect(),p=ds[i];
    music.dataset.t=p.key+'|'+(p.n?fI(p.n)+' Tokens':'当日无记录')+'|年内累计 '+fT(p.cumulative);
    showTip(music,r.left+r.width*(i+.5)/ds.length,r.top-136);
    tipEl.style.top=Math.max(5,r.top-tipEl.offsetHeight-10)+'px';
  }
  function pointerDay(e){
    const r=music.getBoundingClientRect();
    return Math.min(last,Math.max(0,Math.floor((e.clientX-r.left)*ds.length/r.width)));
  }
  input.oninput=()=>{update(+input.value);pause();previewDay(idx)};
  input.onpointerdown=e=>{pause();previewDay(pointerDay(e))};
  input.onpointermove=e=>{if(e.pointerType!=='touch'&&!playing&&!e.buttons)previewDay(pointerDay(e))};
  input.onpointerleave=e=>{if(e.pointerType!=='touch')tipEl.classList.remove('on')};
  input.onblur=()=>tipEl.classList.remove('on');
  const watch=new IntersectionObserver(entries=>{if(!entries.at(-1).isIntersecting&&playing)pause()});
  watch.observe(hub);
  const visibility=()=>{if(document.hidden)pause()};
  document.addEventListener('visibilitychange',visibility);update(last);
  pauseReplay=pause;disposeReplay=()=>{pauseReplay=null;watch.disconnect();cancelAnimationFrame(request);document.removeEventListener('visibilitychange',visibility)};
}
function showRegion(R,kind,zone){
  const host=$('#region-body'),prev=$('.pmo-orbit'),prior=+(prev.dataset.shown||prev.dataset.amount);
  const old=new Map([...host.querySelectorAll('[data-arc]')].map(n=>[n.dataset.arc,{share:parseFloat(n.getAttribute("stroke-dasharray")),opacity:+n.getAttribute('opacity')}]));
  const before=host.querySelector('[data-dim][aria-pressed=true]').dataset.dim;
  host.innerHTML=regionBody(R,kind,zone);
  const ring=$('.pmo-orbit'),after=+ring.dataset.amount,num=ring.querySelector('strong');
  tipEl.classList.remove('on');cancelAnimationFrame(regionFrame);
  if(motionOff)return;
  const arcs=[...ring.querySelectorAll('[data-arc]')].map(c=>({c,start:old.get(c.dataset.arc),end:+c.dataset.share,opacity:+c.getAttribute('opacity')}));
  const t=performance.now();
  const next=now=>{
    if(!ring.isConnected)return;
    const x=motionOff?1:Math.min(1,Math.max(0,(now-t)/620)),f=1-Math.pow(1-x,4);let off=0;
    for(const {c,start,end,opacity} of arcs){
      const length=x===1?end:start.share+(end-start.share)*f;
      c.setAttribute('stroke-dasharray',length+' '+Math.max(0,100-length));
      c.setAttribute('stroke-dashoffset',-off);off+=length;
      c.setAttribute('opacity',start.opacity+(opacity-start.opacity)*f);
    }
    ring.dataset.shown=String(Math.round(prior+(after-prior)*f));
    if(prior!==after)num.textContent=x===1?(after?fT(after):'—'):fT(Math.round(prior+(after-prior)*f));
    if(x<1)regionFrame=requestAnimationFrame(next);
  };
  next(t);
  const shift={duration:450,easing:'cubic-bezier(.2,.85,.25,1)',fill:'backwards'};
  if(before!==kind){
    host.querySelector('.reghead .seg').classList.add('move-to-'+kind);
    host.querySelectorAll('.reggrid b,.reggrid small').forEach(n=>n.animate([{transform:'translateY(8px)',opacity:.45},{transform:'none',opacity:1}],shift));
  }
  host.querySelectorAll('tbody tr').forEach((n,i)=>n.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{...shift,delay:Math.min(i,6)*32}));
}
function prepareMotion(){
  disposeReplay?.();disposeReplay=null;releaseCharts?.();animateStats?.();
  cancelAnimationFrame(regionFrame);
}
function bindMotion(R){
  motionPreference();if(R){bindJourney(R);bindTide(R)}
  const reveal=new IntersectionObserver(entries=>{
    for(const {isIntersecting,target} of entries){
      if(!isIntersecting)continue;
      reveal.unobserve(target);
      target.classList.add('in');
      if(!motionOff&&target.matches('.card')){
        target.querySelectorAll('.column, .rb-track i').forEach((el,i)=>el.style.setProperty('--stagger',Math.min(280,i*16)+'ms'));
        target.classList.add('arrive');
        setTimeout(()=>target.classList.remove('arrive'),1400);
      }
    }
  },{rootMargin:'0px 0px -2% 0px'});
  document.querySelectorAll('#app .reveal').forEach(n=>reveal.observe(n));
  releaseCharts=()=>reveal.disconnect();
  const cn=$('[data-count]');
  if(!motionOff&&cn){
    const goal=+cn.dataset.count,start=performance.now(), p=fP(goal),div=p.u==='亿'?1e8:p.u==='万'?1e4:1,dec=(p.v.split('.')[1]||'').length;
    let id;
    function tick(t){
      const k=Math.min(1,Math.max(0,(t-start)/1120)),v=goal*(1-Math.pow(1-k,4));
      cn.textContent=k===1?p.v:div===1?fI(v):(v/div).toFixed(dec);
      if(k<1)id=requestAnimationFrame(tick);
    }
    animateStats=()=>{cancelAnimationFrame(id);cn.textContent=p.v};
    id=requestAnimationFrame(tick);
  }
}
document.addEventListener('pointermove',e=>{
  if(motionOff||e.pointerType!=='mouse')return;
  const el=e.target.closest('.reggrid button,.journey,.summary,.actions .btn');
  if(!el)return;
  const r=el.getBoundingClientRect();
  el.style.setProperty('--px',e.clientX-r.left+'px');
  el.style.setProperty('--py',e.clientY-r.top+'px');
});

function coverAura(){
  const bands=Array.from({length:51},(_,i)=>{
    const t=i/50;
    return `<path d="M-48 ${350+180*t}C255 ${645-240*t} 476 ${274+212*t} 806 ${377+16*t} S1240 ${670-400*t} 1520 ${30+281*t}" opacity="${.11+.35*t*t}" stroke-width="${i%10===0?1.4:.62}"/>`;
  }).join('');
  return `<svg class="cover-aura" viewBox="0 0 1440 760" preserveAspectRatio="none" aria-hidden="true"><defs>
    <linearGradient id="ambient"><stop stop-color="#19ffcd"/><stop offset=".25" stop-color="#44cdfa" stop-opacity=".1"/><stop offset=".44" stop-color="#4688ff" stop-opacity=".64"/><stop offset=".67" stop-color="#7a33ff" stop-opacity=".08"/><stop offset="1" stop-color="#e999ff"/></linearGradient>
    </defs><g fill="none" stroke="url(#ambient)">${bands}</g></svg>`;
}

// Calendar ranges are identical to the report: Monday through Sunday, clipped at both ends.
function usageBands(R){
  const days=journey(R), weekly=days.length>35, rows=[], byDate=new Map();
  for(const d of days){
    if(!rows.length||!weekly||pd(d.key).getDay()===1)rows.push({from:d.key,n:0,sources:[],index:rows.length});
    const b=rows.at(-1);
    b.to=d.key;b.span=(b.span||0)+1;b.n+=d.n;byDate.set(d.key,b);
  }
  for(const s of R.meta.sources||[]){
    const counts=new Map();
    for(const d of s.daily||[])if(d.tokens>0){
      const b=byDate.get(d.date);if(b)counts.set(b,(counts.get(b)||0)+d.tokens);
    }
    for(const [b,n] of counts)b.sources.push({name:s.name,n});
  }
  for(const b of rows)b.sources.sort((a,b)=>b.n-a.n);
  return {rows,byDate,unit:weekly?'周':'日'};
}
function tideUI(R){
  const {rows,unit}=usageBands(R);
  if(!rows.length)return '';
  const max=Math.max(...rows.map(d=>d.n));
  const x=i=>30+620*(i+.5)/rows.length, y=i=>288-162*rows[i].n/max;
  const curve=(xs,ys)=>{
    let d='M'+xs[0]+' '+ys[0];
    const slope=ys.map((v,i)=>{
      const a=v-ys[i-1],b=ys[i+1]-v;
      return a*b>0?2*a*b/(a+b):0;
    });
    const r=n=>Math.round(n*10)/10;
    for(let i=1;i<xs.length;i++){
      const w=(xs[i]-xs[i-1])/3;
      d+=`C${r(xs[i-1]+w)} ${r(ys[i-1]+slope[i-1]/3)} ${r(xs[i]-w)} ${r(ys[i]-slope[i]/3)} ${r(xs[i])} ${r(ys[i])}`;
    }
    return d;
  };
  const xs=[30,...rows.map((_,i)=>x(i)),650],ys=[y(0),...rows.map((_,i)=>y(i)),y(rows.length-1)];
  const outline=curve(xs,ys);
  const long=rows.length>12;
  let ticks=[],prev=-100;
  rows.forEach((b,i)=>{
    const m=+b.from.slice(5,7);
    if(unit==='周'?(!i||m!==+rows[i-1].from.slice(5,7)):(i%Math.ceil(rows.length/5)===0)){
      if(x(i)>prev+74){ticks.push([x(i),unit==='周'?m+'月':md(b.from)]);prev=x(i)}
    }
  });
  const grid=ticks.map(([a,t])=>`<path d="M${a} 142V304" stroke="#c2dbff" stroke-opacity=".30" stroke-dasharray="3 6"/><text x="${a}" y="333" font-size="17" text-anchor="middle" style="fill:#38577b">${t}</text>`).join('');
  const colors=(id,cs)=>`<linearGradient id="${id}">${cs.map((c,i)=>`<stop offset="${i/(cs.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const lines=Array.from({length:43},(_,i)=>{
    const t=(i+1)/44;
    const lines=ys.map((v,j)=>{
      const offset=Math.sin(j*.54-t*3.45);
      return Math.round(v*(1-t)+303*t+offset*Math.sin(t*Math.PI)*Math.min(29,(303-v)*.29));
    });
    return `<path d="${curve(xs,lines)}" stroke="${i%5===0?'#ffffff':'#c8fcff'}" opacity="${.14+.24*(1-t)}" stroke-width="${i%5===0?1.45:.8}"/>`;
  }).join('');
  return `<section class="tide" aria-label="各工作台${unit}用量时间轴">
   <div class="tide-copy"><div class="tide-period"><span></span><b></b></div>
   <div class="tide-total"></div></div><div class="tide-sources"></div>
   <div class="tide-plot"><svg viewBox="0 0 680 350" aria-hidden="true">
    <defs>
     ${colors('tideSurface',['#39d899','#04cfc4','#1abef1','#3388ff','#5154f8','#9742f6','#dc65ed'])}
     ${colors('tideEdge',['#00a871','#00bbc6','#136df4','#5946fa','#b532ec'])}
     <linearGradient id="tideShade" x2=".08" y2="1"><stop stop-color="#eaffff" stop-opacity=".1"/><stop offset=".55" stop-color="#0f15bb" stop-opacity=".13"/><stop offset=".82" stop-color="#d5faff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity=".79"/></linearGradient>
     <linearGradient id="tideBlur" x2="0" y2="1"><stop stop-color="white"/><stop offset=".83" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
     <mask id="tideMask"><rect x="0" y="0" width="680" height="305" fill="url(#tideBlur)"/></mask>
     <path id="tidePath" d="${outline}"/>
     <path id="tideBody" d="${outline}L650 305H30Z"/>
    </defs>
    ${grid}
    <g class="tide-rise">
     <g mask="url(#tideMask)">
     <use href="#tideBody" fill="url(#tideSurface)" opacity=".22" transform="translate(14 -12)"/>
     ${Array.from({length:14},(_,i)=>`<use href="#tidePath" stroke="url(#tideSurface)" stroke-width="2.2" transform="translate(${i} ${-i*.86})" opacity=".52" fill="none"/>`).join('')}
     <use href="#tidePath" stroke="#cffbff" stroke-width="1.6" opacity=".65" transform="translate(14 -12)" fill="none"/>
     <use href="#tideBody" fill="url(#tideSurface)" opacity=".42" transform="translate(8 -8)"/>
     <use href="#tideBody" fill="url(#tideSurface)" opacity=".91"/>
     <use href="#tideBody" fill="url(#tideShade)"/>
     <g fill="none">${lines}</g></g>
     <use href="#tidePath" stroke="#fff" stroke-opacity=".91" stroke-width="4.5" fill="none"/>
     <use href="#tidePath" stroke="url(#tideEdge)" stroke-width="2.1" fill="none"/>
     <g class="tide-points">${rows.map((b,i)=>`<circle cx="${x(i)}" cy="${y(i)}" r="${long?3:4}" fill="white" stroke="#6182e2" stroke-width="1"/>`).join('')}</g>
    </g>
    <g class="tide-pin"><line stroke="#2556e4" stroke-width="1.7" stroke-dasharray="3 4"/><circle class="pulse" r="17" fill="#334dff33"/><circle r="9.5" fill="#344aff" stroke="#fff" stroke-width="4"/></g>
   </svg>
   <input type="range" aria-label="按${unit}查看工作台用量" min="0" max="${rows.length-1}" step="1" ${rows.length<2?'disabled':''}>
   </div>
   </section>`;
}
function bindTide(R){
  const host=$('.tide');if(!host)return;
  const {rows,unit,byDate}=usageBands(R),peak=rows.reduce((a,b)=>a.n>=b.n?a:b), field=$('input',host),pin=$('.tide-pin',host);
  const inset=(30+310/rows.length)/680;
  field.style.left='calc('+100*inset+'% - 0.5px)';
  field.style.width='calc('+100*(1-2*inset)+'% + 1px)';
  let current=null;
  const series=host.querySelectorAll('.tide-points circle');
  function show(b){
    if(!b||b===current)return;
    current=b;
    const i=b.index;
    const mark=series[i];
    const x=+mark.getAttribute('cx'),y=+mark.getAttribute('cy');
    pin.setAttribute('transform',`translate(${x} ${y})`);
    $('line',pin).setAttribute('y2',303-y);
    const fmt=v=>v.slice(5).replace('-','.');
    const label=b.from===b.to?fmt(b.from):fmt(b.from)+' — '+fmt(b.to);
    const stat=unit==='周'&&b.span<7?b.span+' 天累计':unit+'用量'+(b===peak&&rows.length>1?'峰值':'');
    $('.tide-period span',host).textContent=label;
    $('.tide-period b',host).textContent=stat;
    $('.tide-total',host).innerHTML=b.n?fT(b.n)+' <small>Tokens</small>':'无记录';
    const dots=['#72f7e0','#78bcff','#e3acff','#ffc589','#9ff796'];
    const names=b.sources.map(s=>s.name+' '+fI(s.n));
    const split=b.sources.length>3?[...b.sources.slice(0,2),{name:'其他 '+(b.sources.length-2)+' 个',n:b.sources.slice(2).reduce((sum,s)=>sum+s.n,0)}]:b.sources;
    $('.tide-sources',host).innerHTML=split.map(s=>`<div style="--dot:${dots[(R.meta.sources||[]).findIndex(item=>item.name===s.name)%dots.length]||'#d2dfff'}"><span>${esc(s.name)}</span><b>${fPct(s.n/b.n,1)}</b></div>`).join('');
    field.value=i;
    field.setAttribute('aria-valuetext',label+' '+stat+' '+fI(b.n)+' Tokens '+names.join('，'));
    field.title=label+'　'+fI(b.n)+' Tokens'+(names.length?'\n'+names.join('\n'):'');
  }
  host.follow=key=>{selected=byDate.get(key);show(selected)};
  let selected=peak;
  const select=()=>{pauseReplay?.();selected=rows[+field.value];show(selected);host.seek?.(selected.to)};
  field.oninput=select;
  field.onclick=select;
  field.onpointermove=e=>{
    if(e.pointerType!=='mouse'||e.buttons||$('.journey.playing'))return;
    const box=field.getBoundingClientRect();
    show(rows[Math.min(rows.length-1,Math.max(0,Math.round((e.clientX-box.left-.5)/Math.max(1,box.width-1)*(rows.length-1))))]);
  };
  field.onpointerleave=e=>{if(e.pointerType==='mouse'&&!e.buttons&&!$('.journey.playing'))show(selected)};
  show(peak);
}

function personaPanel(R,D){
  const p=D.persona;
  const dial=pmoDayDial({cx:400,cy:400,r:396,year:D.year,period:R.meta.period,activeDays:R.totals.activeDays,days:R.daily});
  const name=PUBLIC?.nickname||CONFIG.nick||'我';
  const caption=R.daily.some(d=>d.tokens>0)?'从 1 月 1 日顺时针读，亮线越长，当天用量越高。':'逐日用量未公开，仅显示活跃天数。';
  const line=esc(p.line).replace('，其中','，<br class="character-break">其中');
  return `<section class="s12 character reveal"><div class="character-copy">
    <div>${esc(name)}　/　${D.year}${p.dim?'　·　'+esc(p.dim)+'最突出':''}</div>
    <h3>${esc(p.title)}</h3><p>${line}</p>
    </div><figure><svg viewBox="0 0 800 800" role="img" aria-label="${R.totals.activeDays} 个活跃日">${dial}</svg>
    <figcaption>${caption}</figcaption></figure></section>`;
}
