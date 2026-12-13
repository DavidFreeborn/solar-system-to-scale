import {ringPoints,hue} from './cosmos-geometry.js'

const inView=(p,w,h)=>p.depth>0&&p.x>=0&&p.y>=0&&p.x<=w&&p.y<=h
const separation=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

// The lens enlarges the same projected points, including the effect of tilt.
// No model position or orbital radius is adjusted to make a circle visible.
export function epicycleWindow(data,state,w,h,project,hits){
  if(w<255||h<170)return
  const owner=state.focus||data.detail||({copernicus:'Mercury',ibn:'Moon'}[state.key])
  if(!owner)return
  // A moving eccentric centre (e.g. Copernicus's Venus) is not an
  // epicycle. It follows the Orbits switch and has its own colour.
  const moving=state.orbits!==false&&(data.rings||[]).find(c=>c.owner===owner&&c.movingCentre)
  const source=(data.rings||[]).filter(c=>c.epicycle&&c.owner===owner)
  if(source.length&&state.epicycles===false)return
  if(!source.length&&moving)source.push(moving)
  if(!source.length)return
  const cycles=source.map((circle,i)=>{
    const centre=project(circle.centre,circle.radius)
    return {circle,centre,color:circle.movingCentre?'#a5cfff':i%2?'#83e5da':'#ffce78'}
  })
  // For nested circles prefer the small outermost correction. Include a
  // neighbouring parent or child at the same magnification when it fits.
  const target=cycles.filter(c=>inView(c.centre,w,h)&&c.centre.r>0&&c.centre.r<19).at(-1)
  if(!target)return
  const group=cycles.filter(c=>{
    const r=Math.max(target.centre.r,c.centre.r)
    return r<=target.centre.r*8&&separation(target.centre,c.centre)<1.3*r
  })
  const size=Math.floor(Math.min(174,w*.34,h*.49))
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
  const corner=corners.find(([a,b])=>!hits.some(p=>p.x+p.r+8>a&&p.x-p.r-8<a+size&&p.y+p.r+8>b&&p.y-p.r-8<b+size))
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
      for(const c of group)line(c.points,c.color,1.6)
      for(const p of paths){
        line(p,'#d3dde8',1.3)
        if(target.circle.movingCentre)dot(p.at(-1),3.6,'#f8d499')
      }
      const radius=target.centre.r*factor
      for(const c of group)dot(c.centre,Math.min(2.6,radius*.28),c.color)
      if(body)dot(body,Math.min(4.6,radius*.44),hue(body.color))
      ctx.restore()
    }
  }
}
