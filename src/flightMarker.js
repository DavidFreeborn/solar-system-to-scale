import {byId} from './space.js'
// A square locates a future or past meeting. The ordinary round map
// symbols follow the planets at the clock time, often far from that spot.
export function flybyDates(ctx,cam,occupied){
  const v=cam.chart
  ctx.save()
  ctx.font=(cam.w<600?'11':'13')+'px system-ui'
  ctx.textBaseline='middle'
  ctx.shadowColor='black';ctx.shadowBlur=4
  const existing=[]
  for(const pass of v.passes){
    const {x,y,visible}=cam.project({pos:pass.position.clone().add(byId[v.id].pos),r:0})
    if(!visible||existing.some(([a,b])=>Math.hypot(a-x,b-y)<12))continue
    const width=ctx.measureText(pass.text).width
    const sign=x<cam.w/2?-1:1
    const ink=pass.jd<v.now?'#ffdb9c':'#a1ecdf'
    ctx.fillStyle='#08111b'
    ctx.strokeStyle=ink
    ctx.fillRect(x-3,y-3,6,6)
    ctx.strokeRect(x-3,y-3,6,6)
    existing.push([x,y])
    for(const dy of [-19,19,-39,39]){
      let found=false
      for(const s of [sign,-sign]){
        const left=x+(s>0?13:-13-width),right=left+width,top=y+dy-10,bottom=y+dy+10
        if(left<6||right>cam.w-6||top<4||bottom>cam.h-4)continue
        if(occupied.some(b=>b.left<right+6&&b.right>left-6&&b.top<bottom+2&&b.bottom>top-2))continue
        ctx.beginPath()
        ctx.moveTo(x+4*s,y+Math.sign(dy)*4)
        ctx.lineTo(x+10*s,y+dy)
        ctx.stroke();ctx.fillStyle=ink
        ctx.fillText(pass.text,left,y+dy)
        occupied.push({left,top,right,bottom})
        found=true;break
      }
      if(found)break
    }
  }
  ctx.restore()
}
export function flightMarker(ctx,cam,occupied,names,lines){
  const v=cam.chart
  const point=v.marker.clone().add(byId[v.id].pos)
  const {x,y,visible}=cam.project({r:0,pos:point})
  if(!visible||!names&&!lines)return
  const title=v.journey==='apollo11'?'Apollo 11':byId[v.journey].name
  ctx.save()
  const narrow=cam.w<600
  ctx.font=(narrow?'13':'15')+'px system-ui'
  ctx.textBaseline='middle'
  const width=ctx.measureText(title).width
  const anchor=byId[v.id].screen
  const hidden=anchor.z<cam.forward.dot(point.clone().sub(cam.origin))&&Math.hypot(x-anchor.x,y-anchor.y)<anchor.r
  ctx.strokeStyle='#ffdf9a'
  ctx.fillStyle='#ffdf9a'
  ctx.lineWidth=1.5
  if(hidden)ctx.setLineDash([2,2])
  ctx.beginPath();ctx.arc(x,y,6,0,2*Math.PI);ctx.stroke()
  if(!hidden){ctx.beginPath();ctx.arc(x,y,2.5,0,2*Math.PI);ctx.fill()}
  if(names){
    ctx.lineWidth=1
    const sign=x<cam.w*.5?1:-1
    for(const dy of [-35,35,-62,62,0])for(const side of [sign,-sign]){
      const left=x+(side===1?22:-22-width),right=left+width,top=y+dy-12,bottom=y+dy+12
      if(left<8||right>cam.w-8||top<4||bottom>cam.h-4)continue
      if(occupied.some(a=>a.left<right+4&&a.right>left-4&&a.top<bottom&&a.bottom>top))continue
      const f=7/Math.hypot(18,dy)
      ctx.beginPath();ctx.moveTo(x+side*18*f,y+dy*f);ctx.lineTo(x+side*18,y+dy);ctx.stroke()
      ctx.shadowColor='black';ctx.shadowBlur=5
      ctx.fillText(title,left,y+dy)
      occupied.push({left,right,top,bottom})
      ctx.restore();return
    }
  }
  ctx.restore()
}
