function pmoPrint(R,D){
  const t=R.totals, yr=D.year, total=t.tokens;
  const tail=s=>s.replaceAll('-','.');
  const actual=tail(t.firstDay)+' — '+tail(t.lastDay);
  const span=R.meta.period?tail(R.meta.period.start)+' — '+tail(R.meta.period.end):actual;
  const nick=esc(CONFIG.nick||'我的年度回顾');
  const short=(s,n=24)=>esc(Array.from(s).length>n?Array.from(s).slice(0,n-1).join('')+'…':s);
  const months=Array.from({length:12},(_,i)=>R.daily.filter(d=>+d.date.slice(5,7)===i+1).reduce((a,d)=>a+d.tokens,0));
  const max=Math.max(...months),peak=months.indexOf(max)+1;
  const note=(title,line)=>`<div class="ppnote"><strong>${title}</strong><p>${line}</p></div>`;
  const sheet=(i,label,body)=>`<section class="ppage pp${i}"><div class="pphead"><img src="${PMO_LOGO}" alt="PMO前沿 · 中国 PMO 与 PM 社区"><span>${label}</span></div>${body}<div class="ppfoot"><span>PMO前沿　/　${yr} AI 个人年度使用报告</span><b>0${i}　/　03</b></div></section>`;
  const cells=rows=>`<div class="ppcells">${rows.map(([key,v,unit])=>`<div><span>${key}</span><b>${v}<small>${unit||''}</small></b></div>`).join('')}</div>`;
  const art=`<svg class="ppribbon" viewBox="0 0 800 350" aria-hidden="true">
    <defs><linearGradient id="pp-flow" gradientUnits="userSpaceOnUse" x1="0" x2="800" y1="150" y2="210">
    <stop stop-color="#00a08e"/><stop offset=".28" stop-color="#7dbf33"/><stop offset=".49" stop-color="#22b6b5"/><stop offset=".66" stop-color="#3488dc"/><stop offset=".83" stop-color="#6055bb"/><stop offset="1" stop-color="#920485"/></linearGradient></defs>
    <g transform="translate(0 58) scale(1 .82)" stroke="url(#pp-flow)" stroke-width="1.1" fill="none">${Array.from({length:96},(_,i)=>{
    const f=i/95,m=Math.sin(Math.PI*f);
    return `<path opacity="${.48+m*.35}" d="M -55 ${105+f*164} C ${160-50*f} ${-124+260*f} ${220+210*f} ${505-170*f} ${465+46*f} ${184-m*94} C ${465+46*f+.42*(245-164*f)} ${184-m*94+.42*(-321-m*94+170*f)} ${694-f*108} ${-31+325*f} 860 ${85+f*192}"/>`;
   }).join('')}</g></svg>`;
  const p1=sheet(1,'AI  /  ANNUAL REVIEW',`
    <div class="ppyear">${yr}</div><h1>AI 个人年度使用报告</h1>
    <div class="ppowner"><i></i>${nick}　·　${esc(D.persona.title)}</div>
    <p class="ppcaption">${esc(D.persona.line)}</p>
    ${art}
    <div class="ppsum"><span>年度用量　/　TOKENS</span><strong>${fT(total)}</strong><p>${fI(total)} Tokens　 ·　统计期 ${span}</p></div>
    ${cells([['活跃天数',fI(t.activeDays),'天'],['最长连续活跃',fI(t.longestStreak),'天'],['主会话',t.sessions?fI(t.sessions):'—',t.sessions?'次':''],['项目数',t.projects?fI(t.projects):'—',t.projects?'个':'']])}`);
  const chart=months.map((v,i)=>`<div><div class="ppcol"><i style="height:${v?Math.max(1,v/max*100):0}%;${v===max?'background:#126b75':''}"></i></div><span>${i+1}月</span></div>`).join('');
  const ticks=months.map((n,i)=>`<div><span>${i+1} 月</span><b>${n?fT(n):'—'}</b></div>`).join('');
  const p2=sheet(2,'01　/　使用节奏',`
    <div class="ppintro"><span>USAGE PATTERNS</span><h2>${peak} 月的归档用量最高</h2>
    <p>当月合计 <b>${fT(max)} Tokens</b>，占已记录总量的 <b>${fPct(max/total)}</b>。</p></div>
    <h3>月度用量 <small>单位　Tokens</small></h3>
    <div class="ppchart">${chart}</div><div class="ppticks">${ticks}</div>
    ${cells([['活跃日均用量',fT(total/t.activeDays)],['单日归档峰值',fT(D.busiest.tokens)],['指令样本',t.prompts?fI(t.prompts):'—'],['工具调用',t.toolCalls?fI(t.toolCalls):'—']])}
    ${note('单日峰值出现在 '+tail(D.busiest.date),`当天归档 ${fI(D.busiest.tokens)} Tokens，约占总量的 ${fPct(D.busiest.tokens/total)}。${t.timed?'在有时间记录的指令样本中，'+String(D.peakHour).padStart(2,'0')+' 点至 '+String(D.peakHour).padStart(2,'0')+' 点 59 分最活跃。':'没有带时间的指令样本，无法判断一天中最忙的时段。'}`)}
    <div class="ppmethod">本页按记录日期归档。无记录月份用横线表示。活跃日均值仅以有用量的 ${t.activeDays} 天计算。${R.quality?.['会话汇总']?'其中 '+fPct(R.quality['会话汇总']/total)+' 的年度用量按会话创建日归档，跨日会话可能使峰值集中。':''}</div>`);
  const region=(kind,label)=>{
    const rows=pmoRegions(R,kind);
    const groups=['国内','国外','未归类'].map((name,i)=>({name,v:rows.filter(x=>x.region===name).reduce((a,x)=>a+x.tokens,0),c:['#008777','#4360cb','#8793aa'][i]}));
    return `<div class="ppregion"><h4>${label}</h4><div class="pptrack">${groups.map(g=>`<i style="background:${g.c};width:${100*g.v/total}%"></i>`).join('')}</div>
      ${groups.map(g=>`<div class="pprow"><span><i style="background:${g.c}"></i>${g.name}</span><b>${g.v?fT(g.v):'—'}</b><span>${g.v?sourceShare(g.v/total):"—"}</span></div>`).join('')}</div>`;
  };
  const rank=(list,title)=>`<div class="pprank"><h4>${title}</h4>${list.slice(0,5).map((r,i)=>`<div class="pprankrow"><small>0${i+1}</small><span>${short(r.name,21)}</span><b>${fPct(r.tokens/total)}</b></div>`).join('')}</div>`;
  const plat=pmoRegions(R,'platform').filter(e=>e.tokens>0).sort((a,b)=>b.tokens-a.tokens);
  const models=R.models.filter(m=>m.tokens).map(m=>({name:modelName(m.name),tokens:m.tokens})).sort((a,b)=>b.tokens-a.tokens);
  const p3=sheet(3,'02　/　平台与模型',`
    <div class="ppintro"><span>PLATFORMS &amp; MODELS</span><h2>用量来自哪些平台和模型？</h2>
    <p>按平台和按模型分别统计，两个视角都以 <b>${fI(total)} Tokens</b> 为基数。</p></div>
    <h3>国内外用量分布 <small>单位　Tokens</small></h3>
    <div class="pppair">${region('platform','按平台归属')}${region('model','按模型归属')}</div>
    <h3>用量占比 <small>各列最多展示五项</small></h3>
    <div class="pppair">${rank(plat,'平台')}${rank(models,'模型')}</div>
    ${note('如何理解两组数据','一个平台可以调用多个模型，两组数字不能相加。缺少可靠归属的信息单列为未归类。横线表示没有可核验记录。')}
    <div class="ppmethod">用量记录首末日　${actual}　·　${R.meta.sources.length} 个用量来源。<br>合计含已记录的缓存与子线程用量。仅覆盖本次读取或导入的记录，无法代表全部账号的账单。</div>`);
  return p1+p2+p3;
}
