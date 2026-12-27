import * as T from 'three'
export const mint={body:'#12deac',accent:'#ffffff',finish:'Gloss',number:27}
export type Paint=typeof mint
const tyre=new T.CylinderGeometry(.38,.38,.48,20).rotateZ(Math.PI/2),rim=new T.CylinderGeometry(.24,.24,.5,16).rotateZ(Math.PI/2)
const rubber=new T.MeshStandardMaterial({color:0x11111b}),carbon=new T.MeshStandardMaterial({color:0x232333}),cube=new T.BoxGeometry()
export function decal(text:string,color:string,w:number,h:number){
 const tile=document.createElement('canvas');tile.width=1024;tile.height=110
 const ctx=tile.getContext('2d')!
 ctx.fillStyle='#111624';ctx.fillRect(0,0,1024,110);ctx.fillStyle=color;ctx.font='italic 900 86px Arial';ctx.textAlign='center';ctx.fillText(text,512,88)
 const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace
 return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
}
export function formula(p:Paint,detail:boolean){
 const group=new T.Group(),accent=new T.MeshStandardMaterial({color:p.accent})
 const body=detail?new T.MeshPhysicalMaterial({color:p.body,metalness:p.finish==='Metallic'?.78:.3,roughness:p.finish==='Matte'?.9:.24,clearcoat:p.finish==='Matte'?0:1}):new T.MeshStandardMaterial({color:p.body})
 function box(x:number,y:number,z:number,w:number,h:number,l:number,m:T.Material=body,g:T.BufferGeometry=cube){
 const o=new T.Mesh(g,m);o.scale.set(w,h,l);o.position.set(x,y,z);group.add(o);return o
 }
 box(0,.16,0,1.85,.1,3.6,carbon)
 box(0,.45,-.15,1.6,.5,1.8)
 box(0,.5,1,.55,.32,2.4).rotation.x=.14
 box(0,.25,2,2.2,.12,.46,carbon)
 box(0,.62,-1,.73,.72,1.6).rotation.x=-.17
 box(0,.68,.14,.73,.36,.98,carbon)
 box(0,.89,.13,1,1,1,accent,new T.SphereGeometry(.29,14,10))
 box(0,.95,.36,.5,.095,.2,carbon)
 box(0,.63,-1.85,.23,1,.2,carbon)
 box(0,.96,-2,2.1,.12,.45)
 const flap=box(0,1.16,-2,2.1,.24,.11,carbon)
 const wheels=[]
 for(const x of [-1,1]){
 for(const z of [-1.4,1.5]){
 wheels.push(box(x,.39,z,1,1,1,rubber,tyre))
 if(detail){box(x,.39,z,1,1,1,accent,rim);box(x*.62,.34,z,.74,.09,.12,carbon)}
 }
 box(x*1.03,1.08,-2,.08,.5,.54)
 box(x*1.02,.28,2,.11,.27,.5,accent)
 box(x*.74,.65,0,.14,.14,1.5,accent)
 }
 if(detail){
 const plate=decal('KARTBLITZ   /   '+p.number,p.accent,2,.22)
 plate.position.z=-.57;plate.scale.set(1/2.1,1/.24,1);plate.rotation.y=Math.PI;flap.add(plate)
 }
 box(0,.41,-2,.26,.17,.09,new T.MeshBasicMaterial({color:0xff2344}))
 box(0,.074,0,1.45,2.42,1,new T.MeshBasicMaterial({color:0x090919,transparent:true,opacity:.65}),new T.CircleGeometry(1,16)).rotation.x=-Math.PI/2
 return {group,wheels,flap,body,accent}
}
