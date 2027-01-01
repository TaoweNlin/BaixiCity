import {BufferGeometry,Color} from 'three'

// Dye only the fitted hands and shoe upper in the private duty outfit.
// These are the workshop's original fingers, toes, weights and UVs.
export function serviceKit(citizen,rank){
 if(rank==='guard')return
 const boss=rank==='boss'
 const keys=citizen.rig.list.map(o=>o.key)
 const black=new Color(0x182033),rubber=new Color(0x212b40),trim=new Color(0x3a4661)
 const replacements=new Map()
 for(const o of citizen.group.draws){
   const source=o.geometry
   const hands=source.name.endsWith('/ anatomy')&&source.name.includes('/paint ')
   const boots=boss&&source.name.endsWith('/ bottoms')
   if(!hands&&!boots)continue
   if(!replacements.has(source)){
      const g=new BufferGeometry()
      for(const [key,attr] of Object.entries(source.attributes))g.setAttribute(key,attr)
      g.name=source.name
      g.setIndex(source.index);g.boundingSphere=source.boundingSphere
      const {skinIndex:joint,position:p}=g.attributes
      const colour=g.attributes.color.clone(),finish=g.attributes.finish.clone(),zone=g.attributes.drapeZone.clone()
      for(let i=0;i<colour.count;i++){
         const key=keys[joint.getX(i)]
         if(hands?!/^(hand|cuff|kn|ph|meta|dip|thenar|thumb)/.test(key):!(/^(foot|toe)/.test(key)||p.getY(i)<.161))continue
         const tint=(hands?/^(kn|dip|thumb)/.test(key):colour.getY(i)>.58)?trim:hands?rubber:black
         const shade=.79+.225*colour.getY(i)
         colour.setXYZ(i,tint.r*shade,tint.g*shade,tint.b*shade)
         finish.setXYZW(i,.352,.379,.481,.051)
         zone.setX(i,3)
      }
      g.setAttribute('color',colour);g.setAttribute('finish',finish);g.setAttribute('drapeZone',zone)
      replacements.set(source,g)
   }
   o.geometry=replacements.get(source)
 }
 return ()=>{for(const g of replacements.values())g.dispose()}
}
