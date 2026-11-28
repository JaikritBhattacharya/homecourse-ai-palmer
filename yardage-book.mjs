import {targetGeometry} from './map-geometry.mjs';
import {shotWidth} from './simulation.mjs';

const WIDTH=720,HEIGHT=600,SCALE=2;
const INK='#143d30',MUTED='#5f7568',PAPER='#f8faf6';
const COLORS=['#ffde64','#76e1ff','#ffa5d1','#c8f38b','#e7b8ff','#ffb378','#a6ffeb'];
const pct=value=>Math.round(value*100)+'%';
const signedAim=angle=>Math.abs(angle)<.05?'Along the mapped route':Math.abs(angle).toFixed(1)+'° '+(angle>0?'right':'left')+' of route';

function text(ctx,value,x,y,size=11,color=INK,bold=false) {
  ctx.fillStyle=color;
  ctx.font=(bold?'600 ':'400 ')+size+'px Arial, sans-serif';
  ctx.textAlign='left';
  ctx.fillText(String(value),x,y);
}

function paragraph(ctx,value,x,y,width,size=11,color=MUTED,maxLines=20) {
  ctx.font=size+'px Arial, sans-serif';
  const words=String(value).split(/\s+/),lines=[];
  let line='';
  for(const word of words){
    const next=line?line+' '+word:word;
    if(ctx.measureText(next).width<=width){line=next;continue;}
    if(line)lines.push(line);
    line=word;
    // Long unbroken names must fit the printable column too.
    while(ctx.measureText(line).width>width){
      let end=line.length-1;
      while(end>1&&ctx.measureText(line.slice(0,end)).width>width)end--;
      lines.push(line.slice(0,end));line=line.slice(end);
    }
  }
  if(line)lines.push(line);
  lines.slice(0,maxLines).forEach((value,i)=>text(ctx,value,x,y+i*size*1.4,size,color));
  return y+Math.min(lines.length,maxLines)*size*1.4;
}

function newPage(pageLabel,generatedAt) {
  const canvas=document.createElement('canvas');
  canvas.width=WIDTH*SCALE;canvas.height=HEIGHT*SCALE;
  const ctx=canvas.getContext('2d');
  ctx.scale(SCALE,SCALE);
  ctx.fillStyle=PAPER;ctx.fillRect(0,0,WIDTH,HEIGHT);
  text(ctx,'HOMECOURSEAI',25,29,12,INK,true);
  text(ctx,'REUNION RESORT / PALMER COURSE',375,29,10,MUTED);
  ctx.strokeStyle='#d7e2d8';ctx.lineWidth=.7;
  ctx.beginPath();ctx.moveTo(25,41);ctx.lineTo(695,41);ctx.stroke();
  text(ctx,'Prepared '+generatedAt.toLocaleDateString()+' · Approximate mapped tees',25,583,8,MUTED);
  ctx.textAlign='right';ctx.fillStyle=MUTED;ctx.font='8px Arial';ctx.fillText(pageLabel,695,583);
  return {canvas,ctx};
}

function drawImageFit(ctx,image,x,y,width,height) {
  const ratio=Math.min(width/image.width,height/image.height);
  const w=image.width*ratio,h=image.height*ratio;
  ctx.drawImage(image,x+(width-w)/2,y+(height-h)/2,w,h);
}

