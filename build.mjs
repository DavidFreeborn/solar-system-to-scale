import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=f=>readFileSync('src/'+f,'utf8').trim()
const url='https://davidfreeborn.github.io/solar-system-to-scale/'
const html=read('index.html').replace('TOOL_SHELL',read('tool-shell.css')+'\n'+read('history/style.css')).replace('METHODS',read('about.html')).replaceAll('ROOT_URL',url)
await build({absWorkingDir:process.cwd(),entryPoints:['src/main.js'],bundle:true,minify:true,legalComments:'eof',target:'es2022',outfile:'solar.js',loader:{'.vert':'text','.frag':'text'}})
writeFileSync('index.html',html)
writeFileSync('.nojekyll','')

