import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {profile,render,loadTeam} from './src/core.mjs';
const store=new Map();
async function cached(user){
  const key=user.toLowerCase(),prev=store.get(key);
  if(prev?.pending)return prev.pending;
  if(prev?.until>Date.now())return prev.value;
  if(store.size>=256)store.delete(store.keys().next().value);
  const pending=profile(user);
  store.set(key,{pending});
  try {
    const value=await pending;
    store.set(key,{value,until:Date.now()+3600000});
    return value;
  }catch(e){store.delete(key);throw e}
}
const page=await readFile(new URL('./LeetRank.html',import.meta.url));
createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  function send(status,type,body){
    res.writeHead(status,{'Content-Type':type+'; charset=utf-8'});res.end(body);
  }
  try{
    const {pathname,searchParams:q}=new URL(req.url,'http://localhost');
    if(pathname==='/')return send(200,'text/html',page);
    const m=/^\/([A-Za-z0-9_-]+)\/([a-z-]+)\.svg$/.exec(pathname);
    if(!m)return send(404,'text/plain','Use /username/card.svg');
    const users=[m[1],...(q.get('vs')?q.get('vs').split(','):[])];
    const team=await loadTeam(users,cached);
    const files=render(team,{theme:q.get('theme')??'dark',goal:q.get('goal')??500,accent:'#'+(q.get('color')??'ffac42')});
    if(!Object.hasOwn(files,m[2]))return send(404,'text/plain','Metric unavailable');
    res.setHeader('Cache-Control','public, max-age=3600');
    send(200,'image/svg+xml',files[m[2]]);
  }catch(e){send(400,'text/plain',e.message)}
}).listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>console.log('LeetRank is ready.'));
