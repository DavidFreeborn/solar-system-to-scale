import {byId,clamp} from './space.js'

// Keep map markers off the disc during an occultation. Labels with a
// dotted leader identify the projected position of the hidden Sun.
export function eclipseLabels(root){
  const names=['sun','earth','moon'].map(id=>{
    const label=document.createElement('span')
    label.className='eclipse-name'
    label.dataset.eclipse=id
    root.append(label)
    return [byId[id],label]
  })
  return (ctx,cam,visible,layer,occupied)=>{
    for(const [,label] of names)label.hidden=true
    if(!visible)return
    const {w,h}=cam
    const {sun,earth,moon}=byId
    const fits=({x,y,z})=>z>0&&x>=0&&y>=0&&x<w&&y<h
    const foreground=names.map(([b])=>b).filter(b=>b!==cam.observer&&fits(b.screen))
    function place(el,x,y,offsets,protect=true){
      el.hidden=false
      const a=el.offsetWidth/2,b=el.offsetHeight/2
      for(const [dx,dy] of offsets){
        const cx=clamp(x+dx,a+9,w-a-9),cy=clamp(y+dy,b+7,h-b-7)
        const left=cx-a,right=cx+a,top=cy-b,bottom=cy+b
        if(occupied.some(o=>o.left<right+5&&o.right>left-5&&o.top<bottom+4&&o.bottom>top-4))continue
        if(protect&&foreground.some(({screen:s})=>Math.hypot(s.x-clamp(s.x,left,right),s.y-clamp(s.y,top,bottom))<s.r+4))continue
        occupied.push({left,right,top,bottom})
        el.style.transform='translate('+left+'px,'+top+'px)'
        return [cx,cy]
      }
      el.hidden=true
    }
    for(const [body,el] of names){
      if(body===cam.observer||!layer[body===moon?'moon':'planet'])continue
      const {x,y,z,r}=body.screen
      if(!fits(body.screen)){
        if(body!==sun)continue
        const behind=cam.forward.dot(cam.origin.clone().normalize())>.85
        const dx=(x-w/2)*Math.sign(z),dy=(y-h/2)*Math.sign(z)
        const arrow=['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8]
        el.textContent=behind?'Sun behind camera':arrow==='←'?'← Sun':'Sun '+arrow
        place(el,behind||dx<0?0:w,h*.5,[[0,0],[0,-37],[0,37],[0,75],[0,-75]],false)
        continue
      }
      const covered=body===sun&&foreground.some(b=>b!==sun&&b.screen.z<z&&Math.hypot(b.screen.x-x,b.screen.y-y)+r<=b.screen.r*1.005)
      el.textContent=body.name+(covered?' (hidden)':'')
      const vertical=body===sun?-1:cam.observer||body===earth||cam.chart?.angleView==='limb'?1:-1
      const side=body===sun?-1:1
      const gap=r+31,offsets=[[0,vertical*gap],[side*(gap+15),0],[0,-vertical*gap],[-side*(gap+15),0]]
      for(const b of cam.observer?foreground:[]){
        if(b===body)continue
        const other=b.screen
        if(Math.hypot(x-other.x,y-other.y)<r+other.r+45){
          offsets.unshift([other.x-x,other.y-y+vertical*(other.r+35)])
          offsets.push([other.x-x+side*(other.r+55),other.y-y])
        }
      }
      const at=place(el,x,y,offsets)||place(el,x,y,offsets,false)
      if(!at)continue
      const [cx,cy]=at
      ctx.save()
      ctx.strokeStyle=body===sun?'#ffdb99':'#d4e5f7'
      ctx.lineWidth=1
      if(r<4.8){
        ctx.beginPath();ctx.arc(x,y,4.8,0,2*Math.PI);ctx.stroke()
      }
      const d=Math.hypot(cx-x,cy-y)
      const stop=Math.min(12*d/Math.abs(cy-y),(.5*el.offsetWidth+5)*d/Math.abs(cx-x))
      if(covered)ctx.setLineDash([2,3])
      const gapToLimb=Math.max(r+2,5)
      if(d>gapToLimb+stop+2){
        ctx.beginPath()
        ctx.moveTo(x+(cx-x)*gapToLimb/d,y+(cy-y)*gapToLimb/d)
        ctx.lineTo(cx+(x-cx)*stop/d,cy+(y-cy)*stop/d)
        ctx.stroke()
      }
      ctx.restore()
    }
  }
}
