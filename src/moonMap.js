import {family,byId,vector,bar} from './space.js'
import {elements,ellipse} from './paths.js'
import {views,short} from './views.js'
import {barycentricOffset} from './moons.js'

// Orthographic enlargement along the same line of sight as the main map.
// Projection and the scale bar both use the same pixels per kilometre.
const el=id=>document.getElementById(id)
const featured='moon phobos deimos io europa ganymede callisto mimas enceladus tethys dione rhea titan iapetus triton proteus miranda ariel umbriel titania oberon charon nix hydra'.split(' ')
export function moonMap(go,invalidate){
  const box=el('magnifier'),canvas=el('moonMap'),ctx=canvas.getContext('2d'),buttons=el('moonTargets')
  let parent=null,objects=[]
  function close(){
    parent=null;box.hidden=true;invalidate()
  }
  el('closeInset').onclick=close
  function open(id){
    if(parent===byId[id])return close()
    parent=byId[id];box.hidden=false
    const route=id+'-moons'
    const title=el('enterSystem')
    title.textContent=views[route].name+'  ›'
    title.title='Zoom to '+views[route].name
    title.onclick=()=>go(route)
    objects=[parent,...family(id).filter(m=>featured.includes(m.id)).sort((a,b)=>b.r-a.r)]
    buttons.replaceChildren(...objects.map(b=>{
      const button=document.createElement('button')
      button.textContent=short(b);button.onclick=()=>go(b.id)
      button.setAttribute('aria-label','Go to '+b.name)
      return button
    }))
    invalidate()
  }
  function draw(cam,jd,showNames,showPaths){
    if(!parent)return
    if(!showNames){close();return}
    const dpi=Math.min(devicePixelRatio,2),w=canvas.clientWidth,h=canvas.clientHeight
    if(w<=0||h<=0)return
    if(canvas.width!==Math.round(w*dpi)||canvas.height!==Math.round(h*dpi)){
      canvas.width=w*dpi;canvas.height=h*dpi
    }
    ctx.setTransform(dpi,0,0,dpi,0,0);ctx.clearRect(0,0,w,h)
    const extent=views[parent.id+'-moons'].extent
    const scale=Math.min(w,h)*.405/extent
    const q=cam.camera.quaternion.clone().invert(),pt=vector()
    function project(x,y,z){
      pt.set(x,y,z).applyQuaternion(q)
      return [w/2+pt.x*scale,h/2-pt.y*scale]
    }
    const binary=parent.id==='pluto'
    const centre=binary?vector(...barycentricOffset('pluto',jd)):vector()
    const locations=objects.map((b,index)=>{
      if(index===0&&!binary)return [w/2,h/2]
      if(showPaths){
        const orbit=elements(b,jd,binary&&(index===0||b.id==='charon'))
        if(orbit){
          const line=ellipse(orbit,new Float64Array(3*129))
          ctx.beginPath();ctx.strokeStyle='#7498b9a6';ctx.lineWidth=.9
          for(let k=0;k<line.length;k+=3)ctx.lineTo(...project(line[k],line[k+1],line[k+2]))
          ctx.stroke()
        }
      }
      return project(...(index===0?centre:b.rel.clone().add(centre)).toArray())
    })
    const measure=bar(1/scale,90)
    ctx.fillStyle='#c2d2e3';ctx.font='12px system-ui'
    ctx.fillText(measure.text,11,h-15);ctx.fillRect(11,h-10,measure.px,1)
    const taken=[[0,h-29,126,h]]
    locations.forEach(([x,y],i)=>{
      const b=objects[i],r=Math.max(i===0?3:2,b.r*scale)
      ctx.fillStyle=i?'#e6eef8':'#f9cb84';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
      const btn=buttons.children[i]
      btn.hidden=false
      const bw=btn.offsetWidth,bh=btn.offsetHeight
      for(const dy of [0,-26,26,-52,52,-78,78,-104,104]){
        for(const side of [x>w*.67?-1:1,x>w*.67?1:-1]){
          const l=x+side*(r+3)-(side<0?bw:0),t=y+dy-bh/2
          if(l<1||t<0||l+bw>w-1||t+bh>h||taken.some(([a,b,c,d])=>l<c&&l+bw>a&&t<d&&t+bh>b))continue
          if(locations.some(([u,v],j)=>i!==j&&u>l-2&&u<l+bw+2&&v>t-1&&v<t+bh+1))continue
          if(dy){
            ctx.beginPath();ctx.strokeStyle='#8394ad';ctx.moveTo(x,y)
            ctx.lineTo(l+(side<0?bw:0),t+bh/2);ctx.stroke()
          }
          btn.style.transform='translate('+l+'px,'+t+'px)'
          taken.push([l,t,l+bw,t+bh]);return
        }
      }
      btn.hidden=true
    })
  }
  return {open,draw,close,get visible(){return !!parent}}
}
