import {deg, tau, offset, origin as O, ibn, ellipse, layers, shells} from './geometry.js'
import {eudoxus} from './eudoxus.js'

export const planets=['Mercury','Venus','Mars','Jupiter','Saturn']
export const order=['Moon','Mercury','Venus','Sun','Mars','Jupiter','Saturn']
export const solarOrder=['Mercury','Venus','Earth','Moon','Mars','Jupiter','Saturn']
export const palette={Earth:'#88cdff',Moon:'#dce6fa',Sun:'#ffd180',Mercury:'#c9b6a9',
  Venus:'#ffe2af',Mars:'#ff8d6b',Jupiter:'#eaac85',Saturn:'#daca9e'}
const sky='#9ccdfa',gold='#f4ce8f',mint='#8ee0cc'
const solarStroke={solar:true,name:'Sun’s orbit',color:'#ffbc53',width:2.35,opacity:.98}
const meanStroke={solar:true,mean:true,color:'#73e4ff',width:1.8,opacity:1,dashed:true}
const {cos,sin,hypot,atan2,sqrt,PI}=Math
// JPL Planetary Physical Parameters, sidereal periods in Julian years.
const sidereal=[.2408467,.61519726,1.8808476,11.862615,29.447498].map(y=>365.25*y)
const earthPeriod=1.0000174*365.25
const start=[147,246,169,213,320]
const apogee=[190,55,115,161,233]
const eccentric=[3,1.25,6,2.75,3+25/60]
const epicycle=[22.5,43+1/6,39.5,11.5,6.5]
// Independent deferents have no common distance unit in the Almagest.
// Lay them out by astronomical order, preserving every local ratio.
const belts={Moon:.58,Mercury:1.29,Venus:1.98,Sun:2.84,Mars:3.65,Jupiter:5.43,Saturn:7.17}
const advance=(days,P,a=0)=>tau*days/P+deg*a
const direction=(a,b=O)=>atan2(a[1]-b[1],a[0]-b[0])
const dist=(a,b=O)=>hypot(a[0]-b[0],a[1]-b[1])
const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const resize=(p,f)=>p.map(x=>x*f)
const translated=(a,b)=>[a[0]+b[0],a[1]+b[1]]
const sex=(...digits)=>digits.reduceRight((r,n)=>n+r/60,0)
// Almagest IV.3 and IX.3. The first two planetary entries are the
// motions in anomaly. The other three are motions in longitude.
export const almagest={
  sun:sex(0,59,8,17,13,12,31),
  moon:sex(13,10,34,58,33,30,30), lunarAnomaly:sex(13,3,53,56,17,51,59),
  mean:[sex(3,6,24,6,59,35,50),sex(0,36,59,25,53,11,28),
    sex(0,31,26,36,53,51,33),sex(0,4,59,14,26,46,31),sex(0,2,0,33,31,28,51)]
}
const sunAngle=t=>deg*(341+t*almagest.sun)
const islamicSun=t=>341*deg+ibn(t).sun
// Penchèvre, pp. 455, 476 and 483. Rates are degrees per 365-day
// Persian year. Mercury and Venus use anomaly relative to the mean Sun.
const ibnRate=[sex(1133,57,1),sex(225,1,48,41),sex(191,17,11),sex(30,20,33),sex(12,13,40)]
const ibnApogee=[212,77,137,180,254].map(d=>sex(d,52))
const ibnApsis=(i,t)=>deg*(ibnApogee[i]+t/(60*365))
export const mercuryPhase=t=>PI+2*(islamicSun(t)-ibnApsis(0,t))
const sign=(p,v)=>translated(p,resize(v,-1))

// Intersection of the positive ray from q at angle a and the circle centred on c.
function ray(q,a,c,r){
  const [x,y]=sign(q,c),k=x*cos(a)+y*sin(a)
  return offset(q,sqrt(k*k+r*r-x*x-y*y)-k,a)
}

