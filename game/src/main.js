import {createWorld,save,load,newWatch,dt} from './state.js'
import {step,input} from './sim.js'
import {direct} from './acts.js'
import {render} from './render.js'
import {soundscape} from './audio.js'

const canvas=document.querySelector('#verlaat-canvas')
const ctx=canvas.getContext('2d',{alpha:false})
const stamps=[...document.querySelectorAll('nav button')]
const mute=document.querySelector('#sound'), silence=document.querySelector('#silence')
const audio=soundscape()
let world=load(),activePointer=null,enabled=null,space=false,touchQuiet=false
let last=performance.now(),acc=0,lastSave=last,previousAct=0,frames=0,fps=0,start=last
direct(world)
function jumpToAct(n) {
  if(!Number.isInteger(n) || n<1 || n>5) throw new RangeError('1..5')
  world=createWorld(n,(world.seed+0x9e3779b9)>>>0)
  direct(world)
  save(world)
  sync()
}
function sync() {
  const end=world.free
  if(previousAct===world.act && document.body.classList.contains('free')===end)return
  previousAct=world.act
  document.body.classList.toggle('free',end)
  document.querySelector('footer').inert=end
  canvas.style.cursor=end?'default':'crosshair'
  stamps.forEach((s,i)=>{
    if(i===world.act-1)s.setAttribute('aria-current','step')
    else s.removeAttribute('aria-current')
  })
}
function sound(on) {
  enabled=on && audio.start()
  audio.volume(enabled)
  mute.setAttribute('aria-pressed',String(enabled))
}
function first() {
  if(enabled===null)sound(true)
  else if(enabled)audio.start()
}
mute.addEventListener('click',()=>sound(!enabled))
stamps.forEach((s,i)=>s.addEventListener('click',()=>{first();jumpToAct(i+1)}))
function setQuiet(value) {
  touchQuiet=value
  input(world,'quiet',space||touchQuiet)
}
silence.onpointerdown=e=>{
  first()
  silence.setPointerCapture(e.pointerId)
  setQuiet(true)
}
silence.onlostpointercapture=()=>setQuiet(false)
function point(e) {
  const r=canvas.getBoundingClientRect()
  let u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height
  if(matchMedia('(orientation:portrait)').matches)[u,v]=[v,1-u]
  return [u*1280,v*720]
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
  e.preventDefault()
  first()
  if(e.button===2){input(world,'lens');return}
  if(activePointer!==null || e.button!==0)return
  activePointer=e.pointerId
  canvas.setPointerCapture(e.pointerId)
  input(world,'down',...point(e),e.pointerType!=='mouse')
}
canvas.onpointermove=e=>{
  if(activePointer===null || activePointer===e.pointerId)input(world,'move',...point(e))
}
canvas.onpointerup=e=>{
  if(activePointer!==e.pointerId)return
  input(world,'up',...point(e))
  activePointer=null
}
canvas.onlostpointercapture=e=>{
  if(activePointer===e.pointerId) {
    input(world,'cancel')
    activePointer=null
  }
}
let wheelTime=-Infinity
window.addEventListener('wheel',e=>{
  e.preventDefault()
  if(e.timeStamp-wheelTime>165) {
    input(world,'clock',Math.sign(e.deltaY))
    wheelTime=e.timeStamp
  }
},{passive:false})
function keyboard(e) {
  const down=e.type==='keydown'
  if(e.code==='Space'||e.code==='KeyX'){
    e.preventDefault()
    if(e.repeat)return
    if(down)first()
    if(e.code==='Space'){space=down;setQuiet(touchQuiet)}
    else input(world,'cut',down)
  }
}
window.addEventListener('keydown',keyboard)
window.addEventListener('keyup',keyboard)
window.addEventListener('blur',()=>{
  space=false;setQuiet(false)
  activePointer=null
  input(world,'cancel')
  save(world)
})
window.addEventListener('pagehide',()=>save(world))
document.addEventListener('visibilitychange',()=>{
  last=performance.now()
  audio.volume(enabled&&!document.hidden)
  if(document.hidden)save(world)
})
function frame(now) {
  acc+=Math.max(0,Math.min(.25,(now-last)/1000))
  last=now
  while(acc>=dt) {
    step(world)
    acc-=dt
  }
  if(world.restart) {
    world=newWatch(world)
    direct(world);save(world)
  }
  sync()
  render(ctx,world,acc/dt)
  audio.update(world)
  world.events.length=0
  if(now-lastSave>3000) {save(world);lastSave=now}
  frames++
  if(now-start>=1000){fps=Math.round(frames*1000/(now-start));frames=0;start=now}
  requestAnimationFrame(frame)
}
window.__VERLAAT_GAME__={jumpToAct,getSnapshot:()=>structuredClone({...world,fps})}
requestAnimationFrame(frame)
