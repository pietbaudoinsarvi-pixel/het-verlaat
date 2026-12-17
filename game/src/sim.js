import {TAU,dt,clamp,distance,wheel,key,basin,lever,mirror,lamp,bottle,bank,clocks,meters,seam,emit,record} from './state.js'
import {direct} from './acts.js'

const approach=(a,b,s)=>a+clamp(b-a,-s,s)
const near=(p,q,r)=>distance(p,q)<r
export function meterAt(p) {
  if(Math.abs(p.x-634)<140 && p.y<90) return 'toll'
  if(Math.abs(p.x-706)<27 && p.y>231 && p.y<438) return 'gauge'
  if(near(p,meters.bell,38)) return 'bell'
  if(clocks.some(c=>near(c,p,36))) return 'clocks'
  if(p.x<48||p.y<35||p.y>685||p.x>1232) return 'frame'
  if((Math.abs(p.x-554)<32||Math.abs(p.x-698)<32) && p.y>180 && p.y<527) return 'wall'
}
export function ropeAt(w,p) {
  let index=-1, best=22
  const last=w.ropes.slice(0,7).every(r=>r.cut)
  for(let i=0;i<8;i++){
    const r=w.ropes[i]
    if(r.cut || (i===7)!==last) continue
    const x=r.x-wheel.x,y=r.y-wheel.y
    const t=clamp(((p.x-wheel.x)*x+(p.y-wheel.y)*y)/(x*x+y*y),r.start,1)
    const gap=Math.hypot(wheel.x+t*x-p.x,wheel.y+t*y-p.y)
    if(gap<best) {best=gap;index=i}
  }
  return index
}
function beat(w) {
  const b=w.bridge, n=Math.floor(b.beat+.5)
  if(b.last===n) return
  b.last=n
  if(Math.cos(b.phase)<-.28) {
    b.hits++
    b.energy*=.68
    b.v*=.62
    b.offset*=.62
    w.streak=0
    emit(w,'weerstem',b.hits)
  } else {
    w.streak++
    if(!w.dissolved.toll) w.coins++
    b.energy=clamp(b.energy+.22,0,1.6)
    b.v+=2.8
    emit(w,'coin')
  }
}
function dissolve(w,id) {
  if(!id || w.dissolved[id] || !w.drop) return
  w.dissolved[id]=true
  w.drop=0
  w.refill=12
  w.acid=2
  w.erased=id
  seam(w,id==='frame'?w.pointer:meters[id])
  if(id==='toll') w.coins=0
  record(w,'opgelost',id)
}
function gift(w,i) {
  if(i<0 || w.reserve<=.2) return
  const d=w.districts[i]
  if(w.quiet) {
    if(!w.openGift || !w.dissolved.toll) return
    w.reserve=.09
    d.gift=1
    w.returning=14
    return
  }
  if(w.openGift) return
  w.reserve=.36
  d.reserve=1
  d.tied=w.openGift=true
  w.model.gifts[i]++
  if(!w.dissolved.toll) w.coins+=3
  record(w,'gift',i)
}
function wound(w,i) {
  const d=w.districts[i]
  d.gate=0
  if(w.corners>=7) return
  d.wound++
  w.corners++
  record(w,'hoek',i)
}
export function input(w,type,x,y,touch=false) {
  const p=w.pointer
  if(w.free) {
    if(type==='down' && near({x,y},w.dredge,46)) w.restart=true
    return
  }
  if(type==='quiet') {w.quiet=!!x;return}
  if(type==='cut') {w.cutting=!!x;return}
  if(type==='lens') {w.lens=w.lens==='gold'?'water':'gold';emit(w,'klik');return}
  if(type==='clock') {
    if(!w.dissolved.clocks) w.clock=clamp(w.clock+x,0,2)
    return
  }
  if(type==='cancel') {w.drag=null;w.cutting=false;return}
  if(x!=null) {
    p.speed=Math.max(p.speed,Math.hypot(x-p.x,y-p.y))
    p.x=x;p.y=y
    w.hover=w.districts.findIndex(d=>near(d,p,54) ||
      Math.abs(p.x-d.x-51)<18 && Math.abs(p.y-d.y)<40)
  }
  if(type==='up') {
    const g=w.drag
    if(!g) return
    if(g.kind==='acid') dissolve(w,meterAt(p))
    if(g.kind==='gift') gift(w,w.hover)
    if(g.kind==='dig' && g.depth>18 && g.age>.46) {
      const s=w.dredge
      s.angle=Math.atan2(g.dy,g.dx)
      s.x=clamp(g.x+g.dx,779,951)
      s.y=clamp(g.y+g.dy,54,143)
      s.progress=clamp(s.progress+Math.min(.05,g.depth/1200))
      s.drop=3
      w.dug=true
      record(w,'druppel')
    }
    if(g.kind==='rope') w.cutting=false
    if(g.kind==='house' && w.house<1) {w.house=0;w.recoil=.32;emit(w,'klak')}
    w.drag=null
    return
  }
  if(type!=='down') return
  const start=(kind,i=-1)=>w.drag={kind,i,x:p.x,y:p.y,age:0,dx:0,dy:0,v:0,depth:0,
    base:i<0?0:w.districts[i].gate}
  if(w.act===5) {
    w.selected=ropeAt(w,p)
    if(w.selected>=0 && touch) {w.cutting=true;start('rope')}
    return
  }
  if(w.bridge.active) beat(w)
  if(near(p,lamp,35)) return input(w,'lens')
  const k=clocks.findIndex(c=>near(p,c,32))
  if(k>=0 && !w.dissolved.clocks) {w.clock=k;emit(w,'klik');return}
  if(w.act===2 && !w.key.broken && near(p,key,62)) {
    const g=start('key')
    g.phase=Math.atan2(p.y-key.y,p.x-key.x)
    g.rotation=0
    g.radial=distance(p,key)>17
    return
  }
  if(w.act===3 && near(p,mirror,56)) {
    w.shadow.awake=w.shadow.working=true
    emit(w,'echo')
    return
  }
  if(w.act===3 && near(p,lever,31) && w.house<1) return start('house')
  if(w.act===4) {
    if(w.released && near(p,basin,46)) return start('gift')
    if(w.openGift && w.drop && near(p,bottle,42)) return start('acid')
    if(w.stage==='dig' && (near(p,w.dredge,53)||near(p,bank,65))) return start('dig')
  }
  if(near(p,wheel,108)) {
    w.shadow.working=false
    start('wheel')
    w.wheel.target=clamp((p.x-wheel.x)/79,-1,1)
    emit(w,'klik')
  } else if(w.hover>=0 && w.act>1) start('gate',w.hover)
}