function drawHoleMap(ctx,hole,images,bag,result,profiles,weatherDelta,box) {
  const rowById=new Map((result?.rows||[]).map(row=>[row.id,row]));
  const targets=hole.eligible?bag.map((club,index)=>{
    const row=rowById.get(club.id);
    const shot={...club,aim:row?.aim||0};
    return {geometry:targetGeometry(hole,shot,profiles,weatherDelta,row?.meanRoll),
      color:COLORS[index%COLORS.length],id:club.id};
  }):[];
  const points=[hole.shot.tee,hole.shot.green,...hole.shot.route.map(p=>p.point)];
  for(const {geometry:g} of targets){
    for(const angle of [g.heading-g.half,g.heading+g.half])
      points.push([g.tee[0]+g.outer*Math.cos(angle),g.tee[1]+g.outer*Math.sin(angle)]);
  }
  const left=Math.min(...points.map(p=>p[0]))-85,right=Math.max(...points.map(p=>p[0]))+85;
  const top=Math.min(...points.map(p=>p[1]))-45,bottom=Math.max(...points.map(p=>p[1]))+45;
  const scale=Math.min(box.w/(right-left),box.h/(bottom-top));
  const ox=box.x+box.w/2-(left+right)/2*scale;
  const oy=box.y+box.h/2-(top+bottom)/2*scale;
  const point=p=>[ox+p[0]*scale,oy+p[1]*scale];
  ctx.save();ctx.beginPath();ctx.rect(box.x,box.y,box.w,box.h);ctx.clip();
  ctx.fillStyle='#dce5d8';ctx.fillRect(box.x,box.y,box.w,box.h);
  ctx.drawImage(images.aerial,ox,oy,images.aerial.width*scale,images.aerial.height*scale);
  ctx.drawImage(images.heat,ox,oy,images.heat.width*scale,images.heat.height*scale);
  for(const {geometry:g,color} of targets){
    const [x,y]=point(g.tee),r=g.radius*scale,outer=g.outer*scale;
    const start=g.heading-g.half,end=g.heading+g.half;
    ctx.save();ctx.globalAlpha=.8;ctx.strokeStyle=color;ctx.lineWidth=1;ctx.setLineDash([1,2]);
    ctx.beginPath();ctx.moveTo(x+r*Math.cos(start),y+r*Math.sin(start));
    ctx.lineTo(x+outer*Math.cos(start),y+outer*Math.sin(start));
    ctx.arc(x,y,outer,start,end);ctx.lineTo(x+r*Math.cos(end),y+r*Math.sin(end));ctx.stroke();
    ctx.setLineDash([]);ctx.beginPath();ctx.arc(x,y,r,start,end);ctx.stroke();
    const [px,py]=point(g.target);
    ctx.beginPath();ctx.arc(px,py,2.4,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.restore();
  }
  const winner=targets.find(t=>t.id===result?.recommended);
  if(winner){
    const [tx,ty]=point(winner.geometry.tee),[x,y]=point(winner.geometry.target);
    ctx.strokeStyle='#20a361';ctx.lineWidth=.8;ctx.setLineDash([2,4]);
    ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(x,y);ctx.stroke();ctx.setLineDash([]);
    ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.lineWidth=2.2;ctx.stroke();
    ctx.strokeStyle='#168249';ctx.lineWidth=1.2;ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-2.5,y);ctx.lineTo(x+2.5,y);ctx.moveTo(x,y-2.5);ctx.lineTo(x,y+2.5);ctx.stroke();
  }
  for(const [label,p] of [['T',hole.shot.tee],['G',hole.shot.green]]){
    const [x,y]=point(p);ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);
    ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=.8;ctx.stroke();
    ctx.fillStyle='#fff';ctx.font='bold 7px Arial';ctx.textAlign='center';ctx.fillText(label,x,y+2.4);
  }
  ctx.restore();
}

async function simulationForHole(hole,grid,bag,course,weather,signal,onProgress) {
  return new Promise((resolve,reject)=>{
    if(signal.aborted){reject(new DOMException('Book generation cancelled.','AbortError'));return;}
    const worker=new Worker('sim-worker.js',{type:'module'});
    const abort=()=>{worker.terminate();reject(new DOMException('Book generation cancelled.','AbortError'));};
    signal.addEventListener('abort',abort,{once:true});
    function finish(callback,value){
      signal.removeEventListener('abort',abort);worker.terminate();callback(value);
    }
    worker.onmessage=({data})=>{
      if(data.type==='progress'){onProgress(data.completed,data.total);return;}
      if(data.type==='error')finish(reject,new Error(data.error));
      else finish(resolve,data);
    };
    worker.onerror=()=>finish(reject,new Error('A hole simulation failed. Please try again.'));
    worker.postMessage({hole,grid,clubs:bag,profiles:course.rollout_profiles,
      weatherDelta:weather?.delta||0,model:course.model,optimizeAim:true});
  });
}

function addCanvas(pdf,canvas,first=false) {
  if(!first)pdf.addPage([WIDTH,HEIGHT],'landscape');
  pdf.addImage(canvas.toDataURL('image/jpeg',.90),'JPEG',0,0,WIDTH,HEIGHT,undefined,'FAST');
  // Release the page backing store before rendering the next hole.
  canvas.width=1;canvas.height=1;
}