export function classicalPlanet(key,i,t){
  const l=key==='ibn'?islamicSun(t):sunAngle(t)
  const rate=key==='ibn'?ibnRate[i]/365:almagest.mean[i]
  const p=deg*(start[i]+t*rate)+(i<2?l-341*deg:0)
  const a=key==='ibn'?ibnApsis(i,t):(apogee[i]+t/(365*100))*deg
  const u=i<2?l:p, v=i<2?p:l, delta=u-a
  const e=eccentric[i], r=key==='ibn'&&i<2?[sex(22,46),sex(43,33)][i]:epicycle[i]
  let centre,carrier,equant,crank,first,second
  if(key==='ptolemy'){
    if(i===0){
      equant=offset(O,e,a)
      crank=offset(O,2*e,a)
      centre=offset(crank,e,a-delta)
    }else{
      centre=offset(O,e,a)
      equant=offset(O,2*e,a)
    }
    carrier=ray(equant,u,centre,60)
  }else{
    first=offset(O,60,u)
    const r2=[4+5/60,1+41/60][i]??1.5*e
    const r3=[55/60,26/60][i]??.5*e
    second=offset(first,r2,a)
    carrier=offset(second,r3,a+2*delta+(i===0?0:PI))
    centre=O
  }
  const base=offset(carrier,r,v)
  const pair=key==='ibn'&&i===0?libration(base,v,delta,33/60):null
  return {centre,carrier,equant,crank,first,second,base,pair,body:pair?.end||base,r,e,u,v}
}

function libration(base,v,d,r){
  const pivot=offset(base,r,v+PI+2*d)
  return {pivot,end:offset(pivot,r,v+PI-2*d)}
}

// Draw the enclosing circle as well as the two equal rotating arms.
// Relative to the direction of the diameter, the arms are mirror images.
// Their transverse components cancel, so the endpoint stays on the diameter.
function rollingPair(g,base,pivot,end,title='Rolling guide'){
  g.guide(base,2*dist(base,pivot),title)
  g.arm(base,pivot,'First rolling circle')
  g.arm(pivot,end,'Second rolling circle')
}

export function lunar(key,t){
  if(key==='ibn'){
    const {carrier,second,moon}=ibn(t)
    const rotate=p=>offset(O,dist(p),direction(p)+341*deg)
    return {centre:O,carrier:rotate(carrier),second:rotate(second),moon:rotate(moon)}
  }
  if(key==='ptolemy'){
    const m=(219+t*almagest.moon)*deg,d=m-sunAngle(t),a=(90+t*almagest.lunarAnomaly)*deg
    const centre=offset(O,10+19/60,m-2*d),pole=resize(centre,-1)
    const carrier=ray(O,m,centre,49+41/60)
    const moon=offset(carrier,5.25,direction(carrier,pole)-a)
    return {centre,pole,carrier,moon}
  }
  const early=key==='commentariolus'
  const m=advance(t,27.32166,219),d=m-(early?advance(t,earlyYear,341):(341+t*annualRate/365)*deg),a=advance(t,27.55455,90)
  const carrier=offset(O,60,m)
  const firstRadius=early?60*19/180:sex(6,34,55,12)
  const secondRadius=early?firstRadius/4.75:sex(1,25,19,12)
  const second=offset(carrier,firstRadius,m-a)
  return {centre:O,carrier,second,moon:offset(second,secondRadius,m-a+PI+2*d)}
}

function moonSystem(s,key,t,earth,R){
  const {centre,pole,carrier,second,moon}=lunar(key,t)
  const f=p=>translated(earth,resize(p,R/60))
  const m=s.group('Moon'),pt=key==='ptolemy'
  if(pt){
    m.ring(earth,R*(10+19/60)/60,'Crank',true)
    m.line([f(pole),earth,f(centre)],true)
    m.line([f(pole),f(carrier)],true)
    m.joint(f(pole),'Opposite point')
    m.joint(f(centre),'Moving centre')
  }
  m.ring(f(centre),pt?R*(49+41/60)/60:R,'Deferent')
  m.arm(earth,f(carrier))
  if(second){
    m.arm(f(carrier),f(second),'First epicycle')
    m.arm(f(second),f(moon),'Second epicycle')
  }else m.arm(f(carrier),f(moon),'Epicycle')
  m.body(f(moon))
  m.frame(earth,R*1.33)
}

// In these two geometries the mean Sun is a point on a circle centred
// on Earth. Its uniform longitude is L. The actual solar position follows
// from that point, not from an independently chosen oval or circle.
export function indianSun(L,R=1){
  const a=78*deg,k=3/80,d=L-a
  const K=(k*cos(d)+sqrt(1-(k*sin(d))**2))/(1-k*k)
  const mean=offset(O,R,L)
  return {mean,sun:offset(mean,R*k*K,a),K}
}

