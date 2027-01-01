import {LABELS,atlasRows} from '../atlas.js'

// The 384 by 128 design surface uses explicit derivative sampling so
// instrument labels remain stable under turns and oblique viewing.
export function panelProgram(){
 const glyph=(key,count,x,y,id)=>{
  const i=LABELS.indexOf(key)
  const u='('+i%4+'.+('+id+'+.045+.91*'+x+')/'+count+'.)/4.'
  const w='1.-('+Math.floor(i/4)+'.+.144+.727*'+y+')/'+atlasRows+'.'
  return 'textureSampleGrad(tex0,edge,vec2f('+u+','+w+'),dx*.72,dy*1.51).r'
 }
 return /* wgsl */`fn readDashboard(kind:f32,tile:vec2f,dx:vec2f,dy:vec2f,packed:f32,speed:f32,lamps:vec4f)->vec3f{
 let packedDash=packed;
 let P=fract(vec2f(tile.x*4.,(1.-tile.y)*${atlasRows}.))*vec2f(384.,128.);
 let rpm=fract(packedDash/1024.)*1.0009775;
 let gear=floor(fract(packedDash/16384.)*16.);
 let gas=floor(fract(packedDash/1048576.)*64.)/63.;
 let activeView=floor(fract(packedDash/2097152.)*2.);
 let opened=floor(packedDash/2097152.);
 let cyan=vec3f(.089,.886,.969);
 let ice=vec3f(.821,.979,1.);
 let mint=vec3f(.128,1.,.637);
 let amber=vec3f(1.,.46,.049);
 let coral=vec3f(1.,.095,.03);
 let edgeBlur=clamp(max(length(dx),length(dy))*1536.,.68,3.7);
 var outp=textureSampleGrad(tex0,edge,tile,dx,dy).rgb;
 if(kind>43.5){
  let pos=clamp((P.y-69.)/44.,0.,1.);
  if(P.y>69.&&P.y<113.){
   if(abs(P.x-304.)<7.){outp=mix(outp,mint,smoothstep(1.-gas-.02,1.-gas+.02,pos));}
   if(abs(P.x-345.)<7.){outp=mix(outp,coral,smoothstep(1.-lamps.y-.02,1.-lamps.y+.02,pos));}
  }
  let flow=1.-smoothstep(1.4,2.8,abs(P.y-89.));
  if(P.x>96.&&P.x<195.){
   let pulse=smoothstep(.13,.27,fract(P.x/12.+gas*3.));
   outp+=flow*mix(mint,coral,lamps.y)*(.06+.77*gas+.42*lamps.y)*pulse;
  }
  outp+=coral*lamps.y*exp(-length(P-vec2f(47.,82.))*.093);
  outp+=ice*lamps.x*exp(-length(P-vec2f(247.,82.))*.116);
  if(opened>.5&&abs(P.x-150.)<22.&&abs(P.y-69.)<2.){outp=amber;}
 }else{
  var digits=1.;
  if(speed>=10.){digits=2.;}
  if(speed>=100.){digits=3.;}
  let index=(P.x-192.)/38.+.5*digits;
  let height=(P.y-23.)/57.;
  if(index>=.0&&index<digits&&height>=.0&&height<1.){
   var scale=1.;
   if(digits-floor(index)>1.){scale=10.;}
   if(digits-floor(index)>2.){scale=100.;}
   let digit=fract(floor(speed/scale)*.1+.0001)*10.;
   let opacity=${glyph('digitPrint',10,'fract(index)','height','digit')};
   outp=mix(outp,ice,opacity);
  }
  let glyph=(P-vec2f(286.,39.))/vec2f(33.,49.);
  if(all(glyph>=vec2f(.0))&&all(glyph<vec2f(1.))){
   let opacity=${glyph('gearPrint',12,'glyph.x','glyph.y','gear')};
   outp=mix(outp,mix(mint,amber,1.-step(1.01,abs(gear-1.))),opacity);
  }
  if(P.y>49.&&P.y<95.&&P.x>339.&&P.x<354.){
   let row=(95.-P.y)/46.;
   let gap=smoothstep(.066,.184,fract(row*6.));
   let progress=smoothstep(row-.042,row+.042,gas);
   outp+=mix(vec3f(.024,.089,.082),mix(mint,coral,lamps.y),progress)*gap;
  }
  if(kind<42.5){
   let offset=P-vec2f(81.,65.);
   let radius=length(offset);
   let progress=fract(atan2(offset.y,offset.x+.0001)/6.28318531+.625)*1.3333333;
   let hue=mix(mint,coral,smoothstep(.64,.847,progress));
   let band=1.-smoothstep(3.1,3.1+edgeBlur,abs(radius-35.));
   outp+=hue*band*(1.-smoothstep(rpm-.008,rpm+.008,progress));
   let angle=(.75+1.5*rpm)*3.14159265;
   let axis=vec2f(cos(angle),sin(angle));
   let extent=dot(offset,axis);
   if(extent>-.74&&extent<34.){
    let line=1.-smoothstep(.6,.6+edgeBlur,abs(offset.x*axis.y-offset.y*axis.x));
    outp+=line*amber;
   }
  }else if(P.x>24.&&P.x<98.&&P.y>84.&&P.y<93.){
   let bar=(P.x-24.)/74.;
   outp=mix(outp,mint,(1.-step(rpm,bar))*smoothstep(.094,.304,fract(bar*9.)));
  }
  // Amber main light, brake warning, and two independent turn arrows.
  let arrow=vec2f(abs(P.x-192.)-59.,abs(P.y-16.));
  if(arrow.y<8.&&arrow.x>-.7-arrow.y&&arrow.x<7.7-arrow.y){
   var blink=lamps.z;
   if(P.x>192.){blink=lamps.w;}
   outp+=mint*(.104+blink);
  }
  if(abs(P.y-114.)<3.){
   if(abs(P.x-154.)<12.){outp+=cyan*(.097+.964*lamps.x);}
   if(abs(P.x-192.)<12.){outp+=amber*(.093+.887*opened);}
   if(abs(P.x-230.)<12.){outp+=coral*(.074+.989*lamps.y);}
  }
 }
 return outp*(.647+.632*activeView)*(1.-lamps.x*.119);
}`
}
