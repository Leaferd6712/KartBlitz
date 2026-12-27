import * as T from 'three'
import type {Track} from './track.ts'
import type {Car} from './sim.ts'
export function view(canvas:HTMLCanvasElement,t:Track){
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.15,750)
 scene.background=new T.Color(0xffbf94)
 scene.fog=new T.FogExp2(0xffcba1,.004)
 const sun=new T.DirectionalLight(0xffddae,3)
 sun.position.set(-80,50,30)
 scene.add(sun,new T.HemisphereLight(0xffffff,0x966a77,1.7))
 function ribbon(left:number,right:number,colour:number,h=0){
 const v=[],idx=[]
 for(let i=0;i<=t.n;i++){
 for(const d of [left,right]){const p=t.sample(i*t.ds,d);v.push(p.x,p.y+h,p.z)}
 const k=i*2;if(i)idx.push(k-2,k,k-1,k-1,k,k+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals()
 scene.add(new T.Mesh(g,new T.MeshStandardMaterial({color:colour,side:T.DoubleSide})))
 }
 ribbon(-8,8,0x31323b)
 for(const d of [-1,1]){
 ribbon(d*8,d*48,0x59653b,-.04)
 ribbon(d*7.6,d*7.85,0xffffff,.015)
 ribbon(d*8,d*9,0xd8402b,.03)
 }
 function box(parent:T.Object3D,x:number,y:number,z:number,w:number,h:number,l:number,color:number){
 const m=new T.Mesh(new T.BoxGeometry(w,h,l),new T.MeshStandardMaterial({color}))
 m.position.set(x,y,z);parent.add(m);return m
 }
 const models:T.Group[]=[]
 function model(){
 const g=new T.Group()
 box(g,0,.51,0,1.45,.54,3.5,0x02d49a)
 box(g,0,.78,0,.76,.36,1.3,0x12161e)
 for(const x of [-1,1])for(const z of [-1.38,1.38])box(g,x,.39,z,.52,.79,.83,0x11131a)
 box(g,0,1.05,-1.9,2.2,.15,.54,0x171824)
 scene.add(g);models.push(g);return g
 }
 function draw(cars:Car[]){
 const w=innerWidth,h=innerHeight
 if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false)
 camera.aspect=w/h;camera.updateProjectionMatrix()
 cars.forEach((c,i)=>{
 const g=models[i]??model(),p=t.sample(c.s,c.d)
 g.position.set(p.x,p.y,p.z);g.rotation.set(-p.grade,p.yaw+c.turn*.12,p.bank,'YXZ')
 })
 const c=cars[0],a=t.sample(c.s-8,c.d),b=t.sample(c.s+15,c.d)
 camera.position.set(a.x,a.y+3.6,a.z);camera.lookAt(b.x,b.y+.45,b.z)
 renderer.render(scene,camera)
 }
 return {draw,renderer,scene}
}
