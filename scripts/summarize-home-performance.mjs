import {readFile,writeFile} from 'node:fs/promises';
const file=process.argv[2]??'output/playwright/home-performance.json',report=JSON.parse(await readFile(file,'utf8'));
const summary={source:file,browser:report.browser,checks:report.checks.length,failed:report.checks.filter(c=>!c.passed),errors:report.errors,measurements:report.measurements.map(m=>{
  const frames=[...m.frames].sort((a,b)=>a-b),nodes=new Map(m.profile.nodes.map(n=>[n.id,n])),self=new Map();
  m.profile.samples.forEach((id,i)=>{const f=nodes.get(id).callFrame,key=JSON.stringify([f.functionName,f.url,f.lineNumber]);self.set(key,(self.get(key)??0)+m.profile.timeDeltas[i]);});
  return {name:m.name,seconds:m.frames.reduce((a,b)=>a+b,0)/1000,medianFps:1000/frames[Math.floor(frames.length*.5)],onePercentLowFps:1000/frames[Math.floor(frames.length*.99)],over50ms:frames.filter(n=>n>50).length,gl:m.gl,peakDrawCalls:m.performance.drawCalls,triangles:m.performance.visibleTriangles,renderer:m.performance.renderer,topSelfTime:[...self].sort((a,b)=>b[1]-a[1]).slice(0,10).map(([key,time])=>({frame:JSON.parse(key),ms:time/1000}))};
}),limits:'CDP CPU sampling and short actions add measurement variability. Draw telemetry is cumulative peak since world load. Confirm separately in an unprofiled production route.'};
await writeFile(file.replace(/\.json$/,'-summary.json'),JSON.stringify(summary,null,2));console.log(JSON.stringify(summary,null,2));
