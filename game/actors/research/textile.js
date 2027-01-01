import {DataTexture,RGBAFormat} from 'three'

// Single linear 256px material field shared by every actor and costume.
// R woven twill, G pebbled glove finish, B rolled metal, A satin filaments.
// The chart is periodic. The mip chain is filtered before the first draw.
let plate
import {weaveProgram} from './weave.js'
export function textileField(){
 if(plate)return plate
 const n=256,data=new Uint8Array(n*n*4),tau=2*Math.PI
 let state=0x21b854d
 const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 const grain=Float32Array.from({length:n},rnd)
 const points=Float32Array.from({length:2*32*32},()=>.19+rnd()*.62)
 const set=v=>Math.round(255*Math.min(1,Math.max(0,v)))
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const at=(y*n+x)*4,a=x/n,b=y/n
   const u=32*a,v=32*b,cx=Math.floor(u),cy=Math.floor(v)
   let first=9,second=9
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
     const cell=((cx+i)&31)+32*((cy+j)&31)
     const dx=cx+i+points[cell*2]-u,dz=cy+j+points[cell*2+1]-v
     const d=dx*dx+dz*dz
     if(d<first){second=first;first=d}else if(d<second)second=d
   }
   const ridge=Math.min(1,Math.sqrt(Math.max(0,second-first))*1.42)
   const grainlet=rnd()-.5,warp=Math.sin(tau*64*a),weft=Math.sin(tau*64*b)
   const over=Math.sin(tau*32*(a+b)+.051*grainlet)
   const fleck=.042*Math.sin(tau*(7*a-4*b))+.127*grainlet
   const twist=.51+.108*Math.cos(3.14*over)+.234*over+.094*(warp+weft)+fleck
   data[at]=set(twist)
   data[at+1]=set(.24+.45*ridge-.134*first+.29*grainlet+fleck*.53)
   data[at+2]=set(.49+.511*(grain[y]-.5)+.23*(grain[(y+1)&255]-.5)+.22*grainlet)
   data[at+3]=set(.507+.267*Math.cos(tau*39*a+.237*Math.cos(tau*4*b))+.132*Math.sin(tau*(a*34-b*3))+fleck)
 }
 plate=new DataTexture(data,n,n,RGBAFormat)
 plate.name='Baixi / material response, linear'
 plate.generateMipmaps=true;plate.needsUpdate=true
 return plate
}
import {surfaceWGSL} from '../../renderer/materials/index.js'
export const response=weaveProgram+surfaceWGSL(0,12,'fibreSampler')+`
@group(0) @binding(5) var fibreField:texture_2d<f32>;
@group(0) @binding(6) var fibreSampler:sampler;

struct Finish {
 woven:f32, shell:f32, stretch:f32, rubber:f32,
 leather:f32, guard:f32, resin:f32, metal:f32,
}
fn finishWeights(i:Vertex)->Finish{
 // Curated rest-space garment channels (nap, gloss, coat) distinguish
 // lacquer from brass. Treating both as metal removes colour from trim.
 let nap=i.a.x;let gloss=i.a.y;let coat=i.a.z;
 let bare=1.-i.b.y;
 let metal=bare*smoothstep(.705,.81,gloss)*smoothstep(.723,.866,coat);
 let resin=(bare-metal)*smoothstep(.651,.811,coat);
 let organic=max(0.,bare-metal-resin);
 let rubber=organic*(1.-smoothstep(.147,.237,gloss));
 let guard=(organic-rubber)*(1.-smoothstep(.225,.343,nap))*smoothstep(.226,.364,coat);
 let remaining=max(.0,organic-rubber-guard);
 let leather=remaining*(1.-smoothstep(.578,.694,nap))*(1.-smoothstep(.499,.58,gloss));
 let woven=max(0.,remaining-leather);
 let stretch=woven*smoothstep(.481,.598,gloss);
 let shell=(woven-stretch)*smoothstep(.292,.456,gloss);
 return Finish(max(0.,woven-shell-stretch),shell,stretch,rubber,leather,guard,resin,metal);
}
fn fibre(i:Vertex)->vec4f{
 // Fixed, pre-skin local coordinates prevent projected grain from
 // traversing the jacket during a run or camera orbit.
 let n=abs(i.e.xyz);
 let axis=n*n*n*n;
 let blend=axis/max(.00001,dot(axis,vec3f(1.)));
 let pos=i.local*vec3f(5.284,5.257,5.173);
 let a=textureSample(fibreField,fibreSampler,pos.zy);
 let b=textureSample(fibreField,fibreSampler,pos.xz);
 let c=textureSample(fibreField,fibreSampler,pos.xy);
 let frequency=max(length(dpdx(pos)),length(dpdy(pos)));
 let near=1.-smoothstep(.008,.027,frequency);
 return (a*blend.x+b*blend.y+c*blend.z-vec4f(.498,.498,.495,.506))*mix(.23,1.,near);
}
fn clothResponse(i:Vertex,l:Lighting,dye:vec3f)->vec3f{
 let w=finishWeights(i);
 let grain=fibre(i);
 let shoe=1.-smoothstep(-1.499,-1.422,i.local.y);
 let hems=smoothstep(.09,.553,i.a.w);
 let panel=panelNormal(i,l.n,vec4f(w.shell+.21*w.woven,w.woven+.57*w.stretch,
      w.leather+shoe*(.78*w.guard+.49*w.resin),hems*(1.-w.metal-i.b.y)));
 // Integrate the raised seam on the actual tailored border, including
 // elbows and hems in motion. The rest-space yarn stays on its own chart.
 let seamD=vec2f(dpdx(i.a.w),dpdy(i.a.w));
 let X=dpdx(i.world);let Y=dpdy(i.world);
 let width=max(length(X),length(Y));
 let detail=1.-smoothstep(.0011,.0053,width);
 let hem=detail*(1.-w.metal-i.b.y)*smoothstep(.023,.34,i.a.w);
 var n=panel.xyz;let v=l.v;
 var relief=0.;
 if(hem>.0001){
    let r=cross(Y,l.n);let q=cross(l.n,X);
    let area=dot(X,r);
    let gradient=(r*seamD.x+q*seamD.y)*sign(area)/max(1.e-11,abs(area));
    let slope=gradient*min(.00076,.31/max(.01,length(gradient)));
    n=unit(panel.xyz-hem*slope);
    relief=hem*(.23*dot(n-panel.xyz,l.key)-.043*sat(length(slope)*2.));
 }
 // Keep the physical weave on the undeformed pattern while the TBN
 // follows the skinned pose. Its broad lobe survives the micro-normal.
 let rest=abs(i.e.xyz);
 var clothUV=i.local.xy;
 if(rest.x>rest.z){clothUV=i.local.zy;}
 if(rest.y>max(rest.x,rest.z)){clothUV=i.local.xz;}
 let px=dpdx(clothUV);let py=dpdy(clothUV);
 var fabric=8u;
 if(w.leather>.44){fabric=9u;}
 if(w.rubber>.38){fabric=10u;}
 if(w.metal>.63||w.guard>.48||w.resin>.6){fabric=5u;}
 let material=afPbrRead(fabric,clothUV,px,py);
 let visibility=1.-smoothstep(.0021,.014,width);
 let delta=material.normal.xy;
 let qx=cross(Y,l.n);let qy=cross(l.n,X);
 let gradient=qx*dot(px,delta)+qy*dot(py,delta);
 let scale=max(abs(dot(qx,X)),1.e-15);
 let slope=gradient*sign(dot(qx,X))/scale;
 n=unit(n+slope*(visibility*min(.34,.142/max(length(slope),.001))));
 let nDotH=sat(dot(n,unit(l.key+v)));
 let spec=pow(nDotH,16.);
 let tight=pow(nDotH,82.+(material.roughness-.5)*54.*visibility);
 let glare=pow(nDotH,134.);
 let reflected=reflect(-v,n);
 let height=reflected.y;
 let env=smoothstep(-.58,.71,height);
 let power=.36+.64*l.visibility;
 let faceSun=smoothstep(-.21,.67,dot(n,l.sun));
 let bias=smoothstep(.026,.84,l.n.y);
 let edge=pow(1.-l.nv,2.43);
 let rim=1.-smoothstep(.098,.318,l.nv);
 let fine=1.-smoothstep(.067,.176,l.nv);
 let key=f.key.xyz/max(.712,max(f.key.x,max(f.key.y,f.key.z)));
 let sky=f.sky.xyz/max(.953,max(f.sky.x,max(f.sky.y,f.sky.z)));
 let light=mix(sky,vec3f(.19)+key*.85,faceSun*power);
 let shell=.413+.587*bias;
 let surfaceBias=(.491+.509*faceSun)*(.817+.183*l.visibility);
 let sheen=light*shell*surfaceBias;
 // Matte cloth stays readable in shadow. Fine bright twill and wide
 // cotton fibres use different grazing lobes and specular widths.
 var body=dye*(1.+(grain.r*.112+grain.a*.031)*(w.shell+w.woven)+grain.a*.125*w.stretch+
                        (grain.g*.25+grain.a*.042)*w.leather+
                        grain.b*(.191*w.metal+.083*w.guard)+grain.g*.08*w.rubber);
 body*=mix(vec3f(1.),material.tint*(.81+.19*material.ao),.53*visibility);
 body+=sheen*((.026*spec+.067*edge+.028*rim)*w.woven+
             (.052*spec+.082*edge+.042*rim+.024*tight)*w.shell);
 let crease=smoothstep(.11,.29,height)*(1.-smoothstep(.34,.67,height));
 let elasticLobe=.714*pow(nDotH,11.)+.377*crease*spec+.271*tight;
 body+=w.stretch*light*(.062*elasticLobe*(.52+.48*power)+.087*edge*surfaceBias+.019*rim);
 // Glove leather and rubber are both dark, but only the former has a
 // broken, broad highlight and a subtle bounce along its polished edge.
 let roll=pow(nDotH,9.)*(.68+.32*crease);
 let grainTurn=height+.234*reflected.x+.026*grain.g;
 let shoulder=1.-smoothstep(.028,.156,abs(grainTurn-.292));
 let leatherLight=light*(.043*roll+.098*tight+.039*spec+.037*shoulder*roll)*(.613+.387*power);
 body+=w.leather*(leatherLight*(1.+grain.g*.437)+sheen*(.121*edge+.045*rim));
 body+=w.rubber*sheen*(.019*edge+.012*roll);
 let strip=smoothstep(.139,.234,height)*(1.-smoothstep(.306,.386,height));
 let lacquer=.031+strip*.058+spec*.096+.169*tight;
 body+=light*((.026*env+.041*strip+.078*tight+.051*rim)*w.guard+
              (lacquer*(.691+.309*power)+.092*edge)*w.resin);
 // A dark horizon splits the cool overhead reflector from the warm
 // reflected pavement on buckles, fasteners and satin aluminium.
 let cut=smoothstep(-.38,-.096,height)-smoothstep(-.046,.115,height);
 let reflector=.578+.411*env+.147*smoothstep(.503,.607,height)-.244*cut;
 let hue=mix(f.bounce.xyz*.92,sky*.86,env);
 let highlight=abs(.783*reflected.x-.462*reflected.z+.316*height-.294);
 let window=(1.-smoothstep(.011,.087,highlight))*(.77+.23*grain.b);
 let metalLight=hue*(.052+.166*strip+.071*edge)+light*(.297*tight+.355*glare)*power+
   (.115+.231*power)*window*mix(sky,key,bias);
 body=mix(body,body*reflector+metalLight,w.metal);
 body+=light*(.028*rim+.016*fine)*surfaceBias*(w.guard+w.resin+w.metal);
 let piping=litEdge(l)*(.014*w.shell+.019*w.woven+.032*hem+.036*w.metal);
 return body*(1.+panel.w+relief)+piping/(1.+1.81*actorPeak(body));
}
`
