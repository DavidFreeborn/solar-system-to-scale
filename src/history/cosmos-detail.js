import {ringPoints,hue} from './cosmos-geometry.js'
import {cycleColour} from './epicycles.js'

const inView=(p,w,h)=>p.depth>0&&p.x>=0&&p.y>=0&&p.x<=w&&p.y<=h
const separation=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

// The lens enlarges the same projected points, including the effect of tilt.
// No model position or orbital radius is adjusted to make a circle visible.
export function epicycleWindow(data,state,w,h,project,hits){
  if(w<255||h<170)return
  const owner=state.focus||data.detail||({copernicus:'Mercury',commentariolus:'Mercury',ibn:'Moon'}[state.key])
  if(!owner)return
  // A moving eccentric centre (e.g. Copernicus's Venus) is not an
  // epicycle. It follows the Orbits switch and has its own colour.
  const moving=state.orbits!==false&&(data.rings||[]).find(c=>c.owner===owner&&c.movingCentre)
  const source=(data.rings||[]).filter(c=>c.epicycle&&c.owner===owner)
  if(source.length&&state.epicycles===false)return
  if(!source.length&&moving)source.push(moving)
  if(!source.length)return
  let wheel=0
  const cycles=source.map(circle=>{
    const centre=project(circle.centre,circle.radius)
    return {circle,centre,color:circle.movingCentre||circle.guide?'#a5cfff':cycleColour(wheel++)}
  })
  // For nested circles prefer the small outermost correction. Include a
  // neighbouring parent or child at the same magnification when it fits.
  const target=cycles.filter(c=>!c.circle.guide&&inView(c.centre,w,h)&&c.centre.r>0&&c.centre.r<19).at(-1)
  if(!target)return
  const group=cycles.filter(c=>{
    const r=Math.max(target.centre.r,c.centre.r)
    return r<=target.centre.r*8&&separation(target.centre,c.centre)<1.3*r
  })
  const size=Math.floor(Math.min(174,w*.34,h*.49,data.detail&&!state.focus?Math.max(w,h)*.234:Infinity))
  if(size<90)return
  const room=size-30
  const points=[]
  for(const c of group){
    c.points=ringPoints(c.circle,100).map(p=>project(p))
    points.push(...c.points)
  }
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y)
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys)
  const factor=(room-16)/Math.max(right-left,bottom-top)
  if(!Number.isFinite(factor)||factor<1.55)return
  // Prefer a stable corner. Move only when a planet would be obscured.
  const x=w-size-9,y=h-size-9
  const corners=[[x,9],[9,9],[x,y],[9,y]]
  const corner=corners.find(([a,b])=>{
    if(!state.focus&&!data.detail){
      const dx=Math.max(0,Math.abs(a+size/2-w/2)-size/2)
      const dy=Math.max(0,Math.abs(b+size/2-h/2)-size/2)
      if(Math.hypot(dx,dy)<Math.min(w,h)*.43)return false
    }
    return !hits.some(p=>p.x+p.r+8>a&&p.x-p.r-8<a+size&&p.y+p.r+8>b&&p.y-p.r-8<b+size)
  })
  if(!corner)return
  const [u,v]=corner,ox=u+size/2,oy=v+size-room/2
  const middle={x:(left+right)/2,y:(top+bottom)/2}
  const local=p=>[ox+(p.x-middle.x)*factor,oy+(p.y-middle.y)*factor]
  const paths=(data.paths||[]).filter(p=>p.owner===owner&&(target.circle.movingCentre?p.movingCentre:p.epicycle)).map(path=>path.points.map(p=>project(p)))
  const body=hits.find(p=>p.name===owner)
  return {
    owner,box:[u,v,u+size,v+size],factor,
    draw(ctx){
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(u+.5,v+.5,size-1,size-1,6)
      ctx.fillStyle='#070e18f2'
      ctx.fill()
      ctx.strokeStyle='#9cb0c458'
      ctx.lineWidth=1
      ctx.stroke()
      ctx.clip()
      const small=size<136
      ctx.font=(small?'11':'13')+'px system-ui,sans-serif'
      ctx.textBaseline='middle'
      ctx.textAlign='center'
      ctx.fillStyle='#f8d499'
      const magnification=factor<10?Number(factor.toFixed(1)):Math.round(factor)
      const name=state.labels===false?'':(target.circle.movingCentre?'Centre':owner)+' · '
      ctx.fillText(name+magnification+'×',ox,v+15,size-6)
      ctx.beginPath()
      ctx.rect(u+2,v+28,size-4,size-30)
      ctx.clip()
      function line(pts,color,width){
        ctx.beginPath()
        for(const [index,p] of pts.entries()){
          const xy=local(p)
          if(index===0)ctx.moveTo(...xy)
          else ctx.lineTo(...xy)
        }
        ctx.strokeStyle=color
        ctx.lineWidth=width
        ctx.stroke()
      }
      function dot(at,r,colour){
        ctx.beginPath()
        ctx.arc(...local(at),r,0,Math.PI*2)
        ctx.fillStyle=colour
        ctx.fill()
        ctx.strokeStyle='#07101a'
        ctx.lineWidth=1
        ctx.stroke()
      }
      for(const c of group){
        if(c.circle.guide)ctx.setLineDash([4,3])
        line(c.points,c.color,c.circle.guide?1:1.6)
        if(c.circle.guide)ctx.setLineDash([])
      }
      for(const p of paths){
        line(p,'#d3dde8',1.3)
        if(target.circle.movingCentre)dot(p.at(-1),3.6,'#f8d499')
      }
      const radius=target.centre.r*factor
      for(const c of group)if(!c.circle.guide)dot(c.centre,Math.min(2.6,radius*.28),c.color)
      if(body)dot(body,Math.min(4.6,radius*.44),hue(body.color))
      ctx.restore()
    }
  }
}

