import {createReliefWGSL} from '@arcforge2/lighting'

// All city-space fields use the same surveyed footprint, in metres.
// Terrain heights occupy 0–745 m in the slope atlas. The orthographic
// solar projection also includes towers and needs a higher top plane.
export const reliefBounds={originXZ:[-4096,-5376],spanXZ:[9216,6912],maxHeight:745}
const [x,z]=reliefBounds.originXZ,[w,h]=reliefBounds.spanXZ
export const solarProjection={
  originXZ:[419,-1610],spanXZ:[5380,4021],altitudeTop:1330,
  altitudeSpan:1536,altitudeCenter:93,depthRange:7168,
  coarseBoundsXZ:[x,z,x+w,z+h]
}
export const reliefWGSL=createReliefWGSL(reliefBounds)
