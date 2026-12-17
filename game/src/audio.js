const ruleNames=['toll','gauge','bell','frame','clocks']
const pitch=[73.42,110,185,146.83,220]
export function soundscape() {
  let ac,out,noise,room,master,water,breath,bridge,choir,rules,clocks,free,echo
  let next=0, voice=0, note=0, lastWorld,duck=0,tones=0
  const buses={}
  const smooth=(param,v,t=.07)=>param.setTargetAtTime(v,ac.currentTime,t)
  function gain(dest,v=0) {
    const g=ac.createGain()
    g.gain.value=v
    g.connect(dest)
    return g
  }
  function filter(dest,type,hz,q=1) {
    const f=ac.createBiquadFilter()
    f.type=type;f.frequency.value=hz;f.Q.value=q
    f.connect(dest)
    return f
  }
  function oscillator(dest,hz,type='sine') {
    const g=gain(dest),osc=ac.createOscillator()
    osc.type=type;osc.frequency.value=hz;osc.connect(g);osc.start()
    return {f:osc.frequency,v:g.gain,detune:osc.detune}
  }
  function hiss(dest,hz,q) {
    const g=gain(dest),f=filter(g,'bandpass',hz,q)
    noise.connect(f)
    return {f:f.frequency,v:g.gain}
  }
  function init() {
    ac=new (window.AudioContext||window.webkitAudioContext)()
    out=gain(ac.destination)
    const limiter=ac.createDynamicsCompressor()
    limiter.connect(out)
    master=gain(limiter,1)
    room=ac.createConvolver()
    const length=Math.floor(ac.sampleRate*2.8)
    const ir=ac.createBuffer(2,length,ac.sampleRate)
    for(let i=0;i<2;i++){
      const data=ir.getChannelData(i)
      for(let j=0;j<length;j++) data[j]=(Math.random()*2-1)*(1-j/length)**3
    }
    room.buffer=ir
    room.connect(gain(master,.24))
    for(const id of ['water','koper','adem','brug','regels','vrij']){
      const bus=buses[id]=gain(master,1)
      bus.connect(room)
    }
    const buf=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate)
    const data=buf.getChannelData(0)
    let a=0,b=0,c=0
    for(let i=0;i<data.length;i++) {
      const n=Math.random()*2-1
      a=.99765*a+.099046*n;b=.963*b+.2965164*n;c=.57*c+1.05269*n
      data[i]=(a+b+c+.1848*n)*.19
    }
    noise=ac.createBufferSource()
    noise.buffer=buf;noise.loop=true;noise.start()
    water=[hiss(buses.water,380,12),hiss(buses.water,910,1),hiss(buses.water,155,1.3)]
    breath=Array.from({length:5},(_,i)=>{
      const lp=filter(buses.adem,'lowpass',4800)
      return {lp:lp.frequency,a:hiss(lp,330+55*i,6),b:hiss(lp,822+i*95,9)}
    })
    bridge=[55,55.55].map(f=>oscillator(buses.brug,f))
    choir=[110,165,220].map((f,i)=>oscillator(filter(buses.brug,'bandpass',450+320*i,5),f,'sawtooth'))
    rules=pitch.map(f=>oscillator(buses.regels,f))
    clocks=[hiss(buses.water,98,3),oscillator(buses.regels,82.4),oscillator(buses.regels,329.6)]
    free=Array.from({length:8},(_,i)=>oscillator(buses.vrij,220+i*13))
    echo=hiss(buses.koper,1330,12)
  }
  function envelope(p,at,v,d,attack=.006) {
    p.cancelScheduledValues(at)
    p.setValueAtTime(0,at)
    p.linearRampToValueAtTime(v,at+attack)
    p.exponentialRampToValueAtTime(.00001,at+attack+d)
  }
  function tone(f,d,v,at) {
    if(tones>=4)return
    tones++
    const o=ac.createOscillator(),g=gain(out)
    o.frequency.value=f;o.connect(g)
    envelope(g.gain,at,v,d)
    o.onended=()=>{tones--;g.disconnect()}
    o.start(at);o.stop(at+d+.05)
  }
  function copper(hard,at) {
    const g=gain(buses.koper)
    noise.connect(g)
    envelope(g.gain,at,.86,.008,.001)
    const bank=(hard?[1,1.47,2.09,2.56,3.7]:[1,1.5,2,3,4]).map(m=>{
      const f=filter(buses.koper,'bandpass',587.33*m,30)
      g.connect(f)
      return f
    })
    g.disconnect(buses.koper)
    setTimeout(()=>{noise.disconnect(g);g.disconnect();for(const f of bank)f.disconnect()},900)
  }
  function play(w,e) {
    const t=ac.currentTime+.006
    switch(e.type) {
      case 'weerstem':
        tone(116.54,.48,.12,t)
        if(e.value>=3)tone(174.61,.44,.07,t+.04)
        break
      case 'huis':
        duck=t+.4
        smooth(master.gain,.126,.024)
        tone(90,.32,.24,t+.4);tone(730,.055,.05,t+.4)
        break
      case 'klak': case 'vezel':tone(140,.07,.17,t);break
      case 'echo':
        envelope(echo.v,t+.12,.42,1.35)
        break
      case 'opgelost': case 'vloed': {
        for(let i=0;i<5;i++){
          const g=gain(buses.water)
          const f=filter(g,'bandpass',4130+i*1120,5)
          noise.connect(f)
          envelope(g.gain,t+i*.085,.15,1.74,.06)
          setTimeout(()=>{noise.disconnect(f);f.disconnect();g.disconnect()},2600)
        }
        break
      }
      case 'stap':tone(55,.34,.15,t);break
      case 'schip': if(!w.key.broken&&!w.dissolved.bell)copper(false,t);break
      case 'druppel':case 'heal':case 'tros_door':tone(660,.81,.065,t);break
      default:copper(w.corners>3||['breuk','hoek','ruk'].includes(e.type),t)
    }
  }
  function update(w) {
    if(!ac || ac.state!=='running')return
    const t=ac.currentTime
    if(duck && t>=duck){smooth(master.gain,1);duck=0}
    if(w!==lastWorld){next=t;lastWorld=w}
    for(const e of w.events)play(w,e)
    const b=w.bridge
    const quiet=w.quiet
    const lord=w.act===4&&!w.released?w.lord:-2
    const flow=Math.abs(w.flow)
    smooth(buses.water.gain,w.hover===lord?.12:quiet?.29:1)
    smooth(water[0].f,180+500*w.level)
    smooth(water[0].v,.13+flow*1.6)
    smooth(water[1].v,.026+flow*.67+w.flood*.31)
    smooth(water[2].v,.046+flow+(w.key.broken?.07:0))
    for(let i=0;i<5;i++) {
      const d=w.districts[i],p=breath[i]
      const v=i===lord||!d.lens?0:(.52+.48*d.breath)*(quiet&&w.hover===i?.59:.054)
      smooth(p.lp,d.gate<.1?400:4800)
      smooth(p.a.v,v);smooth(p.b.v,v*.75)
      smooth(p.b.f,850+i*120+(1950-i*120)*d.cramp)
      const muted=w.dissolved[ruleNames[i]]||i===2&&w.key.broken
      smooth(rules[i].v,w.free?.012:muted||quiet?0:.013,.42)
      smooth(rules[i].f,pitch[i]*(w.free?2:1),1.2)
    }
    for(const o of bridge)smooth(o.v,b.active?.069*b.energy:0)
    for(const o of choir)smooth(o.v,b.active?.046*b.sync:0)
    smooth(clocks[0].v,w.clock===0?.12*Math.max(0,Math.sin(t*7.33))**9:0)
    smooth(clocks[1].v,w.clock===1?.036:0,.65)
    smooth(clocks[1].f,73.42*2**(w.act/12),.6)
    smooth(clocks[2].v,w.clock===2?.028:0,.85)
    smooth(clocks[2].f,220+109*(1-Math.exp(-w.elapsed/260)),2)
    smooth(buses.regels.gain,w.free?Math.max(.14,1-w.freedom/60):quiet?.18:1)
    if(t+.1>=next) {
      next=Math.max(next,t+.01)
      const i=voice++%8,o=free[i]
      if(w.ropes[i].cut) {
        note=(note+(Math.random()<.54?1:4))%5
        o.f.setTargetAtTime([220,247,293.66,330,440][(note+i)%5]*(1+.016*w.ship.variant),next,.035)
        o.detune.setTargetAtTime(7*Math.sin(t*.43+i),next,.25)
        envelope(o.v,next,.034,2.1,.19)
      }
      next+=.36+.14*w.ship.variant
    }
  }
  return {
    start(){
      try {
        if(!ac)init()
        if(ac.state==='suspended')ac.resume().catch(()=>{})
        return true
      }catch{ac=null;return false}
    },
    volume(on){if(ac)smooth(out.gain,on?.73:0,.045)},
    update
  }
}
