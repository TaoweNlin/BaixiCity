import {Batch,K,hp,pi,tau} from './surface.js';
import {mix,slide,cubic,shift,matrixLamp,bladeTail} from './detail.js';
const {paint,accent,black,dark,slate,metal,rim,chrome,milk,front,marker,stop,warm,teal,rubber}=K;
const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
export function rail(b,glass,variant){
 const far=b.far,g=far?b:glass;
 const doors=far?null:[new Batch(false,false,b.detail),new Batch(false,false,b.detail)],doorGlass=far?null:[new Batch(false,true,b.detail),new Batch(false,true,b.detail)];
 b.loft([[-7.927,1.047,.54,.893,.086],[-7.74,1.222,.428,.924,.127],[-7.318,1.363,.392,.925,.125],
   [-6.966,1.374,.36,.925,.086],[6.966,1.374,.36,.925,.086],[7.318,1.363,.392,.925,.125],[7.74,1.222,.428,.924,.127],[7.927,1.047,.54,.893,.086]],paint,far?1:3);
 b.loft([[-7.447,1.081,2.634,2.876,.097],[-7.26,1.219,2.68,2.949,.116],[-6.92,1.296,2.64,3.087,.177],
  [-6.51,1.323,2.677,3.136,.143],[6.51,1.323,2.677,3.136,.143],[6.92,1.296,2.64,3.087,.177],
  [7.26,1.219,2.68,2.949,.116],[7.447,1.081,2.634,2.876,.097]],milk,far?1:3);
 b.box(0,.371,0,1.91,.168,12.6,black);
 b.box(0,.916,0,2.673,.064,13.688,metal);
 b.box(0,2.703,0,2.601,.098,13.66,milk);
 for(const s of [-1,1]){
  b.box(0,1.131,s*7.166,2.186,.43,.71,slate);
  b.box(s*1.302,2.801,0,.157,.151,13.591,milk,.058);
  b.box(s*1.38,2.811,0,.018,.022,13.338,rim)
 }
 // Each vestibule is an opening. Only the northern side is used at this station.
 for(const s of [-1,1]){
  const edge=1.356*s;
  for(const [l,r] of [[-6.776,-4.624],[-2.976,2.976],[4.624,6.776]]){
   const mid=(l+r)/2,w=r-l;
   b.box(edge,1.251,mid,.072,.65,w,paint);
   b.box(s*1.396,1.42,mid,.016,.033,w,accent);
   b.box(s*1.397,1.536,mid,.019,.131,w,K.pale);
   b.box(s*1.338,2.705,mid,.092,.215,w,paint);
   b.box(s*1.386,2.7,mid,.013,.061,w,accent);
   const cells=w>4?4:2;
   for(let j=0;j<cells;j++){
    const lo=l+j*w/cells,hi=lo+w/cells;
    b.box(edge,2.1,lo+.039,.099,1.208,.087,K.pale);
    if(!far){
     glazingSeal(b,s,1.356,2.075,(lo+hi)*.5+.031,hi-lo-.135,.831,.053,.081);
     if(w>4&&j===2){
      b.box(s*1.299,2.083,0,.102,1.103,.42,K.pale);
      b.box(s*1.244,2.106,0,.018,.481,.37,metal);
      b.sideSign(s>0?'cape':'citrus',s*1.229,2.105,0,-.342,.457,true)
     }
    }
    if(far)g.face([[s*1.368,1.595,lo],[s*1.368,1.595,hi],[s*1.339,2.602,hi],[s*1.339,2.602,lo]],K.smoke);
    else g.grid(seq(b.high?11:4,v=>seq(b.high?13:5,u=>[s*(1.368-.029*v+.011*Math.sin(pi*u)*Math.sin(pi*v)),mix(1.595,2.602,v),mix(lo,hi,u)])),dark,s===1);
    if(!far){
     b.box(s*1.386,2.38,(lo+hi)*.5,.02,.019,hi-lo,slate);
     b.box(edge,2.56,(lo+hi)*.5,.08,.092,hi-lo,black);
     b.box(edge,1.62,(lo+hi)*.5,.075,.041,hi-lo,slate);
     b.box(s*1.005,2.594,(lo+hi)*.5,.072,.048,.81*(hi-lo),warm);
    }
   }
   if(!far){
    // Four and eleven moulded seats per section. Each pair of modules
    // shares a light rail, with alternating priority seats near the doors.
    const slots=w>4?11:4,cell=(w-.245)/slots;
    b.box(s*.996,1.172,mid,.468,.319,w-.225,metal);
    b.box(s*.926,1.298,mid,.485,.048,w-.217,dark);
    if(w>4){
     b.box(s*1.257,2.569,mid,.069,.118,1.94,dark);
     b.sideSign('line',s*1.219,2.573,mid,-1.86,.103,true);
     b.box(s*1.281,2.552,mid,.113,.027,1.939,metal)
    }
    b.box(s*.766,1.254,mid,.026,.047,w-.22,metal);
    b.box(s*.779,1.039,mid,.034,.014,w-.229,warm);
    b.box(s*1.253,1.584,mid,.092,.463,w-.212,dark);
    for(let j=0;j<slots;j++){
     const shoe=l+.1225+(j+.5)*cell;
     const priority=w<4?Math.abs(shoe)<5.75:(s>0?j<3:j>=slots-3);
     carriageSeat(b,s,shoe,cell,priority?K.fabricSea:K.fabricRed)
    }
    b.rod([s*.994,2.526,l],[s*.994,2.526,r],.023,metal);
    for(let z=l+.51;z<r-.35;z+=.67)hanger(b,s,z);
    if(w>4){
     for(const k of [-1,1]){
      b.box(s*1.266,2.561,k*1.902,.123,.132,1.584,K.pale);
      b.sideSign(k===s?'railAd':'paleAd',s*1.196,2.565,k*1.902,-1.556,.116,true);
      b.wire([[s*1.051,2.531,k*1.261],[s*.852,2.452,k*1.261],[s*.849,1.418,k*1.261]],.015,chrome,7)
     }
    }
   }
  }
  for(const m of [-3.8,3.8]){
   b.box(edge,2.731,m,.1,.181,1.655,slate);
   b.box(s*1.396,2.728,m,.025,.045,.573,marker);
   b.box(s*1.361,.972,m,.085,.069,1.62,accent);
   for(const d of [-1,1]){
    b.box(edge,1.767,m+d*.83,.102,1.724,.097,metal);
    const leaf=d===1?1:0,dr=(!far&&s>0)?doors[leaf]:b;
    const z=m+d*.407;
    if(far){
     dr.box(s*1.402,1.798,z,.052,1.65,.794,milk);
     dr.box(s*1.438,2.018,z,.021,.893,.601,0x194353);
     dr.box(s*1.439,1.328,z,.025,.085,.79,accent);
     dr.box(s*1.451,1.197,z,.019,.46,.791,paint)
     dr.box(s*1.467,1.418,z,.012,.028,.791,accent)
     dr.sideSign('door',s*1.464,1.231,z,.357,.081)
    }else{
     // Sliding doors have a true aperture at passenger eye height.
     const dg=s>0?doorGlass[leaf]:g;
     dr.box(s*1.425,1.261,z,.049,.59,.794,milk);
     dr.box(s*1.425,2.535,z,.049,.176,.794,milk);
     dr.box(s*1.451,1.197,z,.019,.46,.791,paint);
     dr.box(s*1.467,1.418,z,.012,.028,.791,accent);
     dr.box(s*1.391,1.178,z,.014,.442,.778,paint);
     dr.sideSign('noHands',s*1.378,1.278,z,-.297,.126);
     dr.sideSign(d>0?'A':'B',s*1.452,2.556,z,.061,.046,true);
     glazingSeal(dr,s,1.425,2.008,z,.529,.841,.036,.071);
     dr.box(s*1.394,1.065,z,.017,.105,.792,rim);
     dr.box(s*1.467,1.122,z,.014,.061,.784,slate);
     for(const edgeSign of [-1,1]){
      dr.box(s*1.425,2.0,z+edgeSign*.353,.049,.908,.088,milk);
      dr.box(s*1.425,2.0,z+edgeSign*.298,.066,.943,.034,slate);
      dr.box(s*1.425,2.0+edgeSign*.446,z,.064,.044,.64,slate);
     }
     dr.box(s*1.426,1.799,z-d*.4,.059,1.624,.021,dark);
     dr.box(s*1.391,1.481,z,.033,.034,.212,slate);
     const X=s*1.392,edgeZ=z-d*.373;
     for(let j=0;j<6;j++){
      const y=.976+j*.266;
      dr.sticker('caution',[[X,y,edgeZ-.018],[X,y+.265,edgeZ-.018],[X,y+.265,edgeZ+.018],[X,y,edgeZ+.018]])
     }
     dg.grid(seq(b.high?11:4,v=>seq(b.high?8:5,u=>[s*(1.422+.007*Math.sin(pi*u)*Math.sin(pi*v)),mix(1.57,2.445,v),z+.592*(u-.5)])),dark,s===1);
     if(b.high){
      for(const h of [1.031,2.524])for(const end of [-1,1]){
       const az=z+.321*end
       dr.rod([s*1.444,h,az],[s*1.459,h,az],.0094,K.graphite,9)
       dr.rod([s*1.458,h,az],[s*1.462,h,az],.0067,chrome,6)
      }
      dr.box(s*1.452,2.592,z,.012,.019,.594,dark,.004)
      dr.box(s*1.456,2.592,z,.014,.009,.49,K.guide,.003)
     }
     dr.box(s*1.46,1.614,z-d*.302,.011,.162,.023,warm);
     dr.sideSign('door',s*1.464,1.231,z,.357,.081);

     b.rod([s*.763,.935,m+d*.92],[s*.763,2.658,m+d*.92],.026,chrome,9);
     b.box(s*1.355,2.62,m+d*.878,.04,.143,.16,marker)
    }
   }
  }
  {
   b.sideSign('city',s*1.399,1.19,0,1.411,.438);
   b.sideSign('van',s*1.399,1.161,-6.025,.765,.264);
   b.box(s*1.377,2.316,6.033,.043,.323,1.116,dark,.014);
   b.sideSign('departure',s*1.401,2.316,6.033,1.069,.287,true);
   if(!far)for(let k=-5;k<6;k++){
    b.box(s*1.33,.585,k*1.151,.11,.108,1.083,slate);
    b.box(s*1.386,.61,k*1.151,.012,.017,.76,metal);
    b.box(s*1.373,.714,k*1.151,.022,.041,.197,marker)
   }
  }
 }
 // Sculpted driving cabs. The windshield is a bowed ribbon between the two
 // A pillars. Kept opaque in the distance LOD to avoid sorting and overdraw.
 for(const s of [-1,1]){
  const facePoint=(u,t,offset=0)=>{
   const x=u*2-1;
   return [x*(1.104-.076*t),1.335+t*1.329+.032*(1-x*x),
    s*(7.92-t*.549-.183*(x*x)+.025*Math.sin(pi*t)+offset)]
  };
  const across=far?4:b.high?44:15,up=far?2:b.high?27:9;
  g.grid(seq(up,t=>seq(across,u=>facePoint(u,t))),far?K.smoke:0x183147,s<0);
  b.wire(seq(across,u=>facePoint(u,0)),.041,slate,b.high?12:6);
  b.wire(seq(across,u=>facePoint(u,1)),.041,dark,b.high?12:6);
  // Continue the side skirt into a compound nose instead of pushing a
  // rectangular cockpit through the sloped quarter glass.
  const sections=[[7.44,1.112,.817,1.303,.074],[7.74,1.097,.817,1.34,.063],[7.841,1.068,.828,1.354,.081],[7.902,1.03,.845,1.353,.085],[7.922,.997,.861,1.337,.108]];
  if(s<0)sections.reverse();
  b.loft(sections.map(([z,...p])=>[s*z,...p]),paint,far?1:3);
  b.box(0,1.226,s*7.923,1.973,.053,.034,accent,.011);
  b.box(0,.893,s*7.925,1.727,.033,.022,rim);
  b.box(0,.703,s*7.907,1.691,.212,.128,slate,.056);
  for(const side of [-1,1]){
   const seat=side===1?1:0;
   const trim=[facePoint(seat,0),[side*1.369,1.34,s*6.782],[side*1.315,2.66,s*6.782],facePoint(seat,1)];
   if(far){
    b.face(trim,0x162b3e)
    b.face([trim[0],trim[1],[side*1.36,.909,s*6.782],[side*1.15,.839,s*7.72]],paint);
    b.face([trim[2],trim[3],[side*1.235,2.806,s*7.138],[side*1.309,2.913,s*6.778]],milk);
   }else{
    const quarter=(u,v)=>{
     const p=facePoint(seat,v)
     const lip=slide(trim[1],trim[2],v)
     return cubic(p,shift(p,side*.138,0,-s*.063),shift(lip,-side*.014,0,s*.214),lip,u)
    }
    const rows=b.high?21:9
    g.grid(seq(up,v=>seq(rows,u=>quarter(u,v))),dark)
    const apron=(u,t)=>{
     const p=quarter(u,0),a=[side*mix(1.116,1.364,u),.891,s*mix(7.753,6.782,u)]
     return shift(slide(a,p,t),.061*side*Math.sin(u*pi)*(1-t),0,0)
    }
    b.grid(seq(9,t=>seq(rows,u=>apron(u,t))),paint)
    b.grid(seq(9,t=>seq(rows,u=>{
     const p=quarter(u,1)
     const q=[side*mix(1.151,1.309,u),mix(2.774,2.913,u),s*mix(7.232,6.778,u)]
     return slide(p,q,t)
    })),milk)
    for(const t of [0,1])b.wire(seq(rows,u=>quarter(u,t)),.028,dark,b.high?11:6)
    b.grid(seq(up,t=>[.002,.062,.107,.142].map((u,k)=>{
     const p=quarter(u,t)
     return shift(p,side*(k===0?.006:.013),0,s*(k<2?.013:.004))
    })),paint)
   }
   b.wire([trim[1],trim[2]],.054,paint,b.high?15:7);
   b.wire(seq(up,t=>facePoint(seat,t)),.053,dark,b.high?17:7);
   const lamp=s>0?front:stop;
   if(far){
    b.box(.791*side,1.078,s*7.919,.412,.166,.066,black,.051);
    b.box(.791*side,1.087,s*7.954,.298,.064,.033,lamp)
   }else{
    const lens=(u,v,d)=>{
     const trim=.018*(2*u-1)**4
     return [side*(.558+.447*u),mix(.982+trim,1.177-trim,v)+.012*u,s*(7.925-.021*u**3+d)]
    }
    if(s===1)matrixLamp(b,g,lens,side,{count:3,radius:.077,vertical:.189,stagger:.012})
    else bladeTail(b,g,lens,side,11)
    b.wire(seq(b.high?25:12,u=>lens(u,.0,.005)),.0071,metal,b.high?8:5)
    b.box(.854*side,.695,s*7.938,.143,.103,.031,metal,.017);
    b.wire(seq(b.high?27:12,t=>cubic([side*1.337,1.262,s*6.855],[side*1.319,1.265,s*7.506],[side*1.146,1.258,s*7.904],[side*.954,1.227,s*7.934],t)),.017,accent,b.high?9:5);
    b.wire([[side*1.361,1.34,s*6.782],[side*1.133,1.337,s*7.738]],.023,dark,6);
   }
   if(!far){
    const wiper=seq(b.high?14:6,j=>{const p=facePoint(side===1?.592+.343*j:.126+.308*j,.095+.31*j,.042);return p});
    b.wire(wiper,.016,rubber);
    b.rod(facePoint(side>0?.513:.353,.011,.037),wiper[b.high?7:3],.015,slate);
    b.wire([[side*1.16,2.344,s*7.115],[side*1.431,2.293,s*7.001],[side*1.448,2.131,s*7.022]],.027,black);
    b.box(side*1.448,2.035,s*7.02,.118,.255,.207,metal,.044);
    b.box(side*1.457,2.043,s*6.943,.105,.226,.091,K.mirror,.032)
   }
  }
  b.box(0,2.442,s*7.452,1.717,.334,.28,black,.052);
  b.endSign('departure',0,2.446,s*7.601,1.58,.293,s,true);
  b.endSign('city',0,1.06,s*7.93,.694,.187,s);
  if(far){
   b.box(0,.317,s*5.441,2.074,.326,2.562,slate)
   for(const off of [-.864,.864]){
    const z=s*(5.441+off)
    for(const side of [-1,1])b.rod([.681*side,.276,z],[.853*side,.276,z],.276,black,16)
   }
   b.box(0,3.203,s*3.446,2.098,.211,3.176,slate)
   for(let j=0;j<6;j++)b.box(0,3.31,s*(2.154+j*.462),1.976,.058,.279,metal)
   b.box(0,3.222,s*5.614,1.076,.184,.558,milk)
   for(const j of [-1,1]){
    b.box(.996*j,3.137,0,.104,.153,12.812,rim)
    b.wire([[j*.297,3.153,s*1.44],[j*.454,3.288,s*.304],[j*.49,3.409,s*.993]],.029,slate,4)
   }
   b.box(0,3.429,s*.993,1.601,.045,.101,metal)
   continue
  }
  b.box(0,1.326,s*7.321,1.808,.364,.448,dark,.075);
  b.box(.332,1.544,s*7.284,.691,.195,.214,slate,.035);
  for(const v of [-1,1]){
   b.box(v*.821,1.489,s*7.226,.207,.083,.229,metal,.018);
   b.rod([v*.821,1.521,s*7.211],[v*.821,1.603,s*7.229],.021,dark,6)
  }
  b.box(0,1.858,s*6.8,2.459,1.791,.111,metal);
  b.box(0,.719,s*7.974,.716,.099,.048,black);
  for(let j=-2;j<=2;j++)b.box(j*.228,.702,s*7.975,.071,.152,.021,metal);
  // Two exposed bogies below the skirt, both with axles, disc hubs and tread.
  b.box(0,.317,s*5.441,2.074,.326,2.562,slate,.073);
  for(const off of [-.864,.864]){
   const z=s*(5.441+off);
   b.rod([-.976,.28,z],[.976,.28,z],.096,metal,8);
   for(const side of [-1,1]){
    b.rod([.681*side,.276,z],[.837*side,.276,z],.276,black,b.high?43:18);
    b.rod([.817*side,.276,z],[.859*side,.276,z],.197,metal,13);
    b.rod([.856*side,.276,z],[.918*side,.276,z],.095,rim,9);
    b.box(side*.936,.264,z,.142,.203,.384,dark,.022)
    if(b.high)bogie(b,side,z)
   }
  }
  b.box(0,3.203,s*3.446,2.098,.211,3.176,slate,.066);
  for(let j=0;j<12;j++)b.box(0,3.31,s*(2.154+j*.231),1.976,.058,.149,metal);
  b.box(0,3.222,s*5.614,1.076,.184,.558,milk,.058);
  if(b.high)cabFit(b,s,facePoint);
  for(const j of [-1,1]){
   b.box(.996*j,3.137,0,.104,.153,12.812,rim);
   b.wire([[j*.297,3.153,s*1.44],[j*.454,3.288,s*.304],[j*.49,3.409,s*.993]],.029,slate);
   b.box(0,3.429,s*.993,1.601,.045,.101,metal);
  }
 }
 if(!far){
  interior(b);
  // The spare UV pair carries a smooth interior irradiance mask. No local
  // lights, reflection probes or extra materials are needed for the coach.
  for(const section of [b,...doors]){
   section.light=new Float32Array(section.k.length);
   for(let i=0;i<section.k.length;i++){
    const x=Math.abs(section.p[3*i]),y=section.p[3*i+1],z=Math.abs(section.p[3*i+2]);
    if(y<.94||y>2.677||x>1.405||z>6.857)continue;
    const ny=section.n[3*i+1],exposure=.58+.35*Math.max(0,ny)+.13*Math.min(1,Math.max(0,y-1.02));
    section.light[i]=Math.min(1,exposure*(x>1.34?.74:1))
   }
  }
 }
 // Extra head room at the station. Both glazing and all moving doors use
 // the same mild stretch from the window belt to the top of the portal.
 for(const a of [b,glass,...(doors||[]),...(doorGlass||[])]){
  for(let j=1;j<a.p.length;j+=3){
   const y=a.p[j];a.p[j]+=.29*Math.min(1,Math.max(0,(y-1.58)/1.05));
   if(y>1.58&&y<2.63){
    const inv=1/Math.hypot(a.n[j-1],a.n[j]*.7836,a.n[j+1]);
    if(Number.isFinite(inv)){a.n[j-1]*=inv;a.n[j]*=.7836*inv;a.n[j+1]*=inv}
   }
  }
 }
 return {axles:[],doors,doorGlass}
}
function glazingSeal(b,s,x,y,z,w,h,depth,r){
 const sections=[];
 const steps=b.high?8:3;
 for(let j=0;j<4;j++)for(let k=0;k<=steps;k++){
  const a=(j+k/steps)*hp,ny=Math.sin(a),nz=Math.cos(a);
  const uy=y+(j<2?1:-1)*(h*.5-r),uz=z+((j+1)%4<2?1:-1)*(w*.5-r);
  const p=(t,d)=>[s*(x+d),uy+(r+t)*ny,uz+(r+t)*nz];
  sections.push([p(.028,-depth),p(.004,-depth-.004),p(-.009,-depth+.008),p(-.009,depth-.008),p(.002,depth+.004),p(.028,depth)])
 }
 sections.push(sections[0]);b.grid(sections,rubber);
}
function carriageSeat(b,s,z,cell,color){
 // Roll the cushion into the backrest, and pinch the seam between seats.
 const outline=[[.711,1.29],[.683,1.312],[.662,1.357],[.672,1.408],[.714,1.434],
  [.838,1.439],[1.031,1.411],[1.077,1.423],[1.083,1.447],[1.057,1.496],
  [1.051,1.581],[1.079,1.723],[1.11,1.798],[1.15,1.821],[1.195,1.817],
  [1.227,1.791],[1.226,1.332],[1.103,1.295],[.711,1.29]];
 const rows=[-.495,-.458,-.363,0,.363,.458,.495].map(t=>{
  const edge=Math.max(0,(Math.abs(t)-.375)/.121)**2;
  return outline.map(([x,y])=>[s*(x+.017*edge),y-.017*edge,z+t*cell])
 });
 b.grid(rows,color,s>0);
 for(const q of [-1,1]){
  b.rod([s*1.064,1.676,z+.192*q*cell],[s*1.058,1.676,z+.192*q*cell],.0088,color===K.fabricSea?0x145161:0x983946,5)
 }
 for(let j=0;j<4;j++){
  const x=.759*s,u=cell*.407,y=1.082+.041*j;
  b.face([[x,y,z-u],[x,y,z+u],[x,y+.016,z+u],[x,y+.016,z-u]],black)
 }
}
function hanger(b,s,z){
 b.box(s*.994,2.467,z,.023,.136,.037,rubber);
 b.box(s*.994,2.515,z,.052,.044,.046,dark);
 const path=[[-.016,.064],[-.077,-.041],[-.078,-.055],[-.066,-.061],[.066,-.061],[.078,-.055],[.077,-.041],[.016,.064],[0,.073],[-.016,.064]];
 b.wire(path.map(([a,d])=>[s*.994,2.342+d*.796,z+a]),.013,K.pale,5)
}
function interior(b){
 // Foot strips and full-height half partitions are clear of the portal's
 // central width. Keep the visual tread at local Y .950 m.
 b.box(0,.947,0,2.698,.006,13.63,K.vinyl);
 b.box(0,.951,0,.916,.002,13.366,K.vinyl);
 for(let j=-8;j<=8;j++)b.box(0,.953,.781*j,2.658,.002,.006,0x394c60);
 for(let k=0;k<2;k++){
  const s=k?1:-1;
  b.box(.608*s,.953,0,.021,.005,13.366,metal);
  b.box(1.23*s,.953,0,.067,.005,13.355,milk);
  b.box(.563*s,2.656,0,.103,.035,13.48,metal);
  b.box(.563*s,2.635,0,.066,.019,13.423,warm);
  for(const d of [-1,1]){
   const z=d*3.8;
   b.box(s*1.31,.954,z,.123,.009,1.557,accent);
   for(let j=-3;j<=3;j++)b.box(s*1.31,.96,z+j*.208,.073,.003,.122,dark);
   for(const side of [-1,1]){
    const at=z+side*.968;
    b.box(s*.992,1.267,at,.5,.665,.074,K.pale,.033);
    b.endSign('cloth',s*.992,1.321,at-side*.044,.384,.139,-side);
    b.box(s*.993,1.786,at,.456,.456,.028,0x8bb1ad);
    b.wire([[s*1.257,2.033,at],[s*.831,2.033,at],[s*.746,1.926,at],[s*.746,1.487,at]],.022,chrome);
    b.box(s*.801,1.352,at,.147,.127,.078,accent,.024)
   }
   b.box(s*1.303,2.63,z,.107,.142,1.558,dark);
   b.sideSign('departure',s*1.246,2.635,z,-.623,.123,true);
   b.sideSign('arrow',s*1.246,2.635,z+.589,-.306,.049,true);
   b.sideSign('arrow',s*1.246,2.635,z-.589,.306,.049,true)
  }
  for(let i=-2;i<3;i++){
   b.box(.319*s,2.648,2.44*i,.191,.027,.654,slate);
   for(let j=0;j<5;j++)b.box(.319*s,2.63,2.44*i+(j-2)*.127,.152,.011,.027,metal)
  }
  b.box(0,1.778,6.724*s,.912,1.607,.04,dark);
  b.box(0,2.56,s*2.179,1.047,.167,.039,K.pale);
  for(const f of [-1,1])b.endSign(s*f>0?'paleAd':'railAd',0,2.561,s*2.179+f*.022,.993,.15,f,true);
  b.rod([0,2.637,s*3.517],[0,2.65,s*3.517],.162,slate,14);
  for(let i=-4;i<=4;i++)b.box(0,2.631,s*3.517+i*.029,.285-.022*Math.abs(i),.009,.011,metal);
  for(const side of [-1,1]){
   b.box(side*.802,1.983,6.725*s,.492,.73,.043,dark);
   b.endSign(side===-1?'soda':'transit',side*.802,2.039,s*6.698,.447,.302,-s,true);
   b.endSign('rail',side*.802,1.787,s*6.698,.341,.091,-s);
   b.rod([side*.493,.957,s*6.649],[side*.493,2.657,s*6.649],.021,accent,6)
  }
  b.box(0,1.752,6.691*s,.81,1.561,.023,0x4b736f);
  b.box(0,1.945,6.671*s,.61,.618,.022,0x284357);
  b.box(0,2.431,6.671*s,.724,.153,.023,black);
  b.endSign('departure',0,2.433,s*6.655,.665,.139,-s,true)
 }
 for(let i=0;i<8;i++){
  const z=(i-3.5)*1.56;
  b.box(0,2.644,z,2.573,.022,.033,0x8b979d)
 }
}

