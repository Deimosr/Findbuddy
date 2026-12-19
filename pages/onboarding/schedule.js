const slots = ['周一','周二','周三','周四','周五','周六','周日'].reduce((all, day) => all.concat(['上午','下午','晚上'].map(part => day + part)), [])
function makeCanvas(){ return wx.createOffscreenCanvas({type:'2d',width:700,height:700}) }
function readFullHeightSchedule(bitmap){
 const w=340,h=Math.round(bitmap.height*w/bitmap.width);
 if(h<530||h>4000)return null;
 const canvas=makeCanvas();canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0,w,h);
 const data=ctx.getImageData(0,0,w,h).data;
 // Identify period numbers by the narrow footprint of the ink. Time ranges and footer labels are wider.
 const marks=[];let top=-1,left=w,right=0;
 for(let y=0;y<h;y++){let hasInk=false;for(let x=8;x<=40;x++){let i=4*(y*w+x);if(Math.max(data[i],data[i+1],data[i+2])<150){hasInk=true;left=Math.min(left,x);right=Math.max(right,x)}}if(hasInk){if(top<0)top=y;continue}
 if(top>=0&&y-top>=4&&y-top<=14&&right-left<16)marks.push({y:(y+top)/2,width:right-left+1});
 top=-1;left=w;right=0}
 let best=[],start=0,pitch=0;
 for(let a=0;a<marks.length-4;a++){
  const step=marks[a+1].y-marks[a].y;if(step<35||step>110)continue;
  const run=[marks[a],marks[a+1]];
  for(let k=a+2;k<marks.length;k++){if(Math.abs(marks[k].y-run.slice(-1)[0].y-step)>3)break;run.push(marks[k])}
  const wide=run.findIndex(r=>r.width>=8);
  const first=wide>0?10-wide:wide<0&&run[0].width<=4&&run.length>=6?1:0;
  if(!first||first+run.length>14||run.some((r,i)=>(r.width>=8)!==(first+i>=10)))continue;
  if(run.length>best.length){best=run;start=first;pitch=step}
 }
 if(best.length>=5){const rows=best;
 const busy=new Set();
 rows.forEach((r,j)=>{for(let d=0;d<7;d++){
 let hits=0,total=0;const palette=new Map();for(let y=Math.round(r.y+pitch*.12);y<r.y+pitch*.64;y+=2)for(let x=Math.round(53+41*d);x<76+41*d;x+=2){let i=4*(y*w+x),rgb=[data[i],data[i+1],data[i+2]];if(Math.max(...rgb)-Math.min(...rgb)>22){hits++;let key=rgb.map(v=>v>>4).join();palette.set(key,(palette.get(key)||0)+1)}total++}
 if(hits>total*.35&&Math.max(0,...palette.values())>total*.27)busy.add(slots[d*3+(start+j<=4?0:start+j<=9?1:2)])}});
 if(busy.size)return {busy,seen:new Set(rows.map((_,j)=>j+start))};
 }
 return null
}
function readMobileCards(bitmap){
 const w=340,h=Math.round(bitmap.height*w/bitmap.width);
 if(h<540||h>1100)return null;
 const c=makeCanvas();c.width=w;c.height=h;
 const ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0,w,h);
 const px=ctx.getImageData(0,0,w,h).data;
 const bands=[];let first=-1;
 for(let y=Math.floor(h*.28);y<h*.97;y++){
   let n=0;for(let x=17;x<=34;x++){let i=(y*w+x)*4;if(Math.max(px[i],px[i+1],px[i+2])<125)n++}
   if(n&&first<0)first=y;
   if(!n&&first>=0){if(y-first>=4&&y-first<=12){let l=35,r=0;for(let yy=first;yy<y;yy++)for(let x=17;x<=34;x++){let i=4*(yy*w+x);if(Math.max(px[i],px[i+1],px[i+2])<125){l=Math.min(l,x);r=Math.max(r,x)}}bands.push({y:(first+y)/2,width:r-l+1})}first=-1}
 }
 let best=[];for(let a of bands)for(let b of bands){let pitch=b.y-a.y;if(pitch<47||pitch>70)continue;let seq=[a,b];for(let target=b.y+pitch;target<h;target+=pitch){let next=bands.find(v=>Math.abs(v.y-target)<3);if(!next)break;seq.push(next)}if(seq.length>best.length)best=seq}
 if(best.length<5)return null;
 let priorY=best[0].y-(best.slice(-1)[0].y-best[0].y)/(best.length-1);let prior=bands.find(v=>Math.abs(v.y-priorY)<3);if(prior)best.unshift(prior);let wide=best.findIndex(v=>v.width>=8);let start=wide>0?10-wide:best[0].width<=6&&best[0].y<h*.34&&best.length>=8?1:0;
 if(start<1||start+best.length>15)return null;
 let pitch=(best.slice(-1)[0].y-best[0].y)/(best.length-1),busy=new Set(),seen=new Set();
 for(let k=0;k<best.length;k++){let period=start+k,part=period<=4?0:period<=9?1:2;seen.add(period);
 for(let d=0;d<7;d++){let colored=0,n=0;for(let yy=Math.round(best[k].y+4);yy<Math.min(h*.963,best[k].y+pitch*.71);yy+=2)for(let x=52+d*40.5;x<77+d*40.5;x+=2){let i=(Math.floor(yy)*w+Math.floor(x))*4,hi=Math.max(px[i],px[i+1],px[i+2]),lo=Math.min(px[i],px[i+1],px[i+2]);if(hi-lo>26)colored++;n++}if(n&&colored/n>.25)busy.add(slots[d*3+part])}}
 return {busy,seen}
}

function read(path){
 return new Promise((resolve,reject)=>{
  const image=makeCanvas().createImage()
  image.onload=()=>{try{resolve(readFullHeightSchedule(image)||readMobileCards(image))}catch(error){reject(error)}}
  image.onerror=reject
  image.src=path
 })
}
async function recognize(paths){
 const busy=new Set(), periods=new Set(), failed=[]
 for(let i=0;i<paths.length;i++){
  let result
  try{result=await read(paths[i])}catch(error){result=null}
  if(!result){failed.push(i+1);continue}
  result.busy.forEach(slot=>busy.add(slot))
  result.seen.forEach(period=>periods.add(period))
 }
 const groups=[[1,2,3,4],[5,6,7,8,9],[10,11,12,13]]
 return {failed,busy:[...busy],free:failed.length?[]:slots.filter((slot,i)=>groups[i%3].every(n=>periods.has(n))&&!busy.has(slot))}
}
module.exports={slots,recognize}

