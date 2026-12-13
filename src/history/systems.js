import {deg, tau, offset, origin as O, ibn, ellipse, layers, shells} from './geometry.js'

export const planets=['Mercury','Venus','Mars','Jupiter','Saturn']
export const order=['Moon','Mercury','Venus','Sun','Mars','Jupiter','Saturn']
export const solarOrder=['Mercury','Venus','Earth','Moon','Mars','Jupiter','Saturn']
export const palette={Earth:'#88cdff',Moon:'#dce6fa',Sun:'#ffd180',Mercury:'#c9b6a9',
  Venus:'#ffe2af',Mars:'#ff8d6b',Jupiter:'#eaac85',Saturn:'#daca9e'}
const sky='#9ccdfa',gold='#f4ce8f',mint='#8ee0cc'
const {cos,sin,hypot,atan2,sqrt,PI}=Math
const period=[87.97,224.70,686.98,4332.59,10759.2]
const start=[147,246,169,213,320]
const apogee=[190,55,115,161,233]
const eccentric=[3,1.25,6,2.75,3+25/60]
const epicycle=[22.5,43+1/6,39.5,11.5,6.5]
// Independent deferents have no common distance unit in the Almagest.
// Lay them out by astronomical order, preserving every local ratio.
const belts={Moon:.39,Mercury:.95,Venus:1.51,Sun:2.01,Mars:2.67,Jupiter:3.76,Saturn:4.66}
const advance=(days,P,a=0)=>tau*days/P+deg*a
const direction=(a,b=O)=>atan2(a[1]-b[1],a[0]-b[0])
const dist=(a,b=O)=>hypot(a[0]-b[0],a[1]-b[1])
const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const resize=(p,f)=>p.map(x=>x*f)
const translated=(a,b)=>[a[0]+b[0],a[1]+b[1]]
const sunAngle=t=>advance(t,365.25,341)
const islamicSun=t=>341*deg+ibn(t).sun
const sign=(p,v)=>translated(p,resize(v,-1))

// Intersection of the positive ray from q at angle a and the circle centred on c.
function ray(q,a,c,r){
  const [x,y]=sign(q,c),k=x*cos(a)+y*sin(a)
  return offset(q,sqrt(k*k+r*r-x*x-y*y)-k,a)
}

export function classicalPlanet(key,i,t){
  const l=key==='ibn'?islamicSun(t):sunAngle(t)
  const p=i===2?deg*(169+t*.52405971135545):advance(t,period[i],start[i])
  const a=apogee[i]*deg, u=i<2?l:p, v=i<2?p:l
  const e=eccentric[i], r=key==='ibn'&&i===0?22+46/60:epicycle[i], delta=u-a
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

export function lunar(key,t){
  if(key==='ibn'){
    const {carrier,second,moon}=ibn(t)
    const rotate=p=>offset(O,dist(p),direction(p)+341*deg)
    return {centre:O,carrier:rotate(carrier),second:rotate(second),moon:rotate(moon)}
  }
  const m=advance(t,27.32166,219),d=m-sunAngle(t),a=advance(t,27.55455,90)
  if(key==='ptolemy'){
    const centre=offset(O,10+19/60,m-2*d),pole=resize(centre,-1)
    const carrier=ray(O,m,centre,49+41/60)
    const moon=offset(carrier,5.25,direction(carrier,pole)-a)
    return {centre,pole,carrier,moon}
  }
  const carrier=offset(O,60,m)
  const second=offset(carrier,6+34/60+55/3600,m-a)
  return {centre:O,carrier,second,moon:offset(second,1+25/60+19/3600,m-a+PI+2*d)}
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

function classical(s,key,t){
  s.group('Earth').body(O)
  moonSystem(s,key,t,O,belts.Moon)
  const sol=s.group('Sun'), R=belts.Sun, a=65.5*deg, l=key==='ibn'?islamicSun(t):sunAngle(t)
  if(key==='ibn'){
    const carrier=offset(O,R,l)
    const b=offset(carrier,R*(4+37/60)/60,a)
    const sun=offset(b,R*2.5/60,2*l-a)
    sol.ring(O,R,'Deferent')
    sol.arm(O,carrier)
    sol.arm(carrier,b,'First epicycle')
    sol.arm(b,sun,'Second epicycle')
    sol.body(sun)
  }else{
    const centre=offset(O,R/24,a)
    sol.ring(centre,R,'Solar circle')
    sol.joint(centre,'Centre')
    sol.body(offset(centre,R,l))
  }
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
    if(pair){
      g.arm(f(base),f(pair.pivot),'First rolling circle')
      g.arm(f(pair.pivot),f(body),'Second rolling circle')
    }
    if(g.selected){
      g.line([O,f(body)],true,sky)
      const span=i<2?[116,584][i]:[0,0,560,430,405][i]
      g.line(sample(201,u=>f(classicalPlanet(key,i,t-span*(1-u)).body)))
    }
    g.body(f(body))
    g.frame(O,R*(1.17+r/60))
  })
}

