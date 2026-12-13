import * as T from 'three'
import {article} from './articles.js'
import {rates} from './rates.js'
import {all,byId,major,sun,family,locate,positionAt,lightTime,frame,km,timeSpan,first,last,toDate,toJD,clamp,vector,north} from './space.js'
import {Camera,views,short,labels,paths,groupOf,detailedSides} from './views.js'
import {openHistory,closeHistory} from './history/index.js'
import {population} from './minor/index.js'
import {available} from './missions.js'
import {extrapolatedMoon} from './moons.js'
import {wildEncounter} from './paths.js'
import {sky} from './sky/index.js'
import {moonMap} from './moonMap.js'
import {layers} from './layers.js'
import {events,moments} from './events.js'
import {programme,eventHash,frameChart,apparentField,updateShadowCentre,shadowCamera} from './eventViews.js'
import {eventLines} from './eventLines.js'
import {advanceFlight,frameFlight} from './flights.js'
import {groundPosition} from './eclipse.js'
import {visibleFraction} from './sky/photometry.js'
import {models,scanned,partial} from './models.js'
const $=s=>document.querySelector(s), el=id=>document.getElementById(id)
const stage=el('stage'),canvas=el('space'),rate=el('rate'),message=el('message')
const cam=new Camera(),scene=new T.Scene()
const guides=eventLines(scene)
let renderer
try{
  renderer=new T.WebGLRenderer({canvas,antialias:true,logarithmicDepthBuffer:true,alpha:false})
}catch(error){
  message.textContent='This 3D view needs WebGL 2. Try a browser with hardware acceleration enabled.'
  throw error
}
let dirty=true
function invalidate(){dirty=true;historyHost?.redraw?.()}
let historyHost
const inset=moonMap(go,invalidate)
const universe=models(scene,invalidate,renderer),background=sky(scene,invalidate),orbits=paths(scene),markers=labels(el('labels'),go,inset.open)
historyHost={renderer,scene,universe,background,resize}
const params=new URLSearchParams(location.search)
const layer=layers(invalidate,visitLayer),belt=population(scene,invalidate)
let historical=false,modernHash='',event=null,previousView='earth',routing=false
const held=new Set()
let jd=clamp(toJD(Date.now()),first,last)
let run=!cam.motion.matches, speed=60, sign=1, auto=true
let prev=performance.now(),lastPaint=0,boxes=[]
const dateFmt=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'2-digit',month:'short',year:'numeric'})
const kind={planet:'Planet',star:'Star',moon:'Moon',dwarf:'Dwarf planet',asteroid:'Asteroid',comet:'Comet',craft:'Spacecraft',kuiper:'Kuiper belt object'}
const quick=['sun',...major,'pluto','charon']
const routes=['system','inner','belt','comets','outer','probes','pluto-charon',...Object.keys(views).filter(k=>k.endsWith('-moons')||k==='satellites')]
function close(){document.querySelector('dialog[open]')?.close()}
function open(id){
  close()
  const d=el(id)
  if(id==='view'){
    el('options').setAttribute('aria-expanded','true')
    if(innerWidth>=840&&innerHeight>=580)d.show()
    else d.showModal()
  }else d.showModal()
  d.scrollTop=0
}
function button(parent,name,id){
  const b=document.createElement('button')
  b.textContent=name
  b.dataset.go=id
  b.onclick=()=>{close();go(id)}
  parent.appendChild(b)
}
function search(){
  const text=el('query').value.trim().toLowerCase(),box=el('results')
  box.replaceChildren()
  const section=(title,list)=>{
    const results=list.filter(id=>{
      const b=views[id].body
      return [views[id].name,b.alias,id,title,b.parent,kind[b.kind]].join(' ').toLowerCase().includes(text)
    })
    if(!results.length)return
    const s=document.createElement('section'),head=document.createElement('h3')
    head.textContent=title;s.append(head)
    for(const id of results)button(s,byId[id]?short(byId[id]):views[id].name,id)
    box.append(s)
  }
  const ids=bs=>bs.map(b=>b.id)
  section('Sun and planets',['sun',...major])
  section('Views',['system','inner','belt','comets','outer','probes','pluto-charon','earth-moons','satellites'])
  section('Earth satellites',ids(all.filter(b=>b.kind==='craft'&&!b.mission)))
  section('Space missions',ids(all.filter(b=>b.mission)))
  section('Dwarf planets',ids(all.filter(b=>b.kind==='dwarf').sort((a,b)=>a.a-b.a)))
  section('Comets',ids(all.filter(b=>b.kind==='comet')))
  section('Asteroids and Kuiper belt objects',ids(all.filter(b=>['asteroid','kuiper'].includes(b.kind))))
  for(const id of quick.filter(k=>k!=='charon')){
    section('Moons of '+byId[id].name,ids(family(id).filter(b=>b.kind==='moon')))
  }
  if(!box.children.length)box.textContent='No matching objects.'
  box.scrollTop=0
}
function find(){
  el('query').value=''
  search();open('search');el('query').focus()
}
el('query').oninput=search
el('query').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();([...el('results').querySelectorAll('button')].find(b=>b.dataset.go===el('query').value.trim().toLowerCase())||$('#results button'))?.click()}}
el('find').onclick=el('current').onclick=find
function system(){
  close()
  layer.setNatural(false);layer.show(0,'planet');layer.show(1,'planet')
  go('system')
}
el('home').onclick=el('overview').onclick=system
el('options').onclick=()=>el('view').open?close():open('view')
el('view').onclose=()=>el('options').setAttribute('aria-expanded','false')
document.addEventListener('pointerdown',e=>{
  if(el('view').open&&!el('view').matches(':modal')&&!e.target.closest('#view,#options'))el('view').close()
},true)
function visitLayer(key){
  close()
  if(key==='system')return system()
  if(key==='nearby'){
    const id=cam.b.kind==='moon'?cam.b.parent:cam.b.id
    key=views[id+'-moons']&&!cam.free?id+'-moons':'jupiter-moons'
    layer.show(0,'moon');layer.show(1,'moon')
  }
  go(key)
}
el('legend').onclick=()=>open('key')
for(const id of ['belt','comets','outer'])button(el('keyLinks'),views[id].name,id)
el('events').onclick=el('moreEvents').onclick=()=>open('moments')
el('models').onclick=()=>showHistory()
el('fromHere').onclick=()=>pickObserver()
el('methods').onclick=()=>open('about')
document.querySelectorAll('.openMethods').forEach(b=>b.onclick=()=>open('about'))
document.querySelectorAll('dialog').forEach(d=>{
  const b=d.querySelector('.close')
  b.innerHTML='<svg><use href="#close"/></svg>'
  b.onclick=close
  d.addEventListener('click',e=>{
    const r=d.getBoundingClientRect()
    if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))close()
  })
})
el('fullscreen').hidden=!document.fullscreenEnabled
el('fullscreen').onclick=()=>document.fullscreenElement?document.exitFullscreen():el('app').requestFullscreen()
document.addEventListener('fullscreenchange',()=>{
  el('fullscreen').title=document.fullscreenElement?'Exit full screen':'Full screen'
  el('fullscreen').setAttribute('aria-label',el('fullscreen').title)
})
function resize(){
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1))
  renderer.setSize(stage.clientWidth,stage.clientHeight,false)
  const recompose=!event?.manualZoom&&(cam.w!==stage.clientWidth||cam.h!==stage.clientHeight)
  if(cam.chart?.eclipse&&!cam.chart.angleView){
    const fit=(w,h)=>clamp(w/h,1,2.65)
    const factor=fit(cam.w,cam.h)/fit(stage.clientWidth,stage.clientHeight)
    cam.dist*=factor;cam.goal*=factor
  }
  cam.resize(stage.clientWidth,stage.clientHeight)
  if(recompose&&cam.chart?.angleView)shadowCamera(cam)
  if(recompose&&cam.chart?.journey)frameFlight(cam)
  bounds();invalidate()
}
function bounds(){
  const s=stage.getBoundingClientRect()
  boxes=['caption','zoom','scale','tools','legend','magnifier','flightStats'].map(id=>{
    const r=el(id).getBoundingClientRect()
    return {left:r.left-s.left,right:r.right-s.left,top:r.top-s.top,bottom:r.bottom-s.top}
  })
}
new ResizeObserver(()=>{if(!historical)resize()}).observe(stage)
for(const id of ['caption','tools','legend','magnifier','flightStats'])new ResizeObserver(()=>{bounds();invalidate()}).observe(el(id))