export function ibnSun(L,R,a){
  const mean=offset(O,R,L)
  const second=offset(mean,R*(4+37/60)/60,a)
  return {mean,second,sun:offset(second,R*2.5/60,2*L-a)}
}

function solarComparison(s,R,L,at){
  const current=at(L)
  // Display the path at the current apsidal angle, just as for a
  // deferent. Include the very point used to locate the globe.
  const points=sample(512,u=>u===.5?current.sun:at(L+tau*(u-.5)).sun)
  points[points.length-1]=points[0]
  const path={owner:'Sun',points,...solarStroke,name:'True Sun’s orbit'}
  const circle={owner:'Sun',centre:O,radius:R,...meanStroke,name:s.detail==='Sun'?'Mean Sun’s orbit':''}
  s.paths.push(path)
  s.rings.push(circle)
  const marker={owner:'Sun',position:current.mean,name:'Mean Sun',color:meanStroke.color,meanSun:true}
  s.joints.push(marker)
  s.solarComparison={circle,path,marker}
  return current
}

function classical(s,key,t){
  s.group('Earth').body(O)
  moonSystem(s,key,t,O,belts.Moon)
  const sol=s.group('Sun'), R=belts.Sun, a=(key==='ibn'?79.2+t/21900:65.5)*deg, l=key==='ibn'?islamicSun(t):sunAngle(t)
  if(key==='ibn'){
    const {mean:carrier,second:b,sun}=solarComparison(s,R,l,angle=>ibnSun(angle,R,a))
    sol.arm(O,carrier)
    sol.arm(carrier,b,'First epicycle')
    sol.arm(b,sun,'Second epicycle')
    sol.body(sun)
  }else{
    const centre=offset(O,R/24,a)
    sol.ring(centre,R,'Sun’s orbit')
    sol.joint(centre,'Orbit centre')
    sol.body(offset(centre,R,l))
  }
  sol.frame(O,R*1.23)
  planets.forEach((name,i)=>{
    const g=s.group(name), R=belts[name], scale=R/60
    const f=p=>resize(p,scale)
    const {centre,carrier,equant,crank,first,second,body,r,base,pair}=classicalPlanet(key,i,t)
    g.ring(f(centre),R,'Deferent')
    if(equant){
      if(crank){
        g.ring(f(crank),3*scale,'Crank',true)
        g.line([f(crank),f(centre)])
      }
      g.joint(f(centre),'Centre')
      g.joint(f(equant),'Equant',gold)
      g.line([O,f(equant),f(carrier)],true,gold)
    }else{
      g.arm(O,f(first))
      g.arm(f(first),f(second),'First epicycle')
      g.arm(f(second),f(carrier),'Second epicycle')
    }
    g.arm(f(carrier),f(base),equant?'Epicycle':'Planetary epicycle')
    if(pair)rollingPair(g,f(base),f(pair.pivot),f(body))
    if(g.selected){
      g.line([O,f(body)],true,sky)
      const span=i<2?[116,584][i]:[0,0,560,430,405][i]
      g.line(sample(201,u=>f(classicalPlanet(key,i,t-span*(1-u)).body)))
    }
    g.body(f(body))
    g.frame(O,R*(1.17+r/60))
  })
}

// Physical boundaries in terrestrial radii in the Planetary Hypotheses,
// a separate construction from the angular tables of the Almagest.
export const limits={Moon:[33,64],Mercury:[64,166],Venus:[166,1079],Sun:[1160,1260],
  Mars:[1260,8820],Jupiter:[8820,14187],Saturn:[14187,19865]}
function nested(s,t,inner){
  // Use the Almagest ONLY for the angular bearing of a marker. The edge
  // of a shell is a distance bound, not an instantaneous distance.
  classical(s,'ptolemy',t)
  const positions=Object.fromEntries(s.bodies.map(b=>[b.name,b.position]))
  s.rings=[];s.paths=[];s.joints=[];s.bodies=[]
  const outer=inner?1260:19865
  s.extent=s.baseExtent=5.2;s.actual=true
  s.group('Earth').body(O)
  const edges=new Set()
  for(const name of order){
    const [lo,hi]=limits[name]
    if(hi>outer)continue
    for(const r of [lo,hi])if(!edges.has(r)){
      edges.add(r)
      s.rings.push({centre:O,owner:name,radius:r/outer*4.8,color:palette[name]+'aa',dashed:r===lo,
        ...(name==='Sun'?{...solarStroke,name:r===hi?'Sun’s shell':''}:{})})
    }
    s.group(name).body(offset(O,hi/outer*4.8,direction(positions[name])))
  }
}

