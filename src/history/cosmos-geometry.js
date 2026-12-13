import * as T from 'three'
import {LineSegments2} from 'three/addons/lines/LineSegments2.js'
import {LineSegmentsGeometry} from 'three/addons/lines/LineSegmentsGeometry.js'
import {LineMaterial} from 'three/addons/lines/LineMaterial.js'

export const vec=([x,y,z=0]=[0,0])=>new T.Vector3(x,y,z)
export const hue=(hex='#bdd5ec')=>hex.slice(0,7)
const alpha=hex=>hex?.length===9?parseInt(hex.slice(7),16)/255:1
const tau=2*Math.PI

// Ring inclination rotates around the line of nodes. An explicitly closed
// ring avoids a gap even when zoomed far past the default viewing distance.
export function ringPoints({centre=[0,0],radius,tilt=0,node=0},steps=256){
  const sn=Math.sin(node),cn=Math.cos(node),st=Math.sin(tilt),ct=Math.cos(tilt)
  const [x,y,z=0]=centre
  const path=[]
  for(let i=0;i<steps;i++){
    const a=tau*i/steps,u=radius*Math.cos(a),v=radius*Math.sin(a)
    path.push([x+cn*u-sn*v*ct,y+sn*u+cn*v*ct,z+v*st])
  }
  path.push(path[0])
  return path
}

function strokes(capacity){
  const g=new LineSegmentsGeometry()
  g.setPositions(new Float32Array(capacity*6))
  const metric=new T.InstancedInterleavedBuffer(new Float32Array(capacity*2),2,1)
  g.setAttribute('instanceDistanceStart',new T.InterleavedBufferAttribute(metric,1,0))
  g.setAttribute('instanceDistanceEnd',new T.InterleavedBufferAttribute(metric,1,1))
  const m=new LineMaterial({transparent:true,depthWrite:false})
  const obj=new LineSegments2(g,m)
  obj.frustumCulled=false
  obj.renderOrder=4
  return obj
}

function surface(capacity){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(capacity*9),3))
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(capacity*9),3))
  const m=new T.MeshBasicMaterial({
    side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false,forceSinglePass:true
  })
  const obj=new T.Mesh(g,m)
  obj.frustumCulled=false
  obj.renderOrder=2
  return obj
}

function glass(){
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{tint:{value:new T.Color()}},
    vertexShader:`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 n,v;
      void main(){
        n=normalMatrix*normal;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        v=-mv.xyz;
        gl_Position=projectionMatrix*mv;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader:`
      #include <common>
      #include <logdepthbuf_pars_fragment>
      uniform vec3 tint;
      varying vec3 n,v;
      void main(){
        #include <logdepthbuf_fragment>
        float rim=1.-clamp(dot(normalize(n),normalize(v)),0.,1.);
        gl_FragColor=vec4(tint,.011+.10*pow(rim,3.)+.56*pow(rim,11.));
        #include <colorspace_fragment>
      }`
  })
  const globe=new T.Mesh(new T.SphereGeometry(1,128,80),m)
  globe.renderOrder=1
  return globe
}

// A small pool of persistent meshes allows the epicycles to move at each
// frame without allocating and discarding GPU buffers on every update.
export function construction(group){
  const bins=new Map()
  let step
  function next(make,n=1){
    const slots=bins.get(make)||[]
    bins.set(make,slots)
    const i=slots.used||0
    slots.used=i+1
    let slot=slots[i]
    if(!slot||slot.capacity<n){
      if(slot){
        group.remove(slot.obj)
        slot.obj.geometry.dispose()
        slot.obj.material.dispose()
      }
      const capacity=Math.max(1,2**Math.ceil(Math.log2(n)))
      slot=slots[i]={capacity,obj:make(capacity)}
      group.add(slot.obj)
    }
    return slot.obj
  }
  function begin(unitsPerPixel){
    step=unitsPerPixel
    for(const slots of bins.values())slots.used=0
  }
  function end(){
    for(const slots of bins.values())slots.forEach(({obj},i)=>{obj.visible=i<slots.used})
  }
  function line(points,{color,dashed=false,width,opacity},strong=false,edges=false){
    const length=edges?points.length/2:points.length-1
    if(!length)return
    const obj=next(strokes,length)
    const m=obj.material,g=obj.geometry
    m.color.set(hue(color))
    m.linewidth=width||(strong?1.75:1.4)
    m.opacity=(opacity??(dashed?.64:strong?.91:.77))*alpha(color)
    // LineMaterial's squared ends avoid a bright bead at every shared vertex.
    m.dashed=true
    m.dashSize=dashed?5*step:1
    m.gapSize=dashed?4*step:0
    const start=g.attributes.instanceStart,end=g.attributes.instanceEnd
    const metric=g.attributes.instanceDistanceStart.data
    let t=0
    for(let i=0;i<length;i++){
      const j=edges?2*i:i
      const [x,y,z=0]=points[j],[u,v,w=0]=points[j+1]
      start.setXYZ(i,x,y,z)
      end.setXYZ(i,u,v,w)
      if(dashed){
        metric.array[i*2]=t
        t+=Math.hypot(u-x,v-y,w-z)
        metric.array[i*2+1]=t
      }
    }
    start.data.needsUpdate=true
    if(dashed)metric.needsUpdate=true
    g.instanceCount=length
  }
  function faces(vertices,triangles,fill,opacity,lit){
    if(!triangles.length)return
    const obj=next(surface,triangles.length)
    const g=obj.geometry,m=obj.material
    const pos=g.attributes.position,col=g.attributes.color
    const tint=new T.Color(hue(fill)),key=new T.Vector3(-.35,.58,.73).normalize()
    let k=0
    for(const [i,j,l] of triangles){
      const a=vertices[i],b=vertices[j],c=vertices[l]
      const light=lit?.16+.84*Math.abs(vec(b).sub(vec(a)).cross(vec(c).sub(vec(a))).normalize().dot(key)):1
      for(const p of [a,b,c]){
        pos.setXYZ(k,p[0],p[1],p[2]||0)
        col.setXYZ(k++,tint.r*light,tint.g*light,tint.b*light)
      }
    }
    pos.needsUpdate=col.needsUpdate=true
    m.opacity=opacity*alpha(fill)
    g.setDrawRange(0,k)
  }
  function path(item){
    const {points,fill}=item
    if(points.length<2)return
    if(fill){
      const polygon=points.map(p=>new T.Vector2(p[0],p[1]))
      faces(points,T.ShapeUtils.triangulateShape(polygon,[]),fill,fill.length===9?1:.20,false)
    }
    if(item.color)line(points,item,true)
  }
  function solid({vertices,faces:polygons,color}){
    const triangles=[],edges=[],seen=new Set()
    for(const face of polygons){
      const ids=face.ids||face
      for(let i=1;i<ids.length-1;i++)triangles.push([ids[0],ids[i],ids[i+1]])
      for(let i=0;i<ids.length;i++){
        const a=ids[i],b=ids[(i+1)%ids.length]
        const key=Math.min(a,b)*vertices.length+Math.max(a,b)
        if(seen.has(key))continue
        seen.add(key)
        edges.push(vertices[a],vertices[b])
      }
    }
    faces(vertices,triangles,color,.12,true)
    line(edges,{color,opacity:.89,width:1.5},true,true)
  }
  function shell({centre,radius,color}){
    const obj=next(glass)
    obj.position.copy(vec(centre))
    obj.scale.setScalar(radius)
    obj.material.uniforms.tint.value.set(hue(color))
  }
  return {begin,end,line,path,solid,shell}
}
