/**
 * Stylized cloth and exposed-skin shading fragment stage for character garments.
 */
export const cloth = /* wgsl */`
fn garment(i:Vertex,l:Lighting)->vec3f{
  let n=l.n;let v=l.v;
  let nl=l.nl;let nv=l.nv;
  let dye=i.color;
  let nap=i.a.x;let gloss=i.a.y;let coat=i.a.z;
  let seam=smoothstep(.024,.85,i.a.w);
  let touching=i.b.x;
  let skyFacing=smoothstep(-.72,.64,n.y);
  let terminator=smoothstep(-.128-.03*nap,.006+.032*nap,nl);
  let bounceTint=mix(vec3f(.715,.793,.956),vec3f(.932,.926,1.),skyFacing);
  let ink=mix(vec3f(.513,.466,.656),vec3f(.582,.626,.791),skyFacing)*mix(vec3f(1.),shadeTint(),.42);
  let dyeTone=mix(ink,vec3f(.996,.963,.966),terminator);
  var fabric=dye*dyeTone*(.932+.121*skyFacing);
  let band=smoothstep(.54-.088*gloss,.65-.075*gloss,nl);
  fabric*=vec3f(1.)+band*vec3f(.128,.104,.071);
  let blush=1.-smoothstep(0.,.59,abs(nl+.043));
  fabric+=blush*vec3f(.005,.003,.006)+(.004+.006*skyFacing)*vec3f(.29,.44,.79);
  let halfway=sat(dot(n,unit(l.key+v)));
  fabric=clothResponse(i,l,fabric);
  fabric*=vec3f(1.)-vec3f(.485,.496,.452)*seam;
  fabric*=vec3f(1.)-vec3f(.289,.248,.201)*touching;
  fabric+=dye*bounceTint*(1.-skyFacing)*(.066+.047*nap)*(1.-seam);
  let pen=1.-smoothstep(.048,.223+max(.002,fwidth(nv))*.7,nv);
  let cool=(.31+.69*l.bounce)*l.rim*(1.-.6*seam);
  let sunEdge=smoothstep(-.11,.72,dot(n,l.sun));
  let edgeGlow=mix(vec3f(.056,.109,.175),rimColour()*.245,l.bounce);
  fabric+=edgeGlow*cool*(.171+.195*coat+.115*gloss);
  fabric+=pen*(.22+.78*sunEdge)*vec3f(.056,.052,.061)*(.517+.461*gloss);
  fabric*=1.-.068*(1.-smoothstep(.015,.13,nv));
  let lit=smoothstep(-.14,.025,nl);
  let bright=smoothstep(.46,.61,nl);
  let shade=vec3f(.58,.585,.71)*mix(vec3f(1.),shadeTint(),.51);
  let skinTone=mix(shade,vec3f(.935,.944,.986),lit)+vec3f(.125,.105,.056)*bright;
  let transmit=smoothstep(.043,.83,dot(-l.sun,v))*(1.-smoothstep(.06,.41,nv));
  let flesh=dye*skinTone*(.94+.13*n.y)+vec3f(.031,.026,.024)*pow(halfway,13.)+
    vec3f(.126,.047,.021)*transmit*(.32+.68*l.visibility);
  var collar=0.;
  if(i.b.y>.05&&i.local.y>-.293&&i.local.y<-.106){
    collar=fringeShadow(i,true)*i.b.y*(.62+.38*l.visibility);
  }
  // Exposed leg regions with an empty finish field use a softer terminator
  // without woven jacket lobes.
  if(i.b.y>.99&&i.a.x==0.&&i.local.y<-.55){
    let edge=1.-smoothstep(.03,.55,nv);
    let tone=mix(vec3f(.966,.737,.726),vec3f(1.,1.,.986),smoothstep(-.36,.12,nl));
    return dye*tone*(vec3f(1.)-vec3f(.044,.189,.169)*edge)+vec3f(.026,.018,.016)*pow(halfway,15.);
  }
  return mix(fabric,flesh*mix(vec3f(1.),vec3f(.851,.591,.643),collar),i.b.y);
}
@fragment fn clothPixel(i:Vertex)->@location(0) vec4f{
  let l=lightFor(i,false);
  return materialFinish(garment(i,l),l,i.b.y,i.color,finishWeights(i).metal);
}
`;