const rev=[17937048,7022268,2296864,364180,146612]
const year=365.25868
const scales=[.375,.725,1/.65,1/.194,1/.106]
const display=[.56,.96,1.94,2.97,4.06]

// The two-step construction of Tantrasangraha, reduced to a plane.
// The mean Sun carries the planetary circles. The small radius follows K.
// Ratios from Tantrasangraha II, §§2.26–28 of the 2011 translation.
// Its equations (2.170), (2.180) and the Mercury discussion resolve
// three entries transcribed differently in the appendix tables.
export function indian(t,i){
  const a=deg*[220,80,127,172,240][i], l=advance(t,year*4320000/rev[i],start[i])
  const sun=advance(t,year,161)
  const manda=x=>{
    const k=Math.abs(sin(x-a))
    return [1/6,1/(14+3438*k/240),(7+k)/39,(7+k)/82,39/320][i]
  }
  const sighra=x=>{
    const k=Math.abs(sin(x-sun))
    return [31-2*k,59-2*k,53-2*k,16-k,9-k][i]/80
  }
  const q=manda(l)
  const K=(q*cos(l-a)+sqrt(1-(q*sin(l-a))**2))/(1-q*q)
  const mean=offset(O,1,l),corrected=offset(mean,q*K,a)
  const ratio=sighra(direction(corrected))
  const out={mean,corrected,K,q,ratio,period:year*4320000/rev[i]}
  if(i>=2){
    // The tabular algorithm for the outer planets, distinct from the
    // two-step geometrical construction. The first two corrections are
    // halved. The third is applied to the original mean longitude.
    const m=x=>-Math.asin(manda(x)*sin(x-a))
    const h=x=>atan2(sighra(x)*sin(sun-x),1+sighra(x)*cos(sun-x))
    const p1=l+m(l)/2,p2=p1+h(p1)/2,p3=l+m(p2),p4=p3+h(p3)
    out.steps=[l,p1,p2,p3,p4]
  }
  return out
}

function corrections(s,t){
  const group=s.group('Mars')
  const {steps}=indian(t,2)
  // The tabular figure shows directions only. The Sun contributes
  // its mean longitude to the second and fourth corrections.
  const solarAngle=offset(O,3.81,advance(t,year,161))
  s.paths.push({owner:'Sun',points:[O,solarAngle],dashed:true,color:meanStroke.color})
  s.joints.push({owner:'Sun',position:solarAngle,meanSun:true,name:'Mean Sun',color:meanStroke.color})
  const labels=['Mean Mars','Half manda','Half śīghra','Full manda','Mars']
  const colors=['#d2dfec',gold,sky,gold,sky]
  s.extent=s.baseExtent=4
  s.group('Earth').body(O)
  for(let i=0;i<5;i++){
    const radius=1.1+i*.62
    const position=offset(O,radius,steps[i]),color=colors[i]
    s.rings.push({owner:'Mars',centre:O,radius,color:color+'4a'})
    s.paths.push({owner:'Mars',points:[O,position],color,dashed:i!==4})
    if(i===4)group.body(position)
    else s.joints.push({owner:'Mars',position,color,name:labels[i]})
    if(i>0){
      const from=steps[i===3?0:i-1]
      s.paths.push({owner:'Mars',color,points:sample(52,u=>offset(O,radius,from+(steps[i]-from)*u))})
    }
  }
}

