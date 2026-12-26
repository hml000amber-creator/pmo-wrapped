// Jan 1 is at 12 o'clock, then one ray per calendar day clockwise.
// The muted common track is decorative. Only positive records add a lit ray.
// Length above the common track uses a square-root scale relative to the peak.
function pmoDayDial({cx,cy,r,year,period,activeDays,days}) {
  const y=Number(year), x=Number(cx), z=Number(cy), radius=Number(r);
  if(![x,z,radius].every(Number.isFinite) || radius<=0 || !Number.isInteger(y) || y<1000 || y>9999)return '';
  const first=Date.UTC(y,0,1), count=period?1+(Date.parse(period.end)-first)/86400000:(Date.UTC(y+1,0,1)-first)/86400000;
  const values=new Float64Array(count);
  for(const row of Array.isArray(days)?days:[]){
    const d=row?.date, n=Number(row?.tokens);
    if(typeof d!=='string'||!/^\d{4}-\d\d-\d\d$/.test(d)||!Number.isFinite(n)||n<=0)continue;
    const stamp=Date.parse(d+'T00:00:00Z'), i=(stamp-first)/86400000;
    if(i>=0&&i<count&&new Date(stamp).toISOString().slice(0,10)===d)values[i]+=n;
  }
  const peak=Math.max(...values), lit=values.reduce((a,n)=>a+(n>0),0);
  const valid=Number.isInteger(activeDays)&&activeDays>=0&&activeDays<=count;
  const display=valid?activeDays:lit||'—';
  const circle=(n,c,o,w=1)=>`<circle r="${n}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`;
  const ray=(f,inner,outer)=>{
    const angle=2*Math.PI*f, a=Math.sin(angle), b=-Math.cos(angle);
    const point=n=>(a*n).toFixed(2)+' '+(b*n).toFixed(2);
    return 'M'+point(inner)+'L'+point(outer);
  };
  const stops=[[84,248,195],[78,225,255],[102,166,255],[149,139,255],[223,194,255]];
  function spectral(t){
    const v=t*(stops.length-1),j=Math.min(stops.length-2,Math.floor(v));
    return '#'+stops[j].map((a,k)=>Math.round(a+(stops[j+1][k]-a)*(v-j)).toString(16).padStart(2,'0')).join('');
  }
  let base='', major='', minor='', sparks='', shimmer='', edge='', index=0;
  for(let i=0;i<60;i++){
    if(i%5===0)major+=ray(i/60,384,398);
    else minor+=ray(i/60,390,396);
  }
  for(let i=0;i<count;i++){
    const n=values[i], f=i/count;
    if(!n){base+=ray(f,226,294);continue;}
    const c=spectral(lit===1?.33:index/(lit-1)), end=294+77*Math.sqrt(n/peak);
    sparks+='<path d="'+ray(f,226,end)+'" stroke="'+c+'"/>';
    shimmer+=ray(f,226,232);
    edge+=ray(f,end-2,end);
    index++;
  }
  const desc=lit?'一月一日起顺时针排列，亮线为有用量的日期，超出底环的长度按每日用量的平方根缩放。':'无可用的逐日明细。';
  return `<g transform="translate(${x} ${z}) scale(${radius/400})" role="img" aria-label="${y} 年活跃天数 ${display}。${desc}">
    ${circle(391,'#99beff',.28,1.25)}${circle(378,'#b9dcff',.15)}
    ${circle(340,'#99beff',.1)}${circle(294,'#a1d6ff',.12)}
    <g fill="none" stroke-linecap="round">
      <path d="${minor}" stroke="#99b4e1" opacity=".6" stroke-width="1.6"/>
      <path d="${major}" stroke="#dbeeff" opacity=".92" stroke-width="1.8"/>
      <path d="${base}" stroke="#829ecd" opacity=".35" stroke-width="2.8"/>
      <g stroke-width="3.05">${sparks}</g>
      <path d="${shimmer}" stroke="#e2fffc" opacity=".28" stroke-width="2.5"/>
      <path d="${edge}" stroke="#ffffff" opacity=".55" stroke-width="2.7"/>
    </g>
    ${circle(213,'#98d9ff',.58,1.3)}${circle(201,'#9fbdff',.23)}${circle(187,'#a8c9ff',.13)}
    <g text-anchor="middle" font-family="Arial,'PingFang SC','Microsoft YaHei','Noto Sans CJK SC',sans-serif">
      <text y="14" fill="#ffffff" font-size="114" font-weight="700" letter-spacing="-4">${display}</text>
      <text y="80" fill="#d6e5ff" font-size="31" font-weight="600" letter-spacing="3">活跃天数</text>
    </g>
  </g>`;
}

