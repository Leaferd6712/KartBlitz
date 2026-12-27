import './style.css'
const canvas=document.querySelector('canvas')!
const ui=document.querySelector('main')!
document.querySelector('#revision')!.textContent=import.meta.env.VITE_REVISION?.slice(0,8)||'LOCAL'
const gl=canvas.getContext('webgl2',{antialias:true})
ui.innerHTML='<article><small>TECHNICAL PREVIEW</small><h1>KART<span>BLITZ</span> 3D</h1><p>'+ (gl?'WebGL 2 available':'WebGL 2 unavailable. Enable graphics acceleration to race.')+'</p></article>'