// Commentariolus, Rosen translation, pp. 2–7. Earth’s orbital radius
// is 25. The text quotes approximate periods in years and months, with
// 88 days explicitly for Mercury. The orientations illustrate the fixed
// apsidal lines. Venus and the displaced Sun share one direction.
const earlyYear=365+6/24+10/1440
const earlyRadii=[
  [9.4,sex(1,41),sex(0,34)],
  [18,.75,.25],
  [38,sex(5,34),sex(1,51)],
  [130+5/12,sex(10,6),sex(3,22)],
  [230+5/6,sex(19,41),sex(6,34)]
]
// Resolve the star references on a common longitude scale with the
// Almagest catalogue in Rosen's notes 13, 54–56 and 87. The brighter
// star in the head of Gemini is tentatively identified as Pollux.
const earlyApsis=[sex(176,40)+14.5,sex(86,40)-10,122.5-6.5,144.5+8,sex(264,50)]
const earlyPeriods=[88,earlyYear*9/12,earlyYear*29/12,12*earlyYear,30*earlyYear]
function earlyCopernicus(s,t,exact){
  const R=exact?1:1.28
  const L=advance(t,earlyYear,341)
  const centre=offset(O,-R/25,earlyApsis[1]*deg)
  const earth=offset(centre,R,L+PI)
  const annual=s.group('Earth')
  s.group('Sun').body(O)
  annual.ring(centre,R,'Annual circle')
  annual.joint(centre,'Annual centre')
  annual.line([O,centre],true,sky)
  annual.arm(centre,earth)
  annual.body(earth)
  annual.frame(centre,R*1.33)
  moonSystem(s,'commentariolus',t,earth,exact?.18:.22)
  planets.forEach((name,i)=>{
    const g=s.group(name)
    const [main,first,second]=earlyRadii[i]
    const unit=exact?1/25:display[i]/main
    const radius=unit*main
    const a=earlyApsis[i]*deg,l=advance(t,earlyPeriods[i],start[i])
    const point=offset(centre,radius,l)
    g.ring(centre,radius,'Deferent')
    g.arm(centre,point)
    let carrier=point
    // In the early model Mercury's radial oscillation precedes the
    // nested epicycles. In the later work it is at the end of the chain.
    if(i===0){
      const pair=libration(point,l,L-a,unit*14.5/60)
      rollingPair(g,point,pair.pivot,pair.end)
      carrier=pair.end
    }
    const pivot=offset(carrier,first*unit,a)
    const position=offset(pivot,second*unit,2*(i<2?L:l)-a+(i===0?0:PI))
    g.arm(carrier,pivot,'First epicycle')
    g.arm(pivot,position,'Second epicycle')
    g.body(position)
    if(g.selected)g.line([earth,position],true,sky)
    g.frame(centre,radius*1.43)
  })
}

// De revolutionibus III.20–22. Two eccentric vectors may equivalently
// be added at the edge of the annual circle as epicycles. Copernicus's
// figures for the simple anomaly and mean apogee refer to his own time.
// Rates in degrees per Egyptian year, Aarhus tables 5.13–19. The
// relative angular rate is added for Venus and subtracted for the outer
// planets. Mercury's rate, apogee and apsidal drift are from V.1, V.30.
const annualRate=sex(359,44,49,7,4)
const parallax=[3*360+sex(53,56,46,54,40),sex(225,1,45,3,40),-sex(168,28,30,36,4),-sex(329,25,8,15,6),-sex(347,32,3,9,40)]
const copApsis=[211.5,sex(48,20),sex(119,40),159,sex(240,21)]
const copDrift=[1/63,0,0,sex(0,0,12),sex(0,0,36)]
export function annual(t,R=1){
  const L=(341+t*annualRate/365)*deg
  const a=PI+(sex(71,32)+t*sex(0,0,24,20,14)/365)*deg
  const phi=advance(t,3434*365,sex(165,39))
  const first=offset(O,R*.0369,a)
  const centre=offset(first,R*.0048,a-phi)
  const point=offset(O,R,L+PI)
  return {L,first,centre,point,pivot:translated(point,first),earth:translated(point,centre)}
}

// Both paths lie in a plane in the 1588 diagram. Intersect the Sun's
// circle (centred on Earth) with Mars's circle (centred on the Sun).
export function crossingPoints(sun,r){
  const R=dist(sun),x=R-r*r/(2*R),y=Math.sqrt(R*R-x*x)
  if(!Number.isFinite(y))return []
  return [y,-y].map(v=>[(sun[0]*x-sun[1]*v)/R,(sun[1]*x+sun[0]*v)/R])
}

