// Curved road alignments for the two ridges, in metres.
const {min,max,sin,cos,abs,hypot,atan2,exp}=Math
const clamp=t=>max(0,min(1,t))
export function contourSpec(centre,from,to){
 const dx=from.x-centre.x,dz=from.z-centre.z
 const ex=to.x-centre.x,ez=to.z-centre.z
 const east=centre.x>0
 return {r:hypot(dx,dz),t:hypot(ex,ez),x:centre.x,z:centre.z,east,
   entry:atan2(dx,dz),exit:atan2(ex,ez)}
}
function section(p,angle){
 const a=angle+(p.east?.344:-1.271)
 const channel=sin(3*a+cos(a+.47)*1.447)
 const flank=sin(a+.271)+.644*cos(2*a-2.41)+.371*sin(5*a+2.1)
 const crease=.64*sin(7*a+.615)+.377*sin(11*a+.7)+.21*cos(19*a)
 const tooth=abs(sin(4*a+sin(a*2.0)*.75))
 const entry=(1.-cos(angle-p.entry)),exit=(1.-cos(angle-p.exit))
 const damp=1.-exp(-entry*5.36)
 const wharf=1.-exp(-exit*4.35)
 const base=p.r*(1.-damp*clamp(.107+.064*channel+.041*flank+.031*crease-.075*tooth))
 const head=p.t*(1.+wharf*(.186+.203*channel+.208*cos(2.14+2*a)+.116*flank+.094*crease))
 const reach=base-head
 const twist=min(.732,max(-.716,.416*flank+.144*channel+.176*crease-.101*tooth))
 return {base,head,reach,twist}
}
export function contour(p,angle,u){
 const {base,reach,twist}=section(p,angle)
 return base-reach*(u+twist*u*(1-u))
}

