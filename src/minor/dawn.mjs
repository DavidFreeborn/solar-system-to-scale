// Reproject the corresponding DLR mosaic samples to the atlas's UV grids.
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import sharp from 'sharp'

const input=process.argv[2]
const output=fileURLToPath(new URL('../../assets/minor/',import.meta.url))
for(const [id,file,width,height,offset] of [
  ['vesta','Vesta_Dawn_FC_HAMO_Mosaic_Global_74ppd.tif',26704,13352,107455],
  ['ceres','usgs-ceres.tif',7383,3691,30177]
]){
  const grid=readFileSync(join(input,file)).subarray(offset)
  if(grid.length!==width*height)throw Error('Unexpected raster format')
  let result=await sharp(grid,{raw:{width,height,channels:1},limitInputPixels:false})
    .greyscale().resize(4096,2048,{fit:'fill'}).raw().toBuffer()
  if(id==='ceres'){
    // 0–360° east to a map centred on 0°.
    for(let i=0;i<result.length;i+=4096){
      const row=result.subarray(i,i+4096)
      const start=Buffer.from(row.subarray(0,2048))
      row.copyWithin(0,2048)
      start.copy(row,2048)
    }
  }
  const photo=await sharp(result,{raw:{width:4096,height:2048,channels:1}})
    .webp({quality:94,effort:4}).toFile(join(output,id+'.webp'))
  console.log(id,photo.size)
}
const slopes=readFileSync(join(input,'ceres-terrain.rgb'))
const channels=await sharp(slopes,{raw:{width:4320,height:2160,channels:3}})
  .resize(3072,1536).raw().toBuffer()
for(let i=0;i<channels.length;i++)channels[i]=Math.min(254,2*Math.round(channels[i]/2))
const terrain=await sharp(channels,{raw:{width:3072,height:1536,channels:3}})
  .webp({lossless:true,effort:3}).toFile(join(output,'ceres-terrain.webp'))
console.log('Ceres terrain',terrain.size)