function hand(w,g) {
  g.age+=dt
  const p=w.pointer, dx=p.x-g.x, dy=p.y-g.y
  const d=w.districts[g.i]
  if(g.kind==='wheel') w.wheel.target=clamp((p.x-wheel.x)/79,-1,1)
  if(g.kind==='key') {
    const k=w.key
    const phase=Math.atan2(p.y-key.y,p.x-key.x)
    const delta=phase-g.phase
    g.rotation+=Math.atan2(Math.sin(delta),Math.cos(delta))
    g.phase=phase
    const turn=clamp(Math.max(g.radial?Math.abs(g.rotation)/TAU:0,dx/96,-dy/96))
    k.resist=turn>.33?clamp(k.resist+dt*(.82-.24*w.wear)):0
    const stop=.34+.66*k.resist
    k.turn=approach(k.turn,Math.min(turn,stop),dt*1.35)
    w.wheel.target=approach(w.wheel.target,-Math.sign(w.groove||1)*k.turn,dt*.57)
    if(k.turn>=.25 && !k.mercy) {
      k.mercy=true
      w.passages++
      w.districts[w.poor].reserve=.6
      record(w,'doorlaat')
    }
    if(k.turn>.98) {
      k.broken=true
      w.coins=Math.floor(w.coins*.32)
      w.bridge.active=true
      w.bridge.energy=.95
      w.drag=null
      seam(w,key)
      record(w,'breuk')
    }
  }
  if(g.kind==='house' && w.shadow.strikes>=2 && w.house<1 && !g.failed) {
    if(dy>g.age*83+12 || dy-g.dy>29) {
      g.failed=true
      w.house=0
      w.recoil=.38
      emit(w,'klak')
    } else {
      w.house=approach(w.house,clamp(dy/74),dt*.68)
      if(w.house>=1) {
        seam(w,lever)
        emit(w,'huis')
        w.districts[1].reserve=.69
        w.shadow.working=false
      }
    }
    g.dy=dy
  }
  if(g.kind==='gate') {
    if(w.act===3 && (w.corners>=7 || d.wound) && w.house<1) return
    if(w.act===4 && !w.clockSeen) return
    const goal=clamp(g.base-dy/76)
    const slow=Math.abs(dy-g.dy)<22 && Math.abs(dy)<g.age*104+15
    if(!slow) g.failed=true
    g.dy=dy
    if(d.wound && g.failed) return
    const lord=w.act===4 && g.i===w.lord && !w.released
    if(lord && g.failed) {d.gate=1;return}
    d.gate=approach(d.gate,goal,dt*(slow?.81:6))
    if(w.act===3 && d.gate<.06 && d.cramp>.25 && !d.wound && g.failed) wound(w,g.i)
    if(d.wound && d.gate>.94 && !g.failed && w.house>=1) {
      w.corners-=d.wound
      d.wound=0
      d.scar=true
      d.gate=1
      d.reserve=.65
      seam(w,d)
      emit(w,'heal')
    }
    if(lord && d.gate<.04 && !g.failed) {
      w.released=true
      w.overflow=5
      d.reserve=.62
      for(const other of w.districts) other.reserve+=.12
      emit(w,'heal')
    }
  }
  if(g.kind==='acid') {
    const id=meterAt(p)
    if(id!==g.id) {g.id=id;g.dwell=0}
    if(id && (g.dwell+=dt)>.65 && !w.dissolved[id]) {
      dissolve(w,id)
      w.drag=null
    }
  }
  if(g.kind==='dig') {
    const len=Math.max(1,Math.hypot(dx,dy))
    g.v+=(31*(Math.min(len,82)-g.depth)-11*g.v)*dt
    g.depth+=g.v*dt
    g.dx=g.depth*dx/len;g.dy=g.depth*dy/len
  }
}