function refresh(){
  $('#toggle use').setAttribute('href',run?'#pause':'#play')
  el('toggle').title=(run?'Pause':'Play')+' (Space)'
  el('toggle').setAttribute('aria-label',run?'Pause':'Play')
  el('reverse').textContent=sign<0?'Run forwards':'Reverse time'
  rate.replaceChildren(...rates.map(([value,label])=>new Option((sign<0?'− ':'')+label,value,false,speed===value)))
  invalidate()
}
const earthSatellites=[byId.iss,byId.hubble,byId.chandra]
function selectedTracks(){
  if(cam.free)return []
  return [cam.b,cam.observer,views[cam.id]?.target,...(cam.id==='satellites'?earthSatellites:[])].filter(Boolean)
}
function toggle(){
  if(!run&&event&&eventProgress()*sign>.999999)seekEvent(-sign)
  if(!run&&(jd<=first||jd>=last))sign=jd===first?1:-1
  if(!run)for(const b of selectedTracks()){
    if(b&&jd===b.end)sign=-1
    if(b&&jd===b.start)sign=1
  }
  run=!run;prev=performance.now();refresh()
}
el('toggle').onclick=toggle
rate.onchange=()=>{if(event)event.customRate=true;speed=Number(rate.value);auto=false;invalidate()}
el('date').onclick=()=>{
  el('when').value=toDate(jd).toISOString().slice(0,19)
  open('calendar')
}
function setDate(value){
  jd=clamp(value,first,last);prev=performance.now()
  locate(jd);refresh();close()
  if(selectedTracks().some(b=>b.missing))go(cam.id==='satellites'?'earth':'system',true)
  else if(event){clearEvent();caption();history.replaceState(null,'',cam.observer?observerHash():'#'+cam.id)}
}
$('#calendar form').onsubmit=e=>{
  e.preventDefault()
  const raw=el('when').value
  setDate(toJD(Date.parse(raw+'Z')))
}
el('now').onclick=()=>{speed=1;sign=1;run=true;auto=false;setDate(toJD(Date.now()))}
el('reverse').onclick=()=>{sign*=-1;refresh();close()}
const categories=['Eclipses','Transits','Missions','Flybys','Comets']
function eventDate(date){
  const t=document.createElement('time')
  t.dateTime=date+'Z'
  t.textContent=dateFmt.format(new Date(t.dateTime))
  return t
}
for(const [index,[name,list]] of events.entries()){
  const h=document.createElement('h3')
  h.textContent=name;el('momentsList').append(h)
  const tab=document.createElement('button')
  tab.textContent=categories[index]
  tab.onclick=()=>{
    const panel=el('moments')
    panel.scrollTop+=h.getBoundingClientRect().top-el('eventSections').getBoundingClientRect().bottom-5
    el(list[0][0]).focus({preventScroll:true})
  }
  el('eventSections').append(tab)
  for(const row of list){
    const [key,title,date]=row
    const b=document.createElement('button')
    b.id=key;b.append(title,eventDate(date));b.onclick=()=>moment(row)
    el('momentsList').append(b)
  }
}
function clearEvent(){
  if(!event)return
  event=null
  setMission(false)
  el('eventBar').hidden=el('eventTime').hidden=true
  el('caption').hidden=false
  el('app').classList.remove('event')
  cam.chart=cam.sitePos=cam.midpoint=null
  resize()
}
function setMission(active){
  el('app').classList.toggle('mission',active)
  el('flightStats').hidden=!active
  el('resetEvent').lastChild.textContent=active?'Replay':'Reset time'
  el('resetEvent').title=active?'Play this flight from the beginning':'Return to the featured time and frame the view'
  el('startEvent').hidden=active
}
function moment(row,record=true,key){
  const p=programme(row)
  close();inset.close()
  jd=p.time;run=false;auto=false;sign=1
  el('fill').checked=false
  event=p
  setMission(!!p.journey)
  p.eclipse=row[3]==='earth'||row[3]==='moon'
  const heading=el('eventName')
  heading.textContent=p.title
  // Keep the event date fixed as the clock moves. Flights can span many years.
  if(!p.journey)heading.append(' ',eventDate(row[2]))
  el('caption').hidden=true
  el('eventBar').hidden=el('eventTime').hidden=false
  el('app').classList.add('event')
  const tabs=el('eventViews')
  tabs.replaceChildren(...(p.journey?p.views.slice(0,3):p.views).map(v=>{
    const button=document.createElement('button')
    button.textContent=v.label
    button.dataset.view=v.key
    button.onclick=()=>chooseShot(v,'replace')
    return button
  }))
  if(p.journey){
    const list=document.createElement('select')
    const prompt=p.key==='apollo11'?'Flight phases':'Close passes'
    list.setAttribute('aria-label',prompt)
    list.id='flightStages'
    list.add(new Option(prompt,''))
    list.options[0].disabled=true
    const shortStage={arrival:'Arrival',orbit:'Lunar orbit',return:'Return',home:'Splashdown',earth:'Earth flyby',sun:'Perihelion'}
    for(const v of p.views.slice(3)){
      const compact=shortStage[v.key]||(v.key.startsWith('venus')?'Venus '+v.key.at(-1):byId[v.id].name)
      list.add(new Option(compact,v.key))
    }
    list.onchange=()=>chooseShot(p.views.find(v=>v.key===list.value),'replace')
    tabs.append(list)
  }
  chooseShot(p.views.find(v=>v.key===key)||p.views[0],record?'push':'')
}
function chooseShot(v,record){
  const p=event
  const before=p.shot
  p.shot=v;p.manualZoom=false
  if(p.journey){
    const [start,end]=v.range
    p.time=(start+end)/2
    p.span=(end-start)*43200
    // A local pass has its own clock window. Returning to the long arc
    // leaves the marker exactly where the observer last saw it.
    if(!before||jd<start||jd>end){
      jd=start;sign=1;run=false
    }
    if(!before||before.local!==v.local||before.local&&before!==v)p.customRate=false
    const list=el('flightStages')
    list.value=p.views.indexOf(v)>=3?v.key:''
    list.classList.toggle('current',!!list.value)
  }
  if(!before||!p.customRate)speed=v.speed||p.speed
  const note=el('eventNote')
  note.textContent=v.note
  for(const b of el('eventViews').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.view===v.key)
  locate(jd)
  resize()
  if(v.from){
    const source=byId[v.from],target=byId[v.id]
    const angle=v.angle||apparentField(source,target)
    observe(v.from,v.id,angle,false)
    if(v.midpoint)cam.midpoint=byId[v.midpoint]
    p.frameRatio=angle/apparentField(source,target,1)
  }else{
    go(v.id,true,false,true)
    if(v.ids){
      frameChart(cam,p,v)
      if(v.journey){
        layer.show(0,'probe',true);layer.show(1,'probe',true)
      }
      for(const group of new Set(v.ids.map(id=>groupOf(byId[id])))){
        layer.show(0,group,true);layer.show(1,group,true)
      }
    }else{
      layer.setNatural(true)
      if(v.key==='shadow'){
        const dir=byId.earth.pos.clone().normalize().negate().applyAxisAngle(north,-.15)
        cam.az=Math.atan2(dir.y,dir.x);cam.el=.20
      }
    }
  }
  if(p.eclipse){
    layer.show(0,'planet',true);layer.show(0,'moon',true)
  }
  if(record)history[record+'State'](null,'',eventHash(p,v))
  prev=performance.now();refresh()
}
const eventProgress=()=>event?(jd-event.time)*86400/event.span:0
function seekEvent(fraction){
  if(!event)return
  run=false;prev=performance.now()
  jd=event.time+event.span*fraction/86400
  refresh()
}
el('scrub').oninput=()=>seekEvent(Number(el('scrub').value)/10000)
el('startEvent').onclick=()=>{sign=1;seekEvent(-1)}
el('resetEvent').onclick=()=>{
  sign=1;seekEvent(event.journey?-1:0);chooseShot(event.shot)
  if(event.journey)toggle()
}
el('endEvent').onclick=()=>go(cam.id,true)
function prepareEvent(){
  const v=event.shot
  if(v.journey){
    text(el('flightStats'),advanceFlight(cam.chart,jd))
    const label=eventProgress()<-.999999?'Play flight':'Replay'
    text(el('resetEvent').lastChild,label)
  }
  if(cam.chart?.crossing)updateShadowCentre(cam.chart)
  if(v.probe){
    const probe=byId[v.probe],target=byId[v.id]
    const distance=km(probe.pos.distanceTo(target.pos),6)
    text(el('eventNote'),probe.name+' is '+distance+' from the centre of '+(target===sun?'the Sun':target.name)+'.')
  }
  if(v.site)cam.sitePos=groundPosition(v.site,jd)
  if(v.trackSize&&!event.manualZoom){
    const angle=apparentField(cam.observer,cam.b,event.frameRatio)
    cam.lens=.5/Math.tan(angle*Math.PI/360)
    cam.resize(cam.w,cam.h)
  }
  const slider=el('scrub')
  slider.value=Math.round(eventProgress()*10000)
  slider.setAttribute('aria-valuetext',toDate(jd).toUTCString())
}
function observerHash(){
  return '#look/'+cam.observer.id+'/'+cam.b.id+'/'+(2*Math.atan(.5/cam.lens)*180/Math.PI).toPrecision(6)
}
function observe(from,to,angle=0,record=true){
  const a=byId[from],b=byId[to]
  if(!a||!b||a===b||a.missing||b.missing)return go('earth',true,false)
  close()
  if(record)clearEvent()
  const diameter=Math.asin(Math.min(1,b.r/a.pos.distanceTo(b.pos)))*360/Math.PI
  inset.close()
  cam.observe(a,b,angle||clamp(diameter*1.7,.001,100))
  if(auto)speed=60
  layer.setNatural(true)
  if(record)history.pushState(null,'',observerHash())
  caption();refresh()
}
function pickObserver(){
  const choices=all.filter(b=>!b.missing&&b!==sun).sort((x,y)=>x.name.localeCompare(y.name))
  for(const id of ['from','towards']){
    const arr=id==='from'?choices:[sun,...choices]
    el(id).replaceChildren(...arr.map(b=>new Option(b.name,b.id)))
  }
  el('from').value=cam.observer?.id||'earth'
  el('towards').value=cam.b===byId.earth&&!cam.observer?'moon':cam.b.id
  el('angle').value='0'
  syncObserver();open('observer')
}
function syncObserver(){
  const from=el('from').value,to=el('towards').value
  $('#observer [type=submit]').disabled=from===to
  el('swap').disabled=to==='sun'
}
el('from').onchange=el('towards').onchange=syncObserver
el('swap').onclick=()=>{
  let a=el('from'),b=el('towards')
  ;[a.value,b.value]=[b.value,a.value];syncObserver()
}
$('#observer form').onsubmit=e=>{e.preventDefault();observe(el('from').value,el('towards').value,+el('angle').value)}
function showHistory(key,record=true){
  if(!historical){
    modernHash=record?location.hash:'#'+cam.id
    if(record)history.pushState(null,'','#history/'+(key||'antikythera'))
    byId.earth.eclipseRim=0
    historical=true;held.clear()
  }
  openHistory(key,historyHost)
}
window.addEventListener('historyclose',()=>{
  historical=false;prev=performance.now();resize()
  if(!routing)history.replaceState(null,'',modernHash||'#earth')
  invalidate()
})
el('restore').onclick=el('defaults').onclick=()=>{
  byId.titan.surfaceView=false
  caption()
  layer.reset(cam.free?'system':cam.id)
  if(!cam.free&&views[cam.id].target){
    const kind=groupOf(views[cam.id].target)
    layer.show(0,kind);layer.show(1,kind)
  }
  invalidate()
}
el('reset').onclick=()=>{
  auto=true;sign=1;run=!cam.motion.matches
  layer.reset()
  setDate(toJD(Date.now()));go('earth',true)
}
function dim(b){return b.metric||(b===sun?'Diameter':'Mean diameter')}
function size(b){return km(2*b.r,b.r>=1000?5:4)}
function caption(){
  const v=views[cam.id],b=cam.b, links=el('links')
  layer.setObserver(!!cam.observer)
  const title=cam.free?'':cam.observer?short(b):v.extent?v.name:short(b)
  el('release').hidden=!!cam.free
  el('scale').title=cam.observer?'Angular width at the centre of the view':cam.free?'Scale at the current focus distance':'Scale at the distance of '+b.name
  links.dataset.id=cam.id
  el('title').textContent=title;el('current').textContent=title||'Find an object'
  el('details').hidden=!!v.extent||!!cam.free
  el('measure').textContent=v.extent?'':dim(b)+' '+size(b)
  links.replaceChildren()
  const add=(id,label=views[id]?.name)=>{if(views[id]&&id!==cam.id)button(links,label,id)}
  const action=(title,func)=>{
    const c=document.createElement('button')
    c.textContent=title;c.onclick=func;links.append(c)
  }
  if(cam.free){
    el('measure').textContent=''
    action('Solar System',system)
    action('Back to '+views[previousView].name,()=>go(previousView))
  }else if(cam.observer){
    el('measure').textContent='From '+short(cam.observer)
    action('Change view',pickObserver);action('Go to '+short(b),()=>go(b.id))
    if(b!==sun)action('Swap',()=>observe(b.id,cam.observer.id))
  }else if(cam.id==='pluto-charon'){
    el('measure').textContent='Orbiting a shared centre of mass'
    add('pluto');add('charon');add('pluto-moons','Other moons')
  }else if(v.target){
    add(v.target.id,short(v.target));add(b.id,b.name)
  }else if(v.extent&&b===sun){
    add(cam.id==='inner'?'system':'inner')
    add(cam.id==='outer'?'system':'outer')
    if(cam.id==='outer')add('pluto-charon')
    else if(cam.id==='belt'){add('ceres');add('vesta')}
    else if(cam.id==='comets'){add('halley-orbit','Halley');add('comet-orbit','67P')}
    else {add('belt');add('comets')}
  }else if(v.extent){
    add(b.id)
    if(cam.id==='satellites'){
      add('iss','ISS');add('hubble','Hubble');add('chandra-orbit','Chandra')
    }else if(b===byId.earth)add('satellites','Satellites')
    else add('system','All planets')
  }else if(['pluto','charon'].includes(b.id)){
    add('pluto-charon');add(b.id==='charon'?'pluto':'charon')
  }else if(b.mission){
    add(b.id+'-orbit','Flight path')
    action('Look from…',()=>{pickObserver();el('from').value=b.id;el('towards').value='earth';syncObserver()})
  }else if(b.kind==='moon'||b.kind==='craft'){
    add(b.parent)
    add(b.id+'-orbit','Show orbit')
  }else if(b.id==='earth'){
    add('earth-moons');add('satellites','Satellites');add('earth-orbit','Show orbit')
  }else if(views[b.id+'-moons']){
    add(b.id+'-moons','Show moons');add(b.id+'-orbit','Show orbit')
  }else if(b===sun){
    add('inner');add('system','All planets')
  }else add(b.id+'-orbit','Show orbit')
  if(b.id==='titan'&&!v.extent&&!cam.free&&!cam.observer){
    action(b.surfaceView?'Show haze':'Surface map',()=>{
      b.surfaceView=!b.surfaceView
      layer.setNatural(false)
      caption();invalidate()
    })
  }
  if((partial.has(b.id)||detailedSides[b.id])&&!v.extent&&!cam.free&&!cam.observer){
    const mapped=document.createElement('button')
    mapped.textContent=partial.has(b.id)?'Mapped side':'Detailed side'
    mapped.title='See the best observed face with inspection lighting'
    mapped.onclick=()=>{
      layer.setNatural(false);cam.go(b.id,jd,true)
      const d=vector(...(detailedSides[b.id]||[.25,1,0])).normalize().applyQuaternion(frame(b,jd))
      cam.az=Math.atan2(d.y,d.x);cam.el=Math.asin(d.z)
      if(!el('fill').checked)el('fill').dataset.temporary='1'
      el('fill').checked=true
      invalidate()
    }
    links.append(mapped)
  }
  el('reading').textContent=cam.free?'Free view. Drag to look around. W A S D to travel, Q and E to move up and down.':cam.observer?'Looking at '+b.name+' from '+cam.observer.name+'.':v.extent?'The view follows the centre of '+b.name+'. The scale bar measures distance at that depth.':b.name+'. '+dim(b)+' '+size(b)+'. '+(b.period?'One orbit around '+orbitCentre(b)+' takes about '+timeSpan(b.period)+'.':'')
  bounds()
}
function go(id,instant=false,record=true,keepEvent=false){
  inset.close()
  if(!keepEvent){
    if(event||cam.observer)layer.setNatural(false)
    clearEvent()
  }
  if(!Object.hasOwn(views,id))id='earth'
  if(id!=='titan')byId.titan.surfaceView=false
  if(cam.id!==id&&el('fill').dataset.temporary){el('fill').checked=false;delete el('fill').dataset.temporary}
  const active=views[id].target||views[id].body
  if(id==='satellites'&&earthSatellites.some(b=>b.missing)){
    jd=toJD(Date.UTC(2026,11,13,12));run=false;prev=performance.now();locate(jd);instant=true
  }
  if(!available(active,jd)){
    jd=active.epochJD;run=false;prev=performance.now();locate(jd)
    instant=true
  }
  cam.go(id,jd,instant)
  layer.setContext(id)
  if(!views[id].extent)universe.request(cam.b)
  if(views[id].target){
    layer.show(1,groupOf(active));layer.show(0,groupOf(active))
  }
  if(id==='belt')layer.show(0,'asteroid')
  if(id==='comets'){layer.show(0,'comet');layer.show(1,'comet')}
  if(id.endsWith('-moons')||id==='pluto-charon'){layer.show(0,'moon');layer.show(1,'moon')}
  if(id==='probes'){layer.show(0,'probe');layer.show(1,'probe')}
  if(id==='satellites'){layer.show(0,'satellite');layer.show(1,'satellite')}
  if(auto)speed=views[id].speed
  if(record&&location.hash!=='#'+id)history.pushState(null,'','#'+id)
  caption();refresh()
}
function route(instant=false){
  const [type,key,to,angle]=location.hash.slice(1).split('/')
  if(type==='history'){
    if(!cam.b)go('earth',true,false)
    showHistory(key,false)
    return
  }
  if(historical){
    routing=true;closeHistory();routing=false
  }
  const row=type==='event'&&moments.find(r=>r[0]===key)
  if(row)moment(row,false,to)
  else if(type==='look'&&Object.hasOwn(byId,key)&&Object.hasOwn(byId,to)&&key!=='sun'){
    clearEvent();observe(key,to,clamp(Number(angle)||1,.0001,100),false)
  }
  else go(type||'earth',instant,false)
}
window.addEventListener('hashchange',()=>route())
function free(){
  if(cam.free||!cam.origin)return
  previousView=cam.id
  cam.detach();clearEvent();cam.hover=null;caption();invalidate()
}
el('release').onclick=free
function orbitCentre(b){
  return b.parent==='pluto'?'Pluto and Charon’s shared centre of mass':byId[b.parent].name
}
const nominal=b=>b.parent==='sun'&&b.epochJD&&!b.mission
function cycle(direction){
  const group=quick.includes(cam.id)?quick:views[cam.id].target?all.filter(b=>b.parent===cam.b.id).map(b=>b.id+'-orbit'):views[cam.id].extent?routes:all.filter(b=>b.kind===cam.b.kind&&b.parent===cam.b.parent).map(b=>b.id)
  const nav=group.length>1?group:views[cam.id].target?routes:all.filter(b=>b.parent===cam.b.parent).map(b=>b.id)
  go(nav[(nav.indexOf(cam.id)+direction+nav.length)%nav.length])
}
el('prev').onclick=()=>cycle(-1);el('next').onclick=()=>cycle(1)
el('details').onclick=()=>{
  const b=cam.b,v=el('values'),more=el('related')
  $('#facts h2').textContent=b.name
  v.replaceChildren();more.replaceChildren()
  const line=(a,c)=>{
    const dt=document.createElement('dt'),dd=document.createElement('dd')
    dt.textContent=a;dd.textContent=c;v.append(dt,dd)
  }
  // Keep distances at the clock time even when the camera shows delayed light.
  const now=positionAt(b,jd)
  line('Type',kind[b.kind]);line(dim(b),size(b))
  if(b.eq&&b.eq!==b.r)line('Equatorial width',km(2*b.eq,5))
  if(b.polar&&b.polar!==b.r)line('Polar width',km(2*b.polar,5))
  if(b.parent){
    line(b.mission?'Reference body':'Orbits',orbitCentre(b))
    line(b.parent==='pluto'?'Distance from Pluto':'Distance between centres',km(now.distanceTo(positionAt(byId[b.parent],jd)),5))
    if(b.period)line(nominal(b)?'Nominal orbital period':'Orbital period',timeSpan(b.period))
    if(extrapolatedMoon(b,jd))line('Position','Extrapolated beyond the fitted dates')
    button(more,byId[b.parent].name,b.parent)
    button(more,b.mission?'Flight path':'Show orbit',b.id+'-orbit')
  }
  if(b.wRate)line('Rotation period',timeSpan(Math.abs(360/b.wRate)))
  if(b.kind==='moon'||b.kind==='craft')line('Distance from Sun',km(now.length(),5))
  if(b.mission)line('Track',dateFmt.format(toDate(b.start))+' – '+dateFmt.format(toDate(b.end)))
  else if(b.kind==='craft')line('Orbit epoch',dateFmt.format(toDate(b.epochJD)))
  line('At',dateFmt.format(toDate(jd))+' · '+toDate(jd).toISOString().slice(11,19)+' UTC')
  el('wiki').href=article(b)
  el('wiki').setAttribute('aria-label',b.name+' on Wikipedia (opens in a new tab)')
  el('note').textContent=note(b)
  for(const c of family(b.id))button(more,short(c),c.id)
  open('facts')
}
function note(b){
  const info={
    bennu:'OSIRIS-REx measured the asteroid with a laser altimeter. The shape has 196,608 triangular faces. A separate mosaic shows variations in brightness across the surface.',
    ceres:'Dawn measured the heights used for this globe. Its camera mosaic retains some shadows and has limited coverage near the poles.',
    vesta:'Dawn supplied the shape and image mosaic. Some shadows come from the original observations. Polar coverage is limited.',
    mercury:'MESSENGER supplied the colour mosaic and the elevation grid. The model preserves the measured heights. The colours combine several filters and are approximate.',
    io:'This colour mosaic combines Voyager and Galileo images. Volcanic deposits change over time. The mosaic records several different dates.',
    europa:'Voyager and Galileo recorded the fractures in this monochrome map. Detail varies with spacecraft coverage and some polar terrain is unmapped.',
    ganymede:'This colour mosaic combines images from Voyager and Galileo. Some lighting is recorded in the images themselves, and there are gaps near the poles.',
    callisto:'The bright patches in this monochrome Voyager and Galileo mosaic include impact craters. Some polar terrain is unmapped.',
    phobos:'The shape comes from a spacecraft reconstruction. A separate map records variations in surface brightness. Their alignment is approximate.',
    deimos:'This irregular shape comes from spacecraft images. A separate map records variations in surface brightness. Their alignment is approximate.',
    phoebe:'Cassini photographed this moon during a single close flyby. Some areas of the map are missing, and the original lighting remains visible.',
    titan:'A visible-light cloud map shows the orange haze that hides Titan’s surface. Choose Surface map to look through the haze. The colours and scattering are approximate.',
    haumea:'The principal widths are about 2,322, 1,704 and 1,026 km. Brightness measurements suggest a darker, redder region, but its outline is unknown. The ring is about 70 km wide.',
    eris:'The model uses an estimated colour from brightness measurements in several filters. No spacecraft has mapped this surface.',
    makemake:'The diameter and pale reddish colour are estimates. No spacecraft has mapped the surface.'
  }
  if(info[b.id])return info[b.id]
  if(b.description)return b.description
  if(b.mission)return (b.mesh==='voyager'?'The path combines JPL’s reconstructed giant planet flybys with cruise data from Horizons.':'JPL Horizons supplies the spacecraft’s path for the dates shown.')+' The track includes predictions where available. The deployed span, equipment and pointing are approximate.'+(b.id==='pioneer11'?' Pioneer 11 uses the similar Pioneer 10 model.':'')
  if(b.kind==='craft')return 'The model covers three days on either side of the orbit epoch in December 2026. It cannot predict individual passes overhead. The attitude and equipment configuration are examples.'
  if(['ariel','oberon','umbriel','titania','miranda'].includes(b.id))return 'Voyager 2 photographed mainly one hemisphere. The plain hemisphere has little or no mapped detail. Mapped side adds inspection lighting and boosts the contrast of the observed terrain.'
  if(partial.has(b.id))return 'The spacecraft mosaic covers only part of this body. Plain grey areas mark gaps in the map. The brightness and edges of the mosaic depend on the original lighting.'
  if(['pan','atlas','pandora','proteus','larissa'].includes(b.id))return 'The shape follows a reconstruction from spacecraft images. The lighting reveals the terrain of that mesh. The model uses a uniform colour because there is no registered global surface image here.'
  if(scanned.has(b.id))return 'The shape comes from spacecraft observations. '+(b.metric?'The model is scaled along its long axis.':'The mean diameter is the diameter of a sphere of the same volume.')+' The orientation and surface shading are approximate.'
  return ({sun:'The nominal radius is 695,700 km. The image shows the photosphere in enhanced colour. The glow outside the disc illustrates glare.',
    earth:'The cloud pattern rotates with Earth. The direction to the Sun determines the day–night boundary, the visibility of city lights and the shadows of eclipses.',
    saturn:'The main rings extend to 136,770 km from the centre. Saturn casts a shadow on them and they cast a shadow on Saturn.',
    mars:'The shading follows slopes measured by the Mars Orbiter Laser Altimeter. The surface map records a mixture of seasons and lighting conditions.',
    neptune:'Neptune has a blue-green hue close to Uranus’s. This view reduces the blue contrast in the older map. The colours remain approximate.',
    charon:'Pluto and Charon both turn once per mutual orbit. Their shared centre of mass lies about 2,100 km from Pluto’s centre, outside Pluto itself.',
    moon:'Lunar Orbiter Laser Altimeter measurements give the surface slopes. The Moon turns once per orbit. Its tilt and changing orbital speed let us see a little way around its edges. This apparent rocking is called libration.',
  })[b.id]||'The surface map combines observations taken at different times. Image seams, missing coverage and contrast adjustments can affect its appearance.'
}
el('labels').onpointerover=e=>{cam.hover=byId[e.target.dataset.key];invalidate()}
el('labels').onpointerout=()=>{cam.hover=null;invalidate()}
const touches=new Map()
let gesture=null
function pair(){
  const [a,b]=[...touches.values()]
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}
}
function zoomBy(factor){
  if(event)event.manualZoom=true
  cam.zoom(factor)
}
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
  gesture={move:false,shift:e.shiftKey||e.button!==0,first:touches.size===1&&{x:e.clientX,y:e.clientY}}
  if(touches.size===2){gesture.move=true;gesture.pair=pair()}
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointermove=e=>{
  const old=touches.get(e.pointerId)
  if(!old||!gesture)return
  const x=e.clientX,y=e.clientY
  touches.set(e.pointerId,{x,y})
  if(touches.size>=2){
    const p=pair(),q=gesture.pair
    if(q&&p.d>5&&q.d>5){zoomBy(q.d/p.d);if(!cam.observer)cam.shift(p.x-q.x,p.y-q.y)}
    gesture.pair=p
  }else{
    if(!gesture.move&&Math.hypot(x-gesture.first.x,y-gesture.first.y)<4)return
    gesture.move=true
    if(gesture.shift&&cam.observer)free()
    if(gesture.shift)cam.shift(x-old.x,y-old.y)
    else cam.turn(x-old.x,y-old.y)
  }
  invalidate()
}
canvas.onpointerup=e=>{
  touches.delete(e.pointerId)
  if(!gesture?.move&&gesture?.first&&!gesture.shift){
    const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top
    const hit=all.filter(({screen:s})=>s.visible&&s.r>=.38&&Math.hypot(s.x-x,s.y-y)<s.r).sort((a,b)=>a.screen.z-b.screen.z)[0]
    if(hit&&(cam.free||cam.observer||hit!==cam.b||views[cam.id].extent||hit.screen.r<30))go(hit.id)
  }
  if(!touches.size)gesture=null
}
canvas.onpointercancel=()=>{touches.clear();gesture=null}
stage.addEventListener('wheel',e=>{
  if(e.ctrlKey&&!e.deltaY)return
  e.preventDefault()
  const dy=clamp(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?500:1),-500,500)
  zoomBy(Math.exp(dy*(e.ctrlKey?.012:.0035)));invalidate()
},{passive:false})
el('plus').onclick=()=>{zoomBy(.5);invalidate()}
el('minus').onclick=()=>{zoomBy(2);invalidate()}
el('fitView').onclick=()=>{
  if(event)chooseShot(event.shot)
  else if(cam.observer)observe(cam.observer.id,cam.b.id)
  else if(cam.free)system()
  else go(cam.id)
}
window.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()))
window.addEventListener('blur',()=>held.clear())
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&el('view').open&&!el('view').matches(':modal')){e.preventDefault();close();return}
  if(e.key==='Escape'&&inset.visible&&!$('dialog[open]')){inset.close();return}
  if(e.altKey||e.ctrlKey||e.metaKey||$('dialog[open]')||e.target.matches('input,select'))return
  if('wasdqe'.includes(e.key.toLowerCase())&&e.key.length===1){
    e.preventDefault();free();held.add(e.key.toLowerCase());invalidate();return
  }
  const actions={
    Escape:free,l:()=>el('labelToggle').click(),o:()=>el('pathToggle').click(),n:()=>el('natural').click(),
    ' ':toggle,'/':find,Home:system,f:el('fitView').onclick,'+':()=>zoomBy(.6),'=':()=>zoomBy(.6),'-':()=>zoomBy(1/.6),
    ArrowLeft:()=>cam.turn(-22,0),ArrowRight:()=>cam.turn(22,0),ArrowUp:()=>cam.turn(0,-22),ArrowDown:()=>cam.turn(0,22)
  }
  if(e.key===' '&&e.target.matches('button'))return
  if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]();invalidate()}
})
function text(node,value){if(node.textContent!==value)node.textContent=value}
let previousKey=''
function legend(field){
  const list=[['main','Main belt'],['trojans','Jupiter’s Trojans'],['outer','Beyond Neptune']]
  const visible=field?list.filter((entry,i)=>field.getComponent(i)>.035):[]
  const colour=el('colours').checked
  const key=visible.map(([id])=>id).join('/')+(colour?'*':'')
  if(key===previousKey)return
  previousKey=key
  const box=el('legend')
  box.hidden=!visible.length;box.replaceChildren()
  if(visible.length&&!colour){
    box.innerHTML='<span><i class="dot"></i>Asteroids and small bodies <svg><use href="#info"/></svg></span>'
    bounds();return
  }
  for(const [id,name] of visible){
    const label=document.createElement('span')
    label.innerHTML='<i class="dot '+id+'"></i>'+name
    box.append(label)
  }
  bounds()
}
function draw(now,elapsed){
  locate(jd)
  if(event)prepareEvent()
  if(cam.observer)lightTime(cam.sitePos?{pos:cam.sitePos,host:cam.observer}:cam.observer,jd)
  if(cam.free&&held.size){
    const step=Math.min(55,elapsed)*.0007
    const axis=(a,b)=>(Number(held.has(a))-Number(held.has(b)))*step
    cam.slide(axis('d','a'),axis('q','e'),axis('s','w'))
  }
  cam.move(now,elapsed,jd)
  const {origin,dist,b,scale,id}=cam
  const natural=layer.natural||!!(event?.eclipse&&(cam.observer||event.shot.key==='shadow'&&!cam.chart)),names=layer.read(0),lines=layer.read(1)
  if(event?.eclipse&&!cam.chart)lines.on=false
  if(natural&&!cam.observer){
    lightTime({pos:origin},jd)
    for(const body of all)body.screen=cam.project(body)
  }
  stage.classList.toggle('close-up',all.some(o=>o.screen.visible&&o.screen.r>Math.min(cam.h,cam.w)*.48))
  byId.earth.eclipseRim=event?.shot.rim?clamp(1-40*visibleFraction(origin,sun,all),0,1):0
  background(origin,el('stars').checked,{jd,corona:!!cam.sitePos,mode:natural?'natural':'atlas',camera:cam.camera,
    height:cam.h,width:cam.w,dpr:renderer.getPixelRatio(),exposure:2**Number(el('exposure').value)})
  const fill=el('fill').checked&&!natural
  universe.render(all,origin,dist,jd,fill,natural,renderer.capabilities.maxTextureSize)
  const field=belt(cam,jd,!event&&!natural&&!cam.observer&&{
    colour:el('colours').checked,main:el('belts').checked,trojans:el('trojans').checked,outer:el('beyond').checked
  })
  legend(field)
  orbits(cam,jd,lines.on,lines)
  guides(cam,lines,(eventProgress()+1)/2)
  markers(cam,names.on,boxes,names,event?.eclipse,lines)
  inset.draw(cam,jd,names.on&&names.moon,lines.on&&lines.moon)
  renderer.render(scene,cam.camera)
  const t=toDate(jd)
  text($('#date span'),dateFmt.format(t));text($('#date span+span'),t.toISOString().slice(11,19)+' UTC')
  text($('#scale span'),scale.text)
  $('#scale div').style.width=scale.px+'px'
  let status=''
  if(!cam.moving&&b.screen.r>1&&b.state==='loading')status='Loading '+b.name+'…'
  else if(b.state==='error')status='Could not load '+b.name+'. Reload to try again.'
  else if(fill)status='Inspection light on'
  else if(jd===last||jd===first)status='Date limit reached'
  else if(selectedTracks().some(x=>jd===x.end||jd===x.start))status='End of available track'
  else if(!event&&!cam.moving&&b.screen.r>5&&b.obscured<.001)status='In shadow'
  const v=views[id]
  if(!status&&extrapolatedMoon(v.target||b,jd))status=(v.target||b).name+' · Extrapolated position'
  if(v.target&&!cam.free){
    const x=v.target
    text(el('measure'),x.mission?dateFmt.format(toDate(x.start))+' – '+dateFmt.format(toDate(x.end)):
      x.id==='wild'&&wildEncounter(jd)?'Jupiter flyby · 1970–1981 track':
      x.id==='wild'&&t.getUTCFullYear()<1974?'Orbit before the Jupiter flyby':
      nominal(x)?'Nominal period '+timeSpan(x.period):timeSpan(x.period)+' per orbit')
  }
  if(cam.free)status=''
  if(b.mission&&!cam.free&&!cam.observer)text(el('measure'),size(b)+' · '+toDate(b.start).getUTCFullYear()+'–'+toDate(b.end).getUTCFullYear())
  else if(b.kind==='craft'&&!cam.free&&!cam.observer)text(el('measure'),size(b)+' · '+'December 2026 orbit')
  const canLight=status==='In shadow'||fill
  text(message,status+(canLight?(el('fill').checked?' · Switch off':' · Add light'):''))
  message.hidden=!status
  message.disabled=!canLight
}
message.onclick=()=>{el('fill').checked=layer.natural||!el('fill').checked;layer.setNatural(false);invalidate()}
function loop(now){
  requestAnimationFrame(loop)
  if(document.hidden||historical)return
  if(!dirty&&!held.size&&!cam.moving&&(!run||now-lastPaint<30))return
  const delta=Math.max(0,now-prev)
  if(run){
    jd=clamp(jd+sign*speed*delta/86400000,first,last)
    if(event&&eventProgress()*sign>=1){
      jd=event.time+sign*event.span/86400
      run=false;refresh()
    }
    for(const b of selectedTracks()){
      if(!available(b,jd)){jd=clamp(jd,b.start,b.end);run=false;refresh()}
    }
    if(jd===first||jd===last){run=false;refresh()}
  }
  prev=now;dirty=false
  draw(now,now-lastPaint);lastPaint=now
}
locate(jd);resize();route(true)
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();message.hidden=false;message.textContent='Restoring the 3D view…'})
canvas.addEventListener('webglcontextrestored',invalidate)
function meshReport(){
  const object=cam.b.model
  if(!object)return null
  let triangles=0
  const maps=[]
  object.traverse(m=>{
    if(!m.isMesh)return
    triangles+=(m.geometry.index?.count||m.geometry.attributes.position?.count||0)/3
    if(m.material?.map?.image)maps.push(m.material.map.image.width)
  })
  const u=object.userData.u
  return {triangles,texture:u?.surface.value?.image.width||Math.max(0,...maps),relief:u?.terrain.value?.image.width||0,
    selfShadow:!!u?.shadeEnabled.value,failed:!!object.userData.failed}
}
if(params.has('review'))window.solarReview={
  meshReport,
  go:id=>go(id,true),setDate,view:()=>({id:cam.id,event:event?.key,shot:event?.shot.key,progress:eventProgress(),jd,auto,speed,run,sign,az:cam.az,el:cam.el,dist:cam.dist,scale:cam.scale,moving:cam.moving||dirty||!!cam.flight,
    detail:cam.b.model?.userData.original?true:false,pending:!!cam.b.model?.userData.pending,free:cam.free,paths:scene.children.filter(x=>x.name.startsWith('orbit-')&&x.visible).map(x=>x.name.slice(6)),origin:cam.origin?.toArray(),natural:layer.natural,observer:cam.observer?.id,historical,state:cam.b.state,objects:all.map(b=>({id:b.id,state:b.state,visible:b.model?.visible,screen:b.screen,shadow:b.obscured}))})
}
requestAnimationFrame(loop)