function bogie(b,side,z){
 const pad=(x,y,d=0)=>[side*x,y,z+d]
 b.rod(pad(.867,.276),pad(1.027,.276),.083,K.graphite,22)
 b.rod(pad(1.027,.276),pad(1.036,.276),.055,metal,19)
 for(let j=0;j<5;j++){
  const q=j*tau/5,y=.276+.061*Math.sin(q),d=.061*Math.cos(q)
  b.rod(pad(1.026,y,d),pad(1.041,y,d),.0093,chrome,7)
 }
 for(const s of [-1,1]){
  b.wire(seq(32,t=>pad(1.031+.042*Math.sin(t*tau*4),.239+.287*t,s*.237+.043*Math.cos(t*tau*4))),.0093,metal,6)
  b.rod(pad(1.033,.241,s*.237),pad(1.034,.484,s*.237),.02,black,11)
  b.rod(pad(.941,.204,s*.172),pad(1.074,.393,s*.489),.025,slate,12)
 }
}
function cabFit(b,s,face){
 for(const side of [-1,1]){
  const x=side*.612
  b.box(x,1.429,s*7.349,.512,.114,.342,K.graphite,.032)
  b.box(x,1.508,s*7.413,.355,.163,.122,K.vinyl,.024,[s*-.35,0,0])
  b.endSign('speed',x,1.518,s*7.493,.27,.094,s,true)
  b.box(side*.691,.596,s*7.847,.332,.225,.203,black,.048)
  for(let j=0;j<5;j++)b.box(side*.697,.514+.032*j,s*7.957,.251,.011,.027,metal,.004)
  b.wire(seq(23,t=>face(side>0?.979-.933*t:.021+.934*t,.108,.009)),.0042,K.graphite,6)
  b.wire(seq(14,t=>cubic([side*.177,.72,s*7.886],[side*.211,.433,s*7.945],[side*.274,.421,s*7.841],[side*.413,.513,s*7.789],t)),.018,rubber,8)
  b.box(side*.835,3.222,s*5.399,.348,.149,.873,metal,.023)
  for(let j=0;j<8;j++)b.box(side*.835,3.299,s*(5.123+j*.082),.248,.012,.024,dark)
 }
 b.loft([[-.04,.284,.512,.742,.038],[.04,.301,.541,.788,.033]].map(([z,w,lo,hi,r])=>[z+s*7.871,w,lo,hi,r]),K.graphite,4)
}