function relative(s,key,t,exact){
  const cop=key==='copernicus',cap=key==='capella',nila=key==='nilakantha'
  const R=exact?1:cap?1.48:1.28
  const orbit=cop?annual(t,R):null
  const L=cop?orbit.L:advance(t,nila?year:earthPeriod,161)
  const correctedSun=nila?solarComparison(s,R,L,angle=>indianSun(angle,R)):null
  const meanSun=cop?orbit.centre:nila?correctedSun.mean:offset(O,R,L)
  const earth=cop?orbit.earth:O
  const earthGroup=s.group('Earth'),sol=s.group('Sun')
  earthGroup.body(earth)
  const central=cop?earthGroup:sol
  if(cop){
    central.ring(O,R,'Annual circle')
    central.arm(O,orbit.point)
    central.arm(orbit.point,orbit.pivot,'First epicycle')
    central.arm(orbit.pivot,earth,'Second epicycle')
    central.joint(meanSun,'Annual centre',gold)
    if(central.selected)central.line([O,meanSun,earth],true,sky)
  }else if(!nila)central.ring(O,R,'Sun’s orbit')
  if(nila){
    // The radius of this correction circle changes with solar distance.
    // The direction of the short arm stays parallel to the line of apsides.
    if(!s.detail||sol.selected)sol.arm(meanSun,correctedSun.sun,'Solar correction')
    else s.paths.push({owner:'Sun',points:[meanSun,correctedSun.sun],color:'#effcff',width:1.4})
    sol.body(correctedSun.sun)
  }else sol.body(cop?O:meanSun)
  central.frame(O,1.33*R)
  if(cop)moonSystem(s,key,t,earth,exact?.18:.22)
  else{
    const m=s.group('Moon')
    const lunar=advance(t,nila?year*4320000/57753320:27.32,55)
    const moon=offset(O,.23,lunar)
    m.ring(O,.23,'Lunar circle')
    if(nila){
      const a=advance(t,year*4320000/488122)
      const q=7/80,d=lunar-a
      const K=(q*cos(d)+sqrt(1-(q*sin(d))**2))/(1-q*q)
      const end=offset(moon,.23*K*q,a)
      m.arm(moon,end,'Lunar correction')
      m.body(end)
    }else m.body(moon)
    m.frame(O,.43)
  }
  planets.forEach((name,i)=>{
    const g=s.group(name)
    let centre=cap&&i>=2?O:meanSun
    const a=(cop?copApsis[i]+t*copDrift[i]/365:apogee[i])*deg
    const l=cop?(start[i]+t*(annualRate+parallax[i])/365)*deg:advance(t,sidereal[i],start[i])
    const actual=cop?[.3763,.7193,10000/6580,10000/1916,10000/1090][i]:nila?scales[i]:[.3871,.7233,1.5237,5.2029,9.5367][i]
    const radius=exact?actual:(cap?[.46,.91,2.67,3.45,4.20]:display)[i]
    let position
    if(nila){
      const {mean,corrected,ratio}=indian(t,i)
      const factor=radius*(i<2?ratio:1/ratio)/scales[i]
      const point=translated(centre,resize(mean,factor))
      position=translated(centre,resize(corrected,factor))
      g.ring(centre,factor,'Mean orbit')
      g.arm(point,position,'Manda correction')
      if(g.selected){
        g.line([O,meanSun,position,O],true,sky)
        g.joint(point,'Mean position')
      }
    }else if(cop&&i===0){
      // V.25–27. On the scale where Earth’s radius is 10,000,
      // Mercury’s radius oscillates from 3,573 to 3,953.
      const unit=radius/3763
      const fixed=offset(meanSun,736*unit,a)
      centre=offset(fixed,212*unit,2*L-a)
      g.joint(fixed,'Offset centre')
      if(g.selected)g.line([meanSun,fixed],true,sky)
      g.arm(fixed,centre,'Moving centre')
      const base=offset(centre,radius,l)
      const pair=libration(base,l,L-a,95*unit)
      g.ring(centre,radius,'Mercury’s circle')
      g.arm(centre,base)
      rollingPair(g,base,pair.pivot,pair.end,'Mercury’s epicyclet')
      position=pair.end
    }else if(cop&&i===1){
      // V.22. Venus uses an eccentric with a centre turning twice a
      // year. The two offsets have their minimum sum at the apsides.
      const unit=radius/7193
      const fixed=offset(meanSun,246*unit,a)
      centre=offset(fixed,104*unit,2*L-a+PI)
      g.joint(fixed,'Offset centre')
      g.line([meanSun,fixed],true,sky)
      g.arm(fixed,centre,'Moving centre')
      g.ring(centre,radius,'Venus’s circle')
      position=offset(centre,radius,l)
      g.arm(centre,position)
    }else if(cop){
      const mainOffset=[0,0,1460,687,854][i]
      const epicyclet=[0,0,500,229,285][i]
      const unit=radius/10000
      centre=offset(meanSun,unit*mainOffset,a)
      const carrier=offset(centre,radius,l)
      position=offset(carrier,unit*epicyclet,2*l-a+PI)
      g.ring(centre,radius,'Deferent')
      g.arm(centre,carrier)
      g.joint(centre,'Offset centre')
      g.arm(carrier,position,'Small epicycle')
    }else{
      position=offset(centre,radius,l)
      g.ring(centre,radius,name+'’s orbit')
    }
    if(g.selected&&!nila)g.line([earth,position],true,sky)
    g.body(position)
    g.frame(centre,radius*1.43)
  })
  if(key==='tycho'&&(!s.detail||['Mars','Sun'].includes(s.detail))){
    const r=exact?1.5237:display[2]
    if(s.detail==='Sun'){
      s.rings.push({owner:'Mars',centre:meanSun,radius:r,color:palette.Mars+'d0',name:'Mars’s path'})
    }
    if(s.detail){
      s.centre=resize(meanSun,.7)
      s.extent=s.baseExtent=1.13*Math.max(R*1.7,.3*R+r)
    }
    for(const [i,position] of crossingPoints(meanSun,r).entries())
      s.joints.push({position,color:'#ffd993',name:'Crossing '+(i?'B':'A'),crossing:true})
  }
}

