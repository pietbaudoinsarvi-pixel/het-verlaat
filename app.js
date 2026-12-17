
(() => {
"use strict";
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const main = $("main");
const manual = $("#manual");
const escapeText = text => String(text ?? "").replace(/[\u2013\u2014]/g, ", ")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const e = escapeText;
const paragraphs = text => String(text || "").split(/\n+/).filter(Boolean).map(s => `<p>${e(s)}</p>`).join("");
const pad = n => String(n).padStart(2,"0");
const routes = ["kaart","dijken","peil","bronnen"];
const titles = ["De Verlaatkaart","De Dijken","Het Peil","De Bronnen"];
const link = (hash,label,cls="") => `<a class="${cls}" href="#${e(hash)}">${e(label)}</a>`;
const btn = (act,label,selected=false) => `<button data-action="${act}" aria-pressed="${selected}">${e(label)}</button>`;
const section = (title,body) => body ? `<h3>${e(title)}</h3>${paragraphs(body)}` : "";
const crack = obj => !obj.barst ? "" : `<details class="crack"><summary><svg viewBox="0 0 64 18" aria-hidden="true"><path d="M0 10l15-3 6 3 12-9-5 12 16-6-2 4 22-4M28 13l-6 4m15-7 6-7"/></svg><span>Toon de barst</span><span>Verberg de barst</span></summary>${paragraphs(obj.barst)}</details>`;
const shareButton = `<button class="share" data-action="share" title="Kopieer deelbare link" aria-label="Kopieer deelbare link"><svg viewBox="0 0 24 24"><path d="M9 15l6-6m-4-2 3-3a4.25 4.25 0 0 1 6 6l-3 3m-4 4-3 3a4.25 4.25 0 0 1-6-6l3-3"/></svg></button>`;
let D, lookup, route, proof, scale = "mens", fast = false, previousBranch, quiet = matchMedia("(prefers-reduced-motion: reduce)").matches;
let zoom = 1, dx = 0, dy = 0, drag, transit, toast, selectedFilter = "alle", readOnEnter = false;
let search = "", filter = "", returnStep, lastMap = "kaart";
const colors = id => D.colorFamilies[id];
const tint = id => colors(lookup[id].branchId)[lookup[id].colorVariant];
const branchKey = item => item && (item.branchId || (item.sourceIds && item.id));
const ref = (id, label, cls="ref") => {
  const item = lookup[id];
  if (!item) return e(label || id);
  const target = item.testCase ? "dijken" : item.waterHeight != null ? "peil" : "kaart";
  return link(`${target}/${id}`, label || (item.numeral ? `${item.numeral} · ${item.name}` : item.name),cls);
};
const refs = ids => `<div class="refs">${ids.map(id=>ref(id)).join("")}</div>`;
function random(seed) {
  return () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
}
const range = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join("");
const path = (d, attrs="") => `<path d="${d}" ${attrs}/>`;
const group = (x,y,content,transform="") => `<g transform="translate(${x} ${y}) ${transform}">${content}</g>`;
const use = (id,x,y,s=1) => `<use href="#${id}" transform="translate(${x} ${y}) scale(${s})"/>`;
const label = (x,y,text,cls="",a="middle",r=0) => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${a}" transform="rotate(${r} ${x} ${y})">${e(text)}</text>`;

// Kleine kopergravures, gedeeld door de kaart, het voorblad en de doorsnede.
function engravings() {
  const rng = random(442);
  const marks = (n,x,y,w,h) => range(n,()=>`M${x+~~(rng()*w)} ${y+~~(rng()*h)}l${1+~~(rng()*3)} -1`);
  return `<defs>
    <pattern id="arcering" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 3L3 0" stroke="currentColor" stroke-width=".65"/></pattern>
    <g id="boom" stroke="currentColor" stroke-width=".65" fill="#e1dec6" stroke-linejoin="round">
      <path d="M-1 0l1-8 1 8m-3-5q-5 1-4-4-4-3 0-5-2-4 2-4 4-6 6-1 5-2 4 4 5 2 1 6 2 4-5 4Z"/>
      ${path("M0-2l-3-9 4 6 3-7M-5-6l6-6m-6 4 4-4m-5 2 4-4"+marks(22,-6,-17,11,11),'fill="none"')}
    </g>
    <g id="huis" stroke="currentColor" stroke-width=".7" fill="#f3ecd9">
      <path d="M0 0v-8l5-6 12 1 4 6v7Z"/><path d="M5-14l5 7h11l-4-6Z" fill="currentColor"/>
      <path d="M10 0v-7L5-14M2-4v-2m4 6v-5m7 4v-4m4 4v-4" stroke-width="1.4"/>
    </g>
    <g id="kerk" stroke="currentColor" stroke-width=".8" fill="#f4efdf">
      ${use("huis",1,0,1.3)}<path d="M0 0v-24l4-16 4 16V0ZM4-39v-6m-2 2h4M0-24h8"/>
      <path d="M4-39l4 15H4ZM4 0v-21h4V0Z" fill="url(#arcering)"/>
      <path d="M2-21v5m3-5v5M3 0v-7" stroke-width="1.7"/>
    </g>
    <g id="molen" stroke="currentColor" stroke-width=".78" fill="#f7eed8" stroke-linejoin="round">
      <path d="M-10 0l5-32 5-5 6 5 5 32Z"/><path fill="url(#arcering)" d="M-3-31L0 0h11L6-32Z"/>
      <path d="M-7-31l6-7 6 2 3 5ZM-16-11h32v-4h-32ZM-3 0v-7h4v7" fill="currentColor"/>
      <path d="M-14-10l7 6m20-6L9-6M-3-25v5M-17-15h34"/>
      ${range(4,i=>`<g transform="translate(0 -29) rotate(${i*90+34})"><path d="M0 0v-30h-5v22h5" fill="#ece3ce"/><path d="M0 0v-31" stroke-width="1.65"/>${path(range(10,j=>`M-5 ${-9-2*j}h5`))}</g>`)}
      <circle cy="-29" r="2" fill="currentColor"/>
    </g>
    <g id="schuit" stroke="currentColor" stroke-width=".8" fill="#f6f0df">
      <path d="M-19-4Q0 0 18-5l-6 5h-26Z" fill="currentColor"/>
      <path d="M-1-2v-36l8 1-8 2m-2 4-13 25 13-2ZM1-33Q16-18 15-7L1-5Z"/>
      <path d="M2-30Q12-16 12-8L2-6Z" fill="url(#arcering)"/>
    </g>
  </defs>`;
}
function landscape() {
  const rng = random(11);
  const streaks = (x,y,w,h,n,len) => path(range(n,()=>`M${x+~~(rng()*w)} ${y+~~(rng()*h)}h${1+~~(rng()*len)}`),'stroke-width=".48"');
  const shore = (w,y) => range(w,i=>{
    const x=i*3;
    return path(`M${x} ${y}l${~~(rng()*7)-3} ${-1-~~(rng()*9)}m0 1l2 -3M${x} ${y}l4 -6`);
  });
  return `<svg class="etching" viewBox="0 0 420 146" aria-hidden="true" fill="none" stroke="currentColor" stroke-width=".75">
    <g opacity=".65">${streaks(60,18,262,40,58,27)}
    ${path("M42 54h136m-97-5q3-6 14-4 12-13 28-5 14-1 19 6h27M210 32h111m-83-5q9-9 18-6 9-12 24-1l21 6h13")}
    ${range(44,i=>use("boom",27+i*8,85,.3+rng()*.49))}
    ${use("kerk",260,83,.93)}${use("molen",62,82,.48)}${use("huis",232,83,.78)}
    ${streaks(15,83,361,18,94,34)}</g>
    ${use("huis",48,92,1.14)}${use("huis",104,93,1.35)}${use("molen",93,92,1.49)}
    ${use("boom",34,93,1.33)}${use("boom",135,92,1.1)}
    ${use("schuit",217,99,1.15)}${use("schuit",298,91,.58)}
    ${path("M2 96l62-5 64 1 39 5-38 4-51-1-68 5M252 99l29-5 95-1 42 5","fill='#ede6d3'")}
    ${streaks(20,93,111,8,66,21)}${streaks(271,95,115,6,40,23)}
    ${range(7,i=>use("boom",315+i*10,95,.95+rng()*.91))}
    ${path("M14 135l84-32 61-3v14l-87 20M407 135l-83-32-66-3v14l88 20","fill='#f0e9d8'")}
    ${path("M14 135l84-32 61-3v14l-87 20M407 135l-83-32-66-3v14l88 20","fill='url(#arcering)'")}
    ${path("M44 130l66-23 49-3m-88 22 51-16 37-3m221 23-63-22-59-4m107 23-61-16-46-4")}
    ${range(2,i=>`<g transform="${i?'translate(418 0) scale(-1 1)':''}">
      <path d="M102 129v-24l52-9v19Z" fill="#e0d7c1" stroke-width="1.5"/>
      ${path(range(12,j=>`M${104+j*4} ${105-j*.66}v${23-j*.45}`))}
      <path d="M102 126l51-28m-51 9 51 6M99 130V96h6v33Zm52-13V88h6v28Z" stroke-width="1.5" fill="url(#arcering)"/>
      ${group(12,120,shore(19,0))}</g>`)}
    ${streaks(114,118,176,15,104,23)}${streaks(167,101,70,17,48,18)}
    ${path("M171 29q4-1 8 4 4-6 10-6m-4-9q4 0 6 3 3-5 8-4m-42 24q4-1 6 3 2-4 6-4","stroke-width='1.25'")}
  </svg>`;
}

// Coördinaten in het vaste stelsel van het kaartblad. Elke rivier heeft twee
// bovenlopen, een gezamenlijke bedding en drie aanlegplaatsen.
const beds = {
  gebeente: {
    arms:[[[222,68],[226,110],[260,147],[249,181],[268,210]],[[61,247],[106,220],[156,219],[205,193],[268,210]]],
    trunk:[[268,210],[288,249],[358,271],[386,322],[446,333],[478,369]],
    yards:[[179,128,0,2,1],[130,268,1,2,1],[296,301,2,1,-1]],
    title:[357,221,31], dam:[153,170,52]
  },
  oog: {
    arms:[[[562,58],[597,80],[653,84],[687,146],[730,178]],[[919,131],[862,127],[821,156],[769,149],[730,178]]],
    trunk:[[730,178],[670,188],[637,242],[582,274],[564,323],[521,365]],
    yards:[[610,133,0,2,-1],[822,198,1,2,1],[598,227,2,2,-1]],
    title:[698,269,-36], dam:[758,95,-64]
  },
  hand: {
    arms:[[[941,337],[885,326],[850,371],[812,384],[782,433]],[[909,550],[855,538],[780,498],[782,433]]],
    trunk:[[782,433],[724,420],[684,440],[610,398],[566,410],[527,388]],
    yards:[[787,342,0,3,-1],[820,470,1,2,1],[612,464,2,2,1]],
    title:[698,385,7], dam:[872,414,5]
  },
  adem: {
    arms:[[[708,693],[686,663],[629,654],[599,610],[555,596]],[[423,697],[457,668],[516,665],[555,596]]],
    trunk:[[555,596],[568,555],[534,501],[545,453],[505,405]],
    yards:[[652,606,0,2,1],[472,620,1,2,-1],[489,541,2,2,-1]],
    title:[623,539,54], dam:[570,675,0]
  },
  aangezicht: {
    arms:[[[215,670],[226,628],[265,587],[247,529]],[[61,503],[119,528],[171,511],[203,539],[247,529]]],
    trunk:[[247,529],[302,481],[362,474],[406,417],[477,394]],
    yards:[[175,593,0,2,-1],[144,469,1,2,1],[309,420,2,2,-1]],
    title:[350,521,-33], dam:[116,624,-40]
  }
};
const divides = {
  "sch-zweren-oplossen":[806,270,77],
  "sch-nu-of-eeuwigheid":[469,251,-23],
  "sch-schuld-of-ruimte":[704,544,-43],
  "sch-bouwen-in-zuur":[367,375,52],
  "sch-peilgeschil":[498,318,90]
};
function curve(points) {
  const part=(a,b,c,sign)=>b.map((v,j)=>+(v+sign*(c[j]-a[j])*.19).toFixed(1));
  return `M${points[0]}`+points.slice(1).map((p,i)=>{
    const b=points[i];
    return `C${part(points[i-1]||b,b,p,1)} ${part(b,p,points[i+2]||p,-1)} ${p}`;
  }).join("");
}
function coast() {
  const r=random(3225), n=v=>~~(r()*v);
  const shore = "M-20 174Q45 173 88 164T145 106L137 60Q141 37 194 24L208-25H743L733 48Q750 78 803 69T891 63L1020 87V373Q959 377 932 410T965 500L1020 505V644Q951 632 930 647T881 712L892 789H332Q316 733 281 731T193 708Q107 707 59 683L-25 687V466Q25 454 48 423T109 393Q161 372 121 341T51 321L-12 335Z";
  const water = `<pattern id="golven" width="157" height="93" patternUnits="userSpaceOnUse">
    ${path(range(100,()=>`M${n(157)} ${n(93)}q5 -1 ${8+n(25)} 0`),'stroke="#496f76" stroke-width=".58" opacity=".58" fill="none"')}
  </pattern>`;
  const plots=range(72,i=>{
    const x=(i%9)*132-50+n(47),y=~~(i/9)*116-36+n(51), w=61+n(113), h=58+n(95);
    const col=["#c4ba82","#9fa381","#b39a69","#acae7d","#91ab92","#c8ad77"][n(6)];
    let d="";
    for(let k=0;k<w;k+=5+n(17)) d+=`M${k} 0v${h-n(8)}`;
    return group(x,y,`<path d="M0 0h${w}v${h}h-${w}Z" fill="${col}" fill-opacity=".09"/>
      ${path(d+`M-8 ${n(h)}H${w+6}`)}`,`rotate(${n(89)-44}) skewX(${n(30)-15})`);
  });
  const pools=range(35,i=>{
    const x=n(990), y=n(750);
    const len=26+n(84), h=16+n(40);
    const d=curve([[0,0],[len*.3,-h*.7],[len*.8,-h],[len,0],[len*.5,h],[0,h*.6],[0,0]]);
    return group(x,y,range(5,j=>path(d,`transform="scale(${1+j*.085})" fill="${j?'none':'#a79e6c'}" fill-opacity=".12"`)),`rotate(${n(360)})`);
  });
  const forest=range(48,()=>{
    const x=n(1000),y=n(760);
    return group(x,y,range(12+n(29),j=>{
      const a=r()*6.28, rad=r()*46;
      return `M${~~(Math.cos(a)*rad)} ${~~(Math.sin(a)*rad*.56)}q-3 -4 1 -5q4 1 1 5l-3 1v2`;
    }).replace(/^(.+)$/,'<path d="$1"/>'));
  });
  const ditches=range(49,()=>{
    let x=n(1000),y=n(760),a=r()*6.28;
    const points=Array.from({length:6+n(8)},()=>{
      a+=r()-.5;
      x+=~~(Math.cos(a)*36);y+=~~(Math.sin(a)*36);
      return [x,y];
    });
    const d=curve(points);
    return path(d,'stroke="#726743" stroke-width="2.8"')+path(d,'stroke="#fff9e2" stroke-width="1.45"');
  });
  const marsh=range(165,()=>`M${927+n(85)} ${393+n(106)}l-1 -5 2 3 2 -5`);
  return `<defs>${water}
    <filter id="kust" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".041" numOctaves="4" result="ruis"/>
      <feDisplacementMap in="SourceGraphic" in2="ruis" scale="36" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <clipPath id="land">${path(shore)}</clipPath>
    <radialGradient id="waas"><stop stop-color="#f8f2de" stop-opacity=".75"/><stop offset="1" stop-color="#f5ecd0" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1000" height="760" fill="#c6d5cd"/><rect width="1000" height="760" fill="url(#golven)"/>
    <g filter="url(#kust)" stroke="#56747a" fill="none">
      ${[42,29,18,10,5].map(w=>path(shore,`opacity=".56" stroke-width="${w}"`)+path(shore,`stroke="#d3dcd1" stroke-width="${w-1.6}"`)).join("")}
      ${path(shore,'fill="#f3ecd5" stroke-width="1.6"')}
      <g clip-path="url(#land)" stroke="#8f824f" stroke-opacity=".39" stroke-width=".75">${pools}</g>
    </g>
    <g clip-path="url(#land)">
      <g fill="none" stroke="#84795c" stroke-opacity=".42" stroke-width=".66">${plots}</g>
      <g fill="none" opacity=".46">${ditches}</g>
      <g stroke="#656849" stroke-width=".66" fill="#899265" fill-opacity=".27" opacity=".65">${forest}</g>
    </g>
    <g stroke="#8a774c" opacity=".67" fill="none">${path(marsh)}</g>
    <ellipse cx="502" cy="378" rx="427" ry="285" fill="url(#waas)"/>
    ${path("M0 190H1000M0 380H1000M0 570H1000M250 0V760M500 0V760M750 0V760",'stroke="#706647" opacity=".29" stroke-dasharray="4 3 1 3" fill="none"')}`;
}
function compass() {
  return group(87,96,`<g stroke="#21383b" fill="none">
    <circle r="41"/><circle r="38"/><circle r="32" stroke-width=".6"/><circle r="40" stroke-dasharray="1 3.18" stroke-width="3"/>
    ${range(8,i=>`<g transform="rotate(${i*45}) scale(${i%2?.63:1})"><path d="M-6-6 0-51 6-6 0 0Z" fill="#f3eacc"/><path d="M-6-6 0-51V0Z" fill="#253b3e"/></g>`)}
    <circle r="4" fill="#f3ecd5"/><circle r="2" fill="#283d40"/></g>
    ${label(0,-55,"N")}${label(59,5,"O")}${label(0,66,"Z")}${label(-61,5,"W")}`,"scale(.92)");
}
function decor() {
  const rng=random(4631);
  const village = (x,y,kind,size) => group(x,y,`<g fill="none" stroke="currentColor">
    ${path(range(39,()=>`M${~~(rng()*68)-40} ${~~(rng()*9)-4}l${~~(rng()*19)} -1`))}</g>
    ${range(9,()=>use("boom",~~(rng()*70)-36,0,.4+rng()*.49))}
    ${use("huis",-21,-1,.88)}${use("huis",9,-1,.8)}${use(kind,0,0,1.1)}`,`scale(${size})`);
  return `<g class="cartouche">${compass()}
    ${use("schuit",34,289,.72)}${use("schuit",71,410,.84)}${use("schuit",862,46,.78)}${use("schuit",962,59,.55)}
    ${village(389,105,"molen",1.14)}${village(55,560,"kerk",.69)}${village(855,654,"molen",1.12)}
    ${village(275,377,"kerk",.9)}${village(511,169,"kerk",.72)}${village(945,267,"molen",.72)}
    ${village(347,597,"molen",.73)}${village(873,303,"kerk",.56)}
    ${village(721,319,"molen",.62)}${village(771,566,"kerk",.61)}
    ${group(34,719,`<path d="M0 0H142V6H0Z" stroke="currentColor" fill="#f8f1db"/><path d="M0 0h35v6H0Zm71 0h35v6H71Z" fill="currentColor"/>
      ${label(0,-5,"0")}${label(35,-5,"1")}${label(71,-5,"2")}${label(142,-5,"4 mijl")}`)}
    ${label(881,720,"FIG. I","figure")}
    </g>`;
}

const where = {}, traces = [];
function mapLink(id,content,cls,description) {
  const name = description || lookup[id]?.name || D.heresies[id].name;
  return `<a href="#${lookup[id]?.testCase?"dijken":"kaart"}/${id}" class="${cls}" data-place="${id}" aria-label="${e(name)}"><title>${e(name)}</title>${content}</a>`;
}
function yardPoints(br,i) {
  const b=beds[br.id], [x,y,t,k]=b.yards[i], [u,v]=[...b.arms,b.trunk][t][k];
  return [[u,v],[~~((x+u)/2)+(y-v)*.14,~~((y+v)/2)-(x-u)*.13],[x,y]];
}
function river(d,w,c) {
  return `<g fill="none" stroke="${c}" stroke-linejoin="round" stroke-linecap="round">
    ${[3.4,2.4,1.8].map((s,i)=>path(d,`stroke-width="${w*s}" opacity="${.055+i*.032}"`)).join("")}
    ${path(d,`stroke-width="${w+4}" opacity=".72"`)}
    ${path(d,`stroke-width="${w+2}" stroke="#f8efdb"`)}
    ${path(d,`stroke-width="${w}"`)}
    ${path(d,`stroke-width="${w-2}" stroke="#fff9e6" opacity=".39"`)}
    ${path(d,`stroke-width="${w*.32}" stroke="#fffae7" opacity=".33"`)}
    ${path(d,'class="flow" stroke="#fff8d8" stroke-width="1.5"')}</g>`;
}
// Oeverlijnen volgen de kromming van de rivier. Kleine verschillen tussen
// de oevers laten langs elke bocht een andere uiterwaard ontstaan.
function wash(points,width,color) {
  const rng=random(points[0][0]*41+points[0][1]);
  function bank(side,distance) {
    return points.flatMap(([x,y],i)=>{
      if(i===points.length-1)return [[x,y]];
      const [u,v]=points[i+1], len=Math.hypot(u-x,v-y);
      return Array.from({length:6},(_,j)=>{
        const t=j/6, r=side*width*(distance+rng()*.49+Math.sin(t*Math.PI)*.34);
        return [Math.round(x+(u-x)*t+(v-y)*r/len),Math.round(y+(v-y)*t-(u-x)*r/len)];
      });
    });
  }
  return `<g stroke="${color}" stroke-width=".8" fill="${color}">
    ${range(4,i=>path(curve([...bank(1,.38+i*.26),...bank(-1,.38+i*.26).reverse()])+"Z",
      'stroke-opacity=".29" fill-opacity=".09"'))}</g>`;
}
function channel(br) {
  const b=beds[br.id], c=colors(br.id).main;
  const bed=curve(b.trunk);
  br.sourceIds.forEach((id,i)=>where[id]=b.arms[i][0]);
  br.orderIds.forEach((id,i)=>where[id]=b.yards[i].slice(0,2));
  return mapLink(br.id,b.arms.map((arm,i)=>river(curve(arm),11,tint(br.sourceIds[i]))).join("")+
    river(bed,17,c)+b.yards.map((y,i)=>river(curve(yardPoints(br,i)),6,c)).join("")+
    path(bed,'stroke="transparent" stroke-width="33" fill="none"'),"channel");
}
function trace(ord,src,counter){
  const [x,y]=where[src], [u,v]=where[ord.id], b=beds[ord.branchId], br=lookup[ord.branchId];
  const arm=br.sourceIds.indexOf(src), yard=br.orderIds.indexOf(ord.id);
  let d;
  if(arm<0) {
    // De verbinding buigt buiten de lege kolk om.
    const side=(x-500)*(v-380)-(y-380)*(u-500)>0?1:-1;
    const px=(v-y)*.25*side, py=(x-u)*.25*side;
    d=`M${x} ${y}Q${(x+u)/2+px} ${(y+v)/2+py} ${u} ${v}`;
  } else {
    const [,,t,k]=b.yards[yard];
    const start=b.arms[arm], rest=yardPoints(br,yard).slice(1);
    const route=t===arm?start.slice(0,k+1):start.concat(t===2?b.trunk.slice(1,k+1):b.arms[t].slice(k,-1).reverse());
    d=curve(route.concat(rest));
  }
  traces.push({ord:ord.id,src,counter,d});
  return arm<0 ? path(d,`fill="none" stroke="${tint(src)}" stroke-dasharray="2 5" stroke-width="1.35" opacity=".51"`) : "";
}
function dye(id){
  const root=$("#chart");
  if(!root) return;
  const o=lookup[id];
  const parts=traces.filter(t=>t.src===id || t.ord===id || o?.orderIds?.includes(t.ord) && !t.counter);
  const related=new Set(parts.flatMap(t=>[t.src,t.ord]));
  root.classList.toggle("proving",parts.length>0);
  $$("[data-place]",root).forEach(a=>{
    a.classList.toggle("lit",related.has(a.dataset.place));
    a.classList.toggle("chosen",a.dataset.place===id);
  });
  $("#dye").innerHTML=parts.map(({d,src,counter})=>`<g stroke="${tint(src)}" opacity="${counter?.72:1}">
    ${path(d,`stroke-width="${counter?6:15}" opacity=".24"`)}
    ${path(d,`stroke-width="${counter?3:9}" ${counter?'stroke-dasharray="4 5" class="thread"':""}`)}
    ${counter?"":path(d,'class="flow" stroke-width="2.7" stroke="#fff4cc"')}</g>`).join("");
}
function dam(s){
  const [x,y,r]=divides[s.id] || beds[s.relatedBranches[0]].dam;
  return mapLink(s.id,group(x,y,`<g transform="rotate(${r})" stroke="currentColor">
    <path d="M-3-37V37H3V-37Z" fill="#efe9d7"/>
    ${path(range(14,i=>`M-7 ${i*5-34}l4 -2m6 0 4 2`),'stroke-width="1"')}</g>
    <path d="M0-15L15 0 0 15-15 0Z" fill="#f7f1df" stroke="currentColor" stroke-width="1.7"/>
    <path d="M-8-3h7v7h9M-7 0h4m-2 3h2m5-3h5" stroke="currentColor" stroke-width="1.6" fill="none"/>
    <circle r="19" fill="transparent"/>`),"dam");
}
function places(br){
  const b=beds[br.id], [x,y,r]=b.title;
  return mapLink(br.id,`<g style="fill:${colors(br.id).main}">${label(x,y,br.name.toUpperCase(),"watername","middle",r)}</g>`,"name")+
    br.orderIds.map((id,i)=>{
      const [x,y,,,dir]=b.yards[i];
      let name=lookup[id].name.replace(/^(Het|De) /i,"");
      return mapLink(id,group(x,y,`<circle r="16" fill="transparent"/><circle r="7" stroke="#232820" stroke-width="1.8" fill="#f7f1db"/><circle r="3.3" fill="#242a26"/>
        ${label(dir*12,5,name,"yardname",dir===1?"start":"end")}`),"yard");
    }).join("") + br.sourceIds.map(id=>{
      const [x,y]=where[id], s=lookup[id];
      return mapLink(id,group(x,y,`<circle r="25" fill="#f9f0da" stroke="${colors(br.id).main}" stroke-width="1.5"/>
         <circle r="21.8" fill="${colors(br.id).main}"/><circle r="19" fill="${tint(id)}" stroke="#f9f0da" stroke-width=".8"/>
         <circle r="18.6" fill="#17170f" opacity=".19"/>
         ${label(0,7,s.numeral,"roman")}`),"spring",`Bron ${s.numeral}, ${s.name}`);
    }).join("");
}
function chart(){
  traces.length=0;
  const washes=D.branches.map(br=>{
    const b=beds[br.id];
    return wash(b.trunk,17,colors(br.id).main)+b.arms.map((arm,i)=>wash(arm,11,tint(br.sourceIds[i]))).join("");
  }).join("");
  const channels=D.branches.map(channel).join("");
  const edges=D.orders.map(o=>o.primarySourceIds.map(id=>trace(o,id,false)).join("")+trace(o,o.counterSourceId,true)).join("");
  return `<svg id="chart" viewBox="0 0 1000 760" preserveAspectRatio="none" aria-label="De Verlaatkaart, kies een bron, kanaal, werf of dijk">
    <g id="viewport">
      ${coast()}${washes}${decor()}
      <g id="water">${channels}</g>
      <g pointer-events="none">${edges}</g>
      <g id="dye" fill="none" stroke-linecap="round" pointer-events="none"></g>
      ${D.schisms.map(dam).join("")}
      ${mapLink("de-kolk",group(498,383,`<path d="M-32-37H32L50-20V20L32 37H-32L-50 20V-20Z" fill="#c6d9d3" stroke="#294955" stroke-width="5"/>
        <path d="M-32-37H32L50-20V20L32 37H-32L-50 20V-20Z" fill="none" stroke="#f6efd9" stroke-width="2.1"/>
        <g class="ripple" fill="none" stroke="#597e83"><ellipse rx="25" ry="8"/><ellipse rx="17" ry="5"/></g>
        ${label(0,62,"De Kolk","kolkname")}`),"kolk")}
      ${D.branches.map(places).join("")}
      ${mapLink("vloed",label(68,377,"Vloed","marginname"),"margin")}
      ${mapLink("stilstand",label(963,435,"Stilstand","marginname","middle",-80),"margin")}
    </g></svg>`;
}
function legend(){
  return `<div class="legend">
    <span><b>I</b> Bron</span><span><svg viewBox="0 0 28 16"><path d="M1 11Q9 1 15 7T27 4" stroke="#396573" stroke-width="5"/><path d="M1 11Q9 1 15 7T27 4" stroke="#f9f3de"/></svg>Hoofdkanaal</span>
    <span><i></i> Werf</span><span><svg viewBox="0 0 26 18"><path d="M0 9H26M13 1l8 8-8 8-8-8Z" fill="#f4efdf"/><path d="M9 7h3v4h5"/></svg>Dijk</span>
    <span><svg viewBox="0 0 26 18"><path d="M0 9h26" stroke-dasharray="2 4" stroke-width="2"/></svg>Tegenbron</span>
  </div>`;
}
function mapPage(){
  return `<div class="atlas"><section class="sheet" aria-label="Interactieve waterstaatskaart">
    <button class="skip" data-action="reader">Naar de leeskolom</button>
    <div class="frame"><div class="plate">${chart()}</div>
    <div class="tools"><button data-action="in" aria-label="Inzoomen">+</button><button data-action="out" aria-label="Uitzoomen">−</button>
    <button data-action="fit" aria-label="Hele kaart tonen" title="Hele kaart tonen"><svg viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg></button></div></div>
    ${legend()}
    <label class="picker">Ga naar<select id="choose"><option value="kaart">De Verlaatkaart</option>
    ${[[D.meta.emptyChamber],D.branches,D.sources,D.orders,D.schisms].flat().map(x=>`<option value="${x.testCase?"dijken":"kaart"}/${x.id}">${x.numeral?x.numeral+" · ":""}${e(x.name)}</option>`).join("")}
    <option value="kaart/vloed">Vloed</option><option value="kaart/stilstand">Stilstand</option></select></label>
    </section>
    <aside><div class="reader" tabindex="0" role="region" aria-label="Leeskolom"></div>
      <div class="foot"><button role="switch" aria-checked="${fast}" data-action="fast">Snel schutten</button><button data-action="guide">Kleurproef <span>?</span></button></div>
      <div class="transit" hidden>Door de Kolk<svg viewBox="0 0 160 14"><path d="M0 7Q10 1 20 7T40 7T60 7T80 7T100 7T120 7T140 7T160 7"/></svg></div>
    </aside></div>`;
}

const head = (kicker,back="") => `<div class="topline">${back?link(back,"‹ "+kicker):`<small>${e(kicker)}</small>`}${shareButton}</div>`;
const lead = text => text ? `<p class="lead">${e(text)}</p>` : "";
function overview(){
  return `${head("Blad I  ·  Overzicht")}<h1>De Verlaatkaart</h1>
    ${landscape()}${lead(D.meta.coreAxiom)}
    <h3 class="ruled">De vijf hoofdtakken</h3>
    <div class="branches">${D.branches.map((b,i)=>`<a href="#kaart/${b.id}">
      <svg viewBox="0 0 42 24" style="color:${colors(b.id).main}" aria-hidden="true">
        <path d="M1 18Q10 ${i%2?7:15} 17 12T41 4Q29 7 20 17T1 18" fill="currentColor"/>
        <path d="M1 14Q10 ${i%2?4:11} 17 8T41 1M9 22Q20 22 24 16T41 8" stroke="currentColor" fill="none"/></svg>
        ${e(b.name)}<span>${b.sourceIds.map(id=>lookup[id].numeral).join(" · ")}</span></a>`).join("")}</div>
    ${ref("de-kolk","De vier regels van de Kolk","ref center")}`;
}
function scales(o){
  if(!o.scales)return "";
  return `<div class="scales"><div class="switches" role="group" aria-label="Schaal">${["Mens","Stad","Kosmos"].map(s=>btn("scale/"+s.toLowerCase(),s,s.toLowerCase()===scale)).join("")}</div>
    <p aria-live="polite">${e(o.scales[scale])}</p></div>`;
}
function heresy(id) {
  const h=D.heresies[id];
  return `<div class="heresy ${id}"><h2>${e(h.name)}</h2>${lead(h.warning)}${paragraphs(h.summary)}
    ${h.items.map(i=>`<h3>${e(i.name)}</h3>${paragraphs(i.description)}${ref(i.sourceId)}`).join("")}</div>`;
}
const related = (key,id) => {
  const ids=D.schisms.filter(s=>s[key].includes(id)).map(s=>s.id);
  return ids.length?`<h3>Op de dijk</h3>${refs(ids)}`:"";
};
function termLink(term) {
  const entry=D.glossary.find(t=>t.term.toLowerCase()===term.toLowerCase());
  return entry?link(`bronnen/register/${encodeURIComponent(entry.term)}`,term,"ref"):e(term);
}
function sourceText(s){
  const base=D.orders.filter(o=>o.primarySourceIds.includes(s.id)).map(o=>o.id);
  const counters=D.orders.filter(o=>o.counterSourceId===s.id).map(o=>o.id);
  const connections=`
    ${base.length?`<h3>Draagbron voor</h3>${refs(base)}`:""}
    ${counters.length?`<h3>Tegenbron voor</h3>${refs(counters)}`:""}`;
  if(proof)return connections+related("relatedSources",s.id);
  return `${lead(s.axiom)}${scales(s)}${crack(s)}${connections}
    ${section("De bouw van de werkelijkheid",s.realityStructure)}
    <h3>Begrippen</h3>${s.terms.map(t=>`<p>${termLink(t.term)} ${e(t.def)}</p>`).join("")}
    ${section("De val",s.fallDiagnosis)}${section(s.practice.name,s.practice.summary)}
    ${section("De prijs",s.practice.price)}${section("Ketterij · "+s.heresy.name,s.heresy.body)}
    ${link("kaart/"+s.heresy.family,D.heresies[s.heresy.family].name,"ref")}
    ${section("In het Verlaat",s.fusionHook)}${related("relatedSources",s.id)}`;
}
function read(id) {
  const item=lookup[id];
  if(Object.hasOwn(D.heresies,id)) return head("Kaart","kaart")+heresy(id)+link("peil","Bedien de sluis","action");
  if(!item) return overview();
  let title="",body="";
  if(item.id==="de-kolk"){
    const p=item.peilgeschil;
    title="De lege kamer";
    body=`${lead(item.tagline)}<ol>${item.rules.map(r=>`<li>${e(r)}</li>`).join("")}</ol>
    ${crack(item)}${paragraphs(item.description)}<h2>${e(p.title)}</h2>${lead(p.question)}
    ${paragraphs(p.body)}${ref("sch-peilgeschil","Kies een oever","action")}${link("peil","Naar de sluis","ref")}`;
  } else if(item.sourceIds){
    title="Hoofdkanaal";
    body=`${lead(item.coreQuestion)}${scales(item)}${crack(item)}<h3>${e(item.motto)}</h3>
      ${paragraphs(item.summary)}<h3>Beide bronnen</h3>${refs(item.sourceIds)}
      <h3>De drie werven</h3>${refs(item.orderIds)}${section("Dagelijks brood",item.dailyBread)}
      ${related("relatedBranches",item.id)}`;
  } else if(item.numeral){
    title=`Bron ${item.numeral} · ${colors(item.branchId).label}`;
    body=ref(item.branchId)+sourceText(item)+(proof?"":link(`bronnen/${item.id}`,"Lees het raamwerk","action"));
  } else {
    title="Werf · Levende orde";
    const p=item.practice;
    body=`${ref(item.branchId)}${lead(item.motto)}${crack(item)}
      <h3>${item.primarySourceIds.length>1?"Draagbronnen":"Draagbron"}</h3>${refs(item.primarySourceIds)}
      <h3>Tegenbron</h3>${ref(item.counterSourceId)}${paragraphs(item.summary)}
      ${section(p.name,p.action)}${section("De prijs",p.price)}${section("De proef",p.test)}
      ${section("Dagelijks ritme",item.dailyRhythm)}${section("Gevaar",item.danger)}
      ${ref(lookup[item.branchId].internalSchismId)}`;
  }
  return `${head("Kaart","kaart")}<small>${e(title)}</small><h1>${e(item.name)}</h1>${body}`;
}
const scopes={"alle":"Alle 10","binnen-tak":"Binnen een tak","tussen-takken":"Tussen takken",kolk:"De Kolk"};
function dikes(id,side) {
  let selected=D.schisms.find(s=>s.id===id);
  if(selected && selectedFilter!=="alle" && selected.scope!==selectedFilter) selectedFilter="alle";
  const list=D.schisms.filter(s=>selectedFilter==="alle" || s.scope===selectedFilter);
  selected ||= list[0];
  const s=selected, c=s.testCase, choice=c.choices.find(opt=>opt.side===side);
  return `<section class="page">
    ${head("Blad II  ·  Spanningsmatrix")}<h1>De Dijken</h1>
    <div class="tabs">${Object.entries(scopes).map(([k,v])=>btn(`filter/${k}`,v,k===selectedFilter)).join("")}</div>
    <div class="split"><div class="indexlist">${list.map(t=>`<a href="#dijken/${t.id}" ${t===s?'aria-current="true"':""}>
      <small>${pad(D.schisms.indexOf(t)+1)}</small>${e(t.name)}</a>`).join("")}</div>
    <article id="dialogue"><small>${scopes[s.scope]}</small><h2>${e(s.name)}</h2>${lead(s.question)}
      ${proof?"":`<div class="banks">${["left","right"].map(k=>`<section><h3>${e(s[k+"Label"])}</h3>${paragraphs(s[k+"Voice"])}</section>`).join("")}</div>
      <small>Proefgeval</small><h2>${e(c.title)}</h2>${paragraphs(c.scenario)}
      <div class="choices">${c.choices.map(opt=>link(`dijken/${s.id}/${opt.side}`,opt.label,"action"+(opt===choice?" current":""))).join("")}</div>`}
      ${choice?`<div class="answer" tabindex="-1"><small>Het Koningswater vanaf de overkant</small>
        <h2>${e(choice.counterVoiceTitle)}</h2>${paragraphs(choice.counterArgument)}${section("Het vereiste herstel",choice.requiredRepair)}</div>`:""}
      <h3>Terug op de kaart</h3>${refs([...(s.scope==="kolk"?["de-kolk"]:[]),...s.relatedBranches,...s.relatedSources])}
    </article></div></section>`;
}
function lock(){
  const rng=random(675);
  const gauge=range(21,i=>path(`M407 ${100+9*i}h${i%5===0?24:11}`,'stroke="#1d353f" stroke-width="1.5"'));
  return `<svg class="lock" viewBox="0 0 840 355" aria-label="Schutsluis in doorsnede">
    <defs>
      <pattern id="steen" width="30" height="14" patternUnits="userSpaceOnUse"><path d="M0 0h30v14H0ZM0 7h30M15 0v7" fill="#ddd1b8" stroke="#847862" stroke-width=".75"/></pattern>
      <pattern id="stroom" width="90" height="35" patternUnits="userSpaceOnUse">
        <rect width="90" height="35" fill="#9ebdbd"/>
        ${path(range(26,()=>`M${~~(rng()*90)} ${~~(rng()*35)}h${4+~~(rng()*30)}`),'stroke="#486b72" stroke-width=".8"')}
      </pattern>
    </defs>
    ${label(122,37,"Bovenpeil")}${label(420,37,"De Kolk")}${label(716,37,"Benedenpeil")}
    ${label(122,62,"Het Ene · De Voorzee · Omega","sub")}${label(716,62,"De Wereld","sub")}
    <g class="boat">${use("schuit",106,99,.9)}</g>
    ${use("kerk",727,190,1.1)}${use("huis",692,190,.9)}${use("boom",779,190,1.4)}
    ${use("molen",797,190,1.43)}${use("boom",675,190)}
    <path d="M630 190H840V280H630Z" fill="url(#arcering)"/>
    ${[0,255,620].map((x,i)=>`<g class="water w${i}"><rect x="${x}" width="${[255,365,220][i]}" height="280" fill="url(#stroom)"/>
      <path d="M${x} 0h${[255,365,220][i]}" stroke="#285263" stroke-width="4"/></g>`).join("")}
    <path class="silt" d="M257 299Q300 220 372 248T490 240T598 230V308H257" fill="#968466"/>
    <path d="M0 211H218V283H620V291H840V355H0Z" fill="url(#steen)" stroke="currentColor" stroke-width="3"/>
    <path d="M0 235H197V308H642V300H840V355H0Z" fill="url(#arcering)"/>
    <g class="gauge"><path d="M402 86h35v197h-35Z" fill="#f3ecd6" stroke="currentColor" stroke-width="2"/>${gauge}</g>
    ${[233,589].map((x,i)=>`<g class="gate g${i}"><rect x="${x}" y="80" width="32" height="203" fill="#d2bb92" stroke="#453527" stroke-width="4"/>
      ${path(range(13,j=>`M${x} ${90+15*j}h32`),'stroke="#674a34" stroke-width="2"')}
      ${path(`M${x} 80l32 99-32 104`,'stroke="#463b2d" stroke-width="5" fill="none"')}
      <rect x="${x-6}" y="77" width="44" height="9" fill="#282d2a"/></g>
      ${group(x+16,64,`<g stroke="currentColor" stroke-width="2" fill="url(#arcering)">
        <path d="M-23 219V-13H23V219H18V-8H-18V219ZM-9-13V-32H9V-13Z"/>
        <circle cy="-24" r="13" fill="#e2d9c4"/>
        ${range(4,j=>path("M0-37v26",`transform="rotate(${j*45} 0 -24)"`))}
        <circle cy="-24" r="4" fill="currentColor"/><path d="M-7-10V13M7-10V13"/></g>`)}`).join("")}
    ${label(232,333,"Bovendeur","sub")}${label(608,333,"Benedendeur","sub")}
    </svg>`;
}
function peil(){
  return `<section class="page">${head("Blad III  ·  Dagelijks schutten")}<h1>Het Peil</h1>
    <div class="peil-grid"><section>
    <div class="sectionview">${lock()}</div>
    <div class="levers"><button data-action="upper"></button><button data-action="lower"></button></div>
    <div id="state" aria-live="polite"></div></section>
    <article><small>Peilgraden</small><div class="levels">${D.levels.map(l=>link("peil/"+l.id,l.name)).join("")}</div>
    <div id="grade"></div></article></div></section>`;
}
function updateLock(id,doors){
  const l=D.levels.find(l=>l.id===id)||D.levels[0];
  const upper=doors?.[0]==="1", lower=doors?.[1]==="1";
  const mode=!doors?"grade":upper?(lower?"vloed":"high"):(lower?"low":"stilstand");
  const heights={grade:280-l.waterHeight*1.8,vloed:177,high:100,low:265,stilstand:214};
  const svg=$(".lock");
  svg.dataset.mode=mode;
  [mode==="vloed"?177:100,heights[mode],mode==="vloed"?177:265].forEach((h,i)=>svg.style.setProperty("--h"+i,h+"px"));
  [upper,lower].forEach((open,i)=>{
    $(".g"+i).classList.toggle("open",open);
    const lever=$$(".levers button")[i];
    lever.setAttribute("aria-pressed",open);
    lever.innerHTML=`<i></i>${i?"Benedendeur":"Bovendeur"} <strong>${open?"open":"dicht"}</strong>`;
  });
  $$(".levels a").forEach(a=>a.setAttribute("aria-current",String(a.hash==="#peil/"+l.id)));
  $("#grade").innerHTML=`<h2>${e(l.name)}</h2>${lead(l.tagline)}${crack(l)}${paragraphs(l.whatItMeans)}
     ${section("Dagelijkse regel",l.dailyRule)}${section("Drempel",l.threshold)}${ref("de-kolk")}`;
  $("#state").innerHTML=mode==="grade"?`<p>De doorsnede toont het peil van ${e(l.name)}. Beweeg een hendel om te schutten. Kies een graad om terug te keren naar de doorsnede.</p>`:
    `<div class="reading">${link("peil/"+l.id,"Terug naar de doorsnede","ref")}</div>`+
    (upper===lower?heresy(mode):upper?section("Het water stijgt","Open de dag in stilte. Wat blijft er over als je even niets van de wereld vraagt?"):
      section("Het water zakt","Keer terug naar werk en eed. Welke belofte vraagt vandaag om een daad?"));
}

function journey(id,n){
  const j=D.journeys.find(j=>j.id===id);
  if(!j)return `<div class="cards paths">${D.journeys.map((p,i)=>`<a href="#bronnen/paden/${p.id}/1">
    <small>Pad ${pad(i+1)} · ${p.steps.length} stappen</small><h2>${e(p.question)}</h2><p>${e(p.subtitle)}</p>
    <span class="ref">Volg dit pad</span></a>`).join("")}</div>`;
  const step=Math.min(j.steps.length,Math.max(1,parseInt(n)||1));
  const s=j.steps[step-1], base="bronnen/paden/"+j.id+"/";
  return `<div class="split"><div><h2>${e(j.question)}</h2><p>${e(j.subtitle)}</p>
    <div class="indexlist">${j.steps.map((t,i)=>link(base+(i+1),pad(i+1)+"  "+t.title,step===i+1?"current":"")).join("")}</div></div>
    <article><small>Stap ${step} van ${j.steps.length}</small><h2>${e(s.title)}</h2>${paragraphs(s.story)}
    <div class="refs">${s.term?termLink(s.term):""}${ref(s.refId)}</div>
    ${section("Tegenlezing",s.counterNote)}
    ${step>1?link(base+(step-1),"Vorige stap","ref"):""}
    ${step<j.steps.length?link(base+(step+1),"Volgende stap","action"):link("bronnen/paden","Alle paden","action")}</article></div>`;
}
function entries(){
  const q=search.trim().toLowerCase();
  const matches=D.glossary.filter(t=>(!filter || t.branchId===filter) &&
    `${t.term} ${t.shortDef} ${t.deepNote}`.toLowerCase().includes(q)).sort((a,b)=>a.term.localeCompare(b.term,"nl"));
  return matches.map(t=>`<article data-term="${e(t.term)}" tabindex="-1">
    <small>${e(lookup[t.branchId].name)}</small><h2>${e(t.term)}</h2>
    <p>${e(t.shortDef)}</p>${paragraphs(t.deepNote)}
    <div class="refs">${t.relatedTerms.map(termLink).join("")}</div>
    ${ref(t.sourceId,lookup[t.sourceId].name+" op de kaart","action")}</article>`).join("") || `<p>Geen begrip gevonden. ${btn("reset","Wis de filters")}</p>`;
}
function sources(tab,id,n){
  if(proof)return `<section class="page">${head("Blad IV  ·  Kaartregister")}<h1>De Bronnen</h1>
    <div class="indexlist">${D.sources.map(s=>ref(s.id, s.numeral+" · "+s.name,"")).join("")}</div></section>`;
  const p=tab==="paden",g=tab==="register";
  const s=D.sources.find(s=>s.id===tab);
  if(g && id) search=filter="";
  const views=[["bronnen","De 10 oorspronkelijke raamwerken"],["bronnen/paden","Inwijdingspaden"],["bronnen/register","Begrippenregister"]];
  let body;
  if(p) body=journey(id,n);
  else if(g) body=`<div class="search">
    <label>Zoek een begrip<input id="query" type="search" placeholder="Woord of betekenis" value="${e(search)}"></label>
    <label>Hoofdtak<select id="branch"><option value="">Alle takken</option>
    ${D.branches.map(b=>`<option value="${b.id}" ${b.id===filter?"selected":""}>${e(b.name)}</option>`).join("")}</select></label></div>
    <div class="cards" id="results" aria-live="polite">${entries()}</div>`;
  else if(s) body=`<div class="split"><div class="indexlist">${D.sources.map(x=>link("bronnen/"+x.id,x.numeral+" · "+x.name,x===s?"current":"")).join("")}</div>
      <article><small>Bron ${s.numeral} · ${e(s.organ)}</small><h2>${e(s.name)}</h2>
      ${ref(s.id,"Volg in Kleurproef op de kaart","action")}${sourceText(s)}</article></div>`;
  else body=`<div class="cards">${D.sources.map(s=>`<article style="--ink:${colors(s.branchId).main}">
    <small>${e(s.organ)}</small><b class="seal">${s.numeral}</b><h2>${link("bronnen/"+s.id,s.name)}</h2>
    ${lead(s.axiom)}${crack(s)}<div>${link("bronnen/"+s.id,"Lees de zeven bouwstenen","ref")}</div>
    ${ref(s.id,"Volg in Kleurproef op de kaart","action")}</article>`).join("")}</div>`;
  return `<section class="page">${head("Blad IV  ·  Naslagwerk")}<h1>De Bronnen</h1>
    <div class="tabs">${views.map(([k,v],i)=>link(k,v,(p?1:g?2:0)===i?"current":"")).join("")}</div>${body}</section>`;
}

// De hash blijft de ingang voor muis, toetsenbord, geschiedenis en gedeelde links.
function navigate(){
  let parts=location.hash.slice(1).split("/").map(s=>{try{return decodeURIComponent(s)}catch{return ""}});
  if(!routes.includes(parts[0]))parts=["kaart"];
  const [mode,id,sub,n]=parts, old=route;
  const item=Object.hasOwn(lookup,id)?lookup[id]:null;
  route=parts;
  const idx=routes.indexOf(mode);
  document.title=(item?.name || titles[idx])+" | Het Verlaat";
  $$("nav a").forEach(a=>a.setAttribute("aria-current",String(a.hash==="#"+mode)));
  clearTimeout(transit);
  const same=old?.[0]===mode;
  const keyboardSelection=readOnEnter;
  readOnEnter=false;
  const mobile=matchMedia("(max-width: 900px)").matches;
  const newBranch=branchKey(item);
  const crossing=newBranch && previousBranch && newBranch!==previousBranch && !fast && !quiet;
  if(newBranch || id==="de-kolk")previousBranch=newBranch;
  if(mode==="kaart"){
    if(!same)main.innerHTML=mapPage();
    const valid=item && (newBranch || id==="de-kolk") || Object.hasOwn(D.heresies,id);
    lastMap=valid?"kaart/"+id:"kaart";
    $("#choose").value=lastMap;
    dye(id);
    const reader=$(".reader");
    reader.innerHTML=read(valid?id:null);
    reader.scrollTop=0;
    $(".transit").hidden=!crossing;
    reader.inert=!!crossing;
    if(crossing)transit=setTimeout(()=>{
      $(".transit").hidden=true;
      reader.inert=false;
      if(document.activeElement===document.body || (keyboardSelection && document.activeElement.closest("#chart")))reader.focus({preventScroll:true});
    },1100);
    positionMap();
    if(mobile && valid && old){
      const offset=window.innerWidth<600 && !old[1] ? Math.min(470,innerHeight*.53):0;
      window.scrollTo(0,reader.getBoundingClientRect().top+scrollY-offset);
    }
    else if(!same || !valid)window.scrollTo(0,0);
    if((keyboardSelection || !document.activeElement.closest("#chart, .picker")) && !crossing && old)reader.focus({preventScroll:true});
  }else if(mode==="peil"){
    if(!same)main.innerHTML=peil();
    updateLock(id,/^[01]{2}$/.test(sub)?sub:null);
    if(!same)window.scrollTo(0,0);
    else if(sub && sub[0]===sub[1])$(".levers").scrollIntoView({block:"center"});
  }else{
    if(mode==="bronnen" && id==="paden")returnStep=sub?location.hash.slice(1):null;
    main.innerHTML=mode==="dijken"?dikes(id,sub):sources(id,sub,n);
    let focus;
    if(mode==="dijken" && sub)focus=$(".answer");
    if(mode==="bronnen" && id==="register" && sub)focus=$$("[data-term]").find(el=>el.dataset.term===sub);
    if(focus){
      focus.setAttribute("aria-current","true");
      focus.focus({preventScroll:true});
      focus.scrollIntoView({block:focus.offsetHeight>innerHeight*.85?"start":"center"});
    }
    else if(mobile && id && item) $("article")?.scrollIntoView();
    else {window.scrollTo(0,0); if(old)main.focus({preventScroll:true});}
  }
  if(proof){
    $(".reader,.page").insertAdjacentHTML("afterbegin",`<div class="proof" role="status">Proefdruk · <code>data/verlaat-data.js</code> ontbreekt. ${btn("reload","Opnieuw laden")}</div>`);
  }
  if(returnStep && !(mode==="bronnen"&&id==="paden")){
    $(".reader,.page").insertAdjacentHTML("afterbegin",link(returnStep,"‹ Terug naar mijn pad","return"));
  }
  $("nav a").href="#"+(mode==="kaart"?"kaart":lastMap);
}
function positionMap(){
  const svg=$("#chart");
  if(!svg)return;
  dx=Math.min(0,Math.max(dx,1000*(1-zoom)));
  dy=Math.min(0,Math.max(dy,760*(1-zoom)));
  $("#viewport").setAttribute("transform",`translate(${dx} ${dy}) scale(${zoom})`);
  svg.classList.toggle("zoomed",zoom>1);
}
function magnify(next,x=500,y=380) {
  next=Math.max(1,Math.min(next,4));
  dx=x-(x-dx)*next/zoom; dy=y-(y-dy)*next/zoom;
  zoom=next;
  positionMap();
}
function point(ev){
  const rect=$("#chart").getBoundingClientRect();
  return [(ev.clientX-rect.left)*1000/rect.width,(ev.clientY-rect.top)*760/rect.height];
}
let swipe, dragged=false;
main.addEventListener("pointerdown",ev=>{
  dragged=false;
  if(ev.target.closest(".reader") && ev.pointerType==="touch")swipe=[ev.clientX,ev.clientY];
  if(ev.target.closest("#chart") && zoom>1)drag={at:point(ev),dx,dy};
});
main.addEventListener("pointermove",ev=>{
  if(!drag)return;
  const [x,y]=point(ev), mx=x-drag.at[0],my=y-drag.at[1];
  if(Math.hypot(mx,my)>5){
    dragged=true;$("#chart").setPointerCapture(ev.pointerId);
    dx=drag.dx+mx;dy=drag.dy+my;positionMap();
  }
});
window.addEventListener("pointerup",ev=>{
  drag=null;
  if(swipe && Math.abs(ev.clientX-swipe[0])>70 && Math.abs(ev.clientY-swipe[1])<40){
    const index=D.branches.findIndex(b=>b.id===previousBranch);
    location.hash="kaart/"+D.branches[(index+(ev.clientX<swipe[0]?1:4))%5].id;
  }
  swipe=null;
});
window.addEventListener("pointercancel",()=>{drag=swipe=null;});
main.addEventListener("wheel",ev=>{
  if(ev.target.closest("#chart") && !ev.ctrlKey && (zoom>1 || ev.deltaY<0) && innerWidth>900){
    ev.preventDefault();magnify(zoom*Math.exp(-ev.deltaY*.0015),...point(ev));
  }
},{passive:false});
main.addEventListener("keydown",ev=>{
  if(ev.target.closest(".sheet") && !ev.target.closest("select")){
    const moves={ArrowLeft:[60,0],ArrowRight:[-60,0],ArrowUp:[0,60],ArrowDown:[0,-60]};
    if(ev.key==="+" || ev.key==="-")magnify(zoom*(ev.key==="+"?1.4:1/1.4));
    if(zoom>1 && moves[ev.key]){
      ev.preventDefault();dx+=moves[ev.key][0];dy+=moves[ev.key][1];positionMap();
    }
  }
});
for(const event of ["mouseover","mouseout","focusin","focusout"])main.addEventListener(event,ev=>{
  const a=ev.target.closest("[data-place]");
  if(!a || a.contains(ev.relatedTarget))return;
  const active=event==="focusin"||event==="mouseover";
  if(event==="focusin" && zoom>1 && a.matches(":focus-visible")){
    const box=a.getBBox();
    dx=500-(box.x+box.width/2)*zoom;dy=380-(box.y+box.height/2)*zoom;positionMap();
  }
  if(a.matches(".spring,.yard")) dye(active?a.dataset.place:route[1]);
});
function motion(){
  document.body.classList.toggle("quiet",quiet);
  $("#motion").textContent=quiet?"Beweging aanzetten":"Beweging stilzetten";
}
$("#motion").onclick=()=>{quiet=!quiet;motion();};
$("#guide").onclick=()=>manual.showModal();
async function share(){
  const url=location.href.split("#")[0]+(location.hash||"#kaart");
  try{
    await navigator.clipboard.writeText(url);
    $("#status").textContent="Link gekopieerd";
    clearTimeout(toast);toast=setTimeout(()=>$("#status").textContent="",2200);
  }catch{window.prompt("Kopieer deze link",url);}
}
document.addEventListener("click",ev=>{
  const a=ev.target.closest("a");
  if(a && dragged && ev.detail && a.closest("#chart")){ev.preventDefault();return;}
  if(a && manual.open)manual.close();
  if(a?.classList.contains("skip")){ev.preventDefault();main.focus();return;}
  if(a && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey && !ev.altKey){
    readOnEnter=ev.detail===0 && !!a.closest("#chart");
    if(a.getAttribute("href")===location.hash && route){ev.preventDefault();navigate();}
  }
  const b=ev.target.closest("[data-action]");
  if(!b)return;
  const [act,v]=b.dataset.action.split("/");
  switch(act){
    case "guide":manual.showModal();break;
    case "reader":$(".reader").focus();break;
    case "share":share();break;
    case "fast":fast=!fast;b.setAttribute("aria-checked",fast);break;
    case "in":magnify(zoom*1.45);break;
    case "out":magnify(zoom/1.45);break;
    case "fit":magnify(1);break;
    case "scale":{
      scale=v;
      const panel=b.closest(".scales");
      $$("button",panel).forEach(el=>el.setAttribute("aria-pressed",el===b));
      $("p",panel).textContent=lookup[route[1]].scales[v].replace(/[\u2013\u2014]/g,", ");break;
    }
    case "filter":{
      selectedFilter=v;
      const s=D.schisms.find(s=>v==="alle"||s.scope===v);
      const target="#dijken/"+s.id;
      if(location.hash===target)navigate();else location.hash=target;break;
    }
    case "upper":case "lower":{
      const doors=$$(".levers button").map(el=>Number(el.getAttribute("aria-pressed")==="true"));
      doors[act==="upper"?0:1]^=1;
      const l=D.levels.find(l=>l.id===route[1])||D.levels[0];
      location.hash=`peil/${l.id}/${doors.join("")}`;break;
    }
    case "reset":filter=search="";navigate();$("#query").focus();break;
    case "reload":location.reload();break;
  }
});
main.addEventListener("change",ev=>{
  if(ev.target.id==="choose")location.hash=ev.target.value;
  if(ev.target.id==="branch"){filter=ev.target.value;$("#results").innerHTML=entries();}
});
main.addEventListener("input",ev=>{
  if(ev.target.id==="query"){search=ev.target.value;$("#results").innerHTML=entries();}
});
function start(){
  proof=!window.VERLAAT_DATA;
  D=proof?proofSheet():window.VERLAAT_DATA;
  try{
    lookup=Object.fromEntries([D.meta.emptyChamber,...D.sources,...D.branches,...D.orders,...D.schisms,...D.levels].map(o=>[o.id,o]));
    $("#intro").textContent=D.meta.shortIntro.replace(/[\u2013\u2014]/g,", ");
    document.body.insertAdjacentHTML("afterbegin",`<svg width="0" height="0" style="position:absolute" aria-hidden="true">${engravings()}</svg>`);
    motion();navigate();
    window.addEventListener("hashchange",navigate);
  }catch{
    main.innerHTML=`<section class="notice" role="alert"><h1>Het kaartblad ontbreekt</h1>
      <p>De gegevens zijn nog niet beschikbaar of onvolledig. Controleer of <code>data/verlaat-data.js</code> naast de atlas in de map data staat.</p>
      ${btn("reload","Opnieuw laden")}</section>`;
  }
}

// Proefdruk bij een ontbrekend tekstbestand. Alleen het kaartregister uit
// het contract en de verbindingen uit het ontwerp, nooit een tweede teksteditie.
function proofSheet(){
  const scheme=[
    ["gebeente","Het Gebeente",7,"Aardebruin","#6B4E3D","#9B7B67","Steen en Slang","steen-slang","Blijven of vervellen"],
    ["oog","Het Oog",8,"Pruisisch blauw","#274C63","#567E96","Mes en Zuur","mes-zuur","Snijden of oplossen"],
    ["hand","De Hand",6,"IJzeroker","#8F3D2E","#BA6B5B","Keten of Eed","keten-eed","Breken of binden"],
    ["adem","De Adem",9,"Koperpatina","#2F6653","#5C917D","De Open en de Gesloten Hand","open-gesloten","Eenstemmigheid of ruimte"],
    ["aangezicht","Het Aangezicht",10,"Oud goud","#7D5E2A","#B39256","Het Schisma van de Mondschijn","mondschijn","Een zelf zijn of een schepsel vrijlaten"]
  ];
  const colorFamilies=Object.fromEntries(scheme.map(([k,,,label,main,light])=>[k,{label,main,light}]));
  const names=["Houders","Traagzienden","Vervellers","Kaartmakers","Etsers","Wakers","Laatste Erfgenamen","Eedsmeden","Groefgravers","Weerstemmen","Ruimgevers","Afdalers","Zegelhoeders","Werkplaats","Vuurdieven"];
  const branches=scheme.map(([id,name,pair,,,,,dijk,motto],i)=>({
    id,name,motto,internalSchismId:"sch-"+dijk,orderIds:[],sourceIds:["src-"+(i+1),"src-"+pair]
  }));
  const orders=names.map((name,i)=>{
    const br=branches[Math.floor(i/3)];
    const id="ord-"+(i===6?"erfgenamen":name.toLowerCase());
    br.orderIds.push(id);
    return {id,name:"De "+name,branchId:br.id,practice:{},
      primarySourceIds:[[1],[1],[7],[2],[8],[2,8],[3],[6],[3,6],[4],[9],[9,4],[5],[10],[4,10]][i].map(x=>"src-"+x),
      counterSourceId:"src-"+[3,2,9,9,10,1,7,8,4,5,6,3,1,9,7][i]};
  });
  const sources=["Het Gewicht van het Ene","De Eerste Snede","Het Uur zonder Voorouders","De Derde Stem","De Duizend Blindheden van God","De Eedsmidse","De Grote Vervelling","Het Koningswater","De Grote Kramp","De Achtste Dag"].map((name,i)=>{
    const id="src-"+(i+1), br=branches.find(b=>b.sourceIds.includes(id));
    return {id,name,organ:br.name,numeral:"I II III IV V VI VII VIII IX X".split(" ")[i],branchId:br.id,colorVariant:i<5?"main":"light"};
  });
  const schisms=branches.map((b,i)=>({name:scheme[i][6],id:b.internalSchismId,question:b.motto,scope:"binnen-tak",relatedBranches:[b.id],relatedSources:b.sourceIds}));
  const pairs=[["Zweren of oplossen",[2,1]],["Nu of in de eeuwigheid",[2,0]],["Schuld of ruimte",[2,3]],["Bouwen in zuur",[4,1]],["Het Peilgeschil",[]]];
  pairs.forEach(([name,ids],i)=>schisms.push({id:Object.keys(divides)[i],name,scope:ids.length?"tussen-takken":"kolk",relatedBranches:ids.map(x=>branches[x].id),relatedSources:[]}));
  schisms.forEach(s=>s.testCase={choices:[]});
  const levels=["Slaper","Gast","Gezel","Doorgelatene","Bouwer / Jonge God","Sluiswachter"].map((name,i)=>({name,id:"lvl-"+i,waterHeight:[12,28,46,64,82,94][i]}));
  const heresies={
    vloed:{name:"Vloed",warning:"Beide deuren staan open. De peilen vallen samen en het gezichtspunt verdwijnt.",items:[]},
    stilstand:{name:"Stilstand",warning:"Beide deuren blijven dicht. De kolk slibt dicht.",items:[]}
  };
  const meta={
    coreAxiom:"Het Ene verlaat zichzelf om iets te kunnen ontmoeten. Wie leeft, staat in de kolk daartussen en mag nooit beide deuren tegelijk openen.",
    shortIntro:"Een verlaat is een kleine schutsluis. Deze kaart toont het waterland tussen het Ene en de wereld.",
    emptyChamber:{id:"de-kolk",name:"De Kolk",tagline:"De lege kamer tussen bovenpeil en benedenpeil",rules:[
      "De kamer blijft vrij van namen, beelden, stichters en leerstellingen.","Je gaat erdoorheen. Niemand blijft er.",
      "Van de ene hoofdtak naar de andere ga je door de Kolk.","Elke zeven jaar gaat de hele atlas hier in het Koningswater."
    ],peilgeschil:{title:"Het Peilgeschil",question:"Hoe ver mag de bovendeur open voordat de wereld waarin je leeft weer oplost?"}}
  };
  return {meta,branches,orders,sources,levels,schisms,heresies,colorFamilies,journeys:[],glossary:[]};
}

start();
})();
