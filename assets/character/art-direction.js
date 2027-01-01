// Canonical metres from the resident cranium rings. Hats, earphones,
// floating strands and soles do not enter the anatomical head count.
export const headAxis=1.462,chin=1.479,crown=1.747
export const proportions=[7.23,7.096,7.417,7.134,7.334,7.078,7.291,7.177]
export function headFit(id){
 const target=proportions[id]
 return headAxis/(target*(crown-chin)-(crown-headAxis))
}
// Shared chroma limit for dyed surfaces in linear space. Mix towards
// constant luminance to retain the value hierarchy of the cel shading.
// Metal, eyes, skin and illuminated strips use their own colour channels.
export const dyeLimit=.979
export function limitDye(rgb,i=0){
 const r=rgb[i],g=rgb[i+1],b=rgb[i+2]
 const high=Math.max(r,g,b),low=Math.min(r,g,b)
 const excess=high*(1-dyeLimit)-low
 if(excess<=0||high<=0)return
 const grey=.2126*r+.7152*g+.0722*b
 const fade=excess/(excess+grey*dyeLimit)
 rgb[i]+=fade*(grey-r);rgb[i+1]+=fade*(grey-g);rgb[i+2]+=fade*(grey-b)
}
