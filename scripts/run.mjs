import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {protect,applyPeriod} from './privacy.mjs';
import {crossView,derive,makePayload} from '../assets/share-data.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
const assets=path.resolve(here,'../assets');
const string={type:'string'},flag={type:'boolean'},files={...string,multiple:true};
const {values:v}=parseArgs({options:{
  year:string,nickname:string,out:string,data:string,source:string,home:string,usage:files,
  'independent-usage':files,'no-codex-proxy':flag,'share-preview':flag,help:flag
}});
function stop(message,code=2){console.error(message);process.exit(code)}
if(v.help){
  console.log('node scripts/run.mjs [--year YYYY] [--nickname NAME] [--out NEW_FOLDER] [--source all|codex,claude] [--usage FILE] [--home OFFLINE_HOME] [--data TRUSTED_MULTI_V3_JSON] [--share-preview]');
  process.exit(0);
}
process.umask(0o077);
const nick=(v.nickname||'').normalize('NFC').trim().replace(/ +/g,' ');
if([...nick].length>20||/[\p{Cc}\p{Cf}]/u.test(nick))stop('昵称限 20 字，不含控制字符。');
if(v.data && (v.home||v.source||v.usage||v['independent-usage']||v['no-codex-proxy']))stop('既有数据不能与日志提取参数混用。');
const input=v.data?JSON.parse(fs.readFileSync(v.data,'utf8')):null;
const year=Number(v.year??input?.meta?.year??new Date().getFullYear());
if(!Number.isInteger(year)||year<1970||year>9999)stop('请指定正确年份。');
const sharing=!!v['share-preview'];
if(sharing&&(year!==2026||!nick||/^(x{2,}|匿名用户|昵称|署名|名字|<.*>|【.*】)$/i.test(nick)))stop('公开预览目前仅支持有实际署名的 2026 年度报告。');
const folder=path.resolve(v.out||('pmo-'+year+'-'+Date.now()));
if(fs.existsSync(folder))stop('输出目录已存在，请选择新目录。');
const text=name=>fs.readFileSync(path.join(assets,name),'utf8');
const image=name=>'data:image/png;base64,'+fs.readFileSync(path.join(assets,name+'.png')).toString('base64');
const write=(name,data)=>fs.writeFileSync(path.join(folder,name),data,{flag:'wx',mode:0o600});
fs.mkdirSync(path.dirname(folder),{recursive:true});
fs.mkdirSync(folder,{mode:0o700});
let raw=input;
if(!v.data){
  const choices=process.platform==='win32'?[['py','-3'],['python'],['python3']]:[['python3'],['python']];
  const python=choices.find(([exe,...opts])=>spawnSync(exe,[...opts,'-I','-B','-c','import sys;sys.exit(sys.version_info<(3,9))']).status===0);
  if(!python)stop('需要 Python 3.9+，请检查本机运行环境。');
  const [exe,...opts]=python;
  const target=path.join(folder,'data.json');
  const args=['-I','-B','-X','utf8',path.join(here,'workbenches.py'),'--year',String(year),'--offline-prices','--out',target];
  if(v.home)args.push('--home',path.resolve(v.home));
  if(v.source)args.push('--source',v.source);
  if(v['no-codex-proxy'])args.push('--no-codex-proxy');
  for(const opt of ['usage','independent-usage'])for(const f of v[opt]||[])args.push('--'+opt,path.resolve(f));
  const r=spawnSync(exe,[...opts,...args],{stdio:['ignore','ignore','inherit'],env:{...process.env,WRAPPED_NODE:process.execPath}});
  if(r.status===3)stop('没有可核验的用量，请检查年份、日志权限或导入文件。',3);
  if(r.status!==0)stop('提取未完成，请核对来源和年份。勿提交历史输出。',r.status||2);
  raw=JSON.parse(fs.readFileSync(target,'utf8'));
}
if(raw?.meta?.schema!=='ai-wrapped/multi-v3'||raw.meta.demo!==false||Number(raw.meta.year)!==year||
 !raw.daily?.length||raw.daily.some(d=>!d.date.startsWith(year+'-')))stop('需要与所选年份一致的本机 multi-v3 数据。');
if(!applyPeriod(raw,year))stop('汇总日期超出或无法核实统计期，请去掉 --data 后重新提取日志。');
raw=protect(raw);
const measured=raw.meta.sources.filter(s=>s.tokens>0);
const total=raw.totals.tokens;
if(!total)stop('只有活动记录，无法核实用量。',3);
for(const list of [raw.daily,raw.models,measured])if(list.reduce((a,x)=>a+x.tokens,0)!==total)stop('用量交叉核对失败。');
if(v.data)write('data.json',JSON.stringify(raw,null,1));
for(const source of measured)if(source.id==='api' && Object.keys(source.platforms||{}).length && Object.values(source.platforms).reduce((a,b)=>a+b,0)!==source.tokens)stop('导入平台用量与合计不一致。');
const R=crossView(raw,''), D=derive(R);
if(sharing){
  const payload=makePayload({submit:true,nick,calendar:false,clock:false,kw:false},{R,D},raw,null);
  write('preview.json',JSON.stringify(payload,null,2));
}
const config={nick,platforms:JSON.parse(text('platforms.json')),showcase:false,shareUrl:sharing?'https://2026.laoyao.cn':null};
const safe=obj=>JSON.stringify(obj).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const modules=['topbar','vocabulary','report-data','share-data','poster',...(sharing?['qrcode','poster-link']:[])];
const js=modules.map(n=>text(n+'.mjs').replace(/^import .* from .*;$/gm,'').replace(/^export default qrcode;$/gm,'').replace(/^export /gm,'')).join('\n');
const blocks={
 '/*__TOPBAR_CSS__*/':text('topbar.css'),
 '/*__THEME__*/':text('theme.css')+'\n'+text('print.css'),
 '/*__POSTER__*/':"const PMO_LOGO='"+image('logo')+"',PMO_WHITE='"+image('logo-white')+"';\n"+js+'\n'+text('community.js')+'\n'+text('print.js'),
 '/*__CONFIG__*/{ showcase: false, shareUrl: null }':safe(config),
 '/*__DEMO__*/null':'null','/*__REAL__*/null':safe(raw)
};
let html=text('report.template.html');
for(const [mark,value] of Object.entries(blocks)){
 if(!html.includes(mark))stop('缺少模板标记 '+mark);
 html=html.replace(mark,()=>value);
}
write('report.html',html);
console.log(JSON.stringify({folder,year,period:raw.meta.period,totals:raw.totals,quality:raw.quality,sources:raw.meta.sources.map(({name,tokens,errors})=>({name,tokens,errors})),reconciliation:raw.meta.reconciliation,preview:sharing,submitted:false},null,2));
