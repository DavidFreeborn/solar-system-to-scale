// Optional offline build. The two inputs and their provenance are listed in SKY.md.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import {recordSize} from './astrometry.js'

const source=process.argv[2], dest=fileURLToPath(new URL('../../assets/sky/',import.meta.url))
function input(name,sha){
  const bytes=readFileSync(join(source,name))
  if(createHash('sha256').update(bytes).digest('hex')!==sha)throw Error('Unexpected source file '+name)
  return bytes
}

// Approximate a black body from B−V using Ballesteros (2012), then the
// Kang et al. (2002) fit for CIE xy and the XYZ to linear sRGB matrix.
function colour(index){
  if(index==='')return [255,255,255]
  const t=Math.min(25000,Math.max(1667,4600*(1/(.92*index+1.7)+1/(.92*index+.62))))
  const w=1000/t
  const x=t<4000 ? -.2661239*w**3-.234358*w*w+.8776956*w+.17991 :
                     -3.0258469*w**3+2.1070379*w*w+.2226347*w+.24039
  const y=t<2222 ? -1.1063814*x**3-1.3481102*x*x+2.18555832*x-.20219683 :
          t<4000 ? -.9549476*x**3-1.37418593*x*x+2.09137015*x-.16748867 :
                    3.081758*x**3-5.8733867*x*x+3.75112997*x-.37001483
  const z=1-x-y
  const rgb=[3.24045*x-1.53714*y-.49853*z, -.96927*x+1.87601*y+.04156*z, .05564*x-.20403*y+1.05723*z]
  return rgb.map(c=>{
    const u=Math.max(0,c)/Math.max(...rgb)
    return Math.round(255*(u<=.0031308?12.92*u:1.055*u**(1/2.4)-.055))
  })
}
const rows=input('hygdata_v41.csv','d9f69fd86bbf90a4e4d52b4c5c53eacfa6dfc0bfdef85bfd94f095e0bebe4ebd')
  .toString().trimEnd().split(/\r?\n/)
const fields=rows.shift().replaceAll('"','').split(',')
// NASA SVS's cross-check of HIP2 against Yale flags these genuinely missing
// stars. Only 15 have HYG entries. Exclude alternate entries for doubles.
const yale=new Set([4210,4375,4374,5978,5977,4729,2322,5343,2950,1982,5034,2366,4619,1704,6660,6263,2341,6848])
const stars=[]
for(const row of rows){
  const cells=row.split(',') // No quoted commas in this pinned file.
  if(cells.length!==fields.length)throw Error('Unexpected CSV format')
  const get=key=>cells[fields.indexOf(key)]
  if(+get('mag')>8||(!get('hip')&&!yale.has(+get('hr'))))continue
  const record=Buffer.alloc(recordSize)
  record.writeFloatLE(+get('rarad'),0)
  record.writeFloatLE(+get('decrad'),4)
  record.writeFloatLE(+get('dist')<100000?1/get('dist'):0,8)
  record.writeInt16LE(Math.round(get('pmra')*4),12)
  record.writeInt16LE(Math.round(get('pmdec')*4),14)
  record.writeInt16LE(Math.round(get('rv')*80),16)
  record.writeInt16LE(Math.round(get('mag')*1000),18)
  record.set(colour(get('ci')),20)
  stars.push(record)
}
stars.sort((a,b)=>a.readInt16LE(18)-b.readInt16LE(18))
writeFileSync(join(dest,'hyg.bin'),Buffer.concat(stars))
const png=input('milkyway-2020.png','6dbb55798cf64c0e306ebe21b1e57c9dee4a6207a83cf52fe9a732f1fbaaed38')
// Band-limit the unresolved background before lossy compression.
const map=await sharp(png).blur(.65).webp({quality:80,effort:5}).toFile(join(dest,'milky-way.webp'))
console.log(stars.length+' stars, '+map.size+' bytes of Galactic background')