const rev=[17937048,7022268,2296864,364180,146612]
const year=365.25868
const scales=[.368,.725,1/.656,1/.194,1/.106]
const display=[.45,.86,1.83,2.74,3.57]

// The two-step construction of Tantrasangraha, reduced to a plane.
// The mean Sun carries the planetary circles. The small radius follows K.
export function indian(t,i){
  const a=deg*apogee[i], l=advance(t,year*4320000/rev[i],start[i])
  const k=Math.abs(sin(l-a)), q=[1/6,1/(14+3438*k/240),(7+k)/39,(7+k)/82,39/360][i]
  const K=(q*cos(l-a)+sqrt(1-(q*sin(l-a))**2))/(1-q*q)
  const mean=offset(O,1,l),corrected=offset(mean,q*K,a)
  const diff=Math.abs(sin(direction(corrected)-advance(t,year,161)))
  const ratio=[(31-2*diff)/80,(59-2*diff)/80,(7+diff)/39,(16-diff)/80,(9-diff)/80][i]
  return {mean,corrected,K,q,ratio,period:year*4320000/rev[i]}
}

function relative(s,key,t,exact){
  const cop=key==='copernicus',cap=key==='capella',nila=key==='nilakantha'
  const P=nila?year:365.25,L=advance(t,P,cop?341:161)
  const R=exact?1:cap?1.48:1.1
  const meanSun=cop?O:offset(O,R,L)
  const earth=cop?offset(O,R,L+PI):O
  const earthGroup=s.group('Earth'),sol=s.group('Sun')
  earthGroup.body(earth)
  const central=cop?earthGroup:sol
  central.ring(O,R,cop?'Earth’s orbit':'Solar circle')
  if(nila){
    const k=3/80, d=L-65.5*deg
    const K=(k*cos(d)+sqrt(1-(k*sin(d))**2))/(1-k*k)
    const sun=offset(meanSun,k*K*R,65.5*deg)
    sol.arm(meanSun,sun,'Solar correction')
    sol.joint(meanSun,'Mean Sun',gold)
    sol.body(sun)
  }else sol.body(meanSun)
  central.frame(O,1.33*R)
  if(cop)moonSystem(s,key,t,earth,.18)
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
    const a=apogee[i]*deg
    const l=advance(t,cop?[88,225,365.25*1.88,365.25*11.86,365.25*29.46][i]:period[i],start[i])
    const actual=cop?[(22+35/60)/60,.723,10000/6580,10000/1916,10000/1090][i]:nila?scales[i]:[.3871,.7233,1.5237,5.2029,9.5367][i]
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
        g.joint(meanSun,'Mean Sun',gold)
        g.joint(point,'Mean position')
      }
    }else if(cop&&i===0){
      const ratio=radius/(22+35/60)
      const fixed=offset(O,(4+25/60)*ratio,a)
      centre=offset(fixed,(1+16/60)*ratio,2*L-a)
      g.arm(fixed,centre,'Moving centre')
      const base=offset(centre,radius,l)
      const pair=libration(base,l,L-a,.57*ratio)
      g.ring(centre,radius,'Mercury’s circle')
      g.arm(base,pair.pivot,'First rolling circle')
      g.arm(pair.pivot,pair.end,'Second rolling circle')
      position=pair.end
    }else if(cop){
      const mainOffset=[0,1+41/60,1460,687,854][i]
      const epicyclet=[0,26/60,500,229,285][i]
      const unit=i===1?radius/(43+1/6):radius/10000
      centre=offset(O,unit*mainOffset,a)
      const carrier=offset(centre,radius,l)
      position=offset(carrier,unit*epicyclet,2*l-a+PI)
      g.ring(centre,radius,'Deferent')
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
}

