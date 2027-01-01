export type StationXZ={x:number,z:number}
export type CoverBox=StationXZ&{id:string;y?:number;yaw?:number;w:number;h:number;d:number;cover?:boolean;active?:boolean;rayOnly?:boolean}
export type PlaneRules={minHeight:number;high:number;minWidth:number;rise:number;seam:number;plane:number;corner:number}
export type CoverFace<T extends CoverBox=CoverBox>=StationXZ&{
 key:string;nx:number;nz:number;rx:number;rz:number;yaw:number;span:number;height:number;low:boolean;
 box:T;members:{box:T;lo:number;hi:number}[];left:string|null;right:string|null
}
export type CoverGraph<T extends CoverBox=CoverBox>={
 edges:CoverFace<T>[];owners:Map<T,CoverFace<T>[]>;adjacent:(f:CoverFace<T>,s:number)=>CoverFace<T>|undefined
}
export declare const coverStandards:Readonly<PlaneRules>
export declare function compileCover<T extends CoverBox>(solids:T[],base?:number,options?:Partial<PlaneRules>):CoverGraph<T>
export declare function station(f:CoverFace,p:StationXZ):number
export declare function separation(f:CoverFace,p:StationXZ):number
export declare function wallPoint(f:CoverFace,u:number,offset?:number):StationXZ
export declare function wallMember<T extends CoverBox>(f:CoverFace<T>,u:number):T
