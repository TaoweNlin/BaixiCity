import * as T from 'three'
export function lathe(profile,segments=16){
 // Use real dimensions in the source profile, running from base to lip.
 return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments)
}
