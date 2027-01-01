import * as T from 'three';
import {PI,TAU,seeded,lathe} from './forge.js';
import {D,coal,silver,paper,white,bone,wood,amber} from './fixtures.js';
const crust=0xe49b45,caramel=0xaa6225,butter=0xffca78,rouge=0xe04746,cream=0xffedc8;
const cache=new Map();
function pastryShell(detail){
 if(cache.has(detail))return cache.get(detail);
 const width=detail===0?62:detail===1?28:11,around=detail===0?13:detail===1?8:6;
 const p=[],uv=[],ix=[];
 for(let j=0;j<=width;j++){
   const u=j/width,angle=(u-.5)*2.835;
   const hump=Math.pow(Math.max(0,Math.sin(u*PI)),.619);
   const x=.416*Math.sin(angle),z=.293*(1.-Math.cos(angle))-.121;
   for(let i=0;i<=around;i++){
     const t=i/around,a=t*TAU;
     const seam=TAU*(9.38*u+.66*t+.071*Math.cos(3.*angle));
     const peel=detail===0?1.+.096*Math.sin(seam)-.047*Math.cos(2*seam):1.+.119*Math.sin(TAU*(6.4*u+.56*t));
     const fat=peel*(.151+.849*hump);
     const radial=.173*Math.cos(a)*fat;
     const X=x+radial*Math.sin(angle),Z=z-radial*Math.cos(angle);
     const Y=Math.max(-.482,-.316+.251*hump+.458*Math.sin(a)*fat);
     const q=p.length/3;
     p.push(X,Y,Z);uv.push(u,.36+.45*Math.sin(a)+.072*Math.sin(seam));
     if(i&&j)ix.push(q-around-2,q-1,q,q-around-2,q,q-around-1);
   }
 }
 for(const s of [-1,1]){
   const start=s===1?width*(around+1):0;
   for(let j=2;j<=around;j++)if(s>0)ix.push(start,start+j,start+j-1);else ix.push(start,start+j-1,start+j);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 for(let i=0;i<ix.length;i+=3){const m=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=m;}
 g.setIndex(ix);g.computeVertexNormals();g.name='起酥可颂';
 cache.set(detail,g);return g;
}
export function croissant(b,x,y,z,w=.223,h=.096,yaw=0){
 const large=w>.437;
 b.shape(pastryShell(large&&!b.l?0:b.l?2:1),x,y+h*.5,z,w,h,w*1.087,large?0xfeb74d:0xedac56,'crumb',yaw,0,0,large?.247:0);
 if(large&&!b.l){
   const p=b.at(x,y,z);
   for(let k=-3;k<=3;k++){
     const u=k*.138;
     const X=.398*w*Math.sin(u*2.391);
     const Y=h*(.272+.177*Math.cos(u*4.373));
     const Z=w*(.062+.089*Math.abs(u));
     p.bend([[X-.021,Y-.097,Z],[X-.066,Y+.022,Z+.034],[X+.082,Y+.179,Z-.014]],
       .018,0xffdd89,'icing',.472,6,5);
   }
 }
}
export function baguette(b,x,y,z,w=.127,h=.493,angle=.111,lean=.179){
 const p=b.at(x,y,z,angle,-lean);
 const shape=lathe('法棍',[[0,0],[.068,.62],[.16,.938],[.271,1],[.757,.971],[.883,.84],[.972,.444],[1,0]],9);
 p.shape(shape,0,h*.5,0,w,h,w,crust,'crumb');
 if(b.l)return;
 for(let j=0;j<4;j++)p.shape('leaf',0,h*(.241+.173*j),w*.454,w*.66,w*.238,w*.171,butter,'steamed',0,.104,.58);
}
export function bun(b,x,y,z,w=.174,seed=0){
 const p=b.at(x,y,z,seed*.281);
 p.shape(lathe('小麦球',[[0,0],[.019,.68],[.234,1],[.634,.894],[.879,.603],[1,.231],[1,0]],10),
  0,w*.287,0,w,w*.579,w,seed%2?0xffbb65:0xecad5f,'crumb');
 if(!b.l){
   for(const side of [-1,1])p.shape('leaf',.039*w,.563*w,0,.651*w,.123*w,.102*w,0xffedbb,'steamed',side*.683);
   if(seed%3===0)for(let j=0;j<4;j++){
     const a=j*TAU/4+.043;
     p.shape('nut',Math.sin(a)*.269*w,.477*w,Math.cos(a)*.262*w,.081*w,.052*w,.156*w,0x69412b,'icing',a);
   }
 }
}
export function berry(b,x,y,z,w=.048){
 const p=b.at(x,y,z,.153,.157,.29);
 p.shape(lathe('莓果',[[0,0],[.116,.476],[.49,.991],[.747,.927],[.921,.736],[1,.343],[1,0]],8),0,w*.639,0,w,w*1.279,w,rouge,'gel');
 if(!b.l)for(let i=0;i<3;i++)p.shape('leaf',0,1.19*w,0,w*.785,w*.131,w*.231,0x467040,'canvas',PI*i/3);
}
export function cake(b,x,y,z,r=.078,id=0){
 const p=b.at(x,y,z);
 p.cylinder(0,.011,0,r*1.198,.021,0xab7432,'brass',11);
 const body=[0xffefcc,0x65422e,0xcaebc4,0xffb26a][id%4];
 p.cylinder(0,.067,0,r,.101,body,'icing',18);
 if(!b.l){
   p.cylinder(0,.055,0,r+.0018,.013,id%2?cream:0xc55742,'icing',18);
   p.cylinder(0,.093,0,r+.0017,.009,cream,'steamed',18);
   p.cylinder(0,.117,0,r*.971,.013,id%3===1?0x492a22:cream,'gel',18);
   if(id%2===0){
     berry(p,0,.118,0,.668*r);
     for(let j=0;j<4;j++){
       const a=TAU*j/4+.393;
       p.shape('leaf',.613*r*Math.sin(a),.128,.613*r*Math.cos(a),.38*r,.037,.363*r,cream,'icing');
     }
   }
   else{
     p.shape('leaf',-.02,.145,0,r*.64,.061,.041,cream,'icing');
     p.box(.018,.162,.019,.039,.071,.008,0x462619,'gel',0,.288,.307);
   }
 }
}
export function basket(b,x,y,z,r=.261){
 const p=b.at(x,y,z);
 p.shape(lathe('藤筐',[[0,0],[0,.641],[.111,.682],[.89,.986],[1,1],[1,.927],[.121,.635],[.119,0]],14),0,r*.473,0,2*r,.943*r,2*r,0xc69448,'oak');
 for(const s of [.22,.86])p.cylinder(0,r*s,0,(.66+s*.401)*r,.023,0x8d572d,'ripple',13);
 if(!b.l){
   p.ring(0,r*.901,0,r,.021,0xd7af71,'oak',PI*.5);
   for(let k=0;k<11;k++){
     const f=p.at(0,0,0,k*TAU/11);
     f.wire([0,.042,r*.723],[0,r*.878,r*.987],.008,0x9c6733,'oak',0,5);
   }
 }
}
export function tray(b,x,y,z,w,d,mode=0,seed=11){
 const p=b.at(x,y,z),r=seeded(seed);
 p.soft(0,.017,0,w,.034,d,.014,mode===0?0xa6937a:0x865430,mode===0?'steel':'oak');
 p.box(0,.036,0,w-.031,.014,d-.031,paper,'canvas');
 if(b.l===2)return;
 const n=Math.max(1,Math.floor(w/(mode===1?.241:.199)));
 const rows=b.l?1:Math.max(1,Math.floor(d/.187));
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
   if(j>0&&i===n-1&&r()<.419)continue;
   const X=(i+.5-n*.5)*w/n,Z=(j+.5-rows*.5)*d/rows;
   if(mode===0)cake(p,X,.043,Z,.074,Math.abs(seed+j+(i>>1))%4);
   else if(mode===1)croissant(p,X,.043,Z,.212,.11,.161*r());
   else bun(p,X,.043,Z,.162,i+seed);
 }
 if(!b.l){
   p.box(0,.065,d*.5,.254,.073,.023,D,'enamel',0,-.183);
   p.print('price'+mode,0,.067,d*.5+.015,.242,.062,.116,0,-.183);
 }
}