export async function generateYardageBook({course,bag,weather,image,gridFor,signal,onProgress}) {
  if(!bag.length)throw Error('Select at least one shot before building your book.');
  if(!globalThis.jspdf?.jsPDF)throw Error('The PDF library could not load. Refresh the page and try again.');
  const generatedAt=new Date(),snapshot=bag.map(club=>({...club,aim:0}));
  const pdf=new globalThis.jspdf.jsPDF({orientation:'landscape',unit:'pt',format:[WIDTH,HEIGHT],compress:true});
  pdf.setProperties({title:'HomeCourseAI | Personalized Palmer Yardage Book',author:'HomeCourseAI',
    subject:'Selected tee shots, modeled club and aim strategies, and relative terrain heatmaps'});
  const cover=newPage('YOUR PERSONALIZED PLAN',generatedAt);
  const ctx=cover.ctx;
  text(ctx,'YOUR SHOTS. YOUR COURSE PLAN.',28,85,10,'#628266',true);
  text(ctx,'Palmer, with a plan.',28,135,32,INK,true);
  paragraph(ctx,'Your tee-shot menu, the terrain ahead, and modeled strategies for the driving holes.',28,166,345,14);
  text(ctx,'YOUR SHOT MENU',28,246,10,INK,true);
  text(ctx,'CARRY',250,246,9,MUTED);text(ctx,'WIDTH',314,246,9,MUTED);
  const coverCount=Math.min(snapshot.length,6);
  snapshot.slice(0,coverCount).forEach((club,i)=>{
    const y=272+i*30;
    ctx.fillStyle=COLORS[i%COLORS.length];ctx.beginPath();ctx.arc(33,y-3,3,0,Math.PI*2);ctx.fill();
    paragraph(ctx,club.name,44,y,193,10,INK,2);
    text(ctx,Math.round(club.carry)+' yd',250,y,10);
    text(ctx,shotWidth(club).toFixed(1)+' yd',314,y,10);
  });
  if(snapshot.length>coverCount)text(ctx,'Additional shots continue on the next page.',28,coverCount*30+283,10,MUTED);
  const weatherLabel=weather?'Weather model as of '+new Date(weather.validAt).toLocaleString():'Weather unavailable; baseline rollout';
  paragraph(ctx,weatherLabel,28,483,345,10);
  paragraph(ctx,'Terrain and weather inform these estimates. Confirm tournament tees and course setup. Sources and research assumptions appear at the end.',28,523,345,9);
  const first=course.holes[0],prefix=first.frames.whole.prefix;
  const aerial=await image(prefix+'.jpg'),heat=await image(prefix+'-heat.png');
  drawHoleMap(ctx,first,{aerial,heat},[],null,course.rollout_profiles,0,{x:396,y:64,w:299,h:490});
  addCanvas(pdf,cover.canvas,true);

  for(let start=coverCount;start<snapshot.length;start+=10){
    const page=newPage('YOUR SHOT MENU',generatedAt);
    text(page.ctx,'Your shot menu',28,87,25,INK,true);
    snapshot.slice(start,start+10).forEach((club,index)=>{
      const y=127+index*38;
      paragraph(page.ctx,club.name,28,y,330,12,INK,2);
      const profile=course.rollout_profiles.find(p=>p.profile===club.profile);
      text(page.ctx,Math.round(club.carry)+' yd carry',390,y,11);
      text(page.ctx,shotWidth(club).toFixed(1)+' yd width',510,y,11);
      text(page.ctx,profile.name+(profile.is_proxy?' (proxy)':''),390,y+15,9,MUTED);
    });
    addCanvas(pdf,page.canvas);
  }

  for(let index=0;index<course.holes.length;index++){
    if(signal.aborted)throw new DOMException('Book generation cancelled.','AbortError');
    const hole=course.holes[index];
    onProgress({hole:hole.hole,index,total:course.holes.length,stage:'Loading hole'});
    const prefix=hole.frames.whole.prefix,greenPrefix=hole.frames.green.prefix;
    const [aerial,heat,green,greenHeat]=await Promise.all([
      image(prefix+'.jpg'),image(prefix+'-heat.png'),image(greenPrefix+'.jpg'),image(greenPrefix+'-heat.png')
    ]);
    let result=null;
    if(hole.eligible){
      const grid=await gridFor(hole);
      result=await simulationForHole(hole,grid,snapshot,course,weather,signal,(completed,total)=>
        onProgress({hole:hole.hole,index,total:course.holes.length,stage:'Comparing shots '+completed+'/'+total}));
    }
    if(signal.aborted)throw new DOMException('Book generation cancelled.','AbortError');
    const {canvas,ctx}=newPage('HOLE '+hole.hole+' / 18',generatedAt);
    text(ctx,'Hole '+String(hole.hole).padStart(2,'0'),25,79,27,INK,true);
    text(ctx,hole.yards+' yd',155,77,15,INK,true);
    text(ctx,'Mapped tee to green',155,93,8,MUTED);
    drawHoleMap(ctx,hole,{aerial,heat},snapshot,result,course.rollout_profiles,weather?.delta||0,{x:25,y:110,w:378,h:447});
    const x=423,w=272;
    text(ctx,'GREEN CLOSE-UP',x,80,10,INK,true);
    ctx.save();ctx.beginPath();ctx.rect(x,91,176,176);ctx.clip();
    drawImageFit(ctx,green,x,91,176,176);drawImageFit(ctx,greenHeat,x,91,176,176);ctx.restore();
    const winner=result?.rows.find(row=>row.id===result.recommended);
    ctx.fillStyle='#e7f1e4';ctx.fillRect(x,282,w,175);
    text(ctx,hole.eligible?'MODELED TEE STRATEGY':'SHORT-HOLE PLAN',x+13,302,9,'#387149',true);
    if(winner){
      let y=paragraph(ctx,winner.name,x+13,326,w-26,16,INK,2);
      text(ctx,signedAim(winner.aim),x+13,y+3,11,INK,true);
      text(ctx,Math.round(winner.carry)+' yd carry · '+winner.meanRoll.toFixed(1)+' yd average roll',x+13,y+23,11);
      text(ctx,pct(winner.rates.fairway)+' fairway · '+pct(winner.rates.water)+' water · '+pct(winner.rates.unmapped)+' unmapped',x+13,y+44,10);
      paragraph(ctx,'Green target = carry aim. Dotted outlines = expected rollout.',x+13,y+64,w-26,9);
    }else{
      paragraph(ctx,hole.eligible?'Mapped coverage is insufficient for a recommendation. Review the hole on the course.':'Use the tournament distance to choose your approach club. Tee strategy simulation excludes holes under 250 yards when par is unavailable.',x+13,329,w-26,12);
    }
    const leader=winner?.terrainEffect;
    if(leader){
      const change=leader.rollYards;
      paragraph(ctx,'Terrain effect at this aim: '+Math.abs(change).toFixed(1)+' yd '+(change>=0?'more':'less')+
        ' average roll versus neutral terrain. '+(winner.conditionCoverage<.8?'Some landing areas lack a condition estimate.':''),x,478,w,10);
    }
    const gradient=ctx.createLinearGradient(x,530,x+w,530);
    gradient.addColorStop(0,'#66a9cd');gradient.addColorStop(.5,'#edf2e8');gradient.addColorStop(1,'#de8e77');
    ctx.fillStyle=gradient;ctx.fillRect(x,530,w,6);
    text(ctx,'Softer',x,550,9,MUTED);text(ctx,'Same-surface average',x+72,550,9,MUTED);text(ctx,'Firmer',x+w-30,550,9,MUTED);
    addCanvas(pdf,canvas);
    onProgress({hole:hole.hole,index:index+1,total:course.holes.length,stage:'Page complete'});
  }
  const notes=newPage('RESEARCH NOTES & SOURCES',generatedAt);
  text(notes.ctx,'The model behind your plan.',28,85,27,INK,true);
  let y=122;
  const sections=[
    ['Baseline imagery', 'USDA NAIP visible and near-infrared aerial imagery, acquired '+course.imagery_dates.map(t=>t.slice(0,10)).join(', ')+'. This structural backdrop is separate from live weather. User-drawn fairway, rough, and green boundaries define surface comparisons.'],
    ['Terrain and weather', 'USGS 3DEP one-meter LiDAR-derived elevation supports slope, drainage, retention, exposure, and topographic position. Shade contributes to the terrain proxy. Recent rain and 24-hour FAO reference ET0 adjust rollout using the weather snapshot shown on the cover. Irrigation and actual rootzones remain unknown.'],
    ['Shot model', 'Width is the central 80% of a normal lateral shot pattern. Carry standard deviation is 5%. Search compares 25 aim offsets within +/-30 degrees using 1,200 shots per offset, then evaluates each selected aim with 5,000 fresh shots. Roll begins from Longleaf TrackMan-informed curves; some club references are explicit proxies.'],
    ['How the heatmap affects strategy', 'The same-surface terrain score sets a bounded roll multiplier of 0.73 to 1.51, with neutral 1.00. Weather adds at most +/-0.09 within those bounds. Each simulated shot consumes reference-roll distance along local terrain and lies, stopping at mapped hazards. The terrain effect compares the same shots and aim with neutral terrain.'],
    ['Interpretation and limits', 'These are relative terrain tendencies and replaceable distance-and-lie stroke estimates, not measured mechanical firmness or calibrated strokes gained. Archived Sentinel-2 moisture checks are independent research evidence, not a live validation feed. Short holes have no tee optimization. Recommendations are withheld when coverage is insufficient. A dotted boundary shows average modeled roll, not a guarantee or prediction interval.']
  ];
  for(const [heading,body] of sections){
    text(notes.ctx,heading,28,y,12,INK,true);
    y=paragraph(notes.ctx,body,28,y+19,660,10,MUTED)+17;
  }
  addCanvas(pdf,notes.canvas);
  return {blob:pdf.output('blob'),filename:'HomeCourseAI_Palmer_Personalized_Yardage_Book.pdf'};
}

export function downloadBlob(blob,filename) {
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
