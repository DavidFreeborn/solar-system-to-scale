import {
  antikythera, deg, ellipse, epicyclet, ibn, layers, mercury, offset, origin as O,
  planetaryDial, ptolemy, shells, system, tau, tusi
} from './geometry.js'

const gold='#f2cd8a',blue='#93ccfb',silver='#dbe6f6',red='#ff9577',mint='#7bd9c9'
const colours={Sun:'#ffcd71','Mean Sun':gold,Earth:blue,Moon:silver,Mars:red,
  Mercury:'#d0bfac',Venus:'#f3d8ad',Jupiter:'#e7b289',Saturn:'#dbccab'}
const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))

export function draw(ctx,width,height,state) {
  const {key,mode,value:t,zoom,dx,dy,tilt,labels}=state
  const radius=Math.max(18,Math.min(width-60,height-32)/2)*zoom
  const ox=width/2+dx, oy=height/2+dy
  let scale=1, centre=O
  const frame=(extent,at=O)=>{scale=radius/extent;centre=at}
  const screen=([x,y])=>[ox+(x-centre[0])*scale,oy-(y-centre[1])*scale]
  const path=(pts,col,width=1,dash=[],fill='')=>{
    ctx.beginPath()
    pts.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y))
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(col){ctx.strokeStyle=col;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke()}
  }
  const line=(pts,...styles)=>path(pts.map(screen),...styles)
  const disc=([x,y],r,stroke,width=1,fill='',dash=[])=>{
    ctx.beginPath()
    ctx.arc(x,y,r,0,tau)
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.setLineDash(dash);ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
  }
  const ring=(p,r,col='#a8bed778',w=1,fill='',dash=[])=>disc(screen(p),r*scale,col,w,fill,dash)
  const names=[],blocked=[]
  const name=(p,s,col=silver,r=2,side=1)=>{
    const [x,y]=screen(p)
    if(s) names.push({x,y,s,col,r,side})
  }
  const bead=(p,s='',col=colours[s]||silver,r=5,side=1)=>{
    const [x,y]=screen(p)
    if(r>3){
      const g=ctx.createRadialGradient(x,y,0,x,y,r*3.7)
      g.addColorStop(0,col+'65');g.addColorStop(1,col+'00')
      disc([x,y],r*3.7,null,0,g)
    }
    const g=ctx.createRadialGradient(x-r*.26,y-r*.3,0,x,y,r)
    g.addColorStop(0,'#fffefa');g.addColorStop(.4,col);g.addColorStop(1,col+'ac')
    disc([x,y],r,col,.7,g)
    blocked.push([x-r-2,y-r-2,x+r+2,y+r+2])
    name(p,s,col,r,side)
  }
  const joint=(p,s,col=gold,side=1)=>{
    const [x,y]=screen(p)
    disc([x,y],3.3,col,1.4,'#080d15')
    blocked.push([x-4,y-4,x+4,y+4])
    name(p,s,col,3,side)
  }
  const mark=(p,r,a,len,color,w=1)=>line([offset(p,r,a),offset(p,r+len,a)],color,w)
  ctx.clearRect(0,0,width,height)
  ctx.save()
  if(key==='antikythera'){
    if(mode!==2){
      frame(1.03)
      // Clockwise zodiac. Modern symbols are visual aids on a reconstructed scale.
      const surface=ctx.createRadialGradient(ox,oy,0,ox,oy,scale)
      surface.addColorStop(0,'#241e18')
      surface.addColorStop(.8,'#151515')
      surface.addColorStop(1,'#30251b')
      ring(O,1,'#a88658',2,surface)
      for(const r of [.978,.845,.833,.76,.752,.43,.15,.137])ring(O,r,'#bda1748c')
      for(let i=0;i<360;i++){
        const a=Math.PI/2-i*deg
        const len=i%30===0?.217:i%10===0?.061:i%5===0?.04:.017
        mark(O,.978,a,-len,i%5===0?'#e9c788bd':'#bba17882',i%5===0?1:.7)
      }
      ctx.font=(Math.max(11,scale*.074))+'px "Segoe UI Symbol",serif'
      ctx.fillStyle=gold;ctx.textAlign='center';ctx.textBaseline='middle'
      for(let i=0;i<12;i++){
        const p=offset(O,.887,(75-i*30)*deg)
        ctx.fillText(String.fromCodePoint(0x2648+i)+'\ufe0e',...screen(p))
      }
      if(mode===1){
        const indicators=planetaryDial(t)
        indicators.forEach((_,i)=>ring(O,.19+i*.087,'#bd9a6678',1))
        indicators.forEach(({name,longitude},i)=>{
          const a=Math.PI/2-longitude,r=.19+i*.087
          const markAt=offset(O,r,a)
          line([offset(O,r-.027,a),offset(O,r+.027,a)],colours[name],2)
          bead(markAt,name,colours[name],Math.min(r*scale*.22,Math.max(4,scale*.022)))
        })
        bead(O,'Earth',blue,4)
      }else{
        const {sun,moon,illumination}=antikythera(t)
        for(const [a,c] of [[sun,gold],[moon,silver]]){
          const tip=offset(O,.819,Math.PI/2-a)
          line([offset(O,.144,-a),tip,offset(O,-.144,-a),offset(O,.144,-a)],c,1,[],c+'13')
        }
        const sunMark=offset(O,.64,Math.PI/2-sun)
        const moonMark=offset(O,.49,Math.PI/2-moon)
        bead(sunMark,'Sun',gold,Math.max(6,scale*.038))
        const [mx,my]=screen(moonMark),r=Math.max(11,scale*.071)
        disc([mx,my],r,silver,1.2,'#131925')
        const side=Math.sin(moon-sun)>=0?1:-1
        const arc=k=>sample(60,u=>[mx+side*k*r*Math.sin(u*Math.PI),my+r*Math.cos(u*Math.PI)])
        path([...arc(1),...arc(1-2*illumination).reverse()],null,0,[],silver)
        name(moonMark,'Moon',silver,r)
        bead(O,'Earth',blue,5)
      }
    }else{
      frame(14,[.55,0])
      const {pin,axis,slot,anomaly}=antikythera(t)
      for(const [p,a,c] of [[O,anomaly,blue],[axis,slot,gold]]){
        const teeth=sample(200,u=>offset(p,Math.round(200*u)%4<2?12.82:12.09,a+u*tau))
        line(teeth,c+'b8',1,[],c+'09')
        ring(p,11.72,c+'98')
      }
      ring(O,9.6,blue+'88',1,'',[3,4])
      line([O,pin],blue,2)
      line([axis,offset(axis,7.7,slot)],gold,2)
      const slotLine=[offset(axis,7.7,slot),offset(axis,11.4,slot)]
      line(slotLine,gold,12)
      line(slotLine,'#151b24',9)
      joint(O,'Pin axis',blue,-1);joint(axis,'Slot axis',gold)
      bead(pin,'Pin',silver)
    }
  }else if(key==='ptolemy'){
    frame(102,[6,0])
    const {equant,centre,carrier,mars}=ptolemy(t)
    ring(centre,60,blue+'ad',1.3)
    ring(carrier,39.5,gold+'b0',1.3,gold+'06')
    if(!mode) line(sample(230,u=>ptolemy(t-560*(1-u)).mars),red+'ec',1.75)
    line([O,equant,carrier],gold,1.3,[5,4])
    line([carrier,mars],gold,1.3)
    line([O,mars],blue,1.2)
    bead(O,'Earth',blue,5,-1)
    joint(equant,'Equant',gold)
    joint(centre,'Centre',silver,2)
    joint(carrier,'Epicycle centre',gold)
    bead(mars,'Mars',red,6)
  }else if(key==='tusi'){
    frame(1.03)
    const {centre,point}=tusi(t*deg)
    ring(O,1,blue+'9f',1.3)
    ring(centre,.5,gold,1.5,gold+'0a')
    line([[-1,0],[1,0]],mint+'cc',1.5,[5,4])
    if(!mode){
      ring(O,.5,silver+'55',1,'',[3,5])
      line([O,centre,point],gold,1.6)
      joint(O,'',silver);joint(centre,'Centre',gold)
    }
    bead(point,'Point on rim',mint,6)
  }else if(key==='ibn'){
    const {carrier,second,moon,sun}=ibn(t)
    frame(mode?10:78,mode?carrier:O)
    ring(O,60,blue+'aa',1.3)
    if(!mode){
      line([O,offset(O,72,sun)],gold,1,[4,4])
      bead(offset(O,72,sun),'Mean Sun',gold,5)
      bead(O,'Earth',blue,5)
    }
    line([O,carrier],blue+'94',1)
    ring(carrier,6+35/60,gold,1.4,gold+'0b')
    ring(second,1+25/60,mint,1.2,mint+'13')
    line([carrier,second],gold,1.5)
    line([second,moon],mint,1.5)
    joint(carrier,'Mean Moon',gold,-1)
    if(mode) joint(second,'Second centre',mint)
    bead(moon,'Moon',silver,mode?6:4)
  }else if(key==='nilakantha'&&mode===2){
    frame(1.26)
    const {mean,radius,planet,period}=mercury(t)
    ring(O,1,blue+'94',1,'',[5,4])
    line(sample(140,u=>mercury(u*period).planet),mint+'c2',1.3)
    ring(mean,radius,gold,1.3,gold+'0e')
    line([O,mean],blue+'c0',1,[4,4])
    line([mean,planet],gold,1.4)
    line([O,planet],mint+'a1',1.25)
    joint(mean,'Mean position',blue,-1)
    bead(planet,'Mercury',mint)
    bead(O,'Mean Sun',gold,7)
  }else if(key==='copernicus' && mode){
    frame(1.18,[.24,0])
    const {centre,carrier,planet}=epicyclet(t)
    ring(centre,1,blue+'b3',1.4)
    ring(O,.61,blue+'63',1,'',[4,5])
    ring(carrier,.08,gold,1.25,gold+'0d')
    line([O,centre,carrier,planet],gold+'aa',1.2)
    line(sample(200,u=>epicyclet(730.5*u).planet),mint+'ac',1.3)
    joint(O,'Earth’s orbit centre',blue,-1)
    joint(centre,'Offset centre',gold)
    joint(carrier,'',gold)
    bead(planet,'Planet',mint)
  }else if(key==='ellipse'){
    const e=mode?.6:.0934
    frame(1.03,[-e,0])
    const point=d=>ellipse(d,e)
    line(sample(190,u=>point(686.98*u)),silver+'b0',1.3)
    line([[-1-e,0],[1-e,0]],silver+'72',1,[4,4])
    for(const [d,col] of [[t-686.98/2,blue],[t,gold]]){
      const arc=sample(100,u=>point(d-60*(1-u)))
      line([O,...arc,O],col+'aa',1,[],col+'26')
      line(arc,col,2.8)
    }
    joint([-2*e,0],'Other focus',blue,-1)
    bead(O,'Sun',gold,7)
    bead(point(t),mode?'Planet':'Mars',red,6)
  }else if(key==='kepler'){
    frame(1.02)
    const a=t*deg,b=tilt
    const rot=([x,y,z])=>{
      const X=x*Math.cos(a)+z*Math.sin(a),Z=z*Math.cos(a)-x*Math.sin(a)
      return [X,y*Math.cos(b)-Z*Math.sin(b),Z*Math.cos(b)+y*Math.sin(b)]
    }
    const palette=[gold,blue,red,mint,'#c6a6ff']
    let r=1
    const start=mode?mode-1:0, end=mode?mode:5
    const shell=(i)=>{
      const c=colours[shells[i]]
      ring(O,r,c+'83',1.1,c+'05')
      line(sample(128,u=>rot([r*Math.cos(tau*u),0,r*Math.sin(tau*u)])),c+'56',1,[4,3])
      if(mode||i<3) name(offset(O,r,(i%2?210:44)*deg),shells[i],c,3,i%2?-1:1)
    }
    for(let i=start;i<end;i++){
      shell(i)
      const {vertices,faces,ratio}=layers[i]
      const v=vertices.map(p=>rot(p).map(x=>x*r)), col=palette[i]
      const order=faces.map(f=>({...f,z:rot(f.normal)[2]})).sort((a,b)=>a.z-b.z)
      for(const {ids,z} of order){
        const pts=ids.map(id=>v[id])
        ctx.globalAlpha=z>0?1:.32
        const shade=Math.round(8+Math.max(0,z)*26).toString(16).padStart(2,'0')
        line([...pts,pts[0]],col,z>0?1.4:.8,[],col+shade)
      }
      ctx.globalAlpha=1
      for(const p of v)disc(screen(p),mode?2.8:1.6,col,.6,col)
      r*=ratio
    }
    shell(end)
    bead(O,'Sun',gold,5)
  }else{
    const {sun,earth,moon,list}=system(key,t)
    const cap=key==='capella',cop=key==='copernicus',nila=key==='nilakantha'
    const count=mode?(cap?2:nila?5:3):nila?3:5
    const extent=cap?(mode?1.96:3.3):cop?2.63:nila?(mode?10.56:2.65):(mode?2.18:3.38)
    frame(extent)
    ring(O,Math.hypot(...(cop?earth:sun)),gold+'ad',1.4)
    // The Moon's ring is symbolic, like the markers. Keep both markers distinct.
    const lunarRadius=Math.max(13/scale,Math.hypot(earth[0]-moon[0],earth[1]-moon[1]))
    const lunarPosition=offset(earth,lunarRadius,Math.atan2(moon[1]-earth[1],moon[0]-earth[0]))
    ring(earth,lunarRadius,silver+'a8')
    for(const {name,centre,radius} of list.slice(0,count)){
      ring(centre,radius,colours[name]+'89',1.1)
    }
    if(cop)line([earth,list[2].position],blue+'bf',1,[4,4])
    if(nila)line([sun,earth],gold+'8c',1,[4,4])
    bead(earth,'Earth',blue,6,-1)
    bead(sun,nila?'Mean Sun':'Sun',gold,8)
    for(const {name,position} of list.slice(0,count)){
      bead(position,name,colours[name],name==='Jupiter'?6:4.5)
    }
    bead(lunarPosition,'Moon',silver,3.3,-1)
  }
  if(labels) placeNames(ctx,names,blocked,width,height,path)
  ctx.restore()
}

