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
  if(state.cycle!=null||state.focus)blocked.push([0,h-54,111,h])
  for(const j of joints){
    if(!inside(j,w,h))continue
    if(j.meanSun){
      const sun=bodies.find(p=>p.name==='Sun')
      const gap=sun?Math.hypot(sun.x-j.x,sun.y-j.y):20
      const r=Math.min(5,gap*.34)
      ctx.beginPath()
      ctx.moveTo(j.x,j.y-r)
      ctx.lineTo(j.x+r,j.y)
      ctx.lineTo(j.x,j.y+r)
      ctx.lineTo(j.x-r,j.y)
      ctx.closePath()
      ctx.fillStyle='#040a13'
      ctx.fill()
      ctx.lineWidth=Math.min(3.2,.25*gap)
      ctx.strokeStyle='#06111a'
      ctx.stroke()
      ctx.lineWidth=Math.min(1.65,.22*gap)
      ctx.strokeStyle=j.color
      ctx.stroke()
      blocked.push(surround(j))
      continue
    }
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
    const text=[]
    function place(item,minor=false){
      if(!item.name)return
      const title=item.caption||item.name
      const size=(compact?12:14)-(minor?1:0)
      ctx.font=(minor?'400 ':'500 ')+size+'px system-ui,sans-serif'
      const a=Math.ceil(ctx.measureText(title).width/2)+4,b=size*.56+4
      const central=state.key==='kepler'&&!state.mode&&!minor&&Math.hypot(item.x-w/2,item.y-h/2)<Math.min(w,h)*.097
      const gaps=item.solar?[10,22,40,60,80,97,111,132]:item.meanSun?[13,29,46,66,90,115]:central?[49,69,89,24,0]:item.anchors?[11,24,43,65]:!minor&&item.r<3?[22,39,61,81,104,0]:[0,17,37,61,86]
      let choices=item.anchors||[item]
      if(item.anchors){
        const clear=choices.filter(p=>inside(p,w,h)&&!blocked.some(o=>intersects(o,surround({...p,r:1}))))
        // In Brahe’s distance view on small screens the entire solar
        // circle can fall within the padded boxes of the inner planets.
        if(clear.length||!item.solar)choices=clear
      }
      function paint(x,y){
        text.push(()=>{ctx.font=(minor?'400 ':'500 ')+size+'px system-ui,sans-serif'
          ctx.strokeStyle='#04070def'
          ctx.lineWidth=4
          ctx.strokeText(title,x,y)
          ctx.fillStyle=hue(item.color)
          ctx.fillText(title,x,y)
        })
      }
      for(const extra of gaps)for(const p of choices){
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
          paint(x,y)
          return
        }
      }
      // In close conjunctions all eight radial choices can be occupied.
      // Search the free margins for a separate name, never shift a planet.
      if((minor&&!item.meanSun)||!inside(item,w,h))return
      let best
      for(const x of [a+2,w-a-2])for(let y=b+2;y<=h-b-2;y+=3){
        const box=[x-a,y-b,x+a,y+b]
        if(blocked.some(o=>intersects(o,box)))continue
        const distance=Math.hypot(x-item.x,y-item.y)
        if(!best||best.distance>distance)best={x,y,box,distance}
      }
      if(best){
        item.label=best.box
        blocked.push(best.box)
        ctx.beginPath()
        ctx.moveTo(item.x,item.y)
        ctx.lineTo(best.x+Math.sign(item.x-best.x)*a,best.y)
        ctx.lineWidth=1
        ctx.strokeStyle=hue(item.color)+'ac'
        ctx.stroke()
        paint(best.x,best.y)
      }
    }
    for(const j of joints)if(j.crossing)place(j,true)
    for(const body of bodies)place(body)
    for(const joint of joints)if(!joint.crossing)place(joint,true)
    for(const ring of rings)place(ring,true)
    for(const paint of text)paint()
  }
  detail?.draw(ctx)
  ctx.restore()
}
