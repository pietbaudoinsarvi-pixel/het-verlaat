import {wheel,lever,mirror,clocks,basin,key,meters,bottle,point,dt,emit,clamp} from './state.js'

function enter(w,act) {
  w.act=act
  w.age=0
  w.drag=null
  if(act===2) {
    const ids=[0,1,2,3,4].sort((a,b)=>w.districts[b].share-w.districts[a].share)
    w.lord=ids[0]
    w.poor=ids[4]
    w.wear=Math.max(.56,w.wear)
    if(!w.dissolved.toll) w.coins=Math.max(1,w.coins)
  }
  if(act===3) w.bridge.active=false
  if(act===4) {
    w.shadow.working=false
    const sorted=[...w.districts].sort((a,b)=>b.share-a.share)
    w.lord=w.districts.indexOf(sorted[0])
    w.poor=w.districts.indexOf(sorted[4])
    sorted[0].gate=sorted[0].reserve=1
    sorted[4].reserve=.12
  }
  emit(w,'akte',act)
}

export function direct(w) {
  const previous=w.act
  let stage
  switch(w.act) {
    case 1:
      if(w.passages>=3 && !w.night) {
        w.night=true
        emit(w,'flame')
      }
      if(w.night) {
        w.nightAge+=dt
        stage='etch'
        if(w.districts.every(d=>d.lens)) enter(w,2)
      } else stage=(w.ship.inside?-1:1)*w.ship.from===1?'fill':'empty'
      break
    case 2:
      stage=w.key.broken?'bridge':'key'
      if(w.bridge.hits>=6 && w.bridge.energy<.38) enter(w,3)
      break
    case 3:
      stage=!w.shadow.awake||(!w.shadow.working&&w.house<1)?'mirror':w.shadow.strikes<2?'shadow':
        w.house<1?'house':'repair'
      if(w.house>=1 && !w.corners) enter(w,4)
      break
    case 4:
      if(w.clock===2 || w.dissolved.clocks) w.clockSeen=true
      stage=!w.clockSeen?'star':!w.released?'lord':!w.openGift?'give':
        !w.dissolved.toll?'acid': w.reserve>.2?'silent':'dig'
      if(w.dug) enter(w,5)
      break
    case 5:
      stage=w.free?'free':w.ropes.slice(0,7).every(r=>r.cut)?'last':'cut'
  }
  if(previous!==w.act)return direct(w)
  if(stage!==w.stage) {
    w.idle=w.help=0
    w.stage=stage
    w.hinted=false
  }
  w.idle+=dt
  w.silence=w.quiet?w.silence+dt:0
  if(!w.quiet) w.hinted=false
  if(w.silence>=4 && w.idle>=4 && !w.hinted && !w.free) {
    w.hinted=true
    w.help=3.4
  }
  w.help=Math.max(0,w.help-dt)
}

export function ropePoint(r,t=.62) {
  return point(wheel.x+(r.x-wheel.x)*t,wheel.y+(r.y-wheel.y)*t)
}
export function gesture(w) {
  const d=w.districts, pick=d.find(a=>!a.lens)
  let a, b, tap=true
  switch(w.stage) {
    case 'fill': case 'empty':
      a=wheel
      b=point(wheel.x+(w.stage==='fill'?-80:80),wheel.y-12)
      break
    case 'etch': a=pick; break
    case 'key': a=key; b=point(key.x+105,key.y-44); break
    case 'bridge': a=point(628,539); tap=Math.cos(w.bridge.phase)<-.45; break
    case 'mirror': a=mirror; break
    case 'shadow': a=d[3]; break
    case 'house': a=lever; b=point(a.x,a.y+86); break
    case 'repair': {
      const target=d.find(o=>o.wound)
      if(target) {a=point(target.x+51,target.y+23); b=point(a.x,a.y-84)}
      break
    }
    case 'star': a=clocks[2]; break
    case 'lord': a=point(d[w.lord].x+51,d[w.lord].y-28); b=point(a.x,a.y+84); break
    case 'give': case 'silent':
      a=basin
      b=w.stage==='give'?d[w.poor]:d[w.lord===0?1:0]
      break
    case 'acid': a=bottle; b=meters.toll; break
    case 'dig': a=w.dredge; b=point(a.x-65,a.y-22); break
    case 'last': case 'cut': a=ropePoint(w.ropes.find(r=>!r.cut)); break
    case 'free': a=w.dredge; break
  }
  return {a,b,tap,t:clamp((3.4-w.help)/2.45)}
}
