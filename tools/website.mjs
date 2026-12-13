// Copy the deployable files into the existing website without its own build inputs.
import {readFileSync,writeFileSync,cpSync,existsSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
if(!process.argv[2])throw Error('Pass the path of the website checkout')
const root=resolve(process.argv[2])
if(!existsSync(join(root,'src/pages/fun.astro')))throw Error('Expected the Interactive Tools checkout')
const dest=join(root,'public/fun/solar-system-to-scale')
const source=fileURLToPath(new URL('..',import.meta.url))
const page='https://davidfreeborn.github.io/solar-system-to-scale/'
const website='https://www.davidpeterwallisfreeborn.com/fun/solar-system-to-scale/'
const html=readFileSync(join(source,'index.html'),'utf8').replaceAll(page,website)
if(!html.includes('<link rel="canonical" href="'+website+'">'))throw Error('Missing canonical')
mkdirSync(dest,{recursive:true})
writeFileSync(join(dest,'index.html'),html)
for(const f of ['solar.js','solar.svg','solar.css','assets','EB-GARAMOND-OFL.txt','THREE-LICENSE.txt','SPACE-CREDITS.txt','preview.jpg']){
  cpSync(join(source,f),join(dest,f),{recursive:true,filter:s=>!/(satellite\.es\.js|2k_(earth_\w+|moon|jupiter|mars)\.jpg)$/.test(s)})
}
console.log('Copied website files to '+dest)
