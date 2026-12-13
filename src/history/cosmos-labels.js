import {hue} from './cosmos-geometry.js'

const inside=(p,w,h)=>p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h
const intersects=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]
const surround=({x,y,r})=>[x-r-3,y-r-3,x+r+3,y+r+3]
const directions=[[1,0],[-1,0],[1,-1],[-1,1],[-1,-1],[1,1],[0,-1],[0,1]]
const trace=(ctx,x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)}

// Test alternative anchors on large circles before suppressing a caption.
// Body labels take precedence, followed by construction points and rings.
export function captions(ctx,w,h,state,bodies,joints,rings,detail){
  ctx.save()
  ctx.setTransform(ctx.canvas.width/w,0,0,ctx.canvas.height/h,0,0)
  ctx.clearRect(0,0,w,h)
  const compact=w<570||h<350
  const blocked=bodies.map(surround)
  if(detail)blocked.push(detail.box)
  for(const j of joints){
    if(!inside(j,w,h))continue
    // Do not punch a dark hole through a globe when a construction point
    // is close to the body at this zoom level.
    if(bodies.some(b=>Math.hypot(j.x-b.x,j.y-b.y)<b.r+2))continue
    if(j.crossing){
      ctx.save()
      ctx.translate(j.x,j.y)
      ctx.rotate(Math.PI/4)
      ctx.fillStyle='#ffe19d'
      ctx.strokeStyle='#060b14'
      ctx.lineWidth=2
      ctx.fillRect(-4,-4,8,8)
      ctx.strokeRect(-4,-4,8,8)
      ctx.restore()
      blocked.push(surround(j))
      continue
    }
    trace(ctx,j.x,j.y,3.1)
    ctx.fillStyle='#050913'
    ctx.fill()
    ctx.strokeStyle=hue(j.color)
    ctx.lineWidth=1.5
    ctx.stroke()
    blocked.push(surround(j))
  }
  if(state.labels!==false){
    ctx.textBaseline='middle'
    ctx.textAlign='center'
    ctx.lineJoin='round'
    function place(item,minor=false){
      if(!item.name)return
      const size=(compact?12:14)-(minor?1:0)
      ctx.font=(minor?'400 ':'500 ')+size+'px system-ui,sans-serif'
      const a=Math.ceil(ctx.measureText(item.name).width/2)+4,b=size*.56+4
      const central=state.key==='kepler'&&!state.mode&&!minor&&Math.hypot(item.x-w/2,item.y-h/2)<Math.min(w,h)*.097
      const gaps=central?[49,69,89,24,0]:item.anchors?[11,24,43,65]:!minor&&item.r<3?[22,39,61,81,104,0]:[0,17,37,61,86]
      for(const extra of gaps)for(const p of item.anchors||[item]){
        if(!inside(p,w,h))continue
        for(const [u,v] of directions){
          const r=(p.r||1)+5+extra
          const x=p.x+u*(a+r),y=p.y+v*(b+r)
          const box=[x-a,y-b,x+a,y+b]
          if(x-a<1||y-b<1||x+a>w-1||y+b>h-1||blocked.some(o=>intersects(o,box)))continue
          blocked.push(box)
          item.label=box
          const color=hue(item.color)
          if(extra>0||u*v!==0){
            const X=x-u*a,Y=y-v*b
            const angle=Math.atan2(Y-p.y,X-p.x)
            const dist=(p.r||1)+1
            ctx.beginPath()
            ctx.moveTo(p.x+Math.cos(angle)*dist,p.y+Math.sin(angle)*dist)
            ctx.lineTo(X,Y)
            ctx.lineWidth=1
            ctx.strokeStyle=color+'ac'
            ctx.stroke()
            if(item.anchors){
              trace(ctx,p.x,p.y,2)
              ctx.fillStyle=color
              ctx.fill()
            }
          }
          ctx.strokeStyle='#04070def'
          ctx.lineWidth=4
          ctx.strokeText(item.name,x,y)
          ctx.fillStyle=color
          ctx.fillText(item.name,x,y)
          return
        }
      }
    }
    for(const j of joints)if(j.crossing)place(j,true)
    for(const body of bodies)place(body)
    for(const joint of joints)if(!joint.crossing)place(joint,true)
    for(const ring of rings)place(ring,true)
  }
  detail?.draw(ctx)
  ctx.restore()
}
