import {ModularSkin} from '@arcforge2/animation';

// End vertices in the packed bind pose. Each boundary is also a complete
// Blender object boundary. The neck, pinnae and eyes always stay on the
// player. Earpieces, earrings, hair ties and clips can be replaced separately.
const core=[
 [null,360],['liner',2172],['jacket',10731],
 ['sleeves',14959],['cuffs',16431],['sleeves',20659],['cuffs',22131],
 ['shorts',25606],['belt',27738],['gaiters',29010],['shoes',53536],
 [null,55216],['earpiece',57248],['earrings',57688],['ribbon',58794],['clips',59050],['gloves',65258]
];
const trim=[['jacket',128],[null,19450]];
const lights=[['jacket',232],['cuffs',616],['shorts',704],['belt',852],['earpiece',1172]];
const legs=[['legs',4170]];
export class AzureOutfit extends ModularSkin{
 constructor(rig){
   super(rig,(item,g)=>{
     if(item.material===rig.mats.paint)return {sections:g.morphAttributes.normal?legs:core};
     if(item.material===rig.mats.led)return {sections:lights};
     if(item.material===rig.mats.trim)return {sections:trim,editable:false};
   },'relay');
 }
}
