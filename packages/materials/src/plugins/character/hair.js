/**
 * Ribbon charts, radial normals, paint masks, and spring-deformed strand
 * tangents for stylized hair shading. Contours remain anchored to the fibre
 * UV during rapid turns.
 */
export const hair = /* wgsl */`
// Gaussian approximation of a Kajiya-Kay strand lobe with shifted tangent,
// integrated across the pixel footprint before narrowing the glint.
fn strandLobe(phase:f32,width:f32)->f32{
  let dw=fwidth(phase);
  let slope=inverseSqrt(width*width+.25*dw*dw);
  return width*slope*exp2(-sq(phase*slope));
}
fn combHash(k:f32)->f32{
  var p=fract(k*.1031);
  p*=p+33.33;p*=p+p;
  return fract(p);
}
fn octave(u:f32)->f32{
  let i=floor(u);let x=fract(u);
  let grain=mix(combHash(i),combHash(i+1.),x*x*(3.-2.*x));
  return (grain-.5)*(1.-smoothstep(.29,.85,fwidth(u)));
}
@fragment fn hairPixel(i:Vertex)->@location(0) vec4f{
  let l=lightFor(i,false);
  let seed=fract(i.a.z+.001);let layer=floor(i.a.z+.001);
  let x=i.a.x;let t=i.d.y;
  let tail=step(2.5,layer);let visible=step(.5,layer);
  let fringe=i.e.x;let tip=i.e.y;let aoHair=i.e.z;
  let radial=unit(i.c.xyz);
  let tangent=unit(i.b.xyz);
  let normal=unit(mix(l.n,radial,clamp(.9*i.c.w,0.,.97)));
  let cover=smoothstep(.015,.33,l.nv);
  let direct=dot(normal,l.key);let sky=normal.y;
  let broad=dot(radial,l.key);
  let orbit=dot(tangent,l.v);let rake=dot(tangent,l.key);
  let forwardLight=smoothstep(-.439,.57,broad);
  let lift=smoothstep(-.10,.58,sky);
  let fiberUV=(1.-x)*.5;
  let strandRoot=fiberUV*i.e.w+seed*.319+i.d.x*.052;
  let bend=.061*sin(seed*12.+t*3.99+x*.82)+.014*sin(6.7*t+seed*6.19);
  let p=(strandRoot+bend*.47)*1.08*13.;
  let bulk=octave(p*.427+1.7*t);
  let silk=octave(p+.71*t+bulk*.71);
  let thin=octave(p*3.12+1.36*t+.87*silk);
  let single=octave(p*6.17-.75*t-.32*thin);
  let seam=1.-smoothstep(.018,.19,1.-abs(x));
  let vein=1.-smoothstep(.013,.058,abs(x-.43+.144*sin(3.*t+seed*6.)));
  let ramp=smoothstep(-.142,.087,direct+.029*bulk);
  let crest=smoothstep(.34,.64,direct);
  let slots=mix(.895,1.025,ramp)+.051*crest;
  let warmShadow=mix(vec3f(.577,.568,.749),vec3f(.952,1.045,1.061),ramp);
  var body=i.color*warmShadow*slots;
  let wash=sat(tip)*(1.-.177*tail);
  let pigment=mix(vec3f(.006,.097,.19),vec3f(.008,.389,.497),tail);
  body=mix(body,pigment*(.35+.57*forwardLight+.21*lift),wash*mix(.131,.474,tail));
  body+=visible*vec3f(.002,.013,.025)*(.31+.69*ramp);
  let grain=(.117*bulk+.167*silk+.176*thin+.132*single)*1.14;
  let streak=smoothstep(.181,.431,thin+.689*single);
  let strand=smoothstep(.05,.29,t)*(1.-smoothstep(.75,.995,t));
  body*=1.+grain*(.55+.45*strand);
  let occlusion=sat(.98*(aoHair*.597+seam*(.164+.087*strand)));
  body*=vec3f(1.)-vec3f(.79,.88,.652)*occlusion;
  body=mix(body,vec3f(.003,.009,.039),.26*smoothstep(.46,.72,aoHair)*.98);
  body+=1.14*visible*(.49*streak+.31*vein)*(.23+.77*strand)*vec3f(.01,.042,.062)*cover;
  body*=mix(vec3f(.929,.874,1.031),vec3f(1.06,1.076,1.046),lift);
  let pool=.52+.33*cos(7.13*x-seed*14.7+.91*t)+.52*bulk+.19*silk;
  let cut=smoothstep(.172,.719,pool);
  let axis=i.d.z+.072*orbit-.047*rake+i.d.w+.021*(seed-.5);
  let pos=axis-.406+(.051*bulk+.011*silk)*1.14+.011*sin(11.*x+12.*seed);
  let bd=abs(pos);let antialias=max(.003,fwidth(pos)*.82);
  let width=(.023+.056*sat(.53+1.51*bulk)+.019*silk+.017*thin)*.998*(.72+.59*cut);
  let soft=exp(-sq(pos/.125748));
  let core=1.-smoothstep(max(.001,width*.76-antialias),width*1.04+antialias,bd);
  let needles=(1.-smoothstep(width*.8,width*1.61+antialias,bd))*streak;
  let sheen=smoothstep(-.19,.698,broad)*smoothstep(.028,.417,l.nv)*visible*(1.-.76*aoHair);
  let halo=exp(-sq((pos+.038)/.182634))*.67;
  let upper=mix(vec3f(.004,.043,.095),vec3f(.003,.074,.097),smoothstep(-.04,.062,pos));
  let hot=mix(vec3f(.004,.135,.178),vec3f(.027,.286,.326),smoothstep(-.073,.086,pos));
  let vivid=clamp(.69+.43*bulk+.31*silk+.24*thin-.27*seam,.164,1.11)*(.413+.613*cut);
  var reflection=halo*upper*.467+soft*vec3f(.001,.019,.027);
  reflection+=hot*(vivid*core+.594*needles+.182*streak*soft);
  reflection+=vec3f(.063,.165,.211)*smoothstep(.74,.986,cut)*needles;
  body+=reflection*sheen*(1.-tail)*.74;
  let side=select(1.,-1.,seed>.53);
  let penLine=.46+.54*sqrt(max(.0,sin(3.14159*sat(t))));
  let coord=x*side;
  let lineAxis=.626+.196*t+.076*sin(3.6*t+seed*2.7);
  let fw=max(.00072,fwidth(x));
  let penWidth=.018*penLine/(.726+.48*i.e.w);
  let distanceToPen=abs(coord-lineAxis);
  let inkLine=(1.-smoothstep(penWidth*.21,penWidth+fw*.754,distanceToPen))*min(1.,1.79*penWidth/fw);
  let echo=(1.-smoothstep(.007,.061+fw,abs(coord-lineAxis+.083)))*min(1.,.056/fw);
  let flowEdge=1.-smoothstep(.051,.149+fw,1.-abs(x));
  let rule=inkLine*mix(.45,.86,seed)*smoothstep(.003,.171,t)*(1.-smoothstep(.684,.97,t))*(.63+.37*cut);
  let edgeLine=flowEdge*(1.-smoothstep(.047,.261,fw));
  let stripeMask=sat(visible*(.71*edgeLine+rule)*(.55+.45*strand));
  body+=echo*1.14*penLine*strand*vec3f(.003,.023,.038)*(.61+.39*lift);
  let pen=1.-smoothstep(.063,.278,abs(.62*orbit+.38*rake+.079*bulk));
  let beam=exp(-sq((abs(x+.106*sin(t*5.1+seed*24.))-.21)/.388));
  var tailLight=vec3f(.003,.089,.119)*beam*(.37+pen*.63);
  tailLight+=vec3f(.002,.164,.207)*wash*(.28+.617*beam+.24*streak);
  tailLight+=vec3f(.011,.053,.091)*pen*(.65+.35*thin);
  let scythe=1.-smoothstep(.029,.165,abs(x+.319+.22*sin(seed*6.58+t*4.75)));
  let curl=smoothstep(.53,.955,t)*(.26+.74*beam);
  tailLight+=vec3f(.022,.205,.257)*(curl+.32*scythe*wash)+vec3f(.001,.069,.11)*strand*scythe;
  let trail=smoothstep(.029,.293,l.nv)*(1.-.67*aoHair);
  body+=1.13*tail*trail*(.53+.47*forwardLight)*tailLight*(.859+.28*silk);
  body+=tail*vec3f(.003,.049,.081)*wash*wash*trail;
  let swath=smoothstep(.27,.835,beam+.37*bulk-.14*seam);
  body*=mix(vec3f(.973,1.248,1.176),vec3f(.896,.699,.774)+vec3f(.088,.42,.352)*swath,tail);
  body+=tail*vec3f(.001,.097,.111)*wash*swath*trail;
  body*=1.-tail*(1.-t)*.126;
  body+=vec3f(.047,.019,.024)*fringe*.86*(.27+.73*(1.-cover));
  body+=vec3f(.004,.012,.043)*fringe*.86*vein;
  body=mix(body,vec3f(.003,.011,.038),stripeMask);
  body=mix(body,vec3f(.003,.009,.035),.321*(1.-smoothstep(.029,.169,l.nv)));
  body+=l.rim*l.bounce*vec3f(.013,.067,.086);
  // Secondary strand highlights travel along the posed lock on dyed and undyed layers.
  let axisT=unit(tangent-normal*dot(tangent,normal));
  let h=unit(l.v+l.sun);
  // Preserve moment length for the lamp half-vector so opposite lights cancel cleanly.
  let lampH=unit(l.v+l.lamp);
  let shift=.056*(bulk+.45*silk)+.026*(seed-.5);
  let hotSpot=strandLobe(dot(axisT,h)+(.064+shift)*dot(normal,h),.093);
  let broadSpot=strandLobe(dot(axisT,h)-(.124-shift)*dot(normal,h),.214);
  let lampSpot=strandLobe(dot(axisT,lampH)+(.067+shift)*dot(normal,lampH),.147);
  let facing=smoothstep(-.13,.62,dot(normal,l.sun));
  let control=(.48+.52*strand)*cover*(1.-.83*occlusion)*(.54+.46*cut);
  let colour=i.color/max(.113,actorPeak(i.color));
  let daylight=f.key.xyz/max(1.,actorPeak(f.key.xyz));
  let crown=daylight*(.052*hotSpot+.029*broadSpot*colour)*facing*l.visibility;
  let window=l.local*lampSpot*(.032*dot(l.lamp,l.lamp)+.071*sat(dot(normal,l.lamp)));
  let fibreTint=mix(vec3f(1.),colour,.37);
  let skyGlaze=f.sky.xyz*(.018*broadSpot)*lift*l.incident.w;
  let kicked=litEdge(l)*(.012+.024*wash+.013*strand);
  let film=control*(crown+skyGlaze+window)+kicked;
  let inkHold=(1.-.89*stripeMask)*(1.-.62*seam);
  let shaded=finish(body,l,0.);
  return vec4f(shaded.rgb+f.tune.z*fibreTint*film*inkHold/(1.+1.66*actorPeak(shaded.rgb)),1.);
}
`;