function placeNames(ctx,names,blocked,w,h,path){
  const size=w<540||h<360?12:14
  ctx.font=size+'px system-ui,sans-serif'
  ctx.textBaseline='middle'
  ctx.textAlign='center'
  for(const {x,y,r,s,col,side} of names){
    if(x<0||y<0||x>w||y>h)continue
    const a=Math.ceil(ctx.measureText(s).width/2)+4,b=size*.5+4
    let picked
    for(const distance of [r+6,r+25,r+46]){
      const sides=side===2?[[0,1],[0,-1],[1,-1],[-1,1]]:[[side,0],[side,-1],[side,1],[-side,0],[-side,-1],[-side,1],[0,-1],[0,1]]
      for(const [u,v] of sides){
        const X=x+u*(a+distance),Y=y+v*(b+distance)
        const box=[X-a,Y-b,X+a,Y+b]
        if(X-a<2||X+a>w-2||Y-b<2||Y+b>h-2)continue
        if(blocked.some(([l,t,r,b])=>box[0]<r&&box[2]>l&&box[1]<b&&box[3]>t))continue
        picked={X,Y,box,u,v,distance}
        break
      }
      if(picked)break
    }
    if(!picked)continue
    const {X,Y,box,u,v,distance}=picked
    blocked.push(box)
    if(distance>r+6)path([[x+u*(r+2),y+v*(r+2)],[X-u*a,Y-v*b]],col+'ac')
    ctx.strokeStyle='#080b12';ctx.lineJoin='round';ctx.lineWidth=3.5;ctx.setLineDash([])
    ctx.strokeText(s,X,Y)
    ctx.fillStyle=col;ctx.fillText(s,X,Y)
  }
}