function ellipses(s,t){
  s.group('Sun').body(O)
  const names=['Mercury','Venus','Earth','Mars','Jupiter','Saturn']
  const actual=[.3871,.7233,1,1.5237,5.2029,9.5367]
  names.forEach((name,i)=>{
    const e=[.2056,.00678,.0167,.0934,.0484,.0539][i]
    const a=[77.46,131.6,102.94,336.04,14.73,92.6][i]*deg
    const P=i===2?earthPeriod:sidereal[i<2?i:i-1]
    const r=s.actual?actual[i]:[.47,.86,1.2,1.83,2.76,3.57][i]
    const point=days=>{
      const [x,y]=ellipse(days+[.3,.7,.5,0,.88,.39][i]*P,e,P)
      return [r*(x*cos(a)-y*sin(a)),r*(y*cos(a)+x*sin(a))]
    }
    const g=s.group(name)
    g.line(sample(192,u=>point(P*u)))
    if(s.areas&&(g.selected||(!s.detail&&name==='Mars'))){
      const span=name==='Mars'?60:P/10
      for(const [d,c] of [[t,gold],[t-P/2,sky]]){
        const arc=sample(48,u=>point(d-span*(1-u)))
        g.line([O,...arc,O],false,c,c+'42')
      }
      g.joint(offset(O,-2*e*r,a),'Second focus')
    }
    g.body(point(t));g.frame(offset(O,-e*r,a),r*1.26)
    if(i===2){
      const m=s.group('Moon')
      m.ring(point(t),.17,'Moon’s orbit')
      m.body(offset(point(t),.17,advance(t,27.32)))
      m.frame(point(t),.32)
    }
  })
}

function solids(s){
  s.solids=[];s.shells=[]
  let r=1
  s.group('Sun').body(O,4)
  for(let i=0;i<6;i++){
    const name=shells[i],color=palette[name]
    s.shells.push({centre:O,radius:r,color,name:''})
    const g=s.group(name)
    g.ring(O,r,'',true)
    g.body(offset(O,r,[.73,3.12,1.69,3.92,5.67,.38][i]),i<2?6:3)
    if(i===5)break
    const {vertices,faces,ratio}=layers[i]
    s.solids.push({vertices:vertices.map(v=>resize(v,r)),faces,color:[gold,sky,palette.Mars,mint,'#c8acff'][i]})
    r*=ratio
  }
}

