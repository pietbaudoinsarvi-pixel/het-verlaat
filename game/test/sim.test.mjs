import assert from 'node:assert/strict'
import {createWorld, wheel, basin, mirror, key, lever, clocks, bottle, meters, newWatch} from '../src/state.js'
import {input,step} from '../src/sim.js'
import {ropePoint} from '../src/acts.js'

function run(w,n) {for(let i=0;i<n;i++) step(w)}
function press(w,p,type='down') {input(w,type,p.x,p.y)}
function drag(w,a,b,n) {
  press(w,a)
  for(let i=1;i<=n;i++) {
    input(w,'move',a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n)
    step(w)
  }
  run(w,22)
  press(w,b,'up')
  step(w)
}
function test(label,fn) {
  fn()
  console.log('OK  '+label)
}
const left={x:wheel.x-80,y:wheel.y},right={x:wheel.x+80,y:wheel.y}
test('Ruk geeft drukgolf, trage trek niet',()=>{
  const fast=createWorld(), slow=createWorld()
  drag(fast,wheel,left,1)
  drag(slow,wheel,left,150)
  assert.ok(fast.pressure>0)
  assert.equal(slow.log.some(e=>e.type==='ruk'),false)
})
test('Door het midden rukken geeft Vloed met twee open deuren',()=>{
  const w=createWorld()
  drag(w,wheel,left,140)
  run(w,800)
  drag(w,left,right,1)
  assert.ok(w.flood && w.top>.5 && w.bottom>.5)
  assert.ok(w.log.some(e=>e.type==='vloed'))
})
function breakKey(w) {drag(w,key,{x:key.x+107,y:key.y},146)}
function counter(w) {
  for(let j=0;j<90 && Math.cos(w.bridge.phase)>-.96;j++) step(w)
  input(w,'down',623,535)
  step(w)
}
test('Zes klikken in tegenfase halveren de uitslag',()=>{
  const w=createWorld(2)
  breakKey(w)
  run(w,150)
  const before=w.bridge.energy
  assert.ok(before>.8)
  for(let i=0;i<6;i++) {counter(w);run(w,22)}
  assert.equal(w.bridge.hits,6)
  assert.ok(w.bridge.energy<before/2)
  assert.equal(w.act,3)
})
function until(w,fn,n=2400){
  for(let i=0;i<n&&!fn();i++) step(w)
  assert.ok(fn(),w.act+' '+w.stage)
}
function open(w) {
  press(w,clocks[2]);step(w)
  const d=w.districts[w.lord]
  drag(w,d,{x:d.x,y:d.y+84},125)
  assert.ok(w.released)
  drag(w,basin,w.districts[w.poor],36)
  assert.ok(w.openGift)
  drag(w,bottle,meters.toll,45)
  assert.ok(w.dissolved.toll)
}
function hidden(w) {
  input(w,'quiet',true)
  drag(w,basin,w.districts[0],36)
  input(w,'quiet',false)
}
test('Blinde Duiker laat log en schaduwmodel intact',()=>{
  const w=createWorld(4)
  open(w)
  const before=structuredClone([w.log,w.model])
  hidden(w)
  assert.ok(w.districts[0].gift>0)
  assert.deepEqual([w.log,w.model],before)
})
function release(w) {
  for(const r of w.ropes) {
    press(w,ropePoint(r),'move')
    input(w,'cut',true)
    run(w,180)
    input(w,'cut',false)
    assert.ok(r.cut)
  }
}
test('Na de laatste tros is de wereld autonoom en invoer krachteloos',()=>{
  const w=createWorld(5)
  release(w)
  assert.ok(w.free)
  const same=structuredClone(w),level=w.level
  input(w,'clock',1);input(w,'quiet',true);input(w,'lens')
  press(w,left);press(w,right,'move');input(w,'cut',true)
  run(w,350);run(same,350)
  assert.deepEqual(w,same)
  assert.notEqual(w.level,level)
  press(w,w.dredge)
  assert.ok(w.restart)
})
test('Alle akten via gebaren en overdracht naar een nieuwe wacht',()=>{
  const w=createWorld(1,918)
  step(w)
  for(let i=0;i<3;i++) {
    const first=w.ship.from===1?left:right
    drag(w,wheel,first,120)
    until(w,()=>w.ship.inside)
    drag(w,first,first===left?right:left,205)
    until(w,()=>!w.ship.inside)
  }
  for(const d of w.districts) {press(w,d,'move');run(w,74);input(w,'lens')}
  assert.equal(w.act,2)
  breakKey(w)
  for(let i=0;i<7&&w.act===2;i++) {counter(w);run(w,22)}
  assert.equal(w.act,3)
  press(w,mirror)
  run(w,1500)
  assert.equal(w.corners,7)
  drag(w,lever,{x:lever.x,y:lever.y+83},8)
  assert.equal(w.house,0)
  drag(w,lever,{x:lever.x,y:lever.y+83},146)
  assert.equal(w.house,1)
  for(const d of w.districts) if(d.wound) drag(w,d,{x:d.x,y:d.y-85},126)
  assert.equal(w.act,4)
  open(w);hidden(w)
  assert.equal(w.stage,'dig')
  const s=w.dredge
  drag(w,s,{x:s.x-50,y:s.y-12},75)
  assert.ok(w.dug && s.drop>0)
  assert.equal(w.act,5)
  release(w)
  const next=newWatch(w)
  assert.notEqual(next.seed,w.seed)
  assert.equal(next.ship.entry,s.angle)
  assert.equal(next.dredge.progress,s.progress)
  assert.ok(next.dissolved.toll)
})
test('Dezelfde seed en gebaren geven dezelfde wacht, stilte helpt één keer',()=>{
  const a=createWorld(2,53),b=createWorld(2,53)
  for(const w of [a,b]) {
    input(w,'quiet',true)
    run(w,235)
    assert.equal(w.help,0)
    run(w,10)
    assert.ok(w.help>3)
    run(w,390)
    assert.equal(w.help,0)
    assert.ok(w.silt===0)
    run(w,870)
    assert.ok(w.silt>0 || w.wheel.angle!==0)
  }
  assert.deepEqual(a,b)
  assert.notDeepEqual(a.districts,createWorld(2,54).districts)
})
test('Stilstand slibt dicht en de eerste stroming ruimt het slib op',()=>{
  const w=createWorld()
  run(w,1500)
  assert.ok(w.silt>.3)
  drag(w,wheel,left,100)
  run(w,180)
  assert.equal(w.silt,0)
})
test('Eén druppel per keer voor alle vijf meters en de muur',()=>{
  for(const [id,p] of Object.entries(meters)) {
    const w=createWorld(4)
    w.openGift=true
    drag(w,bottle,p,60)
    assert.equal(w.dissolved[id],true,id)
    assert.equal(w.drop,0)
    assert.ok(w.seams.some(s=>s.x===p.x && s.y===p.y))
    run(w,730)
    assert.equal(w.drop,1)
  }
})
test('Een vroege loslating laat vezels teruggroeien, ook bij aanraking',()=>{
  const w=createWorld(5)
  const r=w.ropes[0],p=ropePoint(r)
  input(w,'down',p.x,p.y,true)
  run(w,108)
  assert.ok(r.progress>.58 && !r.cut)
  input(w,'up',p.x,p.y,true)
  run(w,96)
  assert.equal(r.progress,0)
  input(w,'down',p.x,p.y,true)
  run(w,180)
  assert.equal(r.cut,true)
})
