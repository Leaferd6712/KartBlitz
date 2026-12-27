import {clamp,wrap,type Track} from './track.ts'
export const dt=1/60
export const idle={steer:0,gas:0,brake:0,boost:false,zone:false,pit:false}
export type Input=typeof idle
export function car(id=0){
 return {id,s:-id*6,d:id?(id%2?3:-3):0,v:0,side:0,turn:0,lap:0,ticks:0,last:0,best:0,gate:1,invalid:false,charge:100}
}
export type Car=ReturnType<typeof car>
export function step(t:Track,c:Car,a:Input){
 const p=t.sample(c.s),s=c.s
 const zone=a.zone&&wrap(s,t.length)/t.length%.5<.1
 const boost=a.boost&&c.charge>1
 c.charge=clamp(c.charge+dt*(boost?-18:2+a.brake*8),0,100)
 c.turn+=(a.steer-c.turn)*.13
 c.v=clamp(c.v+dt*(a.gas*12+(boost?6:0)-a.brake*24-.9-c.v*c.v*(zone?.0012:.0018)-9.8*p.grade),0,94)
 c.side+=dt*((c.turn* Math.min(c.v*3,40)-p.curve*c.v*c.v)-c.side*3.8)
 c.d+=c.side*dt
 if(Math.abs(c.d)>8){
 c.v*=.973;c.invalid=true
 if(Math.abs(c.d)>10){c.d=Math.sign(c.d)*10;c.side*=-.25}
 }
 c.s+=c.v*dt;c.ticks++
 if(c.s>=(c.lap+c.gate/8)*t.length)c.gate++
 if(c.s>=(c.lap+1)*t.length){
 c.last=c.invalid||c.gate!==9?0:c.ticks
 if(c.last&&(!c.best||c.last<c.best))c.best=c.last
 c.lap++;c.gate=1;c.ticks=0;c.invalid=false
 }
}
