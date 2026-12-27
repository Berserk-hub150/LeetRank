// Shared by the browser, HTTP service and daily export. No runtime dependencies.
export const api = 'https://alfa-leetcode-api.onrender.com/';
export const day = () => new Date().toISOString().slice(0,10);
export function handle(value) {
  if(typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,40}$/.test(value)) throw Error('Enter a LeetCode handle, not a URL.');
  return value;
}
const isCount = n => Number.isSafeInteger(n) && n >= 0;
const positive = n => isCount(n) && n > 0;
export function options(input={}) {
  const goal = Number(input.goal ?? 500), accent = input.accent ?? '#ffac42';
  const theme = input.theme ?? 'dark';
  const followers = input.followers == null || input.followers === '' ? null : Number(input.followers);
  if(!positive(goal) || goal>999999) throw Error('Set a goal between 1 and 999999.');
  if(followers!==null && !isCount(followers)) throw Error('Invalid follower count.');
  if(!/^#[\da-f]{6}$/i.test(accent) || !['dark','light'].includes(theme)) throw Error('Invalid color or theme.');
  return {goal,accent,theme,followers};
}
export async function profile(name, fetcher=fetch) {
  const user=handle(name);
  async function get(path) {
    const r=await fetcher(api+path,{signal:AbortSignal.timeout(25000)});
    if(!r.ok) throw Error('Profile provider returned HTTP '+r.status);
    const j=await r.json();
    if(!j || j.errors || j.error) throw Error('Profile unavailable. Check @'+user+' and retry.');
    return j;
  }
  const [p,c,k,info]=await Promise.all([get('userProfile/'+user),get(user+'/calendar').catch(()=>null),
    get(user+'/contest').catch(()=>null),get(user).catch(()=>null)]);
  const {totalSolved:solved, easySolved:easy, mediumSolved:medium, hardSolved:hard}=p;
  if(![solved,easy,medium,hard].every(isCount) || solved!==easy+medium+hard)
    throw Error('Incomplete profile data for @'+user+'. Retry later.');
  return {user,solved,easy,medium,hard,rank:positive(p.ranking)?p.ranking:null,
    streak:isCount(c?.streak)?c.streak:null,
    rating:Number.isFinite(k?.contestRating)&&k.contestRating>0?Math.round(k.contestRating):null,
    contestRank:positive(k?.contestGlobalRanking)?k.contestGlobalRanking:null,
    top:Number.isFinite(k?.contestTopPercentage)&&k.contestTopPercentage>0&&k.contestTopPercentage<=100?k.contestTopPercentage:null,
    country:typeof info?.country==='string'?info.country.trim().slice(0,48):''};
}
export async function loadTeam(names, loader=profile) {
  if(!Array.isArray(names)||!names.length||names.length>6) throw Error('Choose one to six profiles.');
  if(new Set(names.map(x=>handle(x).toLowerCase())).size!==names.length) throw Error('Use different handles.');
  const result=[];
  for(const name of names) result.push(await loader(name));
  return result;
}
export function historyFor(old,p,date=day()) {
  const week=new Date(Date.parse(date)-7*86400000).toISOString().slice(0,10);
  const rows=(Array.isArray(old)?old:[]).filter(r=>r?.user===p.user && r.date<date && r.date>=week && isCount(r.solved));
  const baseline=rows.find(r=>r.date===week);
  const change=baseline?{solved:p.solved-baseline.solved,rank:positive(baseline.rank)&&p.rank?baseline.rank-p.rank:null}:null;
  return {change,rows:[...rows,{date,user:p.user,solved:p.solved,rank:p.rank}]};
}
const xml = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const fmt=n=>n==null?'—':n.toLocaleString('en-US');
const signed=n=>(n>0?'+':'')+fmt(n);
const colors=['#27c5aa','#ffb43e','#ff6579'];
function text(x,y,t,size,color,weight=600,anchor='start',limit=0) {
  const fit=limit && String(t).length*size*0.68>limit?' textLength="'+limit+'" lengthAdjust="spacingAndGlyphs"':'';
  return '<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" font-weight="'+weight+'" text-anchor="'+anchor+'"'+fit+'>'+xml(t)+'</text>';
}
const box=(x,y,w,h,fill,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>';
function svg(w,h,title,body) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+xml(title)+'"><title>'+xml(title)+'</title><g font-family="DejaVu Sans,Arial,sans-serif">'+body+'</g></svg>';
}
function ink(hex) {
  const v=hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(t=>t<=0.04045?t/12.92:((t+0.055)/1.055)**2.4);
  return v[0]*.2126+v[1]*.7152+v[2]*.0722>.179?'#07111d':'#fff';
}
function badge(label,val,color) {
  const l=label.length*8+23,r=String(val).length*8+23;
  return svg(l+r,28,label+' '+val,box(0,0,l,28,'#353c4e')+box(l,0,r,28,color)+
    text(l/2,18,label,11,'white',700,'middle',l-12)+text(l+r/2,18,val,11,ink(color),700,'middle',r-12));
}
export function render(team, input={}, change=null, date=day()) {
  const {goal,theme,accent,followers}=options(input);
  const [p,b]=team;
  const [bg,fg,sub,line]=theme==='dark'?['#121826','#f6f7fc','#acb9d1','#303c52']:['#f5f7fb','#131c2c','#495970','#d9e0ed'];
  const files={};
  const add=(id,label,v,c=accent)=>{files[id]=badge(label,v,c)};
  add('solved','LEETCODE',fmt(p.solved)+' solved');
  if(p.rank) add('rank','GLOBAL RANK','#'+fmt(p.rank));
  if(p.streak!=null)add('streak','STREAK',fmt(p.streak)+' days');
  if(p.rating)add('rating','RATING',fmt(p.rating));
  if(p.contestRank)add('contest-rank','CONTEST RANK','#'+fmt(p.contestRank));
  if(p.top)add('percentile','CONTEST','Top '+p.top+'%');
  if(followers!==null)add('followers','FOLLOWERS (MANUAL)',fmt(followers));
  if(change) {
    add('weekly','SOLVED / 7D',signed(change.solved));
    if(change.rank!==null)add('climb','RANK GAIN / 7D',signed(change.rank));
  }
  const local=team.filter(q=>q.country && q.rank && q.country.toLowerCase()===p.country.toLowerCase());
  if(local.length>1 && p.rank && p.country)add('group',p.country.toUpperCase()+' GROUP','#'+(1+local.filter(q=>q.rank<p.rank).length)+' of '+local.length);
  const pct=Math.min(1,p.solved/goal);
  files.goal=svg(260,34,'Solved '+p.solved+' of '+goal,box(0,0,260,34,bg,6)+text(12,21,'GOAL',11,fg)+box(57,13,87,8,line,4)+box(57,13,87*pct,8,accent,4)+text(248,21,p.solved+' / '+goal,12,fg,700,'end',96));
  const brand=text(24,30,'LEETRANK    /    LEETCODE',12,sub,700);
  let card=box(0,0,560,243,bg,16)+brand+text(536,30,date+' UTC',12,sub,500,'end')+
    text(24,66,'@'+p.user,24,fg,700,'start',320)+text(536,65,p.rank?'Rank #'+fmt(p.rank):'Unranked',17,fg,600,'end',180)+
    text(24,118,fmt(p.solved),40,fg,700,'start',155)+text(24,140,'PROBLEMS SOLVED',11,sub);
  ['easy','medium','hard'].forEach((key,i)=>{
    const x=224+108*i;
    card+=text(x,115,fmt(p[key]),24,fg)+text(x,140,key.toUpperCase(),12,theme==='dark'?colors[i]:sub)+box(x,151,84,4,line,2)+box(x,151,84*p[key]/Math.max(p.solved,1),4,colors[i],2);
  });
  card+=box(24,174,512,1,line)+text(24,201,'GOAL   '+p.solved+' / '+goal,12,fg)+
    text(536,201,change?signed(change.solved)+' solved in 7 days':(p.streak==null?'':p.streak+' day streak'),12,sub,600,'end')+
    box(24,214,512,7,line,3)+box(24,214,512*pct,7,accent,3);
  files.card=svg(560,243,p.user+' • '+p.solved+' solved on LeetCode',card);
  if(b) {
    let wins=[0,0],body=box(0,0,560,344,bg,16)+brand+text(536,30,date+' UTC',12,sub,500,'end');
    ['solved','hard','streak','rating','rank'].forEach((key,i)=>{
      const x=p[key],y=b[key],both=x!=null&&y!=null&&x!==y;
      const winner=both?Number(key==='rank'?x>y:x<y):-1;
      if(winner>=0)wins[winner]++;
      const h=126+i*38;
      body+=box(24,h-24,512,1,line)+text(280,h,['Solved','Hard','Streak','Rating','Global rank'][i],13,sub,500,'middle');
      [x,y].forEach((v,j)=>{body+=text(j?536:24,h,fmt(v),17,fg,700,j?'end':'start');if(winner===j)body+=box(j?430:121,h-11,8,8,accent,4)});
    });
    body+=text(24,77,'@'+p.user,19,fg,700,'start',202)+text(536,77,'@'+b.user,19,fg,700,'end',202)+
      box(239,51,82,36,accent,10)+text(280,75,wins.join(' : '),17,ink(accent),700,'middle')+
      text(280,321,'One point per metric   /   Ties and missing values skipped',12,sub,500,'middle');
    files.vs=svg(560,344,p.user+' vs '+b.user+' • '+wins.join(' to '),body);
  }
  return files;
}
