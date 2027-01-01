// Local Z is the axis of each plume, independent of eye direction. Keep
// front-surface turbulence and the hottest layer separate: accumulating
// only total density produces a soft yellow spot with no internal folds.
export const cloud=/* wgsl */`
fn quayHeat(temperature:f32,edgeDepth:f32,charge:bool)->vec3f {
 let soot=select(vec3f(.045,.009,.013),vec3f(.114,.003,.021),charge);
 let red=select(vec3f(.612,.013,.004),vec3f(1.06,.014,.037),charge);
 let flame=select(vec3f(1.724,.103,.004),vec3f(2.51,.074,.019),charge);
 let amber=select(vec3f(3.3,.418,.011),vec3f(3.76,.271,.036),charge);
 let light=select(vec3f(4.61,1.36,.058),vec3f(4.37,.993,.082),charge);
 let rim=mix(soot,red,smoothstep(-.011,.104,edgeDepth));
 let x=temperature;
 var rgb=mix(rim,flame,.61*smoothstep(.094,.138,x)+.39*smoothstep(.029,.266,x));
 rgb=mix(rgb,amber,.64*smoothstep(.227,.281,x)+.36*smoothstep(.139,.398,x));
 rgb=mix(rgb,light,.57*smoothstep(.398,.449,x)+.43*smoothstep(.292,.531,x));
 return mix(rgb,vec3f(6.54,4.41,1.982),smoothstep(.534,.67,x));
}

@fragment fn fragment(i:Vapor)->@location(0) vec4f{
 let ray=segment(i);
 if(ray.extent<.0001||ray.distance<.083){discard;}
 let rd=ray.direction;
 let nearest=i.p+rd*clamp(-dot(i.p,rd),0.,ray.extent);
 let flag=floor(i.effect.x);
 let charge=flag>3.5;
 let role=flag-select(0.,4.,charge);
 let jet=role==1.;
 let smoke=role>1.5;
 let ring=role==3.;
 if(!ring&&dot(nearest,nearest)>1.107){discard;}
 let phase=fract(i.effect.x);
 let age=clamp(i.effect.y,0.,1.);
 let gain=i.effect.z;
 let advect=vec3f(9.71*phase+.11*age,23.3*phase-.27*age,3.74*phase-age*select(1.97,1.17,smoke));
 let count=select(select(18,13,jet),12,smoke);
 let ds=ray.extent/f32(count);
 let step=ds*rd;
 let cooling=smoothstep(.163,.846,age);
 var p=i.p+step*.5;
 var thick=0.;
 var depth=-1.;
 var hot=-1.;
 var layerValue=vec4f(0.);
 var frontFuel=0.;
 var seams=0.;
 var transmit=1.;
 var rim=-1.;
 for(var j=0;j<count;j++){
   let u=clamp(.5+.5*p.z,0.,1.);
   let a=billow(p*vec3f(1.74,1.74,1.32)+advect);
   let b=billow(p*vec3f(3.77,3.94,3.42)+advect.yzx+vec3f(a*.95,-a*.63,-2.13*age));
   let c=billow(p*vec3f(8.21,8.21,6.11)+advect.zxy+vec3f(-b,a,-age*2.67));
   let t0=a-.5;let t1=b-.5;let t2=c-.5;
   let flow=t0*.488+t1*.249+t2*.128;
   let fold=vec2f(t1+t0*.39,t0*.84-t2*.43);
   let rad=dot(p,p);
   var sdf=0.;
   if(ring){
     let r=length(p.xy+fold*.068);
     let lip=vec2f((r-.768)*4.38,p.z+.214-.281*t1);
     sdf=.593+flow*1.09-length(lip);
     sdf=min(sdf,(.991-r)*2.35);
   }else if(jet){
     let swing=vec2f(sin(6.12*u+phase*14.-age*4.),cos(4.5*u+phase*16.+age*5.2));
     let eddy=fold*(.129+u*.681)+swing*(.093+.188*u);
     let taper=(1.-u)*(.961+.37*u);
     let core=(.42+.55*smoothstep(.0,.219,u))*taper;
     let span=core*(.952+1.28*flow);
     let erosion=cooling*(.113-.206*t2-.321*t1)*(1.13-.465*u);
     sdf=(span-length(p.xy-eddy))*.907-erosion;
     sdf=min(sdf,(1.-abs(p.z))*.96);
     sdf=min(sdf,.986-rad*.85);
   }else{
     let wind=fold*(.214+.193*u);
     let cell=p.xy+wind;
     let crown=length(vec3f(cell*(.973+.145*u),p.z*1.055));
     let rise=smoothstep(.13,.91,u);
     let ragged=flow*(1.126+rise*.663);
     let neck=select(.073*rise,.0,smoke);
     let gap=select(cooling*(.087-t2*.189-t1*.064),.0,smoke);
     sdf=min(.997-rad,.746-crown+ragged-neck-gap);
   }
   let mask=smoothstep(-.028,.042,sdf);
   let amount=mask*ds;
   let mass=transmit*min(.945,amount*select(5.54,3.76,smoke));
   let light=clamp(.43+.44*p.z+.43*t0+.29*t1-.17*p.x,.0,1.);
   layerValue+=mass*vec4f(light,flow,t2,p.z);
   // The bright interior is separated from the moving fuel film on the
   // visible surface. Cooler seams stay readable against the sunlit quay.
   let curl=.52+.72*t0+.54*t1+.32*t2-.25*p.z;
   frontFuel+=mass*curl;
   seams+=mass*(1.-smoothstep(.017,.163,abs(t1+.46*t2+.32*t0)));
   transmit-=mass;
   thick+=amount;
   depth=max(depth,sdf);
   let flare=.395*t1+.232*t2-.152*t0;
   let pocket=sdf*(1.-.19*u)+flare-.16*age-.119*max(p.z,0.);
   hot=max(hot,min(pocket,1.21*sdf+.037));
   rim=max(rim,(1.-smoothstep(.005,.088,abs(sdf)))*(.44-.45*p.z+.34*t1));
   p+=step;
 }
 if(depth<=-.027||thick<.002){discard;}
 let surface=layerValue/max(.0001,1.-transmit);
 let edge=smoothstep(-.024,.039,depth);
 let night=frame.clock.y;
 if(smoke){
    let light=surface.x;
    let phaseShade=smoothstep(.12,.38,light)*.31+smoothstep(.36,.56,light)*.29+smoothstep(.611,.82,light)*.4;
    let dark=vec3f(.006,.005,.012);
    let sky=mix(vec3f(.121,.134,.172),vec3f(.061,.068,.103),night);
    let dust=mix(dark,sky,phaseShade)*(.52+.382*edge+.93*surface.z);
    let ember=(1.-smoothstep(.066,.399,age))*clamp((.56-light+.239*rim)*1.298,.0,1.);
    let scatter=select(vec3f(.59,.067,.013),vec3f(.611,.028,.026),charge);
    let hotAsh=dust+scatter*ember;
    let fluff=clamp(.79+.791*surface.y+.447*surface.z,.3,1.);
    let alpha=min(.946,gain*(1.-exp(-thick*select(4.156,4.82,ring)))*(.191+.809*edge)*fluff);
    return vec4f(hotAsh,alpha);
 }
 // Cool turbulent eddies on the visible surface swallow the rim before
 // the whole flame goes out. Tongues erode into distinct glowing pockets.
 let boost=(1.-smoothstep(.005,.142,age))*select(.117,.055,jet);
 let surfaceScale=1./max(.0001,1.-transmit);
 let fuel=clamp(frontFuel*surfaceScale,.0,1.);
 let vein=clamp(seams*surfaceScale,.0,1.);
 let foldLight=smoothstep(.25,.75,fuel);
 let energy=hot*(.51+.31*foldLight)+.159*surface.z+.233*foldLight-.216*vein;
 let temperature=select(energy,hot*.916-.166*surface.y+.12*surface.z,charge)*(1.-.183*age)+boost;
 let coat=clamp(.57+.37*surface.w-.71*surface.y+.61*surface.z,.0,1.);
 let accretion=smoothstep(.487,.742,coat+.262*cooling);
 let coatAsh=accretion*(1.-smoothstep(.083,.353,temperature))*smoothstep(.039,.364,age);
 let crust=smoothstep(.39,.82,vein+.41*(1.-fuel)+.28*cooling)*smoothstep(.016,.213,age);
 let ash=select(max(coatAsh,.85*crust),coatAsh,charge);
 let shadow=mix(vec3f(.028,.012,.027),vec3f(.109,.043,.032),surface.x);
 let emission=quayHeat(temperature,depth,charge);
 let detail=clamp(.836+.246*surface.x+.376*surface.z-.18*surface.y,.577,1.22);
 let rgb=mix(emission*detail,shadow,ash*select(.954,.836,jet));
 let pressure=1.-exp(-thick*7.29);
 let alpha=clamp(pressure*gain*(.183+.817*edge),0.,.988);
 return vec4f(rgb*(1.-.259*night),alpha);
}
`

