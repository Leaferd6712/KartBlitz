import './style.css'
import {circuit,tracks} from './track.ts'
import {car,idle,dt,step} from './sim.ts'
import {view} from './view.ts'
const canvas=document.querySelector('canvas')!
const ui=document.querySelector('main')!
document.querySelector('#revision')!.textContent=import.meta.env.VITE_REVISION?.slice(0,8)||'LOCAL'
const keys=new Set<string>()
window.onkeydown=e=>{keys.add(e.code);if(e.code==='KeyR')reset()}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>keys.clear()
const t=circuit(0)
const game=view(canvas,t)
let c=car(),run=false,prev=0,acc=0
function reset(){c=car();acc=0}
ui.innerHTML='<article><small>01 / SUNSET SPEEDWAY</small><h1>KART<span>BLITZ</span> 3D</h1><p>WASD to drive · R to restart</p><button>Time trial</button></article>'
ui.querySelector('button')!.onclick=()=>{
 run=true;ui.innerHTML='<output></output><nav>'+['KeyA','KeyD','KeyS','KeyW'].map((k,i)=>'<button data-key="'+k+'">'+['◀','▶','BRAKE','GO'][i]+'</button>').join('')+'</nav>'
 ui.querySelectorAll('button').forEach(b=>{
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key!)}
 b.onlostpointercapture=()=>keys.delete(b.dataset.key!)
 })
}
function frame(now:number){
 acc+=Math.min(.2,(now-prev)/1000);prev=now
 const held=(code:string)=>+keys.has(code)
 while(acc>=dt){
 if(run)step(t,c,{...idle,gas:held('KeyW'),brake:held('KeyS'),steer:held('KeyA')-held('KeyD')})
 acc-=dt
 }
 game.draw([c])
 if(run)ui.querySelector('output')!.textContent='LAP '+(c.lap+1)+'  /  '+(c.ticks*dt).toFixed(2)+'s  /  '+Math.round(c.v*3.6)+' KM/H '+(c.invalid?'OFF TRACK':'')
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
