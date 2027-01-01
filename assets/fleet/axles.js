import {Batch,K,pi,hp,tau} from './surface.js';
import {alloy,bikeWheel} from './rims.js';
const {accent,black,slate,metal,rim,chrome,rubber,tread,amber}=K;
export function wheel(r,w,bike=false,far=false,style='',detail=far?0:2){
 if(!far&&bike)return bikeWheel(r,w,detail)
 if(!bike&&!far&&style!=='tram')return alloy(r,w,style,detail);
 const offroad=style==='suv',city=style==='mini';
 const b=new Batch(false),n=far?16:city?24:28;
 const disc=(rad,width,mat,xc=0,steps=n)=>b.rod([xc-width/2,0,0],[xc+width/2,0,0],rad,mat,steps);
 if(far){
  const bead=offroad?.59:style==='coupe'?.73:style==='van'?.61:bike?.679:.684;
  disc(r,w,rubber);disc(r*bead,w+.006,offroad?metal:rim);disc(r*(bead-.054),w+.008,slate);disc(r*.163,w+.012,metal,0,8);
  // Keep the wheel face dark between spokes. These flared spokes are flat,
  // while the near wheel has its own inner barrel, spokes, rotor and lugs.
  for(const s of [-1,1]){
   const spokes=city?4:offroad||bike?6:style==='taxi'?7:style==='van'?8:5;
   for(let j=0;j<spokes;j++){
    const ang=j*tau/spokes
    const point=(q,d)=>[s*(w*.5+.006),r*q*Math.cos(ang+d),r*q*Math.sin(ang+d)]
    b.face([point(.147,-.152),point(bead-.029,city?.016:-.192),point(bead-.029,city?.628:.012),point(.147,city?.544:.214)],offroad?metal:rim)
   }
  }
  return b.geometry()
 }
 const contour=(section,col)=>{
  const samples=[];
  for(let i=0;i<=n;i++){
   const a=i*tau/n;
   samples.push(section.map(([x,q])=>[w*x,Math.cos(a)*q*r,Math.sin(a)*q*r]))
  }
  b.grid(samples,col,true)
 };
 if(offroad){
  contour([[-.47,.578],[-.519,.713],[-.521,.809],[-.496,.933],[-.428,.978],[-.21,.989],[.21,.989],[.428,.978],[.496,.933],[.521,.809],[.519,.713],[.47,.578]],rubber);
  for(let j=0;j<32;j++)for(const s of [-1,1]){
   const a=(j+.36*(1+s))*tau/32,d=Math.cos(a),e=Math.sin(a);
   b.box(s*w*.247,d*r*.982,e*r*.982,w*.486,r*.047,r*.129,tread,0,[a,.176*s,0])
  }
 }else contour([[-.40,.618],[-.521,.718],[-.526,.858],[-.48,.915],[-.39,.969],[-.23,.991],[0,1],[.23,.991],[.39,.969],[.48,.915],[.526,.858],[.521,.718],[.40,.618]],rubber);
 contour([[-.41,.68],[-.41,.605],[.41,.605],[.41,.68]],slate);
 if(!bike)disc(.548*r,w*.55,black,0,20);
 for(const s of [1,-1]){
  const x=w*s*.49;
  // Brake rotor between the cast wheel and the central hub.
  const p=(q,A,X=x)=>[X,r*q*Math.cos(A),r*q*Math.sin(A)];
  contour([[s*.54,.81],[s*.54,.788]],tread);
  contour([[s*.50,.712],[s*.53,.687],[s*.52,.66]],bike?accent:chrome);
  contour([[s*.52,.662],[s*.445,.624],[s*.39,.605]],metal);
  contour([[s*.304,.32],[s*.304,.477]],metal);
  for(let i=0;i<16;i++){
   const a=i*tau/16;
   b.face([p(.421,a-.075,w*s*.313),p(.452,a-.06,w*s*.313),p(.452,a+.049,w*s*.313),p(.421,a+.056,w*s*.313)],black)
  }
  if(city){
   // Closed aero discs with three tapered brake-cooling windows.
   disc(r*.617,.012,slate,w*s*.454,24);
   for(let j=0;j<3;j++){
    const a=tau*j/3,f=w*s*.538;
    b.grid(Array.from({length:7},(_,i)=>{
     const t=i/6;
     return [p(.194,a+.68*t-.212,f),p(.351,a+1.483*t-.178,f),p(.607,a+1.66*t+.095,f*.99)]
    }),chrome,s<0);
    b.face([p(.35,a+.423,f+.003*s),p(.532,a+.495,f+.003*s),p(.553,a+.721,f+.003*s),p(.36,a+.567,f+.003*s)],metal)
   }
  }
  if(offroad){
   contour([[s*.523,.752],[s*.542,.702],[s*.54,.603]],rubber);
   contour([[s*.54,.609],[s*.545,.565]],slate);
   for(let j=0;j<6;j++){
    const a=j*pi/3;
    b.face([p(.189,a-.373,x),p(.571,a-.212,x),p(.572,a+.231,x),p(.182,a+.422,x)],metal);
    b.face([p(.211,a-.234,x*1.012),p(.553,a-.126,x*1.014),p(.542,a+.133,x*1.01),p(.235,a+.207,x*1.012)],slate);
    b.face([p(.574,a-.099,w*s*.551),p(.628,a-.091,w*s*.551),p(.616,a+.059,w*s*.551),p(.581,a+.076,w*s*.551)],chrome)
   }
  }
  const rays=offroad||city?0:bike?6:5;
  for(let i=0;i<rays;i++){
   const a=tau*i/rays;
   const blade=[p(.144,a-.365,x*.97),p(.608,a-.215,x*.80),p(.645,a-.153,x*.87),p(.645,a+.017,x*.9),p(.407,a+.112,x*.979),p(.166,a+.51,x*1.048)];
   b.face(blade,slate);
   b.face([p(.153,a-.31,x*1.014),p(.441,a-.146,x*.975),p(.65,a-.192,x*.925),p(.65,a-.129,x*.975),p(.247,a+.222,x*1.04)],chrome);
   b.face([p(.254,a+.13,x*1.045),p(.438,a+.09,x*1.018),p(.644,a+.244,x*.959),p(.603,a+.295,x*.91)],bike?metal:rim);
   b.face([p(.217,a+.18,x*1.018),p(.433,a+.116,x*1.014),p(.39,a+.191,x*1.016)],bike?accent:metal);
   const A=a+.055;
   b.face([p(.859,A,w*s*.537),p(.917,A,w*s*.524),p(.902,A+.23,w*s*.534),p(.852,A+.25,w*s*.54)],tread);
  }
  if(!offroad)for(let j=0;j<32;j++){
   const a=j*tau/32;
   const d=[p(1.004,a-.06,0),p(.985,a+.015,s*w*.34),p(.993,a+.041,s*w*.29),p(1.005,a-.013,0)];
   b.face(d,black)
  }
  disc(r*.205,.027,darkHub,x,12);
  disc(r*.122,.031,offroad?chrome:metal,x,12);
  disc(r*.077,.035,bike?chrome:accent,x,10);
  for(let j=0;j<5;j++){
   const v=p(.158,j*tau/5,x+s*.014);
   b.rod(v,[v[0]+s*.002,v[1],v[2]],.008,chrome,5)
  }
 }
 disc(r*.16,w,metal,0,12);
 return b.geometry()
}
const darkHub=0x182332;
export function fender(b,x,z,y,r,w,min,max,col){
 const a=[],l=[];
 const n=b.far?9:b.high?57:21;
 for(let i=0;i<=n;i++){
  const k=min+(max-min)*i/n;
  const sweep=(dx,dd)=>[x+dx*w,y+(r+dd)*Math.cos(k),z+(r+dd)*Math.sin(k)];
  a.push(b.high?Array.from({length:17},(_,j)=>{const f=(j/8-1)*hp;return sweep(Math.sin(f),-.017+.031*Math.cos(f))}):[[-1,-.017],[-.99,-.006],[-.83,.004],[0,.014],[.83,.004],[.99,-.006],[1,-.017]].map(([dx,dd])=>sweep(dx,dd)));
  if(b.far)continue
  l.push([sweep(-1,-.017),sweep(-.81,-.014),sweep(0,-.005),sweep(.81,-.014),sweep(1,-.017)]);
 }
 b.grid(a,col,true);if(b.far)return
 b.grid(l,rubber);
 for(const j of [0,n])b.face([...a[j],...l[j].toReversed()],metal)
}
