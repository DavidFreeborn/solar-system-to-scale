import { chromium } from 'playwright-core'
import { existsSync, readdirSync, mkdirSync } from 'node:fs'
import { resolve, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'
import assert from 'node:assert/strict'
import {programme,eventHash} from '../src/eventViews.js'
import {moments} from '../src/events.js'

const base=fileURLToPath(new URL('..',import.meta.url))
const cache=process.env.PLAYWRIGHT_BROWSERS_PATH||join(homedir(),'AppData/Local/ms-playwright')
const shell=existsSync(cache)&&readdirSync(cache).filter(p=>p.startsWith('chromium_headless_shell-')).sort().reverse().map(p=>join(cache,p,'chrome-headless-shell-win64/chrome-headless-shell.exe')).find(existsSync)
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||shell||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const remote=process.env.SOLAR_URL, directory=process.env.SOLAR_DIR||base
const url=remote||'https://solar.test/'
const output=process.env.SOLAR_REVIEW
const reports=[]
const errors=[]
if(output)mkdirSync(output,{recursive:true})
try{
 const p=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce',hasTouch:true})
 p.setDefaultTimeout(25000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
 if(!remote)await p.route('https://solar.test/**',route=>{
    const f=new URL(route.request().url()).pathname.slice(1)||'index.html'
    if(f==='analytics-consent.js'&&process.env.SOLAR_DIR)return route.fulfill({path:resolve(directory,'../../analytics-consent.js')})
    const path=resolve(directory,f)
    assert(!relative(directory,path).startsWith('..'))
    return route.fulfill({path})
 })
 const shot=async name=>{
   if(output) await p.screenshot({path:join(output,name+'.jpg'),quality:91})
 }
 const click=s=>p.locator(s).click()
 const wait=async v=>{
   await p.waitForFunction(v=>{
     const s=window.solarReview?.view()
     return s&&s.shot===v.key&&s.id===v.id&&!s.moving&&!s.pending&&!s.objects.some(o=>o.state==='loading')
   },v)
   const s=await p.evaluate(()=>solarReview.view())
   assert(!s.objects.some(o=>o.state==='error'),v.key)
   assert.equal(s.observer,v.from)
   const layout=await p.evaluate(()=>({
     width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth||[...document.querySelectorAll('#eventBar button,#eventTime button')].some(b=>b.getBoundingClientRect().right>innerWidth+.5),
     stage:document.getElementById('stage').clientHeight
   }))
   assert(!layout.overflow&&layout.stage>=100,JSON.stringify([s.event,s.shot,layout]))
   return s
 }
 const select=async v=>await p.locator('[data-view="'+v.key+'"]').count()?click('[data-view="'+v.key+'"]'):p.selectOption('#flightStages',v.key)
 await p.goto(url+'?review')
 await p.waitForFunction(()=>window.solarReview)
 const subset=process.argv.slice(2)
 for(const row of moments){
   const e=programme(row)
   if(subset.length&&!subset.includes(e.key))continue
   await click('#events');await click('#'+e.key)
   for(const [i,v] of e.views.entries()){
     if(i)await select(v)
     const s=await wait(v)
     assert.equal(s.jd,v.range?.[0]??e.time)
     assert.equal(s.speed,v.speed||e.speed)
     assert.equal(new URL(p.url()).hash,eventHash(e,v))
     await shot(e.key+'-'+v.key)
     reports.push([e.key,v.key])
   }
   console.log(e.key,reports.length)
 }
 if(!subset.length){
   for(const [w,h] of [[390,844],[640,400],[320,568],[844,390]]){
     await p.setViewportSize({width:w,height:h})
     for(const key of ['solarEclipse','lunarEclipse','pluto15','mercury19','halley86']){
       const e=programme(moments.find(x=>x[0]===key))
       await click('#events');await p.tap('#'+key)
       await wait(e.views[0])
       const v=key==='lunarEclipse'?e.views[2]:e.views[1]
       await select(v);await wait(v)
       await shot('phone-'+w+'-'+key)
       if(key==='lunarEclipse'||key==='solarEclipse'){
         await select(e.views.at(-1));await wait(e.views.at(-1));await shot('side-'+w+'-'+key)
       }
     }
   }
   await p.setViewportSize({width:1366,height:768})
   const e=programme(moments.find(x=>x[0]==='solarEclipse'))
   await p.goto(url+'?review#event/solarEclipse/ground')
   const s=await wait(e.views[1])
   await p.locator('#scrub').fill('-5000')
   await p.waitForFunction(()=>solarReview.view().progress<-.49)
   await shot('partial')
   await select(e.views[2])
   const back=await wait(e.views[2])
   assert(Math.abs(back.progress+.5)<1e-6)
   await click('#resetEvent')
   assert.equal((await wait(e.views[2])).jd,s.jd)
   await click('#startEvent')
   await click('#toggle');await p.waitForFunction(()=>solarReview.view().progress>-.999)
   await click('#toggle')
   await click('#endEvent')
   assert(await p.locator('#eventBar').isHidden())
 }
 assert.deepEqual(errors,[])
 console.log('PASS',reports.length,'event views')
}finally{
 if(errors.length)console.log(errors.slice(0,4))
 await browser.close()
}