function hydro(w) {
  const a=w.wheel,s=w.ship
  const auto=w.free || w.act===5 || w.shadow.working
  const side=(s.inside?-1:1)*s.from
  if(auto) {
    const breath=w.districts.reduce((sum,d)=>sum+d.breath,0)/5
    a.target=approach(a.target,-side*(w.free?.62+.34*breath:.9+.06*w.model.bias),dt*.54)
  } else if(!w.drag && w.act===2 && !w.key.broken) {
    a.target=approach(a.target,w.groove,dt*w.wear*.09)
  }
  const accel=58*(a.target-a.angle)-13*a.velocity
  a.velocity+=accel*dt
  a.angle=clamp(a.angle+a.velocity*dt,-1,1)
  const power=Math.abs(a.velocity*accel)
  a.shock=Math.max(0,a.shock-dt)
  if(power>38 && !a.shock) {
    a.shock=.68
    w.pressure=1
    a.D=0
    record(w,'ruk',power)
  }
  a.D+=dt*((Math.abs(a.velocity)<.35?1:0)-a.D)/2.5
  w.pressure=Math.max(0,w.pressure-dt*1.3)
  w.flood=Math.max(0,w.flood-dt*.24)
  const u=Math.sign(a.angle),open=clamp((Math.abs(a.angle)-.08)/.92)
  if(Math.abs(a.angle)>.48) {
    if(a.side && u!==a.side && a.shock && a.cross<.58) {
      w.flood=1
      w.top=w.bottom=1
      w.level=.5
      record(w,'vloed')
    }
    a.side=u;a.cross=0
  } else a.cross+=dt
  if(w.act<=2 && w.drag?.kind==='wheel') {
    w.wear=clamp(w.wear+dt*.012)
    w.groove+=(a.angle-w.groove)*dt*.12
    w.model.bias+=(a.angle-w.model.bias)/++w.model.samples
  }
  w.supply=approach(w.supply,w.act===4 && !w.dissolved.toll?.66:1,dt*.025)
  const diff=u<0?Math.max(0,w.supply-w.level):w.level
  w.flow=-u*Math.min(diff/dt,.168*open*Math.sqrt(diff)*(.3+.7*a.D)*(1+.05*Math.min(w.streak,6)))
  w.level=clamp(w.level+w.flow*dt)
  w.top=approach(w.top,u<0&&open>.1&&w.level>=w.supply-.008?1:0,dt/2)
  w.bottom=approach(w.bottom,u>0&&open>.1&&w.level<.008?1:0,dt/2)
  w.still=open===0?w.still+dt:0
  w.silt=approach(w.silt,w.still>16?1:0,dt*(open?.25:.045))
  if(((side===1?w.top:w.bottom)>.8 && !w.flood) || s.travel>0) {
    s.travel+=dt*.32
    if(s.travel>=1) {
      s.travel=0
      s.inside=!s.inside
      if(!s.inside) {
        w.passages++
        s.from*=-1
        s.entry=0
        s.variant=(s.variant+.381966)%1
        if(!w.dissolved.toll && w.act<5) w.coins+=1+w.districts.filter(d=>d.lens==='gold').length
        emit(w,'schip')
      } else emit(w,'klik')
    }
  }
}