// The two positions can be only a pixel apart in the whole system.
// Reuse their projected coordinates and the two computed tracks. This
// enlarges the comparison without moving either point in the orrery.
export function solarWindow(data,state,w,h,project,hits){
  if(!data.solarComparison||state.orbits===false||w<260||h<170)return
  const {circle,path,marker}=data.solarComparison
  const mean=project(marker.position),sun=hits.find(p=>p.name==='Sun')
  if(!sun||!inView(sun,w,h)||!inView(mean,w,h))return
  const gap=separation(mean,sun)
  if(gap<.12||gap>=22)return
  const width=Math.round(Math.min(207,w*.43,h*.52)),height=Math.round(width*.76)
  if(width<107)return
  const right=w-width-8,bottom=h-height-8
  const free=[[right,8],[8,8],[right,bottom],[8,bottom]].find(([x,y])=>!hits.some(p=>
    p.x+p.r+7>x&&p.x-p.r-7<x+width&&p.y+p.r+7>y&&p.y-p.r-7<y+height))
  if(!free)return
  const [x,y]=free,ox=x+width/2,oy=y+height/2
  const scale=height*.39/gap
  if(scale<1.4)return
  const local=p=>[ox+scale*(p.x-(mean.x+sun.x)/2),oy+scale*(p.y-(mean.y+sun.y)/2)]
  const [sx,sy]=local(sun),[mx,my]=local(mean)
  const small=width<148
  return {
    owner:'Sun',factor:scale,box:[x,y,x+width,y+height],
    draw(ctx){
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(x+.5,y+.5,width-1,height-1,7)
      ctx.fillStyle='#07101bf7'
      ctx.fill()
      ctx.lineWidth=1
      ctx.strokeStyle='#99bada65'
      ctx.stroke()
      ctx.clip()
      function curve(points,color,dashed){
        ctx.beginPath()
        for(let i=0;i<points.length;i++){
          const q=local(project(points[i]))
          if(i)ctx.lineTo(...q)
          else ctx.moveTo(...q)
        }
        ctx.strokeStyle=color
        ctx.lineWidth=1.6
        ctx.setLineDash(dashed?[5,4]:[])
        ctx.stroke()
        ctx.setLineDash([])
      }
      curve(path.points,path.color,false)
      curve(ringPoints(circle,512),circle.color,true)
      ctx.beginPath()
      ctx.moveTo(mx,my)
      ctx.lineTo(sx,sy)
      ctx.lineWidth=1.3
      ctx.strokeStyle='#d7e2efae'
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(sx,sy,small?4.25:5.5,0,Math.PI*2)
      ctx.fillStyle=path.color
      ctx.fill()
      ctx.lineWidth=1.2
      ctx.strokeStyle='#fff1b5'
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(mx,my-5)
      ctx.lineTo(mx+5,my)
      ctx.lineTo(mx,my+5)
      ctx.lineTo(mx-5,my)
      ctx.closePath()
      ctx.fillStyle='#06111a'
      ctx.fill()
      ctx.lineWidth=2
      ctx.strokeStyle=circle.color
      ctx.stroke()
      const type=(text,X,Y,col,size,align)=>{
        ctx.textBaseline='middle'
        ctx.textAlign=align
        ctx.font='500 '+size+'px system-ui,sans-serif'
        ctx.lineJoin='round'
        ctx.lineWidth=4
        ctx.strokeStyle='#07101bf7'
        ctx.strokeText(text,X,Y)
        ctx.fillStyle=col
        ctx.fillText(text,X,Y)
      }
      if(state.labels!==false){
        const smallType=small?10.5:12.5
        const top=y+(small?11:15),end=y+height-(small?11:15)
        type('Mean Sun',x+8,my<sy?top:end,circle.color,smallType,'left')
        type('True Sun',x+8,my<sy?end:top,path.color,smallType,'left')
      }
      type((scale>=10?Math.round(scale):+scale.toFixed(1))+'×',x+width-7,y+(small?11:15),'#c0cfdb',small?10:12,'right')
      ctx.restore()
    }
  }
}
