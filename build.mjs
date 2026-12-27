import {readFileSync as read, writeFileSync as write} from 'node:fs';
const get=file=>read(file,'utf8');
const embed=data=>JSON.stringify(data).replaceAll('<','\\u003c');
write('LeetRank.html',get('src/studio.html')
  .replace('/*CORE*/',()=>get('src/core.mjs').replace(/^export /gm,''))
  .replace('/*SAMPLE*/',()=>embed(JSON.parse(get('examples/profiles.json'))))
  .replace('/*DATE*/','2026-12-27')
  .replace('/*YAML*/',()=>embed(get('examples/update.yml'))));
