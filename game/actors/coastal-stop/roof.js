import {pi,pm,top,X,Z} from '../streetside/forge.js'
export const navy=0x102942,blue=0x0a5375,azure=0x0883ab,tide=0x16b2c4,frost=0xeff7f8,bright=0xc4d8de,
  silver=0x869fae,steel=0x587187,coal=0x1c3244,seal=0x1d2733,amber=0xffba38,orange=0xf76833,
  ice=0xcaffff,cream=0xffedd0,oak=0xb87941,plank=0xc98c53
export const columns=[-12.5,-7.5,-2.5,2.5,7.5]
export const edges=[-1.952,.931]
const XL=-14.27,XR=10.28,ZL=-3.645,ZR=3.054
const length=XR-XL,center=(XL+XR)*.5
const ridge=z=>3.507+.337*Math.cos((z+.316)*.514)+.033*z
const soffit=z=>ridge(z)-.148
function inset(z){
 const r=.829,t=Math.min(z-ZL,ZR-z)
 return t>r?0:r-Math.sqrt(Math.max(0,r*r-(r-t)**2))
}
const strip=(b,z0,z1,c,tag,detail)=>{
 const samples=[z0,z1]
 for(let i=1;i<detail;i++)samples.push(z0+(z1-z0)*i/detail)
 for(const d of [.012,.066,.147,.286,.514,.802]){
   if(ZL+d>z0&&ZL+d<z1)samples.push(ZL+d)
   if(ZR-d>z0&&ZR-d<z1)samples.push(ZR-d)
 }
 samples.sort((a,b)=>a-b)
 const pt=(z,right,y)=>[right?XR-inset(z):XL+inset(z),ridge(z)+y,z]
 for(let j=1;j<samples.length;j++){
   const a=samples[j-1],d=samples[j]
   const row=(lo,hi)=>[pt(a,0,lo),pt(d,0,hi),pt(d,1,hi),pt(a,1,lo)]
   b.face(row(0,0),c,tag)
   if(tag!=='glass'){
    b.face(row(-.148,-.148).reverse(),bright,'paint')
    for(let s=0;s<2;s++){
     const panel=(h1,h2,shade)=>b.face([pt(a,s,h1),pt(a,s,h2),pt(d,s,h2),pt(d,s,h1)],shade,'paint')
     panel(.005,-.103,blue);panel(-.104,-.151,tide)
    }
   }
 }
 for(const z of [z0,z1])b.face([pt(z,0,0),pt(z,1,0),pt(z,1,-.148),pt(z,0,-.148)],blue,'metal')
}
// Two opaque sweeps wrap a narrow skylight. The overhanging ends round in
// plan, with a separate gasket, aluminium fascia, gutter and lighting rail.
export function canopy(b,signs,lod){
 const far=lod===2,high=!lod
 strip(b,ZL,-.991,frost,'paint',far?2:11)
 strip(b,.246,ZR,frost,'paint',far?2:11)
 strip(b,-.991,.246,0x88c7d9,far?'screen':'glass',far?1:6)
 for(const x of [XL+.061,XR-.061]){
  b.box(x,3.686,-.368,.115,.165,1.291,blue,'paint',.031)
 }
 for(const z of [ZL,ZR]){
  const h=ridge(z),front=z>0,s=front?1:-1
  b.box(center,h-.132,z,length-1.576,.274,.151,blue,'paint',.065)
  b.box(center,h-.231,z+s*.074,length-1.683,.059,.036,tide,'paint',.014)
  if(!far){
    b.box(center,h-.047,z+s*.068,length-1.746,.043,.061,frost,'alloy',.018)
    b.box(center,h-.255,z-s*.067,length-1.706,.066,.091,coal,'metal',.014)
    b.box(center,h-.301,z-s*.142,length-1.948,.025,.043,ice,'led',.011)
  }
 }
 for(const z of [-1.001,.256]){
   b.box(center,ridge(z)-.057,z,length,.176,.11,navy,'metal',.018)
   if(high)b.box(center,ridge(z)+.041,z,length-.046,.02,.082,silver,'metal',.01)
 }
 if(far)return
 for(const z of [-3.178,-1.437,.693,2.641]){
  const y=soffit(z)
  b.box(center,y-.104,z,length-1.159,.19,.107,blue,'metal')
  b.box(center,y-.196,z,length-1.19,.046,.214,navy,'metal')
  if(high)b.box(center,y-.048,z,length-1.166,.038,.198,silver,'alloy')
 }
 for(let i=0;i<=20;i++){
   const x=XL+.291+i*1.199
   b.box(x,3.792,-.365,.053,.108,1.227,steel,'metal')
   if(high)b.box(x,3.853,-.365,.032,.022,1.227,frost,'alloy')
 }
 // Roof panels are interrupted by real purlins rather than a printed pattern.
 for(const z of [-2.64,1.874]){
  const y=soffit(z)
  for(let i=0;i<5;i++){
   const x=-12.017+i*5
   b.box(x,y-.278,z,3.906,.103,.187,coal,'metal',.024)
   b.box(x,y-.335,z,3.672,.029,.136,cream,'neon',.013)
   if(!high)continue
   b.box(x,y-.24,z-.105,3.903,.024,.041,silver,'alloy')
   for(const s of pm){
    b.box(x+1.49*s,y-.152,z,.048,.24,.109,steel,'metal',.01)
    b.box(x+1.883*s,y-.306,z,.045,.062,.209,frost,'metal',.009)
   }
  }
 }
 for(const z of [-2.997,-2.819,-2.441,-2.237,-2.034,-1.844,-1.638,1.103,1.324,1.545,1.729,2.017,2.221,2.428]){
  const y=soffit(z)
  if(high)b.box(center,y-.064,z,length-.838,.108,.034,0x94acb7,'metal')
 }
 if(!high)return
 const trim=z=>Math.atan(-(ridge(z+.01)-ridge(z-.01))*50)
 for(const z of [-3.284,-2.798,-2.312,-1.826,-1.34,.546,1.032,1.518,2.004,2.49,2.841]){
   b.box(center,ridge(z)+.007,z,length-.638,.029,.017,0xbad3da,'alloy',.007,[trim(z),0,0])
 }
 for(let j=0;j<10;j++){
   const x=XL+.849+j*2.516
   const z=j%2===1?-.714:-.027
   b.cylinder(x,3.804,z,.039,.123,steel,'metal')
 }
 for(const side of pm){
  const z=side>0?ZR:ZL
  for(let i=0;i<12;i++)b.box(XL+1.192+i*2.015,ridge(z)-.115,z+.085*side,.021,.181,.022,navy,'rubber')
 }
 // Captive utility trunks carry the passenger information and lighting circuits.
 for(const z of [-1.146,.414]){
   b.box(center,3.438,z,length-.27,.062,.204,steel,'metal')
   for(let j=0;j<5;j++)b.cylinder(center,3.474,z+.041*(j-2),.014,length-.312,j===1?orange:seal,'rubber',X,1,7)
   for(let j=0;j<24;j++)b.box(XL+.654+1.012*j,3.476,z,.031,.09,.242,bright,'alloy')
 }
 for(const x of [-12.466,-7.461,-2.478,2.534,7.468]){
   b.cable([[x,3.401,-1.145],[x,3.333,-1.408],[x,3.322,-1.697],[x+.07,3.119,-1.789],[x+.093,2.993,-1.869]],.024,seal,'rubber',13)
 }
}
export function pillar(b,signs,lod){
 const high=!lod,far=lod===2
 for(const z of edges){
  b.box(0,1.613,z,.259,3.156,.337,frost,'paint',.033)
  b.box(0,.227,z,.318,.406,.385,navy,'metal',.029)
  b.box(0,.056,z,.453,.106,.506,steel,'metal',.019)
  b.box(0,2.963,z,.392,.264,.529,blue,'metal',.034)
  b.solid(0,z,.356,.414,3.168,0,'pillar')
  if(far)continue
  b.box(0,.42,z,.326,.051,.394,tide,'paint',.015)
  b.box(0,2.796,z,.302,.061,.394,tide,'metal',.009)
  for(const s of pm){
    b.box(.097*s,1.621,z+.171,.032,2.282,.019,bright,'alloy',.008)
    b.box(.132*s,1.612,z,.017,2.296,.017,steel,'metal')
    if(high){
     b.box(.097*s,1.626,z-.171,.032,2.27,.019,bright,'alloy',.008)
     b.box(.132*s,1.617,z+.083,.013,2.278,.021,bright,'metal')
     for(const u of pm){
       b.cylinder(.176*s,.125,z+.191*u,.022,.041,chrome,'alloy',0,1,6)
       b.cylinder(.168*s,.119,z+.191*u,.031,.012,navy,'rubber')
       b.cylinder(.165*s,.294,z+.124*u,.014,.011,chrome,'alloy',X,1,6)
     }
    }
  }
  for(const s of pm){
    b.line([0,2.726,z],[s*.77,3.176,z],.058,blue,'metal',true)
    if(high){
      b.line([0,2.639,z],[s*.815,3.121,z],.018,steel,'metal',true)
      b.box(s*.674,3.143,z,.166,.131,.203,navy,'metal',.012)
    }
  }
  if(high){
    for(const s of pm){
      b.box(0,.601,z+s*.171,.153,.115,.018,bright,'alloy',.004)
      for(let j=0;j<4;j++)b.box(0,.564+.021*j,z+s*.183,.123,.011,.009,navy,'rubber')
      b.box(.137*s,2.613,z,.017,.151,.31,blue,'metal')
      signs.add('logo',.149*s,2.613,z,.124,.124,s*pi/2)
    }
    b.cylinder(-.179,1.555,z-.115,.031,2.616,steel,'metal')
    for(const y of [.49,1.415,2.436]){
     b.cylinder(-.179,y,z-.115,.043,.051,chrome,'alloy')
     b.box(-.142,y,z-.108,.074,.031,.063,silver,'metal')
    }
    b.box(0,2.127,z+.173,.189,.075,.014,blue,'metal')
    b.label('id',0,2.127,z+.181,.129,.068,0,'label')
  }
 }
 // Full-depth rolled lower chord with triangular stiffeners over the joints.
 const xa=edges[0]-.809,xb=edges[1]+.852
 b.box(0,3.136,(xa+xb)/2,.112,.142,xb-xa,blue,'metal')
 b.box(0,3.066,(xa+xb)/2,.247,.037,xb-xa,navy,'metal')
 if(far){
   b.line([0,2.911,-1.926],[0,3.235,-3.417],.061,blue,'metal',true)
   b.line([0,2.883,.94],[0,3.337,2.894],.061,blue,'metal',true)
   return
 }
 for(const s of pm){
   const z=s<0?-1.955:.943,end=s<0?-3.578:2.969
   b.line([0,2.689,z],[0,soffit(end)-.127,end],.071,navy,'metal',true)
   b.line([0,2.901,z],[0,soffit(end)-.077,end],.05,blue,'metal',true)
   b.box(0,3.218,z,.448,.181,.352,steel,'metal',.012)
 }
 const points=[-3.341,-2.74,-2.14,-1.54,-.941,-.341,.259,.859,1.459,2.059,2.657]
 for(let j=1;j<points.length;j++){
   const a=points[j-1],z=points[j],topA=soffit(a),topB=soffit(z)
   b.line([0,topA-.045,a],[0,topB-.045,z],.051,steel,'metal',true)
   if(a<-2.744||z>2.07)continue
   b.line([0,j%2?3.203:topA-.065,a],[0,j%2?topB-.065:3.203,z],.034,blue,'metal',true)
   if(!high)continue
   for(const s of pm){
    const x=.067*s
    b.face([[x,3.162,z-.132],[x,3.162,z+.132],[x,3.289,z]],steel,'metal')
    b.cylinder(x,3.204,z,.017,.021,chrome,'alloy',X,1,6)
   }
 }
 if(high){
   b.box(0,3.223,-.396,.185,.039,4.5,steel,'metal')
   b.cable([[0,3.106,-2.569],[0,3.24,-2.482],[0,3.253,-1.47],[0,3.384,-1.179],[0,3.468,-1.149]],.012,seal,'rubber')
 }
}
export function beams(b,lod){
 for(const z of edges){
   b.box(center,3.21,z,length-.854,.132,.184,blue,'metal')
   if(lod===2)continue
   b.box(center,3.139,z,length-.848,.025,.261,navy,'metal')
   b.box(center,3.289,z,length-.848,.029,.286,steel,'alloy')
   for(let j=0;j<4;j++){
     const x=columns[j]
     for(let i=0;i<8;i++){
       const x0=x+.625*i
       b.line([x0,i%2?3.293:3.506,z],[x0+.625,i%2?3.506:3.293,z],.024,steel,'metal',true)
     }
   }
   b.box(center,3.507,z,length-.813,.048,.123,silver,'metal')
 }
 if(lod)return
 for(let j=0;j<4;j++)for(const s of pm){
   const x0=columns[j],z0=edges[0],z1=edges[1]
   b.line([x0,3.588,s<0?z0:z1],[x0+5,3.588,s<0?z1:z0],.009,steel)
   b.box(x0+2.5,3.583,-.503,.12,.043,.122,navy,'metal',.011)
 }
}
const chrome=0xb6c6d2

