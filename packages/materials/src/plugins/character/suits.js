/**
 * Specialized NPR garment pixel shaders: metallic trim (tidePixel),
 * multi-finish silk/gem/skin (lunePixel), embroidered brocade (festivalPixel),
 * and layered graphic shell (echoPixel).
 */
export const suits = /* wgsl */`
@fragment fn tidePixel(i:Vertex)->@location(0) vec4f{
  let l=lightFor(i,false);
  var c=garment(i,l);
  let plane=l.nl;
  let glossy=sat(dot(l.n,unit(l.v+l.key)));
  let skin=i.b.y;
  let foil=smoothstep(.23,.45,i.color.r-i.color.b)*(1.-skin);
  let sandy=(1.-smoothstep(.008,.02,abs(i.a.x-.87)))*smoothstep(.1,.22,i.color.r-i.color.b);
  let line=reflect(-l.v,l.n).y;
  let chrome=.68+.32*smoothstep(-.6,-.27,line)-.46*smoothstep(-.02,.07,line)+.56*smoothstep(.21,.3,line);
  let rimBand=smoothstep(.055,.12,l.nv)*(1.-smoothstep(.18,.36,l.nv));
  let glint=smoothstep(.18,.2,line)*(1.-smoothstep(.21,.25,line));
  let spark=vec3f(.08,.071,.047)*rimBand+vec3f(.28,.25,.21)*pow(glossy,59.)+vec3f(.16*glint);
  c=mix(c,c*chrome+spark,smoothstep(.72,.84,i.a.z)*.84);
  c+=vec3f(.72,.405,.15)*foil*(.11*pow(1.-l.nv,3.))*(1.-sandy);
  c*=mix(vec3f(1.),vec3f(.94,.805,.738),foil*(1.-sandy)*.85*(1.-smoothstep(.06,.37,plane)));
  let limb=mix(vec3f(.93,.618,.589),vec3f(1.,.971,.956),smoothstep(-.18,.07,plane));
  c=mix(c,i.color*limb,.58*skin)+vec3f(.055,.021,.023)*pow(glossy,22.)*skin;
  return materialFinish(c,l,skin,i.color,finishWeights(i).metal);
}
@fragment fn lunePixel(i:Vertex)->@location(0) vec4f{
  let l=lightFor(i,false);
  let yarnFinish=panelNormal(i,l.n,vec4f(.58,.387,0.,0.));
  let v=l.v;let n=select(-yarnFinish.xyz,yarnFinish.xyz,dot(l.v,l.n)>=.0);
  let sun=l.sun;
  let key=dot(n,sun);let edge=sat(dot(v,n));
  let s=sat(dot(n,unit(v+sun)));let fres=pow(1.-edge,3.);
  let band=smoothstep(-.11,-.03,key);let top=smoothstep(-.4,.86,n.y);
  let id=i.a.x;var alpha=i.a.y;let tint=i.a.z;
  let fibreDetail=fibre(i);
  var c=i.color*tint*(1.+yarnFinish.w)*(1.+(fibreDetail.a*.147+fibreDetail.r*.081)*select(.0,1.,id<.5||abs(id-5.)<.5)+fibreDetail.b*.141*select(.0,1.,abs(id-1.)<.5));
  var skin=0.;
  if(id<.5){
    c*=mix(vec3f(.37,.35,.53),vec3f(1.04,1.01,1.03),.52*band+.22*top+.26*edge);
    let reflected=.25*pow(s,8.)+.43*pow(s,21.)+.24*smoothstep(.75,.96,pow(s,12.));
    let warp=dot(cameraVector(reflect(-v,n)),unit(vec3f(.84,.16,.41)));
    let shaft=exp2(-19.*warp*warp)*smoothstep(.1,.54,edge);
    let narrow=exp2(-190.*warp*warp)*smoothstep(.18,.41,edge);
    c+=vec3f(.031,.034,.063)*(reflected+.46*shaft+.18*narrow)*tint;
    c+=vec3f(.061,.082,.131)*fres*(.41+.58*top);
    c*=1.-.54*(1.-smoothstep(.0,.18,edge));
  }else if(id<1.5){
    let line=reflect(-v,n).y;
    let shine=.37+.3*band+.37*smoothstep(-.66,-.33,line)-.51*smoothstep(-.12,-.03,line)+.67*smoothstep(.32,.41,line);
    c*=shine*mix(vec3f(.78,.79,1.),vec3f(1.,.957,.91),.15+.85*top);
    c+=vec3f(.67,.63,.60)*(pow(s,48.)*.51+.62*pow(s,85.))+vec3f(.16*fres);
    c*=.14+.86*smoothstep(.012,.32,edge);
  }else if(id<2.5){
    c*=mix(vec3f(.49,.53,.73),vec3f(1.,.97,.96),.8*smoothstep(-.52,.69,key)+.2*top);
    c+=vec3f(.52,.52,.63)*pow(s,16.)+vec3f(.12,.245,.32)*fres;
    c*=.57+.43*smoothstep(.005,.31,edge);
  }else if(id<3.5){
    let flesh=.46*smoothstep(-.23,.09,key)+.31*top+.23*edge;
    c*=mix(vec3f(.83,.64,.67),vec3f(1.02,.99,.99),flesh);
    c+=vec3f(.05,.021,.023)*pow(s,18.);skin=1.;
  }else if(id<4.5){
    let eye=cameraVector(n);
    let jewel=pow(sat(dot(eye,unit(vec3f(.18,-.59,.77)))),8.);
    let glint=pow(sat(dot(eye,unit(vec3f(-.36,.46,.81)))),80.);
    c*=.13+.44*band+.74*jewel;
    c+=vec3f(.23,.93,.89)*(jewel*.57+fres*.49)+vec3f(.84,1.,1.)*(glint+.37*pow(s,51.));
    c*=.19+.81*smoothstep(.03,.37,edge);
  }else if(id<5.5){
    c*=mix(vec3f(.57,.68,.87),vec3f(.99,1.01,1.04),.59*band+.41*top);
    c+=vec3f(.115,.17,.21)*fres+vec3f(.14,.15,.19)*pow(s,13.);
    alpha=mix(alpha,.91,.7*fres);
  }else if(id<6.5){c*=.55+.45*band;}
  c+=.036*fres*rimColour()*band;
  return vec4f(materialFinish(c,l,skin,i.color,select(.0,.92,id>=.5&&id<1.5)).rgb,alpha);
}
fn fuzz(p:vec3f,k:f32)->f32{
  let x=dot(p,vec3f(.679,.259,.795))*k;
  return (1.-smoothstep(.15,.63,fwidth(x)))*sin(x*6.28318+sin(dot(p,vec3f(.32,.827,.562))*1147.));
}
@fragment fn festivalPixel(i:Vertex,@builtin(front_facing) front:bool)->@location(0) vec4f{
  let l=lightFor(i,false);
  let threadFinish=panelNormal(i,l.n,vec4f(.296,.672,0.,i.a.w));
  let n=select(-threadFinish.xyz,threadFinish.xyz,front);
  let u=sat(dot(n,l.v));let d=dot(n,l.key);let q=sat(dot(n,unit(l.key+l.v)));
  let glare=pow(q,44.);let edge=1.-smoothstep(.07,.43,u);
  let ao=.24*i.b.x+.57*i.a.w;
  let soft=smoothstep(-.42,.84,d);let lobe=pow(q,18.);
  let fres=1.-smoothstep(.03,.37,u);let radial=smoothstep(.13,.95,u);
  let a1=smoothstep(-.16,.035,d);let a2=smoothstep(.36,.68,d);
  let kind=floor(i.a.x+.5);
  let thread=textureSample(plate,plateSampler,i.b.zw);
  let brocade=fibre(i);
  let embroidery=step(.0001,i.b.z)*thread.a;
  let dye=mix(i.color,thread.rgb*thread.rgb,embroidery)*(1.+threadFinish.w);
  let fur=fuzz(i.local,136.);let weft=fuzz(i.local.zyx,127.);let knots=fuzz(i.local,116.);
  var c=dye*(1.+select(.0,.175*brocade.a+.094*brocade.r,kind>.5&&kind<3.5)+select(.0,.118*brocade.b,kind==4.));
  if(kind<.5){
    let wrap=.39*soft+.61*smoothstep(-.14,.64,d);
    c*=mix(vec3f(.856,.548,.526),vec3f(.992,.969,.977),wrap);
    c*=mix(vec3f(.968,.855,.795),vec3f(1.),radial);
    c+=vec3f(.056,.036,.025)*lobe+vec3f(.032,.02,.012)*fres;
    c*=vec3f(1.)-ao*vec3f(.51,.91,.96);
  }else if(kind<1.5||abs(kind-5.)<.5){
    let p=step(4.,kind);
    c*=mix(vec3f(.578,.428,.359),vec3f(.986,.963,.94),.37*a1+.63*soft);
    c*=.941+.094*a2+.047*radial;
    c*=1.+(fur*.053+weft*.034)*p;
    c+=vec3f(.087,.084,.078)*lobe*(1.-.65*p);
    c+=vec3f(.085,.074,.061)*smoothstep(.08,.62,d)*edge;
    c*=vec3f(1.)-ao*vec3f(.7,.91,1.);
  }else if(kind==4.){
    let line=reflect(-l.v,n).y;
    let gleam=smoothstep(-.28,-.2,line)-smoothstep(-.02,.06,line)+smoothstep(.31,.415,line);
    c*=.43+.32*a1+.23*a2+.22*gleam;
    c+=vec3f(.253,.216,.148)*gleam*(.45+.55*a1)+vec3f(.59,.497,.38)*smoothstep(.767,.989,q);
    c+=vec3f(.22,.13,.052)*edge;c*=1.-ao*.83;
  }else if(kind==6.){
    let beam=.47*pow(u,4.)+.86*lobe;
    c*=.492+.24*a1+.27*soft+.11*a2;
    c+=vec3f(.046,.023,.019)*beam+vec3f(.005,.004,.008)*edge;
    c*=(1.+.017*knots)*(1.-ao);
  }else if(kind==7.){
    c=c*(.89+.12*a1)+vec3f(.019,.016,.011)*edge;
  }else{
    let silk=1.-step(2.5,kind);let polish=step(7.5,kind);
    let low=mix(vec3f(.412,.378,.464),vec3f(.468,.281,.398),silk);
    c*=mix(low,vec3f(.956,.932,.935),.44*a1+.56*soft)*(.856+.245*a2);
    c*=1.+.049*weft*silk;
    c+=mix(vec3f(.012,.01,.012),vec3f(.114,.023,.012),silk)*pow(q,9.);
    c+=vec3f(.032,.028,.027)*glare*(1.+polish*1.58);
    c+=vec3f(.009,.006,.011)*(edge+a2*.19);c*=1.-ao;
  }
  c+=embroidery*vec3f(.23,.14,.054)*(.11+glare);
  c*=1.-.29*(1.-smoothstep(.014,.12,u));
  c+=edge*(.012+.024*smoothstep(.15,.94,dot(n,l.fill)))*rimColour();
  return materialFinish(c,l,1.-step(.5,kind),dye,select(0.,.937,kind==4.));
}
fn stripAt(u:f32,mid:f32,width:f32,feather:f32)->f32{
  let w=min(.1,.67*fwidth(u))+feather;
  return 1.-smoothstep(width-w,width+w,abs(u-mid));
}
@fragment fn echoPixel(i:Vertex,@builtin(front_facing) front:bool)->@location(0) vec4f{
  let l=lightFor(i,false);
  let plum=smoothstep(.43,.61,i.a.x);
  let inside=select(step(1.4,i.a.x),0.,front);
  let shellFinish=panelNormal(i,l.n,vec4f(1.-i.a.z,0.,i.a.y*.639,i.a.w));
  let n=mix(shellFinish.xyz,-shellFinish.xyz,inside);
  let art=textureSample(plate,plateSampler,i.c.xy);
  let materialGrain=fibre(i);
  let pt=vec2f(799.2653+i.local.z/.00196,113.43878-i.local.y/.00196);
  let shift=select(vec2f(140.,-661.),vec2f(-37.,486.),i.c.w>0.);
  let secondary=textureSample(plate,plateSampler,(pt+shift)/1024.);
  let mainA=art.a*i.c.z;
  let alpha=abs(i.c.w);
  let coverage=mix(mainA,secondary.a,alpha)*(1.-inside);
  var dye=mix(mix(i.color,art.rgb,mainA),mix(i.color,secondary.rgb,secondary.a),alpha)*(1.+shellFinish.w);
  let acid=max(1.-step(-1.5,i.a.x),smoothstep(.42,.7,dye.g)*(1.-smoothstep(.03,.23,dye.b)))*(1.-inside);
  let flesh=(1.-step(-.5,i.a.x))*step(-1.5,i.a.x);
  dye=mix(dye,i.color*.87,inside);
  let nl=dot(n,l.key);let nv=sat(dot(n,l.v));
  let rim=1.-smoothstep(.14,.44,nv);let pen=1.-smoothstep(.07,.125+min(.075,fwidth(nv)),nv);
  let soft=smoothstep(-.48,.63,nl);let band=smoothstep(-.125,-.026,nl);let sun=smoothstep(.494,.60,nl);
  let fill=smoothstep(-.24,.875,dot(n,l.fill));
  let ao=i.a.w;let contactAO=i.b.x;
  let shade=mix(vec3f(.525,.457,.613),vec3f(.527,.455,.65),plum);
  var c=dye*mix(shade,vec3f(.947,.935,.98),.72*band+.28*soft)*(.94+.11*sun+.055*n.y);
  let r=cameraVector(reflect(-l.v,n));
  let split=r.x+.18*r.y-.19*r.z;let top=r.y+.12*r.x;
  let strip=stripAt(split,-.525,.122,.022)*smoothstep(-.15,.44,r.z);
  let bar=stripAt(top,.69,.061,.017)*smoothstep(-.49,.23,r.z);
  let stripB=stripAt(split,.718,.069,.018)*smoothstep(-.44,.17,r.z);
  let horizon=stripAt(top,-.34,.124,.042)*smoothstep(-.5,.11,r.z);
  let side=stripAt(split,.778,.022,.011)*smoothstep(-.36,.22,r.z);
  let lobe=sat(dot(n,unit(l.v+l.key)));
  let spot=pow(lobe,39.);let shine=pow(lobe,122.);
  let violet=mix(vec3f(.14,.14,.24),vec3f(.43,.145,.89),plum);
  let cool=mix(vec3f(.43,.39,.62),vec3f(.48,.49,1.),plum);
  var polished=dye*(.15*soft+.38*sun)+c;
  polished*=mix(.78,1.04,smoothstep(-.85,.73,r.y));
  polished+=.012*violet+.012*cool*fill;
  polished+=violet*(.104*stripB+.156*bar+.08*horizon+.08*strip+.08*rim);
  polished+=cool*(.096*spot+.23*side+.05*strip);
  polished+=vec3f(.47,.44,.66)*shine*.39;
  polished+=vec3f(.63,.58,.88)*(.45*stripAt(split,-.54,.042,.015)*strip*bar+.64*smoothstep(.78,.90,spot));
  polished+=mix(vec3f(.085,.075,.167),rimColour()*.31,fill)*rim*(.34+.47*sun);
  polished+=vec3f(.20,.15,.23)*pen*(.41+.53*soft);
  c=mix(c,polished,i.a.y*(1.-.54*coverage));
  var silver=.18+.37*soft+.35*band+.19*sun+.18*rim;
  silver+=.33*strip+.42*stripB+.66*bar+.38*spot-.18*horizon;
  silver*=1.-.56*stripAt(top,-.19,.134,.025);
  c=mix(c,dye*silver+vec3f(.19,.175,.238)*(side+shine+.49*pen),i.a.z);
  c*=1.-.45*ao-.19*contactAO;
  c=mix(c,dye*(.79+.16*band+.08*sun-.37*ao-.13*contactAO)+vec3f(.016,.012,.001),acid);
  let rose=mix(vec3f(.85,.61,.60),vec3f(1.,.987,.975),.67*smoothstep(-.20,-.025,nl)+.33*soft);
  var bare=dye*rose*(vec3f(1.)-vec3f(.26,.41,.41)*ao-vec3f(.087,.16,.14)*contactAO);
  bare+=vec3f(.063,.053,.054)*spot+vec3f(.069,.054,.046)*pen;
  let tooth=mix(.126*materialGrain.g+.033*materialGrain.a,.162*materialGrain.b,i.a.z);
  c*=1.+tooth*(1.-.71*coverage)*(1.-acid);
  return materialFinish(mix(c,bare,flesh),l,flesh,dye,i.a.z);
}
`;
