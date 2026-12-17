export const TAU = Math.PI * 2
export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
export const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y)
export const point = (x,y) => ({x,y})
export const wheel = point(1044,520), basin = point(1041,319), mirror = point(885,408)
export const lever = point(985,354), lamp = point(1080,99), bottle = point(1194,385)
export const key = point(734,492), bank = point(864,93)
export const clocks = [154,222,290].map(y => point(1194,y))
export const meters = {
  toll: point(634,53), gauge: point(706,326), bell: point(754,211),
  clocks: clocks[1], frame: point(30,340), wall: point(554,353)
}
export const names = ['Waag','Gasthuis','Blekerij','Werf','Benedenbuurt']
export const places = [[323,207],[391,359],[255,513],[864,237],[807,580]]
export const thresholds = [.8,.6,.45,.3,0]
export const dt = 1/60
export function random(seed) {
  return () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296)
}
export function createWorld(actIndex=1, seed=4703) {
  const act = clamp(Math.trunc(actIndex)||1,1,5), rand = random(seed)
  const districts = names.map((name,i) => {
    const [x,y] = places[i]
    return {name,x,y,threshold:thresholds[i], gate:1, reserve:.52+rand()*.32,
      share:act>1? 1+rand()*5:0, phase:rand()*TAU, pace:[2,3,4,3,2][i]*.51,
      breath:0,cramp:0, corners:0, lens:act===1?null:rand()<.5?'water':'gold',
      dwell:0, scar:false, tied:false, free:false, wound:0, gift:0}
  })
  const order = districts.map((_,i)=>i).sort((a,b)=>districts[b].share-districts[a].share)
  const ropes = [...districts,mirror,point(626,146),point(1149,645)].map((p,i)=>({
    x:p.x, y:p.y, start:i===7?0:.14, cut:false, progress:0
  }))
  const w = {
    version:3,act,seed,elapsed:0,tick:0,age:0,stage:'',idle:0,
    districts,ropes, log:[], events:[], seams:[], dissolved:{},
    pointer:{x:1044,y:520,speed:0},drag:null,quiet:false,silence:0,help:0,hinted:false,
    lens:'gold',hover:-1,night:act>1,nightAge:act>1?10:0,clock:0,clockSeen:false,
    level:.42,supply:1,flow:0,top:0,bottom:0,still:0,silt:0,flood:0,pressure:0,
    wheel:{angle:0,target:0,velocity:0,D:0,shock:0,side:0,cross:0},
    groove:act>1 ? rand()*.86-.43 : 0, wear:act>1?.62:0,
    ship:{from:1,inside:false,travel:0,entry:0,variant:rand()},
    passages:[0,0,3,7,10,14][act],coins:act>1?7:0,streak:0,
    lord:order[0],poor:order[4],released:act===5,overflow:0,
    key:{turn:act>=3?1:0,broken:act>=3,mercy:false,resist:0},
    bridge:{active:false,phase:0,people:Array.from({length:24},()=>rand()*TAU),
      sync:0,offset:0,v:0,energy:0,hits:0,beat:0,last:-1,rivet:false},
    model:{samples:act>1?180:0,bias:act>1?rand()*.8-.4:0,gifts:[0,0,0,0,0]},
    shadow:{awake:act>3,working:act>3,wait:0,strikes:0,hand:0,promise:0,sailed:false},
    house:act>3?1:0, recoil:0, corners:0,reserve:act===5?.12:1,openGift:act===5,
    drop:1,refill:0,returning:0, acid:0, dredge:{x:bank.x,y:bank.y,angle:-.55,
      progress:act===5?.05:0,drop:0},dug:act===5,
    cutting:false,selected:-1,free:false,freedom:0, restart:false,strokes:0
  }
  if(act>=3) seam(w,key)
  if(act>=4) {
    seam(w,lever)
    districts[3].scar=true
    districts[w.poor].reserve=.13
    districts[w.lord].reserve=1
  }
  if(act===5) {
    w.dissolved.toll=true
    seam(w,meters.toll)
    districts[w.poor].tied=true
  }
  return w
}
export function seam(w,p) {
  if(!w.seams.some(s=>distance(p,s)<2)) w.seams.push(point(p.x,p.y))
}
export function emit(w,type,value=0) {
  w.events.push({type,value})
}
export function record(w,type,value=0) {
  w.log.push({type,value,tick:w.tick})
  if(w.log.length>128) w.log.shift()
  emit(w,type,value)
}
export function newWatch(old) {
  const w=createWorld(1,(Math.imul(old.seed,1664525)+1013904223)>>>0)
  for(const k of ['seams','groove','wear','dissolved','elapsed','dredge']) w[k]=structuredClone(old[k])
  w.ship.entry=w.dredge.angle
  w.ship.from=Math.sin(w.ship.entry)>0?-1:1
  return w
}
const slot='het-verlaat.wacht.3'
export function save(w) {
  try {
    localStorage.setItem(slot, JSON.stringify({...w,saved:Date.now(),events:[],drag:null,
      quiet:false,cutting:false,silence:0,help:0,restart:false}))
  } catch { /* Privémodus laat de wacht nog steeds doorspelen. */ }
}
export function load() {
  try {
    const w=JSON.parse(localStorage.getItem(slot))
    if(w?.version===3 && w.districts.length===5 && w.ropes.length===8) {
      const gap=Math.max(0,(Date.now()-w.saved)/1000)
      w.elapsed+=gap
      for(const d of w.districts) d.phase=(d.phase+gap*d.pace)%TAU
      if(w.free) w.freedom+=gap
      return w
    }
  } catch { /* Beschadigde of afgeschermde opslag. */ }
  return createWorld(1,Date.now()>>>0)
}
