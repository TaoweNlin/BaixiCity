import {drawOnce,PI,seeded} from '../../library/kit.js';
import {windowGlass} from '../../library/architecture.js';
import {arc,softShape,ovalShape,bevelShape} from './shape.js';
export const metal=0x889aa8,ink=0x172b3b,graphite=0x273c4b,wall=0xeee8da,sand=0xd8c6aa,copper=0xb78952,fog=0xb5cbd3,light=0xffca80,cyan=0x83e9fc;
export const titles={
 hotel:['白帆海景酒店','SAIL   BAY   HOTEL','#154255','#ffdb87'],
 plaza:['逐浪广场','TIDE   TERRACE','#245752','#f8a850'],
 office:['棱湾中心','PRISM   BAY','#1a3145','#a2faff']
};
export function nameplate(kind){
 return drawOnce('bay.crest.'+kind,1024,224,(c,w,h)=>{
  const [zh,en,bg,accent]=titles[kind];
  const f=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
  const shape=(color,...q)=>{c.fillStyle=color;c.beginPath();for(let i=0;i<q.length;i+=2)c.lineTo(q[i],q[i+1]);c.closePath();c.fill()};
  f(0,0,w,h,bg);
  const shade=c.createLinearGradient(0,0,0,h);shade.addColorStop(0,'#fff1');shade.addColorStop(.39,'#fff0');shade.addColorStop(.86,'#0001');shade.addColorStop(1,'#0004');f(0,0,w,h,shade);
  c.strokeStyle=accent;c.lineWidth=7;
  if(kind==='hotel'){
   shape(accent,42,145,135,34,119,144);shape('#f3fff9',142,71,203,143,131,144);
   shape(accent,33,157,204,151,173,175,61,175)
  }else if(kind==='plaza'){
   c.fillStyle=accent;c.beginPath();c.arc(128,89,49,0,2*PI);c.fill();
   for(let j=0;j<3;j++){
    const y=127+19*j;c.strokeStyle=j===2?accent:'#f9f9f3';
    c.beginPath();c.moveTo(38,y);c.bezierCurveTo(98,y-68,130,y+35,209,y-21);c.stroke()
   }
  }else{
   shape(accent,43,166,95,59,148,59,90,166);
   shape('#edf9ff',103,166,165,48,208,48,151,166)
  }
  f(238,45,3,139,accent);
  c.textAlign='center';c.textBaseline='middle';c.font='900 97px "Microsoft YaHei","Noto Sans SC",sans-serif';c.fillStyle='#fff8e7';
  c.fillText([...zh].join(' '),625,85,691);
  c.font='900 37px Arial';c.fillStyle=accent;c.fillText([...en].join(' '),625,173,663)
 },{bright:1.297})
}
export function badge(b,kind,x,y,z,w,h){
 b.box(x,y,z,w+.188,h+.158,.232,ink,'metal');
 b.plane(x,y,z+.119,w,h,0xffffff,nameplate(kind));
 for(const s of [-1,1])b.box(x,y+s*(h/2+.066),z+.116,w+.129,.046,.052,kind==='office'?cyan:light,'lit')
}
let foliage=null;
function spray(){
 if(foliage)return foliage;
 foliage=drawOnce('bay.terrace.leaf',256,256,(c,w,h)=>{
   const r=seeded(39);
   for(let i=0;i<22;i++){
     const a=i*2.337,px=127+Math.cos(a)*(24+r()*71),py=135+Math.sin(a)*(34+r()*58);
     for(let j=0;j<16;j++){
       const x=px+(r()-.5)*59,y=py+(r()-.5)*58;
       const s=7.3+r()*8;
       c.fillStyle=['#a9d79c','#dbe3b9','#699375','#7eb385','#acc78a'][Math.floor(r()*5)];
       c.beginPath();c.ellipse(x,y,s*.419,s,a+r()*1.466,0,PI*2);c.fill()
     }
   }
 },{unlit:false});
 foliage.alphaTest=.41;foliage.side=2;foliage.name='green';foliage.roughness=.866;
 return foliage
}
export function greenDeck(p,x,y,z,w,seed,options={}){
 const depth=options.depth||.946;
 p.box(x,y+.204,z,w,.413,depth,options.color||sand,'concrete');
 p.box(x,y+.418,z,w-.129,.058,depth*.87,0x42432f,'coat');
 const count=Math.max(2,Math.floor(w/.91));
 for(let j=0;j<count;j++){
   const u=x+((j+.5)/count-.5)*(w-.49),h=.68+.39*seed();
   const leaf=seed.pick([0x4c874a,0x4e975a,0x66893d,0x3a7054,0x7a9d4e]);
   p.put('globe',u,y+.646,z+(seed()-.5)*.234,1.372,h*.751,.769,leaf,'green',.08,seed()*PI,.227*(j%3-1));
   p.put('plane',u,y+.83,z+.27,1.611,1.042,1,0x8bc164,spray(),-.12,(j%3-1)*.293,j*.288);
   if(j%2===0)p.put('plane',u-.047,y+.674,z+.158,1.27,1.17,1,0x6baf64,spray(),-.273,j*1.716,.246)
 }
}
export function smallTree(p,x,y,z,scale,r){
 p.rod(x,y+1.255*scale,z,.093*scale,2.491*scale,0x845944,'coat');
 for(let i=0;i<6;i++){
  const a=i*2.419,u=x+.729*scale*Math.cos(a),v=z+.697*scale*Math.sin(a);
  const h=1.986+(i%3)*.383;
  const tone=r.pick([0x5b9053,0x518849,0x346c53,0x7ba04b]);
  p.put('globe',u,y+h*scale,v,1.281*scale,(.922+.29*r())*scale,1.112*scale,tone,'green',.164,a,.221);
  p.line([x,y+1.126*scale,z],[u,y+h*scale,v],.048*scale,0x704630,'coat',true);
  for(let j=0;j<3;j++){
    const rot=a+j*2.177;
    p.put('plane',u+Math.sin(rot)*.296*scale,y+(h+.164)*scale,v+Math.cos(rot)*.317*scale,1.767*scale,1.546*scale,1,j===1?0x96bd56:0x7cac59,spray(),-.312,rot,.137*(i-2))
  }
 }
 p.put('globe',x,y+3.118*scale,z,1.326*scale,1.238*scale,1.212*scale,0x74a755,'green');
 for(let j=0;j<4;j++)p.put('plane',x,y+3.24*scale,z,2.17*scale,1.804*scale,1,0xa9c55d,spray(),-.189,j*1.369,.248*j)
}
export function glassRail(b,x,y,z,w,depth=1.023,tint=0x456575){
 b.box(x,y+.507,z,w,.977,.066,tint,'glass');
 b.box(x,y+1.056,z,w+.053,.068,.121,metal,'metal');
 for(let j=0;j<=4;j++)b.box(x+w*(j*.25-.5),y+.556,z,.052,1.16,.091,ink,'metal');
 for(const s of [-1,1])b.box(x+s*(w*.5-.046),y+.56,z-depth*.5,.127,1.121,depth,wall,'paint')
}
export function entrance(b,kind,x,z,w,h,depth){
 const g=b.at(x,0,z);
 g.box(0,h*.5,-.157,w,h,.258,0x335769,windowGlass());
 for(let j=-4;j<=4;j++){
   g.box(j*w*.124,h*.5,.047,.12,h,.204,metal,'metal');
   if(j===-1||j===1)g.box(j*.188,1.269,.193,.049,.964,.126,copper,'metal')
 }
 g.box(0,.161,.111,w,.315,.139,graphite,'metal');
 g.box(0,2.865,.111,w,.147,.165,graphite,'metal');
 const accent=kind==='office'?cyan:light;
 const profile=kind==='plaza'?ovalShape:kind==='hotel'?softShape:bevelShape;
 const roofTint=kind==='plaza'?wall:kind==='hotel'?sand:graphite;
 arc(g,0,3.759,depth*.5-.14,w+.783,.348,depth+.243,roofTint,'coat',profile);
 arc(g,0,3.573,depth*.5-.14,w+.628,.107,depth+.213,ink,'coat',profile);

 if(kind==='plaza'){
   arc(g,0,3.665,depth*.5-.124,w+.802,.064,depth+.239,accent,'lit',profile);
   for(const s of [-1,1]){
    const xx=s*3.448;
    g.line([xx,.081,1.231],[xx+s*1.426,3.598,1.542],.181,copper,'metal',true);
    g.line([xx,.081,1.231],[xx-s*1.211,3.598,depth-.511],.171,copper,'metal',true);
    g.rod(xx,.195,1.226,.291,.39,graphite,'metal');
    b.solid(x+xx,z+1.231,.662,.622,.683,0,'plaza-buttress')
   }
 }else if(kind==='hotel'){
   g.rod(0,1.439,.916,.991,2.827,0x25505b,'glass',0,0,true);
   for(const y of [.126,2.796])g.rod(0,y,.916,1.042,.162,copper,'metal',0,0,true);
   for(let i=0;i<10;i++){
    const a=2*PI*i/10;
    g.box(.997*Math.cos(a),1.452,.917+.997*Math.sin(a),.053,2.76,.056,metal,'metal',a)
   }
   for(let i=-7;i<=7;i++)g.box(i*.717,3.551,depth*.446,.073,.123,depth*.894,0x75523a,'wood');
   g.box(0,3.682,depth-.027,w-.469,.047,.052,accent,'neon');
   b.solid(x,z+.917,2.044,2.048,2.928,0,'revolving-door')
 }else{
   for(const s of [-1,1]){
    g.box(s*w*.5,4.108,.438,.831,8.134,.953,graphite,'ribs');
    g.box(s*w*.466,4.188,.948,.079,7.431,.134,copper,'metal');
    b.solid(x+s*w*.5,z+.438,.872,1.011,8.139,0,'atrium-column');
   }
   g.box(0,7.891,.412,w+.741,.281,.832,ink,'metal');
   for(let i=-3;i<=3;i++)g.box(i*1.069,5.851,.161,.103,3.483,.205,copper,'metal');
   g.box(0,3.643,depth-.036,w-.369,.059,.057,accent,'lit')
 }
 for(let i=-2;i<=2;i++)g.box(i*w*.183,3.516,depth*.489,w*.159,.041,depth*.716,accent,'lit');
 for(const s of [-1,1]){
   const u=s*(w*.5-.289);
   if(kind==='plaza')continue;
   g.box(u,1.757,depth-.522,.289,3.497,.327,ink,'metal');
   g.box(u,1.787,depth-.343,.045,2.941,.037,accent,'lit')
 }
  if(kind==='office')badge(g,kind,0,6.109,1.066,6.696,1.516);
 else if(kind==='hotel')badge(g,kind,0,4.286,depth-.207,6.274,.986);
 else for(let j=-6;j<=6;j++)g.box(j*.358,3.263,depth-.353,.067,.421,.091,copper,'metal',0,-.368);
 b.anchor('door',x,0,z+depth+.717,PI,{kind});
 if(kind!=='plaza')for(const s of [-1,1])b.solid(x+s*(w*.5-.289),z+depth-.522,.332,.362,3.561,0,'entry-pillar');
 b.solid(x,z+depth*.5-.116,w+.779,depth+.238,.493,3.511,'entry-canopy')
}
export function roofUnit(b,x,y,z,w,d){
 b.box(x,y+.881,z,w,1.762,d,metal,'ribs');
 b.box(x,y+1.782,z,w+.217,.188,d+.207,graphite,'metal');
 for(const s of [-1,1])b.box(x,y+.886,z+s*d*.504,w*.74,1.177,.173,graphite,'ribs')
}