function crowd(w) {
  const b=w.bridge
  if(!b.active) {
    b.energy*=.98;b.offset*=.95
    return
  }
  const old=Math.floor(b.beat)
  b.beat+=dt*1.6
  b.phase=b.beat%1*TAU
  let sx=0,sy=0
  for(const phase of b.people) {sx+=Math.cos(phase);sy+=Math.sin(phase)}
  b.sync=Math.hypot(sx,sy)/b.people.length
  const mean=Math.atan2(sy,sx)
  for(let i=0;i<b.people.length;i++) {
    const p=b.people[i]
    b.people[i]=(p+dt*(TAU*1.6+.15*Math.sin(i)+2*b.sync*Math.sin(mean-p)+1.2*Math.sin(b.phase-p)))%TAU
  }
  if(Math.floor(b.beat)!==old) {
    b.energy=clamp(b.energy+.065*b.sync/(1+b.hits),0,1.6)
    b.v+=b.energy*3.4
    if(b.energy>1.12 && !b.rivet) {b.rivet=true;emit(w,'breuk')}
    emit(w,'stap')
  }
  b.v+=dt*(-101*b.offset-2.6*b.v+16*b.energy*Math.cos(b.phase))
  b.offset+=dt*b.v
}

function shadow(w) {
  const s=w.shadow
  if(!s.awake || w.act!==3) return
  s.wait+=dt
  if(!s.working || w.house>=1) return
  const order=w.model.bias<0?[3,2,4,0,1,3,2]:[3,2,0,4,1,3,2]
  if(s.strikes<7) {
    const i=order[s.strikes]
    w.districts[i].reserve=Math.max(.08,w.districts[i].reserve-dt*.42)
    if(s.wait>3.2+.65*w.model.bias) {
      wound(w,i)
      s.strikes++
      s.wait=0
      emit(w,'echo')
    }
  }
  if(s.strikes>=2) {
    w.districts[1].reserve=.12
    s.hand=(.5-.5*Math.cos(w.age*2.7))
    s.promise=Math.max(0,Math.sin(w.age*2.7))
  }
}
function breathe(w) {
  for(let i=0;i<5;i++) {
    const d=w.districts[i],lord=w.act===4 && i===w.lord && !w.released
    if(w.act===1 && w.night && !d.lens) {
      d.dwell=w.hover===i?d.dwell+dt:0
      if(d.dwell>=1.2) {
        d.lens=w.lens
        if(d.lens==='gold')d.gate=.42
        emit(w,'ets',i)
      }
    }
    if(d.free) d.gate=.51+.48*Math.sin(d.phase*.6)
    const supply=(i===4?clamp(-w.flow*9):w.level>=d.threshold?1:0)*d.gate
    const drink=supply*(d.lens==='gold'?.39:1)
    d.share+=drink*dt
    const held=d.tied && !d.free && Math.abs(w.flow)<.002
    d.reserve=lord?1:clamp(d.reserve+dt*(drink*.048-.012+d.gift*.27))
    d.gift=Math.max(0,d.gift-dt*.16)
    const t=clamp((.35-d.reserve)/.25)
    d.cramp=t*t*(3-2*t)
    d.corners=d.cramp>.05?3+Math.round(d.cramp*4):0
    if(!lord && !held) d.phase=(d.phase+dt*d.pace*(1+2*d.cramp))%TAU
    d.breath=lord||held?0:w.bridge.active?Math.cos(w.bridge.phase+(i===w.poor?Math.PI:0)):Math.sin(d.phase)
  }
}

function cut(w) {
  w.selected=ropeAt(w,w.pointer)
  for(let i=0;i<w.ropes.length;i++) {
    const r=w.ropes[i]
    if(r.cut) continue
    const prev=Math.floor(r.progress*9)
    r.progress=clamp(r.progress+(w.cutting && w.selected===i?dt/3:-dt*.53))
    if(Math.floor(r.progress*9)>prev) emit(w,'vezel')
    if(r.progress<1-1e-8) continue
    r.progress=1;r.cut=true
    if(i<5) w.districts[i].free=true
    if(i===5) w.shadow.sailed=true
    record(w,'tros_door',i)
    if(i===7) {
      w.free=true
      w.drag=null
      w.cutting=w.quiet=false
      w.selected=-1
      w.dissolved.frame=true
      seam(w,meters.frame)
    }
  }
}
export function step(w) {
  w.elapsed+=dt;w.tick++;w.age+=dt
  w.pointer.speed*=.85
  w.recoil=Math.max(0,w.recoil-dt)
  w.overflow=Math.max(0,w.overflow-dt)
  w.acid=Math.max(0,w.acid-dt)
  w.dredge.drop=Math.max(0,w.dredge.drop-dt)
  if(w.refill>0 && (w.refill-=dt)<=0) w.drop=1
  if(w.returning>0 && (w.returning-=dt)<=0) w.reserve=.19
  if(w.drag) hand(w,w.drag)
  if(w.free) w.freedom+=dt
  else if(w.act===5) cut(w)
  shadow(w)
  hydro(w)
  crowd(w)
  breathe(w)
  direct(w)
}
