// The shader identifies bare legs and shoe stitches from authored
// weights. Only the contour widths differ at the draw level.
export function installSkinTone(mats){
 const line=mats.skinLine=mats.edge.clone()
 line.name='Qinglan / skin contour'
 line.uniforms.size.value=.592
 const stitch=mats.trainerLine=mats.edge.clone()
 stitch.name='Qinglan / trainer contour'
 stitch.uniforms.size.value=.72
}

export function skinLines(rig){
 for(const node of rig.root.children){
   if(node.material!==rig.mats.edge)continue
   if(node.geometry?.name?.endsWith(' • skin'))node.material=rig.mats.skinLine
   else if(node.geometry?.userData?.trainers)node.material=rig.mats.trainerLine
 }
}
