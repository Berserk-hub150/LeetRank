import {readFile,mkdir,writeFile,rename,rm} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadTeam,historyFor,render,day,options} from './src/core.mjs';

export async function publish(config, dest, loader, date=day()) {
  options(config);
  const team=await loadTeam(config.users,loader);
  const target=resolve(dest);
  const read=async f=>{try{return JSON.parse(await readFile(join(target,f),'utf8'))}catch(e){if(e.code==='ENOENT')return null;throw e}};
  const prev=await read('history.json');
  const {change,rows}=historyFor(prev,team[0],date);
  const files=render(team,config,change,date);
  const md=Object.keys(files).map(k=>'[![LeetRank '+k+'](./'+k+'.svg)](https://leetcode.com/u/'+team[0].user+'/)').join('\n\n');
  const entries={'history.json':JSON.stringify(rows,null,2)+'\n','README.md':md+'\n'};
  for(const [name,svg] of Object.entries(files))entries[name+'.svg']=svg+'\n';
  const last=await read('generated.json');
  // Keep the entire previous export if an optional endpoint failed mid-refresh.
  if(last?.users?.join(',')===config.users.join(',') && last.metrics?.some(m=>['rating','contest-rank','percentile','streak','group','rank'].includes(m) && !files[m]))
    throw Error('A previously available metric is missing. Previous export retained. Retry or use a fresh directory.');
  const known=/^(card|goal|streak|vs|rank|solved|contest-rank|rating|percentile|group|weekly|climb|followers)$/;
  entries['generated.json']=JSON.stringify({users:config.users,metrics:Object.keys(files)},null,2)+'\n';
  await mkdir(target,{recursive:true});
  for(const [name,data] of Object.entries(entries)){
    const path=join(target,name);
    await writeFile(path+'.tmp',data);
    await rename(path+'.tmp',path);
  }
  for(const key of last?.metrics??[])if(known.test(key)&&!files[key])await rm(join(target,key+'.svg'),{force:true});
  return files;
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [file='leetrank.json',dest='leetrank']=process.argv.slice(2);
  try{
    const config=JSON.parse(await readFile(file,'utf8'));
    console.log('Generated:',Object.keys(await publish(config,dest)).join(', '));
  }catch(e){console.error(e.message);process.exitCode=1}
}
