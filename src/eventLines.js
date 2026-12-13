import * as T from 'three'
import {byId,vector,sun,north} from './space.js'

// Shadow radii in the plane perpendicular to the centre line, at distance
// x behind a spherical body. The two tangents use the difference or sum
// of the radii. Stop drawing the umbra at its apex.
export function shadowRadius(r,d,x,outer=false){
  const slope=(sun.r+(outer?r:-r))/d
  return Math.max(0,(r+(outer?1:-1)*x*slope)/Math.sqrt(1-slope*slope))
}

export function eventLines(scene){
  const pool=[]
  let next
  function line(cam,points,colour,opacity,centre){
    if(next===pool.length){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.BufferAttribute(new Float32Array(3*484),3))
      const obj=new T.Line(geo,new T.LineBasicMaterial({transparent:true,depthWrite:false}))
      obj.frustumCulled=false
      pool.push(obj)
      scene.add(obj)
    }
    const obj=pool[next++],attr=obj.geometry.attributes.position
    obj.visible=true
    const offset=(centre||vector()).clone().sub(cam.origin)
    for(const [i,p] of points.entries())attr.setXYZ(i,(p.x+offset.x)/cam.dist,(p.y+offset.y)/cam.dist,(p.z+offset.z)/cam.dist)
    obj.geometry.setDrawRange(0,points.length)
    attr.needsUpdate=true
    obj.material.color.set(colour)
    obj.material.opacity=opacity
  }
  return (cam,lines,progress)=>{
    for(const obj of pool)obj.visible=false
    next=0
    const v=cam.chart
    if(!v||!lines.on)return
    if(v.track&&lines.probe){
      const origin=byId[v.id].pos
      const i=Math.max(0,Math.min(480,progress*480))
      const current=byId[v.probe].pos.clone().sub(origin)
      line(cam,[...v.track.slice(0,Math.ceil(i)),current],0xffd491,1,origin)
      line(cam,[current,...v.track.slice(Math.floor(i)+1)],0xffe6b3,.48,origin)
    }
    if(v.rays&&lines.planet){
      for(const [a,b] of v.rays)line(cam,[byId[a].pos,byId[b].pos],0xffcf85,.85)
    }
    if(v.crossing&&lines.moon){
      const earth=byId.earth
      const centre=byId.moon.pos.clone().add(v.origin)
      const axis=earth.pos.clone().normalize()
      const right=north.clone().cross(axis).normalize(),up=axis.cross(right)
      const xy=(x,y)=>right.clone().multiplyScalar(x).addScaledVector(up,y)
      for(const outer of [true,false]){
        const r=shadowRadius(earth.r,earth.pos.length(),v.depth,outer)
        const circle=Array.from({length:241},(_,i)=>xy(r*Math.cos(i*Math.PI/120),r*Math.sin(i*Math.PI/120)))
        line(cam,circle,outer?0x86c5ff:0xffc17f,.95,centre)
      }
      line(cam,v.crossingPath.map(([x,y])=>xy(x,y)),0xf4f6ff,.48,centre)
    }
    if(v.eclipse&&lines.moon){
      const source=byId[v.eclipse],axis=source.pos.clone().normalize()
      const side=axis.clone().cross(cam.forward).normalize()
      const d=source.pos.length(),length=byId.moon.rel.length()*1.115
      for(const outer of [true,false]){
        const end=outer?length:Math.min(length,source.r*d/(sun.r-source.r))
        const radius=x=>shadowRadius(source.r,d,x,outer)
        for(const sign of [1,-1]){
          const a=side.clone().multiplyScalar(sign*radius(0))
          const b=axis.clone().multiplyScalar(end).addScaledVector(side,sign*radius(end))
          line(cam,[a,b],outer?0xb4cfe5:0xffcc90,outer?.48:.91,source.pos)
        }
      }
    }
  }
}