export function posterSvg(sub, format='mobile', rank=null, code=null) {
  const wide=format==='desktop', W=wide?1920:1080, H=wide?1080:1920, T=sub.totals;
  const x=wide?100:72, right=W-x, ink='#f6f9ff', muted='#bdcee8';
  const xml = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const number = n => !n ? '—' : Math.round(n).toLocaleString('en-US');
  const em = s => Array.from(String(s)).reduce((sum,c)=>sum+(/[^\x00-\x7f]|[WMw@]/.test(c)?1.055:/[ .:il]/.test(c)?.35:.675),0);
  const fit = (s,w,size) => Math.min(size, w/Math.max(1,em(s)));
  const text = (a,b,s,size,weight=500,color=ink,align='start',spacing=0) =>
    `<text x="${a}" y="${b}" text-anchor="${align}" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing}" fill="${color}">${xml(s)}</text>`;
  const rect = (x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const gradient = (id,colors,dir='')=>`<linearGradient id="${id}" ${dir}>${colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')}</linearGradient>`;

  const scope=sub.sources?.length===1?sub.sources[0]:sub.sources?.length?sub.sources.length+' 个工作台':'全部工作台';
  const title=sub.year+' AI 个人年度使用报告';
  const dates=(sub.period?'统计期 ':'')+(sub.period?[sub.period.start,sub.period.end]:sub.range).map(d=>d.slice(5).replace('-','.')).join(' — ');
  const name=(sub.nickname||'').trim()+(rank?.rank?'  #'+number(rank.rank):'');
  const model=String(sub.mainModel||'模型未标明').replace(/^gpt-/,'GPT-');
  const modelLabel=model==='模型未标明'?'模型信息':sub.modelShare?.[0]?.model==='模型未标明'?'已识别首位':'主力模型';
  const persona=sub.persona||'节奏探索者', line=sub.personaLine||'';
  const unit=T.tokens>=1e8?'亿':T.tokens>=1e4?'万':'';
  const amount=unit?(T.tokens/(unit==='亿'?1e8:1e4)).toFixed(2):number(T.tokens);
  const col=wide?800:W-x*2, mid=wide?x:W/2, align=wide?'start':'middle';
  const size=Math.min(wide?212:206,(col-(unit?255:178))/(.55*amount.length));
  const tokens=`<text x="${wide?x-8:mid}" y="${wide?461:509}" text-anchor="${align}" font-weight="700"><tspan font-size="${size}" letter-spacing="-0.048em" fill="${ink}">${xml(amount)}</tspan>${unit?`<tspan dx="21" font-size="72" fill="#6af1cd">${unit}</tspan>`:''}<tspan dx="16" font-weight="600" font-size="${wide?40:47}" fill="${muted}">Tokens</tspan></text>`;
  const cx=wide?1400:540,cy=wide?554:1081,r=wide?413:359;
  const dial=pmoDayDial({cx,cy,r,year:sub.year,period:sub.period,activeDays:T.activeDays,days:sub.days});
  const rings=Array.from({length:34},(_,i)=>`<circle cx="${cx}" cy="${cy}" r="${r+36+i*40}" fill="none" stroke="#9cbaff" opacity=".073" stroke-width="1.3"/>`).join('');
  const from=wide?681:1496, to=wide?860:1698;
  const rule=y=>rect(x,y,col,1.7,'#ffffff38');
  const cols=[[T.sessions,'主会话'],[T.projects,'项目数'],[T.longestStreak,'最长连击 · 天']].map(([n,label],i)=>{
    const a=x+col*(wide?i:i+.5)/3;
    return text(a,from+(wide?79:90),number(n),fit(number(n),col/3-20,wide?61:70),700,ink,align)+text(a,from+(wide?137:156),label,wide?28:32,500,muted,align);
  }).join('');
  const side=wide?160:146;
  const badge=code?`<g aria-label="个人页二维码" transform="translate(${right-side} ${wide?882:1736}) scale(${side/code.side})"><rect width="${code.side}" height="${code.side}" rx="1.6" fill="#fff"/><path fill="#101826" shape-rendering="crispEdges" d="${xml(code.path)}"/></g>`:'';
  const extraW=col-(!wide&&code?side+32:0);
  const tagY=wide?1008:1860, infoY=wide?943:1789;
  const words=(sub.keywords||[]).slice(0,4).map(word=>'#'+Array.from(word).slice(0,9).join('')).join('   ');
  const footer=words||'AI WRAPPED  /  '+sub.year;
  const info=text(x,infoY,modelLabel,wide?29:33,500,muted)+text(x+(wide?166:194),infoY,model,fit(model,extraW-(wide?166:194),wide?36:40),700)+
    text(x,tagY,footer,fit(footer,extraW-70,wide?24:26),600,'#70e3d2','start',words?0:3);
  const glow=(id,color,alpha)=>`<radialGradient id="${id}"><stop stop-color="${color}" stop-opacity="${alpha}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
  const wash=(id,a,b,rad)=>`<circle cx="${a}" cy="${b}" r="${rad}" fill="url(#${id})"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${xml(name)} ${xml(title)}" font-family="Arial,'PingFang SC','Microsoft YaHei','Noto Sans CJK SC',sans-serif">
    <defs>${gradient('spectra',['#8fffd2','#78daff','#9fbaff','#cfb9ff'])}
    ${glow('sea','#008f94',.4)}${glow('iris','#593cca',.36)}${glow('blue','#274eac',.41)}
    <radialGradient id="lens" cx=".39" cy=".12" r=".92"><stop stop-color="#23477d"/><stop offset=".65" stop-color="#0c1a38"/><stop offset=".94" stop-color="#101f42"/><stop offset="1" stop-color="#243964"/></radialGradient></defs>
    ${rect(0,0,W,H,'#070f21')}${wash('blue',cx,cy,r*2.28)}${wash('iris',cx-r*.57,cy-r*.55,r*1.39)}${wash('sea',cx-r*.55,cy+r*.62,r*1.29)}${rings}
    <circle cx="${cx}" cy="${cy}" r="${r*.532}" fill="url(#lens)" opacity=".87"/>
    ${dial}
    <image x="${x-(wide?27:29)}" y="${wide?63:59}" width="${wide?260:279}" height="${wide?71.5:76.7}" xlink:href="${PMO_WHITE}"/>
    ${wide?rect(366,76,2,47,'#ffffff55'):''}
    ${text(wide?400:mid,wide?114:231,title,wide?40:57,700,ink,align)}
    ${text(right,114,name,fit(name,wide?680:615,wide?39:44),650,ink,'end')}
    ${text(mid,wide?241:304,scope+'   /   '+dates,fit(scope+dates+'     /    ',col,wide?34:36),500,muted,align,1)}
    ${tokens}
    ${text(mid,wide?570:620,persona,fit(persona,col,wide?64:72),800,'url(#spectra)',align,1)}
    ${text(mid,wide?633:684,line,fit(line,col,wide?29:34),500,'#d9e6fc',align)}
    ${rule(from)}${cols}${rule(to)}${info}${badge}
  </svg>`;
}

// The browser rasterizes the same self-contained SVG used for preview.
export async function posterPng(svg) {
  const src=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
  try {
    const img=new Image();
    img.src=src;
    await img.decode();
    const c=document.createElement('canvas');
    c.width=img.naturalWidth;
    c.height=img.naturalHeight;
    c.getContext('2d').drawImage(img,0,0);
    const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
    if(!blob)throw new Error('无法生成 PNG');
    return blob;
  } finally { URL.revokeObjectURL(src); }
}
export async function downloadPoster(svg,filename,ready=null){
    const blob=ready||await posterPng(svg);
    const a=Object.assign(document.createElement('a'),{href:URL.createObjectURL(blob),download:filename});
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