function ellipses(s,t){
  s.group('Sun').body(O)
  const names=['Mercury','Venus','Earth','Mars','Jupiter','Saturn']
  const actual=[.3871,.7233,1,1.5237,5.2029,9.5367]
  names.forEach((name,i)=>{
    const e=[.2056,.00678,.0167,.0934,.0484,.0539][i]
    const a=[77.46,131.6,102.94,336.04,14.73,92.6][i]*deg
    const P=[87.97,224.70,365.25,686.98,4332.59,10759.2][i]
    const r=s.actual?actual[i]:[.47,.86,1.2,1.83,2.76,3.57][i]
    const point=days=>{
      const [x,y]=ellipse((days/P+[.3,.7,.5,0,.88,.39][i])*686.98,e)
      return [r*(x*cos(a)-y*sin(a)),r*(y*cos(a)+x*sin(a))]
    }
    const g=s.group(name)
    g.line(sample(192,u=>point(P*u)))
    if(g.selected||(!s.detail&&name==='Mars')){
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

function solids(s,mode){
  s.solids=[];s.shells=[]
  const first=mode?mode-1:0,last=mode||5
  let r=1
  s.group('Sun').body(O,4)
  for(let i=first;i<=last;i++){
    const name=shells[i],color=palette[name]
    s.shells.push({centre:O,radius:r,color,name:''})
    const g=s.group(name)
    g.ring(O,r,'',true)
    g.body(offset(O,r,[.73,3.12,1.69,3.92,5.67,.38][i]),mode?8:i<2?6:3)
    if(i===last)break
    const {vertices,faces,ratio}=layers[i]
    s.solids.push({vertices:vertices.map(v=>resize(v,r)),faces,color:[gold,sky,palette.Mars,mint,'#c8acff'][i]})
    r*=ratio
  }
}

export function sceneFor(state,model){
  const {key,value:t,mode}=state
  const choice=model.options[mode]
  const detail=key!=='kepler'&&palette[choice]?choice:''
  const actual=choice==='Orbit ratios'
  const extent=key==='kepler'?1.07:actual?11.1:({ptolemy:5.6,ibn:5.6,capella:4.55,copernicus:4.23,ellipse:4.12})[key]||5.08
  const s={bodies:[],rings:[],joints:[],paths:[],centre:O,extent,baseExtent:extent,detail,actual}
  s.group=name=>{
    const color=palette[name],selected=name===detail,show=!detail||selected
    return {
      selected,
      frame(centre,radius){if(selected){s.centre=centre;s.extent=radius;s.baseExtent=Math.min(extent,radius*1.4)}},
      body(position,size){if(show||name==='Earth'||name==='Sun'||(name==='Moon'&&detail==='Earth'))s.bodies.push({name,position,color,size})},
      ring(centre,radius,title,dashed=false){
        if(show)s.rings.push({centre,radius,color:color+'ad',name:selected?title:'',dashed})
      },
      line(points,dashed=false,c=color,fill){
        if(show)s.paths.push({points,color:c,dashed,fill})
      },
      joint(position,title,c=color){
        if(selected)s.joints.push({position,color:c,name:title})
      },
      arm(from,to,title){
        if(!show)return
        if(title)s.rings.push({centre:from,radius:dist(from,to),color:selected?gold:color,name:selected?title:'',dashed:false})
        if(title||selected){
          s.paths.push({points:[from,to],color:title?gold:color+'a0',dashed:!title})
          if(title)s.joints.push({position:from,color,name:''})
        }
      }
    }
  }
  if(key==='ptolemy'||key==='ibn')classical(s,key,t)
  else if(key==='kepler')solids(s,mode)
  else if(key==='ellipse')ellipses(s,t)
  else relative(s,key,t,actual)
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
