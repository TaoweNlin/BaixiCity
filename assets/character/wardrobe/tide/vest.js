import {at,bell,bodyWeight,ramp,mix,stretch,line,leather,metal,cloth,silk,D} from './pattern.js';
const {PI,sin,cos,abs,asin}=Math;
const rows=[
 [179,19.5,-12,33],[182,22.4,-16,34.6],[198,26.8,-21.3,37.1],[207,39,-22,39],[215,55,-25.8,43],
 [225,62,-29.4,48],[239,61,-30.1,58],[248,59.1,-29.2,70],[260,58.6,-28.8,80],
 [275,58.3,-27.8,85.5],[286,56.2,-27,84.2],[297,52.1,-26,78],[309,47,-25.9,74],
 [322,44.3,-26.9,72.7],[338,43.9,-29.4,72.4],[351,46,-31,73],[375,55.5,-36.4,75.2],
 [391,60.4,-38.2,73],[409,62,-38,66],[428,59,-34,52],[439,56,-30,49]
];
function body(y,angle,h=0){
 const [r,b,f]=at(rows,y),a=angle*D;
 const c=cos(a),s=sin(a),x=(r+h)*stretch(s,.92);
 const bridge=bell((y-276)/24)*Math.max(0,c)*(3.4*bell((abs(x)-27)/17)-1.9*bell(x/9));
 return [x,y,.5*(b+f)+(.5*(f-b)+h)*stretch(c,.92)+bridge];
}
function on(x,y,h,back){
 const azimuth=asin(Math.max(-.998,Math.min(.998,stretch(x/(at(rows,y)[0]+h),1/.92))))/D;
 return body(y,back?180-azimuth:azimuth,h);
}
const yoke=p=>{
 const w=(1-ramp(p[1],193,212))*.88;
 if(w===0)return bodyWeight(p);
 return {Neck:w,Chest:1-w};
};
export function vest(b){
 // Knitted mock neck, armholes and longitudinal ribbed construction.
 b.patch(64,64,(u,v)=>body(mix(179,438,v),u*360),'knit',yoke,cloth,{loop:true,
   shade:(p,u)=>.91+.055*cos(u*40*PI)-.155*bell((p[1]-208)/3.8)-.16*bell((p[1]-398)/14)});
 for(let j=0;j<22;j++){
   const a=(j+.5)*360/22;
   b.patch(1,36,(u,v)=>body(mix(182,406,v),a+(u-.5)*1.6,.39),'ink',yoke,cloth);
 }
 for(const [t,l,r,col] of [[179,3,1.2,'ink'],[182,1.5,.88,'light'],[202,3.6,.87,'ink']]){
   b.patch(48,2,(u,v)=>body(t+v*l,u*360,r),col,yoke,cloth,{loop:true});
 }
 // Bias-cut front and back bibs. Offset the independent covers and the
 // decorative panels from the continuous inner knit by real millimetres.
 function cut(edge,back=false){
   const surface=(u,v,lift=0)=>{
     const [y0,y1]=[edge[0][0],edge.at(-1)[0]],y=mix(y0,y1,v);
     const [lo,hi,relief]=at(edge,y);
     return body(y,mix(lo,hi,u),relief+lift);
   };
   b.patch(30,35,(u,v)=>surface(u,v),back?'bib':'bibHi',bodyWeight,silk,{
     shade:(p,u,v)=>.91+.14*sin(PI*u)-.29*bell((u-.92)/.16)-.16*bell((v-.015)/.082)-.11*bell((1-v)/.028)
   });
   for(const side of [0,1]){
     const path=line(41,v=>surface(side,v,.47));
     b.cord(path,2.47,'bronze',bodyWeight,leather);
     b.cord(line(41,v=>surface(side,v,1.87)),1.54,side===0?'foam':'gold',bodyWeight,leather);
   }
   for(const end of [0,1]){
     b.cord(line(23,u=>surface(u,end,.61)),1.72,'foam');
   }
   return surface;
 }
 const front=cut([[255,-13,18,3.4],[260,-21,37,3.6],[274,-24,68,4],[288,-24,83,4.4],
   [302,-23,88,5],[317,-22,75,6],[342,-21,63,6.1],[353,-16,61,6.7],[361,9,60,6.8],
   [374,43,62,8],[379,54,60,8]]);
 const rear=cut([[244,221,226,2.7],[252,200,230,3],[267,168,237,3],[279,129,239,4],
   [292,104,240,4.5],[316,95,229,5.3],[335,104,212,6.2],[360,114,196,7.3],[377,121,165,7.7],[382,128,139,7.8]],true);
 b.patch(36,5,(u,v)=>body(278+27*u+13*v,69+54*u,2.8),'bib',bodyWeight,leather);
 b.patch(40,5,(u,v)=>body(300+14*sin(u*PI)+14*v,229+115*u,3.3),'bib',bodyWeight,leather);
 b.cord(line(32,u=>body(314+14*sin(u*PI),229+115*u,3.92)),1.12,'bronze');
 for(const [u,w,offset,key] of [[.39,.051,1,'bronze'],[.39,.029,1.5,'ink'],[.394,.012,1.91,'silver']]){
   b.patch(3,24,(a,v)=>front(u+w*(2*a-1)-.085*v,.17+.57*v,offset),key,bodyWeight,metal);
 }
 // Raised diagonal warm reflection tape across the rear panel.
 b.patch(34,4,(u,v)=>rear(.08+.86*u,.72-.23*u+.036*sin(PI*2*u)+.078*v,.94),'foam',bodyWeight,cloth);
 b.patch(16,4,(u,v)=>front(.055+.24*u,.225-.05*u+.072*v,1),'ochre',bodyWeight,leather);
 for(const [u,v] of [[.12,.25],[.84,.23],[.09,.705],[.4,.174]]){
   const [x,y]=front(u,v);
   b.pad(([a,c,d])=>on(x+a,y+c,6.8+d,false),[0,0,0],[2.46,2.46,1.4],'silver',bodyWeight,metal,.85,0,10);
 }
 strap(b);
}
function strap(b){
 // A continuous strap over the right shoulder. Preserve the black outer
 // piping and enamel clip when leaning or turning the chest.
 for(const back of [false,true]){
   const track=back?[[205,-40,11,4],[212,-42,12,6.8],[223,-40,12,6.1],[246,-33,12,8],[266,-23,12,10],[303,-4,11,9],[311,-2,10,9]]:
     [[205,-40,11,4],[213,-42,11.5,5.1],[223,-38,11.8,6.2],[244,-29,11.8,6.9],[266,-19,11.7,9.1],[279,-12,10.3,9.8],[284,-10,9,9.4]];
   const surface=(u,y,h=0)=>{
     const [x,r,d]=at(track,y);
     if(y<215){
       const k=ramp(y,204,215);
       const p=on(x+r*u,Math.max(y,215),d+h,back);
       return [p[0],y-h*.52,mix(6+(back?-1:1)*4,p[2],k)];
     }
     return on(x+r*u,y,d+h,back);
   };
   const end=track.at(-1)[0];
   b.patch(7,36,(u,v)=>surface(2*u-1,mix(205,end,v)),'tar',bodyWeight,leather,{flip:back});
   for(const j of [-1,1]){
     b.cord(line(26,u=>surface(j,mix(205,end,u),.4)),1.54,'black');
     b.cord(line(26,u=>surface(.86*j,mix(205,end,u),.74)),.55,'steel');
   }
   for(const [y,h,col] of back?[[246,5,'gold'],[252,3,'ochre'],[297,12,'ochre']]:
                                    [[218,6,'gold'],[219,4,'ink'],[233,25,'ink'],[236,18,'silver'],[240,10,'steel'],[240,7,'silver'],[258,5,'tar']]){
     b.patch(8,7,(u,v)=>surface((2*u-1)*1.16,y+v*h-(u-.5)*9,2.31+Math.sin(PI*v)*1.26+(y>=236&&y<254?1.8:0)),
       col,bodyWeight,metal,{flip:back});
   }
 }
 b.patch(10,6,(u,v)=>[-40+22*(u-.5),205-1.12*sin(PI*v),2+8*v],'tar','Chest',leather);
}
