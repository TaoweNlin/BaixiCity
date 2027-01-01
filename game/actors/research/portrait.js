// RGB+A is the original portrait chart: signed lighting threshold,
// painted occlusion, warm flesh mask and iris/cheek highlight. All four
// channels are linear. Rest-space correction is computed after eyelid morphs.
export const portrait=`
fn sq2(v:vec2f)->vec2f{return v*v;}
@fragment fn facePixel(i:Vertex)->@location(0) vec4f{
 let l=lightFor(i,true);
 let light=unit(i.b.xyz);
 let eye=unit(i.c.xyz);
 let uv=i.a.xy;
 let masks=textureSample(plate,plateSampler,uv);
 let mirrored=textureSample(plate,plateSampler,vec2f(1.-uv.x,uv.y)).r;
 let cut=mix(masks.r,mirrored,smoothstep(-.027,.027,light.x));
 let angle=atan2(abs(light.x),light.z+.0001)*.318309886;
 let direct=smoothstep(.035,.29,length(light.xz));
 let az=mix(.205,angle,direct)-.061*max(.0,light.y);
 let feather=clamp(.006+.68*fwidth(cut),.008,.059);
 let field=smoothstep(cut-feather,cut+feather,az);
 let s=field*mix(.53,1.,l.visibility);
 let ao=masks.g*mix(1.,i.a.z,1.-smoothstep(.44,.64,uv.y));
 let chart=(uv-vec2f(.5,0.))*112.+vec2f(0.,70.);
 let yaw=abs(eye.x);
 let turn=smoothstep(.12,.66,yaw);
 let glint=smoothstep(.11,.7,masks.a)*(1.-.89*turn)*(1.-smoothstep(153.,156.,chart.y));
 let peach=mix(vec3f(1.003,1.001,1.001),vec3f(.927,.653,.673),s*.85);
 let penumbra=mix(vec3f(1.),vec3f(.921,.673,.686),ao*(.762+.13*s));
 var colour=i.color*peach*penumbra;
 let front=(i.local.z+.026)/.00196;
 let ridge=153.5+.578*(front-8.)-.0069*sq(front-26.);
 let throat=smoothstep(ridge-.78,ridge+.63,chart.y)*smoothstep(145.,159.,chart.y)*(1.-smoothstep(34.,47.,front));
 colour*=mix(vec3f(1.),vec3f(.879,.623,.593),throat);
 colour=mix(colour,vec3f(1.,.323,.285),masks.b*.102);
 colour+=vec3f(.087,.24,.251)*glint*(1.-.75*s);
 colour+=vec3f(.011,.017,.021)*masks.a*(1.-s);
 let profile=turn*(1.-smoothstep(.768,.963,yaw));
 let rise=smoothstep(138.23,139.63,chart.y)*(1.-smoothstep(139.63,140.37,chart.y));
 let drop=smoothstep(140.94,141.35,chart.y)*(1.-smoothstep(141.4,142.85,chart.y));
 let mark=smoothstep(141.87,142.94,chart.y)*(1.-smoothstep(144.16,145.33,chart.y));
 let stroke=max(mark*(1.-turn),profile*max(.72*rise,.81*drop));
 let offset=.397*(1.-turn)-eye.x*.493*smoothstep(138.,142.55,chart.y);
 let fw=max(.031,fwidth(chart.x));
 let line=1.-smoothstep(.124*stroke,.211*stroke+fw*.73,abs(chart.x-offset));
 colour=mix(colour,vec3f(.748,.273,.216),line*stroke*min(.83,.57/fw)*smoothstep(.23,.48,eye.z));
 // The original lip strip is only 0.3 pixels high in a 500 px full-body
 // view. Integrate that same smile on the face chart before it disappears
 // between temporal jitter locations. Do not paste a second line on a close
 // portrait or run a line past a profile silhouette.
 let footprint=max(vec2f(.082),sqrt(sq2(dpdx(chart))+sq2(dpdy(chart))));
 let scale=clamp(footprint,vec2f(.26),vec2f(3.16));
 let keep=smoothstep(.33,1.22,footprint.y)*(1.-smoothstep(4.3,8.,footprint.y));
 let frontMask=smoothstep(.17,.61,eye.z)*smoothstep(.021,.069,i.local.z);
 let cheek=exp(-sq((abs(chart.x)-19.)/13.2)-sq((chart.y-143.)/7.25))*frontMask;
 let cheekGlow=exp(-sq((abs(chart.x)-14.3)/11.)-sq((chart.y-139.15)/6.6))*frontMask;
 let centre=exp(-sq(chart.x/28.)-sq((chart.y-146.8)/17.3))*frontMask;
 let warm=vec3f(.105,.026,.015)*centre+vec3f(.114,.035,.013)*cheekGlow;
 let sidePlane=smoothstep(17.,43.,abs(chart.x))*(1.-smoothstep(146.,167.,chart.y));
 let jawPlane=smoothstep(154.,168.,chart.y);
 let outer=max(.83*sidePlane,.67*jawPlane);
 let cheekReturn=exp(-sq((abs(chart.x)-27.)/7.7)-sq((chart.y-148.5)/11.6));
 colour*=mix(vec3f(1.),vec3f(.927,.791,.81),outer*frontMask);
 colour+=warm*(.64+.36*(1.-l.visibility));
 colour+=frontMask*cheekReturn*vec3f(.036,.018,.017);
 colour*=mix(vec3f(1.038,1.013,.925),vec3f(1.008,1.016,.976),f.sun.w);
 colour=mix(colour,vec3f(1.,.379,.277),.213*cheek);
 // A narrow warm return across the painted terminator. Follow the light
 // cut rather than the individual eye socket normals. The jaw receives a
 // second, wider rim when the key is behind the head.
 let halfShade=1.-smoothstep(.012,.113+feather,abs(cut-az));
 let tissue=max(masks.b,.61*cheekReturn*frontMask)*(1.-.74*ao);
 let warmBand=tissue*halfShade*l.visibility*(1.-.63*f.sun.w);
 let backlight=smoothstep(-.15,.63,-dot(l.v,l.sun));
 let bleed=vec3f(.096,.029,.016)*warmBand;
 let reflected=litEdge(l)*tissue*(.029+.057*backlight)*vec3f(1.,.64,.51);
 colour+=(bleed+reflected)/(1.+actorPeak(colour));
 let lx=chart.x;
 let smile=154.79-(2.18-3.46*clamp(-i.a.w,0.,1.35))*pow(abs(lx)/9.46,2.67);
 let lipDist=abs(chart.y-smile)/scale.y;
 let ends=1.-smoothstep(7.64,9.18+scale.x*.51,abs(lx));
 let lip=(1.-smoothstep(.096,.962,lipDist))*ends;
 let corners=smoothstep(1.9,7.61,abs(lx));
 let softLip=exp(-sq((chart.y-smile-.56)/2.51)-sq(lx/7.6));
 let lower=exp(-sq((chart.y-smile-2.03)/.84)-sq((lx-.31)/2.91));
 colour=mix(colour,vec3f(.83,.286,.265),frontMask*softLip*.156);
 colour+=vec3f(.096,.063,.047)*lower*frontMask;
 colour=mix(colour,vec3f(.215,.046,.028),lip*(.781+.164*corners)*frontMask*keep);
 let noseY=(chart.y-141.87)/scale.y;
 let noseX=(chart.x-.26+eye.x*.74+.139*(chart.y-141.87))/scale.x;
 let noseTip=(1.-smoothstep(.211,.949,abs(noseX)))*(1.-smoothstep(.38,1.431,abs(noseY)));
 let noseHalo=exp(-sq((chart.x+.31)/2.63)-sq((chart.y-141.6)/3.11));
 let bridge=exp(-sq(noseX+.76)-sq(noseY+1.26));
 colour+=vec3f(.221,.187,.157)*bridge*frontMask*keep;
 colour=mix(colour,vec3f(.627,.157,.104),.147*noseHalo*frontMask);
 colour=mix(colour,vec3f(.522,.178,.131),.676*noseTip*frontMask*keep);
 let brow=(1.-smoothstep(123.,139.,chart.y))*smoothstep(.05,.48,eye.z);
 let under=smoothstep(158.,174.,chart.y);
 let fringeTerm=fringeShadow(i,under>.5)*max(brow,under);
 // Preserve the artist's face-light mask and keep the line chromatic,
 // even when the whole head already falls in a deep street shadow.
 let strength=(.533+.467*l.visibility)*(1.-f.sun.w*.54);
 colour*=mix(vec3f(1.),vec3f(.827,.586,.631),fringeTerm*strength);
 return finish(colour,l,1.);
}
`