// Keep the moving centre, Earth and the complete annual solar path in
// frame when inspecting a planet. The minimal enclosing disc of the two
// padded circles avoids pulling back farther than the geometry requires.
function includeSolarOrbit(s){
  if(!s.detail||!s.solarExtent)return
  const solar=s.solarExtent,planet=s.extent,d=dist(s.centre)
  if(planet>=solar+d)return
  if(solar>=planet+d){
    s.centre=O
    s.extent=solar
  }else{
    s.extent=(d+solar+planet)/2
    s.centre=resize(s.centre,(s.extent-solar)/d)
  }
  s.baseExtent=s.extent
}

export function sceneFor(state,model){
  const {key,value:t,mode}=state
  const choice=model.options[mode]
  const detail=key!=='kepler'&&palette[choice]?choice:''
  const actual=choice==='Orbit ratios'
  const extent=key==='kepler'?1.07:actual?11.1:({eudoxus:mode===1?6.6:5.88,ptolemy:8.65,ibn:8.65,capella:4.55,commentariolus:4.84,copernicus:4.84,ellipse:4.12})[key]||5.88
  const s={bodies:[],rings:[],joints:[],paths:[],centre:O,extent,baseExtent:extent,detail,actual,areas:!!state.areas}
  s.group=name=>{
    const color=palette[name],selected=name===detail,show=!detail||selected
    return {
      selected,
      frame(centre,radius){
        if(name==='Sun')s.solarExtent=radius
        if(selected){s.centre=centre;s.extent=radius;s.baseExtent=Math.min(extent,radius*1.4)}
      },
      body(position,size){if(show||(key==='tycho'&&detail==='Sun'&&name==='Mars')||name==='Earth'||name==='Sun'||(name==='Moon'&&detail==='Earth'))s.bodies.push({name,position,color,size,caption:name==='Sun'&&s.solarComparison?'True Sun':name})},
      ring(centre,radius,title,dashed=false){
        if(name==='Sun')s.rings.push({owner:name,centre,radius,...solarStroke})
        else if(show)s.rings.push({owner:name,centre,radius,color:color+'ad',name:selected?title:'',dashed})
      },
      line(points,dashed=false,c=color,fill){
        if(name==='Sun'&&key==='eudoxus'&&!dashed)s.paths.push({owner:name,points,...solarStroke})
        else if(show)s.paths.push({owner:name,points,color:c,dashed,fill})
      },
      joint(position,title,c=color){
        if(selected)s.joints.push({owner:name,position,color:c,name:title})
      },
      guide(centre,radius,title){
        if(show)s.rings.push({owner:name,epicycle:true,guide:true,title,centre,radius,color,name:'',dashed:true})
      },
      arm(from,to,title){
        if(!show)return
        const epicycle=!!title&&title!=='Moving centre'
        const attributes={owner:name,epicycle,title,movingCentre:title==='Moving centre',rolling:/rolling/.test(title),correction:/correction/.test(title)}
        if(title)s.rings.push({...attributes,centre:from,radius:dist(from,to),color:selected?gold:color,name:selected?title:'',dashed:false})
        if(title||selected){
          s.paths.push({...attributes,points:[from,to],color:title?gold:color+'a0',dashed:!title})
          if(title&&from!==s.solarComparison?.marker.position)s.joints.push({owner:name,epicycle,position:from,color,name:''})
        }
      }
    }
  }
  if(key==='eudoxus')eudoxus(s,t,choice==='Daily rotation')
  else if(key==='ptolemy'&&mode>=8)nested(s,t,mode===9)
  else if(key==='ptolemy'||key==='ibn')classical(s,key,t)
  else if(key==='nilakantha'&&choice==='Mars in four steps')corrections(s,t)
  else if(key==='commentariolus')earlyCopernicus(s,t,actual)
  else if(key==='kepler')solids(s)
  else if(key==='ellipse')ellipses(s,t)
  else relative(s,key,t,actual)
  includeSolarOrbit(s)
  if(state.focus){
    const target=s.bodies.find(b=>b.name===state.focus)
    if(target){
      if(actual)s.baseExtent=3
      if(!detail&&['Moon','Earth'].includes(state.focus))s.baseExtent=Math.min(s.baseExtent,1.8)
      s.centre=target.position;s.extent=s.baseExtent/6
    }
  }
  return s
}
