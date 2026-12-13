import * as T from 'three'
import {unzlibSync} from 'three/examples/jsm/libs/fflate.module.js'

// Delta streams group the same coordinate of all vertices. The unsigned
// modular addition below also handles long backwards index jumps at UV seams.
export function readFacets(file) {
 const raw=unzlibSync(new Uint8Array(file))
 const [n,faces,mapped,version]=new Uint32Array(raw.buffer,raw.byteOffset,4)
 if(version!==1||n>200000||faces>400000)throw Error('Unrecognised mission mesh')
 let offset=16
 const arrays=(C,k,scale)=>{
   const a=new C(raw.buffer,raw.byteOffset+offset,k*n)
   offset+=a.byteLength
   const out=new Float32Array(k*n)
   for(let j=0;j<k;j++){
     const stream=a.subarray(n*j,n*(j+1))
     for(let i=0;i<n;i++){
       if(i)stream[i]+=stream[i-1]
       out[k*i+j]=stream[i]*scale
     }
   }
   return new T.BufferAttribute(out,k)
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',arrays(Int16Array,3,1/32767))
 const normals=new Int8Array(raw.buffer,raw.byteOffset+offset,n*3)
 offset+=3*n
 geom.setAttribute('normal',new T.BufferAttribute(normals,3,true))
 geom.setAttribute('shadowing',new T.BufferAttribute(new Uint8Array(raw.buffer,raw.byteOffset+offset,n),1,true))
 offset+=n
 if(mapped)geom.setAttribute('uv',arrays(Uint16Array,2,1/30000))
 const Index=n>65535?Uint32Array:Uint16Array
 const indices=new Index(faces*3)
 const col=new Index(raw.slice(offset).buffer)
 for(let j=0;j<3;j++)for(let i=0;i<faces;i++){
   const k=j*faces+i
   if(i)col[k]+=col[k-1]
   indices[3*i+j]=col[k]
 }
 geom.setIndex(new T.BufferAttribute(indices,1))
 geom.computeBoundingSphere()
 return geom
}
