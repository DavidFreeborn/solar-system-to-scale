import * as T from 'three'
import {LineSegments2} from 'three/addons/lines/LineSegments2.js'
import {LineSegmentsGeometry} from 'three/addons/lines/LineSegmentsGeometry.js'
import {LineMaterial} from 'three/addons/lines/LineMaterial.js'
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
  const routes=[]
  function arc(cam,v,past){
    const slot=Number(past)
    if(!routes[slot]){
      const mat=new LineMaterial({color:past?0xffd181:0x8ce9dc,linewidth:past?2.6:1.65,
        transparent:true,opacity:past?1:.8,depthWrite:false})
      const obj=routes[slot]=new LineSegments2(new LineSegmentsGeometry(),mat)
      obj.frustumCulled=false
      obj.renderOrder=past?3:2
      scene.add(obj)
    }
    const obj=routes[slot],geo=obj.geometry
    const n=v.track.length
    if(!geo.attributes.instanceStart||geo.attributes.instanceStart.count<n){
      geo.dispose()
      obj.geometry=new LineSegmentsGeometry().setPositions(new Float32Array(6*n))
    }
    const {instanceStart:a,instanceEnd:b}=obj.geometry.attributes
    const centre=byId[v.id].pos.clone().sub(cam.origin)
    const put=(attr,i,p)=>attr.setXYZ(i,(p.x+centre.x)/cam.dist,(p.y+centre.y)/cam.dist,(p.z+centre.z)/cam.dist)
    let count=0
    for(let i=past?0:v.index;i<(past?v.index+1:n-1);i++){
      const p=!past&&i===v.index?v.marker:v.track[i]
      const q=past&&i===v.index?v.marker:v.track[i+1]
      if(p.distanceToSquared(q)<1e-10)continue
      put(a,count,p);put(b,count++,q)
    }
    obj.geometry.instanceCount=count
    obj.visible=count>0
    a.data.needsUpdate=true
  }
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
    const obj=pool[next++]
    if(obj.geometry.attributes.position.count<points.length){
      obj.geometry.dispose()
      obj.geometry=new T.BufferGeometry()
      obj.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(3*2**Math.ceil(Math.log2(points.length))),3))
    }
    const attr=obj.geometry.attributes.position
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
    for(const obj of routes)obj.visible=false
    next=0
    const v=cam.chart
    if(!v||!lines.on)return
    if(v.journey&&lines.probe){
      arc(cam,v,false);arc(cam,v,true)
    }else if(v.track&&lines.probe){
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
          // A boundary that hits the receiving body ends at its surface.
          const sphere=source===byId.moon?byId.earth:byId.moon
          const c=sphere.pos.clone().sub(source.pos).sub(a)
          const ray=b.clone().sub(a).normalize()
          const half=sphere.r**2-c.clone().cross(ray).lengthSq()
          if(half>0){
            const first=c.dot(ray)-Math.sqrt(half)
            if(first>0&&first<a.distanceTo(b))b.copy(a).addScaledVector(ray,first)
          }
          line(cam,[a,b],outer?0xa2d9ff:0xffcc90,outer?.77:1,source.pos)
          if(v.angleView){
            // Continue each tangent back to the corresponding solar limb.
            const limb=axis.clone().multiplyScalar(-d)
              .addScaledVector(side,sign*(outer?-1:1)*sun.r*radius(0)/source.r)
            line(cam,[limb,a],outer?0xa2d9ff:0xffcc90,outer?.36:.64,source.pos)
          }
        }
      }
    }
  }
}
