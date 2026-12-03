import {readFile,writeFile} from 'node:fs/promises';
const file=process.argv[2]??'output/playwright/creek-profile.json';
const report=JSON.parse(await readFile(file,'utf8')),profile=report.profile;
const nodes=new Map(profile.nodes.map(n=>[n.id,n])),cost=new Map();
for(let i=0;i<profile.samples.length;i++){
  const frame=nodes.get(profile.samples[i]).callFrame,key=JSON.stringify([frame.functionName,frame.url,frame.lineNumber]);
  cost.set(key,(cost.get(key)??0)+profile.timeDeltas[i]);
}
const frames=report.observations.frames;let at=report.observations.last-frames.reduce((sum,n)=>sum+n,0);const measured=[];
for(const dt of frames){at+=dt;if(at>=report.profileStart)measured.push(dt);}
const sorted=[...measured].sort((a,b)=>a-b),round=n=>Math.round(n*100)/100;
const result={source:file,role:report.role??'xiaomanHelm',userAgent:report.userAgent,renderer:report.telemetry.renderer,
  sampled:true,seconds:round(measured.reduce((a,b)=>a+b,0)/1000),frames:measured.length,
  medianFps:round(1000/sorted[Math.floor(sorted.length*.5)]),onePercentLowFps:round(1000/sorted[Math.floor(sorted.length*.99)]),
  over50ms:measured.filter(n=>n>50).length,over100ms:measured.filter(n=>n>100).length,
  gl:report.gl,longTasks:report.longTasks,drawCalls:report.telemetry.drawCalls,
  topSelfTime:[...cost].sort((a,b)=>b[1]-a[1]).slice(0,20).map(([key,us])=>{const [name,url,line]=JSON.parse(key);return {name,url,line:line+1,selfMs:round(us/1000)};}),
  limits:'CDP sampling adds overhead. Compare same device/browser/viewport and confirm separately without CPU sampling. Local runs are not cold-load/minimum-device acceptance.'};
await writeFile(file.replace(/\.json$/,'-summary.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
