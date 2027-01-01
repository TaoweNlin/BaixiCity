import * as T from 'three';
import {PI} from '../../library/kit.js';
const ocean=0x134264,foam=0xfff0c5,blue=0x048f9a,gold=0xffb032,lemon=0xffe791,cherry=0xff4633,pink=0xff7985;
const forms=new Map();let enamel;
export function coating(){
 if(enamel)return enamel;
 const m=enamel=new T.MeshStandardMaterial({vertexColors:true,metalness:.109,roughness:.238});
 m.name='转角吉祥物 / 琉璃釉面';
 return m
}
function loft(key,rows,n,tint){
 if(forms.has(key))return forms.get(key);
 const p=[],u=[],c=[],i=[];
 for(let j=0;j<rows.length;j++)for(let k=0;k<n;k++){
  const [x,y,h,d,a=0]=rows[j],v=k*2*PI/n,q=Math.sin(v),z=Math.cos(v);
  p.push(x-q*h*Math.sin(a),y+q*h*Math.cos(a),z*d);
  const color=new T.Color(tint(j,q,z));c.push(color.r,color.g,color.b);u.push(k/n,j/(rows.length-1));
  const l=j*n+k,r=j*n+(k+1)%n;
  if(j<rows.length-1)i.push(l,l+n,r,r,l+n,r+n)
 }
 for(let k=1;k<n-1;k++){
  const e=n*(rows.length-1);
  i.push(0,k,k+1,e,e+k+1,e+k)
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(u,2));
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(i);g.computeVertexNormals();
 forms.set(key,g);return g
}
function fin(key,tint,points,depth){
 if(forms.has(key))return forms.get(key);
 const path=new T.Shape();path.moveTo(...points[0]);
 for(const q of points.slice(1))path.quadraticCurveTo(...q);
 path.closePath();
 const g=new T.ExtrudeGeometry(path,{depth,bevelEnabled:true,bevelSegments:1,bevelSize:.069,bevelThickness:.091,curveSegments:6});
 g.translate(0,0,-depth*.5);
 const color=new T.Color(tint),c=[];
 for(let i=0;i<g.attributes.position.count;i++)c.push(color.r,color.g,color.b);
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));
 forms.set(key,g);return g
}
const round='ball';
export function orcaSculpture(b,lod=0){
 const surface=coating();
 const rows=[[-2.919,.236,.233,.269],[-2.544,.021,.369,.341],[-2.131,-.182,.486,.469],[-1.723,-.208,.741,.647],[-1.152,-.137,1.062,.913],[-.467,.008,1.351,1.172],[.211,.118,1.514,1.423],[.878,.099,1.467,1.411],[1.511,.046,1.302,1.238],[1.947,-.031,1.051,1.039],[2.293,-.106,.816,.853],[2.532,-.146,.481,.627],[2.633,-.171,.225,.386],[2.662,-.172,.094,.179]];
 const g=loft('whale'+lod,lod===2?rows.filter((_,i)=>i%3===0||i===13):rows,[24,12,7][lod],(i,y,z)=>y<-.331?foam:y>.69?0x148ea2:ocean);
 b.put(g,0,0,0,1,1,1,0xffffff,surface);
 if(lod===2){
  b.put('globe',-2.779,.299,0,.979,1.342,.476,blue,'paint',0,0,-.358);
  b.put('globe',1.191,.209,1.359,.429,.477,.183,foam,'lit');
  return
 }
 const tail=fin('whale-tail',blue,[[-2.44,.172],[-2.783,1.256,-3.811,1.34],[-3.799,.554,-3.343,.201],[-3.98,.066,-4.212,-.641],[-3.143,-.826,-2.44,.172]],.253);
 b.put(tail,0,0,0,1,1,1,0xffffff,surface);
 const back=fin('whale-dorsal',0x13778f,[[-1.412,.619],[-1.612,1.883,-1.287,2.416],[-.538,1.979,-.112,1.118],[-.572,.219,-1.412,.619]],.342);
 b.put(back,0,0,0,1,1,1,0xffffff,surface);
 const flipper=fin('whale-wing',blue,[[-.131,-.214],[-1.133,.217,-1.838,-1.008],[-1.073,-1.608,-.128,-.971],[.163,-.518,-.131,-.214]],.29);
 b.put(flipper,0,0,1.093,1,1,1,0xffffff,surface);
 b.put(round,.121,.779,1.146,1.282,.692,.411,foam,'lit',0,.027,.31);
 b.put(round,1.311,.19,1.317,.567,.622,.197,0x050e25,'paint',0,.193,.067);
 b.put(round,1.208,.283,1.427,.169,.186,.077,0xffffff,'neon');
 b.put(round,.931,-.192,1.377,.492,.181,.12,pink,'lit',0,0,.113);
 if(lod===1)return;
 b.put(round,1.396,.081,1.416,.081,.081,.042,foam,'lit');
 // Two-toned earpiece and a warm LED ring, with a tether into the flipper.
 b.rod(-.793,.664,1.102,.534,.246,ocean,'metal',PI*.5,0,true);
 b.rod(-.793,.665,1.231,.457,.141,cherry,'lit',PI*.5,0,true);
 b.rod(-.793,.667,1.332,.324,.092,gold,'neon',PI*.5,0,true);
 b.rod(-.793,.672,1.41,.239,.071,blue,'paint',PI*.5);
 for(let j=0;j<8;j++){
   const at=t=>[-.788+.213*t,1.072+.583*Math.sin(t*1.607),1.146-1.326*t*t];
   b.line(at(j/8),at((j+1)/8),.081,gold,'metal')
 }
 const smile=fin('whale-smile',ocean,[[1.513,-.264],[1.939,-.588,2.349,-.29],[1.909,-.451,1.513,-.264]],.033);
 b.put(smile,.047,0,2.071,1,1,1,0xffffff,surface,0,.562);
 for(let i=0;i<11;i++){
   const a=PI*(.73+.163*i),R=3.287+.141*(i%3),scale=.127+.076*(i%4);
   b.put('globe',Math.cos(a)*R,Math.sin(a)*R,.543,scale,scale,scale,i%2?lemon:0x5afff4,'neon')
 }
}
export function croissantSculpture(b,lod=0){
 const count=lod===2?7:19,rows=[];
 for(let i=0;i<count;i++){
   const t=i/(count-1),a=(t-.5)*2.761,bread=.099+.671*Math.max(.0,Math.sin(t*PI))**.717;
   const radius=bread*(i%2?.94:.72);
   rows.push([Math.sin(a)*1.748,1.673*Math.cos(a)-1.113,radius,radius*1.026,-a])
 }
 const g=loft('crescent'+lod,rows,lod===0?16:7,(i,y)=>i%2?y>.48?0xffd37a:0xffa32e:y>.48?0xf4963a:0xb9551e);
 b.put(g,0,0,0,1,1,1,0xffffff,coating());
 if(lod===2)return;
 for(const s of [-1,1]){
   const x=s*.38;
   b.put('ball',x,.486,.674,.152,.209,.092,0x3e251d,'paint');
   b.put('ball',x+.013,.551,.725,.056,.059,.036,0xffffff,'lit');
   b.put('ball',s*.61,.297,.583,.184,.082,.081,0xed5b43,'lit')
 }
 for(let k=0;k<4;k++){
   const a=k*PI*.5,x=2.125*Math.cos(a+.156),y=1.56*Math.sin(a+.156);
   b.box(x,y,.311,.127,.459,.127,lemon,'neon',0,.211);
   b.box(x,y,.311,.391,.101,.091,lemon,'lit',0,.211)
 }
}
