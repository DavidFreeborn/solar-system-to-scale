import { chromium } from 'playwright-core'
import { readFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs'
import { resolve, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'
import assert from 'node:assert/strict'
import {models as historicalModels} from '../src/history/models.js'
import {article} from '../src/articles.js'
import {writeFileSync} from 'node:fs'
import {moments} from '../src/events.js'
import { all, byId, toJD } from '../src/space.js'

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
 const ready=async id=>{
   await p.waitForFunction(id=>{
     const s=window.solarReview?.view()
     if(!s||s.id!==id||s.moving||s.pending||s.objects.some(o=>o.state==='loading'))return false
     return !s.objects.some(o=>o.id===id&&!o.visible)
   },id)
   const s=await p.evaluate(()=>solarReview.view())
   assert(!s.objects.some(o=>o.state==='error'),'asset error '+id)
   assert(s.dist>0&&s.scale.px>0)
   return s
 }
 const go=async id=>{await p.evaluate(id=>solarReview.go(id),id);return ready(id)}
 const measure=async id=>{
   const check=await p.evaluate(()=>{
     const outside=[...document.querySelectorAll('header button,footer button,#links button,#zoom button,#rate,#title,#scale')].filter(e=>{
       const r=e.getBoundingClientRect()
       return r.width>0&&(r.left<-.1||r.top<0||r.right>innerWidth+.1||r.bottom>innerHeight+.1)
     }).map(e=>e.id||e.textContent)
     return {outside,overflow:document.body.scrollWidth-innerWidth,heading:getComputedStyle(document.querySelector('h1')).fontFamily}
   })
   assert.equal(check.overflow,0)
   assert.deepEqual(check.outside,[],id)
   assert.match(check.heading,/Garamond/)
 }
 await p.goto(url+'?review#earth',{waitUntil:'domcontentloaded'})
 let s=await ready('earth')
 assert(!s.run)
 await p.evaluate(()=>document.fonts.ready)
 await shot('first')
 assert.equal(await p.locator('h1').count(),1)
 assert.equal(await p.locator('nav.tool-navigation a').count(),1)
 await click('#overview');await ready('system')
 await click('#options')
 assert(!await p.isChecked('#colours'))
 await click('#colours');assert(await p.locator('#app.coloured').count())
 await click('#allNames');assert.equal(await p.locator('#layers input[id^="names-"]:checked').count(),6)
 await click('#allOrbits');assert.equal(await p.locator('#layers input[id^="lines-"]:checked').count(),6)
 await click('#allNames');await click('#allOrbits')
 assert.equal(await p.locator('#layers input:checked').count(),0)
 await click('#defaults');assert(!await p.isChecked('#colours'));await p.keyboard.press('Escape')
 await ready('system');assert.equal(await p.locator('#labelToggle').getAttribute('aria-pressed'),'true')
 await click('#natural');assert((await ready('system')).natural)
 assert.equal(await p.locator('.target:visible').count(),0)
 await click('#natural');assert(!(await ready('system')).natural)
 await click('#pathToggle');assert(!(await ready('system')).paths.length)
 await click('#restore');assert((await ready('system')).paths.length>0)
 const planets=await p.locator('.target:not([hidden])').allTextContents()
 assert(planets.includes('Neptune')&&planets.includes('Earth'),planets.join(' '))
 await shot('overview')
 await click('#links [data-go=inner]');await ready('inner')
 await click('[data-key=earth]');await ready('earth')
 await click('#links [data-go=earth-moons]');await ready('earth-moons')
 await click('[data-key=moon]');await ready('moon')
 await click('#details');assert.equal(await p.locator('#wiki').getAttribute('href'),article(byId.moon));assert.match(await p.locator('#values').innerText(),/3,474.8/)
 await p.keyboard.press('Escape')
 await click('#find')
 await p.fill('#query','Enceladus');await p.keyboard.press('Enter');await ready('enceladus')
 await click('#links [data-go=enceladus-orbit]');await ready('enceladus-orbit')
 await click('#find');await p.fill('#query','ISS');await p.keyboard.press('Enter');await ready('iss')
 await click('#links [data-go=iss-orbit]');await ready('iss-orbit')
 await shot('station-orbit')
 assert(await p.locator('[data-key=iss]').isVisible())
 await click('#labelToggle');await click('#pathToggle');await click('#options');await click('#fill')
 await p.keyboard.press('Escape')
 assert.equal(await p.locator('.target:visible').count(),0)
 await click('#options');await click('#reset');await ready('earth')
 await click('#events');await click('#solarEclipse');await ready('earth');await shot('solar-eclipse')
 await click('#events');await click('#lunarEclipse');s=await ready('moon')
 assert(s.objects.find(o=>o.id==='moon').shadow<.001)
 await shot('lunar-eclipse')
 await p.selectOption('#rate','3600')
 const jd=s.jd
 await click('#toggle')
 await p.waitForFunction(jd=>solarReview.view().jd>jd+.003,jd)
 await click('#toggle')
 await click('#date');await click('#reverse')
 const after=await p.evaluate(()=>solarReview.view().jd)
 await click('#toggle');await p.waitForFunction(after=>solarReview.view().jd<after-.002,after);await click('#toggle')
 await click('#date');await p.fill('#when','2026-12-13T12:00');await click('#calendar [type=submit]')
 const fixed=toJD(Date.UTC(2026,11,13,12))
 assert.equal((await ready('moon')).jd,fixed)
 await go('earth')
 await p.focus('#space')
 await p.keyboard.press('ArrowLeft')
 await p.mouse.move(680,390);await p.mouse.wheel(0,180)
 await p.waitForFunction(()=>solarReview.view().dist>36000)
 await p.keyboard.press('f')
 s=await ready('earth')
 await p.mouse.move(660,350);await p.mouse.down();await p.mouse.move(730,350,{steps:4});await p.mouse.up()
 await p.waitForFunction(a=>solarReview.view().az<a-.1,s.az)
 await p.keyboard.press('/')
 assert(await p.locator('#query').evaluate(node=>document.activeElement===node))
 await p.keyboard.press('Escape')
 await p.evaluate(()=>document.activeElement.blur())
 await p.keyboard.press('Home');await ready('system')
 await p.emulateMedia({reducedMotion:'no-preference'})
 await click('#find');await p.fill('#query','Saturn');await p.keyboard.press('Enter')
 await ready('saturn');await shot('saturn')
 await p.emulateMedia({reducedMotion:'reduce'})
 if(await p.locator('#site-analytics-consent').count()){
   await click('#site-analytics-consent .settings')
   await click('#site-analytics-consent #close')
 }
 await click('#methods')
 await p.locator('#about article a').last().scrollIntoViewIfNeeded()
 await p.keyboard.press('Escape')
 for(const [width,height] of [[1024,768],[768,1024],[390,844],[844,390],[1280,480],[640,400],[320,568]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(110)
   for(const id of ['earth','system','satellites']){
     await go(id);await measure(id)
     if(width===390||id==='earth')await shot(width+'-'+id)
   }
   if(await p.locator('#site-analytics-consent').count()){
     await click('#site-analytics-consent .settings')
     await click('#site-analytics-consent #close')
   }
   await p.tap('#find');await p.fill('#query','Triton');await p.tap('#results [data-go=triton]');await ready('triton')
   if(width===390){
     await p.tap('#links button:last-child')
     await p.waitForSelector('#message:enabled')
     const status=await p.locator('#message').boundingBox()
     const zoom=await p.locator('#zoom').boundingBox()
     assert(status.y+status.height<=zoom.y)
     await shot('triton')
     await p.tap('#message')
   }
   await click('#options');await click('.openMethods:visible');await p.keyboard.press('Escape')
   reports.push(width+'x'+height)
 }
 console.log('Navigation, keyboard, touch selection, reduced motion, time, shadow and reflow checks:',reports)
 if(process.env.EXTENDED){
   await p.setViewportSize({width:1160,height:750})
   await click('#options');await click('#reset');await ready('earth')
   const before=await go('pluto-charon')
   assert(await p.locator('[data-key=charon]').isVisible())
   await p.keyboard.press('Escape')
   await p.waitForFunction(()=>solarReview.view().free)
   const origin=()=>p.evaluate(()=>solarReview.view().origin)
   assert.deepEqual(before.origin,await origin())
   await p.keyboard.press('ArrowLeft');await p.waitForTimeout(140)
   assert.deepEqual(before.origin,await origin())
   await p.keyboard.down('w')
   await p.waitForFunction(x=>solarReview.view().origin[0]!==x,before.origin[0])
   await p.keyboard.up('w')
   const anchor=await origin()
   await p.mouse.move(500,350);await p.mouse.wheel(0,500)
   await p.waitForFunction(d=>solarReview.view().dist>d*4,before.dist)
   assert.notDeepEqual(anchor,await origin())
   assert.equal(await p.locator('#title').textContent(),'')
   await click('#fitView');await ready('system')
   await click('[data-moons=jupiter]')
   await p.waitForSelector('#moonMap:visible')
   assert(await p.locator('#moonTargets button:visible').count()>=4)
   await shot('inset')
   await click('#enterSystem');s=await ready('jupiter-moons')
   assert(s.paths.includes('io')&&s.paths.includes('callisto'))
   await p.waitForSelector('[data-key=io]:visible')
   await click('#options');await click('#lines-moon')
   await p.waitForFunction(()=>!solarReview.view().paths.includes('io'))
   assert(await p.locator('[data-key=io]').isVisible())
   await click('#lines-moon');await click('#names-moon')
   await p.waitForSelector('[data-key=io]',{state:'hidden'})
   await click('#names-moon');await p.keyboard.press('Escape')
   await click('#home');await ready('system')
   await click('#links [data-go=belt]');s=await ready('belt')
   assert(await p.locator('[data-key=ceres]').isVisible())
   await shot('belt')
   await click('#options');await click('#layers .layerVisit:has-text("Comets")')
   s=await ready('comets');assert(s.paths.includes('comet'))
   await shot('comets')
   await go('satellites');s=await ready('satellites')
   assert(s.paths.includes('iss')&&s.paths.includes('hubble'))
   await click('#home');await ready('system')
   await click('#labelToggle');await p.waitForSelector('[data-key=earth]',{state:'hidden'})
   await click('#natural');await click('#labelToggle')
   await p.waitForSelector('[data-key=earth]:visible')
   await click('#fromHere')
   await p.selectOption('#from','earth');await p.selectOption('#towards','saturn')
   await click('#observer [type=submit]')
   assert.equal((await ready('saturn')).observer,'earth')
   await click('#models');await p.waitForSelector('#hist[open]')
   for(const name of ['eudoxus','antikythera','ptolemy','tycho','commentariolus','copernicus','kepler','ellipse']){
     const i=historicalModels.findIndex(m=>m.key===name)
     await click('#hist-list [data-index="'+i+'"]');await p.waitForTimeout(280);await shot(name)
   }
   await p.keyboard.press('Escape');await ready('saturn')
   for(const [key,title,date,id,from] of moments){
     await click('#events');await click('#'+key)
     if(id==='journey'){
       await p.waitForFunction(k=>solarReview.view().event===k&&solarReview.view().shot==='flight',key)
       assert(await p.isVisible('#flightStats'))
       assert(await p.isVisible('#flightStages'))
       await shot('event-'+key)
       continue
     }
     const s=await ready(id)
     if(from)assert.equal(s.observer,from)
     if(id==='halley-orbit')assert(!s.natural)
     else assert(s.objects.find(o=>o.id===id).visible,key)
     await shot('event-'+key)
   }
   await p.setViewportSize({width:390,height:844})
   await p.tap('#models');await p.selectOption('#hist-model',{label:'Ibn al-Shāṭir'});await shot('ibn')
   await p.tap('#hist-exit')
   await p.tap('#events');await p.tap('#pluto15');await ready('pluto');await shot('new-horizons')
   await p.tap('#events');await p.tap('#halley86');assert(!(await ready('halley-orbit')).natural)
   await p.waitForSelector('[data-key=halley]:visible')
   await click('#options');await click('#reset');await ready('earth')
   console.log('Passed',moments.length,'events, history, line of sight, free camera and layer checks')
 }
 if(process.env.ALL_MODELS){
   await p.setViewportSize({width:640,height:540})
   const audit=[]
   for(const b of all){
     // Leaving a spacecraft may have shifted the clock back to its mission.
     if(!b.mission)await p.evaluate(t=>solarReview.setDate(t),toJD(Date.UTC(2026,11,13,13,40)))
     const s=await go(b.id)
     assert.equal(s.state,'ready')
     await shot('model-'+b.id)
     if(b.id==='titan'){
       await p.locator('#links button').filter({hasText:'Surface map'}).click()
       await ready(b.id);await shot('surface-titan')
       await p.locator('#links button').filter({hasText:'Show haze'}).click()
     }
     await click('#details')
     assert.equal(await p.locator('#wiki').getAttribute('href'),article(b))
     await p.keyboard.press('Escape')
     const record=await p.evaluate(()=>solarReview.meshReport())
     assert(record.triangles>0&&!record.failed,b.name)
     audit.push({id:b.id,name:b.name,...record})
     if(output)writeFileSync(join(output,'graphics.json'),JSON.stringify(audit,null,2))
     if(process.env.SURFACES){
       const detail=p.locator('#links button').filter({hasText:/Detailed side|Mapped side/})
       if(await detail.count())await detail.click()
       else {
         await p.evaluate(()=>{
           const light=document.getElementById('fill')
           if(!light.checked)light.click()
         })
         await p.mouse.move(100,277);await p.mouse.down()
         const height=await p.locator('#space').evaluate(e=>e.clientHeight)
         await p.mouse.move(100+height*Math.PI/4.1,277,{steps:2});await p.mouse.up()
       }
       await ready(b.id);await shot('second-'+b.id)
       await p.evaluate(()=>{const light=document.getElementById('fill');if(light.checked)light.click()})
     }
   }
   console.log('Rendered',all.length,'objects')
 }
 assert.deepEqual(errors,[])
 console.log('PASS',url)
}finally{
 if(errors.length)console.error(errors.slice(0,5))
 await browser.close()
}
