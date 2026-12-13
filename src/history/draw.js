import { deg, offset, origin as O, tau, tusi } from './geometry.js'
import { mercuryPhase } from './systems.js'
import { drawAntikythera } from './antikythera.js'
import { models } from './models.js'
import { sceneFor } from './systems.js'
import { cycleColour } from './epicycles.js'

const gold='#f2cd8a',blue='#93ccfb',silver='#dbe6f6',red='#ff9577',mint='#7bd9c9'
const colours={Sun:'#ffcd71','Mean Sun':gold,Earth:blue,Moon:silver,Mars:red,
  Mercury:'#d0bfac',Venus:'#f3d8ad',Jupiter:'#e7b289',Saturn:'#dbccab'}
const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))

export function draw(ctx,width,height,state,data) {
  const {key,mode,value:t,zoom,dx,dy,tilt,labels}=state
  if(key==='antikythera')return drawAntikythera(ctx,width,height,state)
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
  if(key==='ibn'&&models.find(m=>m.key==='ibn').flatModes.includes(mode)){

    frame(1.03)
    const {centre,point}=tusi(mercuryPhase(t))
    ring(O,1,blue+'9f',1.3)
    ring(centre,.5,gold,1.5,gold+'0a')
    line([[-1,0],[1,0]],mint+'cc',1.5,[5,4])
    if(state.orbits!==false){
      ring(O,.5,silver+'55',1,'',[3,5])
      line([O,centre,point],gold,1.6)
      joint(O,'',silver);joint(centre,'Centre',gold)
    }
    bead(point,'Mercury',mint,6)
  }else{
    const model=models.find(m=>m.key===key)
    const scene=data||sceneFor(state,model)
    frame(scene.extent,scene.centre)
    const show=p=>p.epicycle?state.epicycles!==false:state.orbits!==false
    const cycles=new Map()
    for(const c of scene.rings.filter(show)){
      const order=cycles.get(c.owner)||0,cycle=c.epicycle&&!c.guide
      if(cycle)cycles.set(c.owner,order+1)
      ring(c.centre,c.radius,cycle?cycleColour(order):c.color,c.solar||cycle?1.7:1,'',c.dashed?[3,3]:[])
    }
    for(const p of scene.paths.filter(show))line(p.points,p.color,p.solar?1.7:1,p.dashed?[4,4]:[],p.fill)
    for(const p of scene.joints.filter(show))if(!p.meanSun)joint(p.position,p.name,p.color)
    for(const s of scene.shells||[])ring(O,s.radius,s.color+'80')
    for(const {vertices,faces,color} of scene.solids||[]){
      const a=t*deg,b=tilt
      const points=vertices.map(([x,y,z])=>[x*Math.cos(a)+z*Math.sin(a),y*Math.cos(b)-(z*Math.cos(a)-x*Math.sin(a))*Math.sin(b)])
      for(const f of faces)line([...f.ids,f.ids[0]].map(i=>points[i]),color+'88')
    }
    for(const b of scene.bodies){
      let size=b.size||5
      for(const other of scene.bodies)if(other!==b){
        const [x,y]=screen(b.position),[u,v]=screen(other.position)
        size=Math.min(size,Math.hypot(x-u,y-v)*.34)
      }
      if(b.name==='Sun'&&state.orbits!==false&&scene.solarComparison){
        const [x,y]=screen(b.position),[u,v]=screen(scene.solarComparison.marker.position)
        size=Math.min(size,Math.max(1.5,Math.hypot(x-u,y-v)*.38))
      }
      bead(b.position,b.caption||b.name,b.color,size)
    }
    if(state.orbits!==false){
      for(const p of scene.joints)if(p.meanSun){
        const [x,y]=screen(p.position)
        disc([x,y],3.3,p.color,1.4)
        name(p.position,p.name,p.color,3,-1)
      }
      for(const c of scene.rings)if(c.solar&&c.name)name(offset(c.centre,c.radius,2.41),c.name,c.color,2,-1)
      for(const p of scene.paths)if(p.solar&&p.name&&p.points.length)name(p.points[Math.floor(p.points.length*.38)],p.name,p.color,2,-1)
    }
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
