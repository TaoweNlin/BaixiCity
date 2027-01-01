// Use the same arrival corridor for the atlas and crowd staging. It is
// reserved on initial placement only, never a barrier to moving citizens.
export const arrival={x:441.274,z:-32.559,yaw:3.12,arm:4.39,pitch:.037}
const {x,z,yaw,arm}=arrival
export const arrivalLane={x:x-Math.sin(yaw)*arm*.5,z:z-Math.cos(yaw)*arm*.5,r:arm*.5+2.554}
