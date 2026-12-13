// MESSENGER DEM v2. Sphere radius 2,439,400 m, 0.5 m per count.
// Read the uncompressed 16-bit elevation strips in four-row bands.
import {openSync,readSync,closeSync} from 'node:fs'
import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
const f=openSync(process.argv[2],'r'),header=Buffer.alloc(92981)
readSync(f,header)
const info=header.toString('latin1')
if(!info.startsWith('II')||!info.includes('role="scale">0.5<'))throw Error('Check USGS DEM edition')
const tags={}
for(let i=header.readUInt32LE(4),n=header.readUInt16LE(i),j=i+2;j<i+2+n*12;j+=12){
  const type=header.readUInt16LE(j+2)
  tags[header.readUInt16LE(j)]=type===3?header.readUInt16LE(j+8):header.readUInt32LE(j+8)
}
const w=5760,h=2880,n=w*4
if(tags[256]!==n||tags[257]!==h*4||tags[259]!==1||tags[278]!==1||tags[339]!==2)throw Error('Check layout')
const grid=new Float32Array(w*h),strip=Buffer.alloc(n*8)
for(let y=0;y<h;y++){
  const start=header.readUInt32LE(tags[273]+16*y)
  if(readSync(f,strip,0,strip.length,start)!==strip.length)throw Error('Truncated DEM')
  for(let x=0;x<w;x++){
    const k=y*w+(x+w/2)%w
    let z=0,nv=0
    for(let m=0;m<4;m++)for(let q=0;q<4;q++){
      const a=strip.readInt16LE(2*(m*n+4*x+q))
      if(a!==-32768){z+=a;nv++}
    }
    if(!nv)throw Error('Missing grid cell')
    grid[k]=z*.5/nv
  }
}
closeSync(f)
const pixels=Buffer.alloc(w*h*3),metres=Math.PI*2439400/h
const pack=x=>Math.max(0,Math.min(255,Math.round(x)))
for(let y=0;y<h;y++){
  const lat=metres*Math.max(.025,Math.sin((y+.5)*Math.PI/h))
  for(let x=0;x<w;x++){
    const i=y*w+x
    pixels[3*i]=pack(128+80*(grid[y*w+(x+1)%w]-grid[y*w+(x+w-1)%w])/lat)
    pixels[3*i+1]=pack(128+80*(grid[Math.max(0,y-1)*w+x]-grid[Math.min(h-1,y+1)*w+x])/metres)
    pixels[3*i+2]=pack(96+grid[i]/128)
  }
}
const result=await sharp(pixels,{raw:{width:w,height:h,channels:3}}).resize(4096,2048).webp({lossless:true,effort:3}).toFile(fileURLToPath(new URL('../assets/detail/mercury-terrain.webp',import.meta.url)))
console.log(result.size)
