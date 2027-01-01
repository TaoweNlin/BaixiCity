import {Vector3,Quaternion} from 'three'

// Stable objects over a per-rig Float64Array. A reader retaining a finger
// attachment gets the current transform even if the pose was evaluated by
// SIMD. Neither the Three references nor the slab point into growable Wasm.
export class PosePoint extends Vector3 {
 constructor(data,at,point){
   super()
   this.data=data;this.at=at
   this.copy(point)
 }
 get x(){return this.data[this.at]}
 get y(){return this.data[this.at+1]}
 get z(){return this.data[this.at+2]}
 set x(value){if(this.data)this.data[this.at]=value}
 set y(value){if(this.data)this.data[this.at+1]=value}
 set z(value){if(this.data)this.data[this.at+2]=value}
 clone(){return new Vector3(this.x,this.y,this.z)}
}
export class PoseRotation extends Quaternion {
 constructor(data,at){
   super()
   this.data=data;this.at=at
   this.identity()
 }
 get _x(){return this.data[this.at]}
 get _y(){return this.data[this.at+1]}
 get _z(){return this.data[this.at+2]}
 get _w(){return this.data[this.at+3]}
 set _x(value){if(this.data)this.data[this.at]=value}
 set _y(value){if(this.data)this.data[this.at+1]=value}
 set _z(value){if(this.data)this.data[this.at+2]=value}
 set _w(value){if(this.data)this.data[this.at+3]=value}
 clone(){return new Quaternion(this.x,this.y,this.z,this.w)}
}
