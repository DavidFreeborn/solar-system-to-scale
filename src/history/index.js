import { models } from './models.js'
import { draw } from './draw.js'
import { sceneFor } from './systems.js'
import { createCosmos } from './cosmos.js'
import { antikytheraDrag } from './antikythera.js'
import { cycleKey,frameCycle } from './epicycles.js'
import { rates } from '../rates.js'

const icon = d=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
const prev=icon('M15 5l-7 7 7 7'), next=icon('M9 5l7 7-7 7')
const play=icon('M7 4l12 8-12 8z'), pause=icon('M8 5v14M16 5v14')
const fit=icon('M4 9V4h5M15 4h5v5m0 6v5h-5M9 20H4v-5')
const rotationRates=[1,2,5,10,20,45,90].map(x=>[x,x+'° / sec'])
const pad=n=>String(n).padStart(2,'0')

// Use elapsed days rather than calendar dates. Exact starting phases in
// these reconstructions are illustrative, and their calendars differ.
export function elapsedTime(days){
  const total=Math.floor(days*86400+.00001)
  const day=Math.floor(total/86400)
  const seconds=total-day*86400
  const clock=[Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(pad).join(':')
  return ['Day '+day.toLocaleString('en-GB').replace('-','−'),clock]
}

export function closestRate(speed,choices=rates){
  return choices.reduce((a,b)=>Math.abs(Math.log(b[0]/speed))<Math.abs(Math.log(a[0]/speed))?b:a)[0]
}
const markup=`
  <div class="hist-top">
    <button id="hist-exit">${icon('M20 12H4m7-7-7 7 7 7')}<span>Modern view</span></button>
    <span id="hist-heading">Historical models</span>
    <span id="hist-date"></span>
    <button id="hist-notes" aria-label="Model and sources">${icon('M12 22a10 10 0 1 1 0-20 10 10 0 1 1 0 20M12 11v6M12 7v.3')}<span>Model &amp; sources</span></button>
  </div>
  <div class="hist-body">
    <nav id="hist-list" aria-label="Historical models">
      ${models.map((m,i)=>`<button data-index="${i}"><span>${m.name}</span><small>${[m.date,m.classification].filter(Boolean).join(' · ')}</small></button>`).join('')}
    </nav>
    <div class="hist-content">
      <div id="hist-picker">
        <button id="hist-prev" aria-label="Previous model">${prev}</button>
        <select id="hist-model" aria-label="Historical model">${models.map((m,i)=>`<option value="${i}">${m.name}</option>`).join('')}</select>
        <button id="hist-next" aria-label="Next model">${next}</button>
      </div>
      <div id="hist-intro" aria-live="polite"><h2 id="hist-title"></h2><p id="hist-caption"></p><p id="hist-spacing"></p></div>
      <div class="hist-stage">
        <div class="hist-field">
          <div id="hist-cosmos"></div>
          <canvas id="hist-canvas" role="img" aria-labelledby="hist-title" aria-describedby="hist-caption hist-spacing"></canvas>
          <button id="hist-pullback" hidden>Whole view</button>
        </div>
        <aside id="hist-cycles" hidden aria-label="Epicycles">
          <p><span>Epicycles</span> <small>Equal sizes, seen from above</small></p>
          <div></div>
        </aside>
      </div>
      <div class="hist-tools">
        <div id="hist-tabs" role="group" aria-label="Diagram view"></div>
        <select id="hist-view" aria-label="Diagram view"></select>
        <div id="hist-overlays">
          <button id="hist-labels" aria-pressed="true">Names</button>
          <button id="hist-orbits" aria-pressed="true">Orbits</button>
          <button id="hist-epicycles" aria-pressed="true">Epicycles</button>
          <label id="hist-showareas" hidden><input type="checkbox" id="hist-areas">Show arcs</label>
        </div>
        <div id="hist-scale">
          <button id="hist-out" aria-label="Zoom out" title="Zoom out">${icon('M5 12h14')}</button>
          <button id="hist-fit" aria-label="Reset view" title="Reset view">${fit}</button>
          <button id="hist-in" aria-label="Zoom in" title="Zoom in">${icon('M5 12h14M12 5v14')}</button>
        </div>
      </div>
      <div class="hist-time">
        <button id="hist-play"></button>
        <button id="hist-start" aria-label="Restart" title="Restart">${icon('M4 5v5h5M4 10a8 8 0 1 1 1 7')}</button>
        <input id="hist-time" type="range" min="0" step="0.000001" aria-label="Elapsed days">
        <span id="hist-when"><span id="hist-days"></span><small id="hist-clock"></small></span>
        <button id="hist-reverse" aria-label="Reverse time" title="Reverse time" aria-pressed="false">${icon('M4 12h16M10 6l-6 6 6 6')}</button>
        <select id="hist-rate" aria-label="Playback speed"></select>
      </div>
    </div>
  </div>
  <dialog id="hist-info" aria-labelledby="hist-info-title">
    <div class="hist-row"><h2 id="hist-info-title"></h2>
      <button id="hist-dismiss" aria-label="Close notes">${icon('M6 6l12 12M6 18 18 6')}</button></div>
    <div id="hist-copy"></div>
  </dialog>`

let active
export function closeHistory(){active?.close()}

export function openHistory(key='',host){
  if(active){active.choose(key);return}
  const dialog=document.createElement('dialog')
  dialog.id='hist'
  dialog.setAttribute('aria-labelledby','hist-heading')
  dialog.innerHTML=markup
  document.getElementById('app').append(dialog)
  const $=id=>dialog.querySelector('#hist-'+id)
  const buttons=[...$('list').querySelectorAll('button')]
  const canvas=$('canvas'), ctx=canvas.getContext('2d')
  const field=$('time'),rate=$('rate'),info=$('info')
  const state={labels:true,mode:0,orbits:true,epicycles:true,areas:false}
  let model,index,playing=!window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let width=0,height=0,frame=0,last=0,changed=true,start=0
  const cosmos=createCosmos($('cosmos'),canvas,()=>{changed=true},host)
  let spatial=false,hits=[],down=null,manualRate=0,direction=1,transition=null
  const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)')
  const resetView=()=>{
    transition=null
    const tilt=['kepler','eudoxus'].includes(model.key) ? .38 : .27
    Object.assign(state,{zoom:1,dx:0,dy:0,tilt,azimuth:0,focus:'',cycle:null})
    $('pullback').hidden=true
    changed=true
  }
  function describe(){
    const choice=model.options[state.mode]
    let line=model.lines[state.mode]||model.lines[0]
    if(model.key==='ellipse'){
      const body=state.mode>1?choice:'Mars'
      if(choice==='Moon')line='The Moon travels round Earth as Earth moves round the Sun.'
      else if(state.areas){
        const interval=body==='Mars'?'60 days':'a tenth of its year'
        line=body+' takes '+interval+' to travel along each arc. The two shaded regions have equal areas.'
      }else if(state.mode!==1)line='The Sun lies at one focus of each ellipse. Planets move fastest when closest to the Sun.'
    }
    if(!state.orbits){
      if(model.key==='capella'&&choice==='Venus')line='Venus circles the Sun while the Sun travels around Earth.'
      if(model.key==='tycho'&&/diamonds/.test(line))line='Mars circles the Sun while the Sun travels around Earth.'
    }
    const caption=$('caption')
    caption.textContent=line
    if(['nilakantha','ibn'].includes(model.key)){
      // Keep the cue intelligible without colour. The corresponding
      // marker is a diamond and its path is dashed.
      const fragments=line.split(/(mean Sun|true Sun)/gi)
      caption.replaceChildren(...fragments.map((text,i)=>{
        if(i%2===0)return text
        const span=document.createElement('span')
        span.textContent=text
        span.style.color=/^mean/i.test(text)?'#73e4ff':'#ffd180'
        return span
      }))
    }
    const scale=model.scales?.[state.mode]||model.scale||''
    $('spacing').textContent=scale
    $('spacing').hidden=!scale
  }
  const cycles=cycleKey($('cycles'),(owner,order)=>{
    if(order===null){
      const mode=model.options.indexOf(owner)
      if(mode<0)return
      $('view').value=mode
      $('view').dispatchEvent(new Event('change'))
      $('view').focus({preventScroll:true})
    }else{
      const selected=state.cycle===order
      resetView()
      state.cycle=selected?null:order
      $('pullback').hidden=selected
    }
  })
  function setMode(){
    spatial=!!cosmos&&!['tusi','antikythera'].includes(model.key)&&!model.flatModes?.includes(state.mode)
    $('cosmos').hidden=!spatial
    $('orbits').hidden=model.key==='antikythera'
    $('epicycles').hidden=true
    $('showareas').hidden=model.key!=='ellipse'||model.options[state.mode]==='Moon'
    $('view').hidden=model.options.length===1
    $('tabs').hidden=model.options.length===1
    hits=[]
    resetView()
    describe()
  }
  function speeds(value){
    const list=model.angle?rotationRates:rates
    const base=model.speeds?.[state.mode]??model.speed
    const speed=value||(!model.angle&&manualRate)||closestRate(base*(model.angle?1:86400),list)
    rate.replaceChildren(...list.map(([v,label])=>new Option((direction<0?'− ':'')+label,v,false,v===speed)))
    rate.title=rate.selectedOptions[0].textContent
    const reverse=$('reverse')
    reverse.setAttribute('aria-pressed',String(direction<0))
    reverse.title=direction<0?'Run forwards':model.angle?'Reverse rotation':'Reverse time'
    reverse.setAttribute('aria-label',reverse.title)
  }
  function choose(key){
    if(info.open)info.close()
    const couple=key==='tusi'&&!models.some(m=>m.key==='tusi')
    index=Math.max(0,models.findIndex(m=>m.key===(couple?'ibn':key)))
    model=models[index]
    Object.assign(state,{key:model.key,value:model.start,mode:couple?model.flatModes?.[0]||0:0,epicycles:true})
    $('epicycles').setAttribute('aria-pressed','true')
    setMode()
    buttons.forEach((b,i)=>b.setAttribute('aria-current',String(i===index)))
    if(dialog.open)buttons[index].scrollIntoView({block:'nearest'})
    $('model').value=index
    $('date').replaceChildren(document.createTextNode(model.date),document.createElement('span'))
    $('date').lastElementChild.textContent=model.classification
    $('title').textContent=model.title
    $('view').innerHTML=model.options.map((s,i)=>`<option value="${i}">${s}</option>`).join('')
    $('view').value=state.mode
    $('tabs').innerHTML=model.options.length>3||model.options.length===1?'':model.options.map((s,i)=>`<button aria-pressed="${i===state.mode}" data-option="${i}">${s}</button>`).join('')
    field.setAttribute('aria-label',model.angle?'Angle in degrees':'Elapsed days')
    speeds()
    start=0
    $('info-title').textContent=model.name
    $('copy').innerHTML=`<p class="hist-date">${model.date} · ${model.classification}</p>
      ${model.text.map(s=>'<p>'+s+'</p>').join('')}
      ${model.cycles?'<p>The small diagrams show each arm turning as seen from above. They share one display size. Where several arms carry a body, the end of one carries the centre of the next circle. Select a body to see their relative sizes, then select a circle to follow it.</p>':''}
      <p class="hist-caveat">${model.key!=='antikythera'?'The globe sizes adapt to the available space. They use modern imagery and a modern star catalogue. Starting angles are illustrative.':'The starting positions are illustrative.'}</p>
      ${model.wiki?`<a href="${model.wiki}" target="_blank" rel="noopener noreferrer">${model.name} on Wikipedia ↗</a>`:''}
      <h3>Sources</h3>${model.refs.map(([title,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`).join('')}`
    if(location.hash!=='#history/'+model.key){
      history.replaceState(history.state,'','#history/'+model.key)
    }
    last=0
  }
  function setPlaying(v){
    playing=v
    $('play').innerHTML=v?pause:play
    $('play').title=v?'Pause':'Play'
    $('play').setAttribute('aria-label',$('play').title)
    last=0
  }
  function render(now){
    if(playing && !info.open && !document.hidden){
      if(last)state.value+=Math.max(0,(now-last)/1000)*direction*Number(rate.value)/(model.angle?1:86400)
      if(model.angle)state.value=((state.value%360)+360)%360
      last=now
      changed=true
    }else last=0
    if((changed||transition) && width && height){
      changed=false
      const value=state.value
      // Extend the timeline in whole intervals. A wrap of the slider never
      // changes the positions of the bodies, even for incommensurate periods.
      if(!model.angle && (value<start||value>start+model.span))start=Math.floor(value/model.span)*model.span
      field.min=start;field.max=start+model.span;field.value=value
      const [label,clock]=model.angle?[Math.round(value)+'°','']:elapsedTime(value)
      field.setAttribute('aria-valuetext',label+' '+clock)
      $('days').textContent=label
      $('clock').textContent=clock
      const data=model.key==='antikythera'||model.flatModes?.includes(state.mode)?null:sceneFor(state,model)
      $('epicycles').hidden=!data?.rings.some(r=>r.epicycle)
      cycles(data,state)
      if(data&&state.epicycles)frameCycle(data,state.cycle)
      if(spatial){
        const pose={...state}
        if(model.key==='kepler')pose.azimuth+=state.value*Math.PI/180
        if(transition){
          const progress=Math.min(1,Math.max(0,(now-transition.start)/340))
          const t=progress*progress*(3-2*progress)
          const old=transition.data
          const mix=(a,b)=>a*(1-t)+b*t
          data.centre=[0,1,2].map(i=>mix(old.centre[i]||0,data.centre[i]||0))
          data.extent=old.extent**(1-t)*data.extent**t
          data.baseExtent=old.baseExtent**(1-t)*data.baseExtent**t
          for(const key of ['dx','dy','zoom'])pose[key]=mix(transition[key],state[key])
          if(progress>=1)transition=null
        }
        hits=cosmos.render(data,pose)
      }else draw(ctx,width,height,state,data)
    }
    frame=requestAnimationFrame(render)
  }
  function size(){
    const dpr=Math.min(devicePixelRatio||1,2)
    width=canvas.clientWidth;height=canvas.clientHeight
    if(canvas.width!==Math.round(width*dpr))canvas.width=Math.round(width*dpr)
    if(canvas.height!==Math.round(height*dpr))canvas.height=Math.round(height*dpr)
    ctx.setTransform(dpr,0,0,dpr,0,0)
    changed=true
  }
  const observer=new ResizeObserver(size)
  const resetClock=()=>{last=0;changed=true}
  document.addEventListener('visibilitychange',resetClock)
  function close(){
    if(info.open)info.close()
    if(state.focus)resetView()
    if(dialog.open)dialog.close()
    finish()
  }
  function finish(){
    if(active?.close!==close)return
    observer.disconnect()
    document.removeEventListener('visibilitychange',resetClock)
    cancelAnimationFrame(frame)
    cosmos?.dispose()
    dialog.remove()
    active=null
    window.dispatchEvent(new Event('historyclose'))
  }
  $('exit').onclick=close
  dialog.onclose=finish
  dialog.oncancel=e=>{e.preventDefault();if(state.focus||state.cycle!=null)resetView();else close()}
  $('notes').onclick=()=>{info.showModal();info.scrollTop=0}
  $('dismiss').onclick=()=>info.close()
  info.onclick=e=>{
    const r=info.getBoundingClientRect()
    if(e.target===info && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))info.close()
  }
  buttons.forEach((b,i)=>b.onclick=()=>choose(models[i].key))
  $('model').onchange=e=>choose(models[Number(e.target.value)].key)
  $('next').onclick=()=>choose(models[(index+1)%models.length].key)
  $('prev').onclick=()=>choose(models[(index+models.length-1)%models.length].key)
  $('view').onchange=e=>{
    state.mode=Number(e.target.value)
    for (const b of $('tabs').children)b.setAttribute('aria-pressed',String(Number(b.dataset.option)===state.mode))
    setMode()
    if(model.speeds){speeds();resetClock()}
  }
  $('tabs').onclick=e=>{
    if(!e.target.matches('button'))return
    $('view').value=e.target.dataset.option
    $('view').dispatchEvent(new Event('change'))
  }
  $('labels').onclick=()=>{
    state.labels=!state.labels
    $('labels').setAttribute('aria-pressed',String(state.labels))
    changed=true
  }
  $('orbits').onclick=()=>{
    state.orbits=!state.orbits
    $('orbits').setAttribute('aria-pressed',String(state.orbits))
    describe()
    changed=true
  }
  $('epicycles').onclick=()=>{
    state.epicycles=!state.epicycles
    if(state.cycle!=null)resetView()
    $('epicycles').setAttribute('aria-pressed',String(state.epicycles))
    changed=true
  }
  $('areas').onchange=()=>{
    state.areas=$('areas').checked
    describe()
    changed=true
  }
  $('play').onclick=()=>setPlaying(!playing)
  $('start').onclick=()=>{start=0;state.value=0;changed=true}
  rate.onchange=()=>{
    if(!model.angle)manualRate=Number(rate.value)
    rate.title=rate.selectedOptions[0].textContent
    resetClock()
  }
  $('reverse').onclick=()=>{direction*=-1;speeds(Number(rate.value));resetClock()}
  field.oninput=()=>{setPlaying(false);state.value=Number(field.value);changed=true}
  dialog.addEventListener('keydown',e=>{
    if(info.open || e.altKey || e.ctrlKey || e.metaKey || e.target.matches('select,input,a'))return
    if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();setPlaying(!playing)}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      $(e.key==='ArrowLeft'?'prev':'next').click()
      if(e.target.closest('#hist-list'))buttons[index].focus()
    }
    if(e.key==='+'||e.key==='=')zoom(1.35)
    if(e.key==='-')zoom(1/1.35)
  })
  function zoom(factor,x=width/2,y=height/2){
    transition=null
    const z=Math.max(.25,Math.min(spatial?24:15,state.zoom*factor))
    const ratio=z/state.zoom
    state.dx=(state.dx-x+width/2)*ratio+x-width/2
    state.dy=(state.dy-y+height/2)*ratio+y-height/2
    state.zoom=z
    changed=true
  }
  $('in').onclick=()=>zoom(1.35)
  $('out').onclick=()=>zoom(1/1.35)
  $('fit').onclick=resetView
  $('pullback').onclick=resetView
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    zoom(Math.exp(-Math.max(-.45,Math.min(.45,e.deltaY*.0018))),e.offsetX,e.offsetY)
  },{passive:false})
  const pointers=new Map()
  const span=()=>{
    const [[x,y],[u,v]]=[...pointers.values()]
    return Math.max(1,Math.hypot(x-u,y-v))
  }
  canvas.onpointerdown=e=>{
    transition=null
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,[e.offsetX,e.offsetY])
    down=pointers.size===1?[e.offsetX,e.offsetY]:null
  }
  canvas.onpointermove=e=>{
    const old=pointers.get(e.pointerId)
    if(!old){
      canvas.style.cursor=spatial&&pointed(e.offsetX,e.offsetY)?'pointer':''
      return
    }
    const before=pointers.size===2?span():0
    const x=e.offsetX,y=e.offsetY
    if(down&&Math.hypot(x-down[0],y-down[1])>4)down=null
    pointers.set(e.pointerId,[x,y])
    if(before){
      const [[u,v],[a,b]]=[...pointers.values()]
      zoom(span()/before,(u+a)/2,(v+b)/2)
    }else if(spatial&&!(e.shiftKey||e.buttons===2)){
      state.azimuth+=(x-old[0])*.007
      state.tilt+=(y-old[1])*.007
      if(model.key==='kepler')setPlaying(false)
    }else if(model.key==='kepler'){
      state.value=(state.value+(x-old[0])*.45+360)%360
      state.tilt+=(y-old[1])*.01
      setPlaying(false)
    }else{
      const days=model.key==='antikythera'?antikytheraDrag(width,height,state,old[0],old[1],x,y):null
      if(days==null){state.dx+=x-old[0];state.dy+=y-old[1]}
      else{state.value+=days;setPlaying(false)}
    }
    changed=true
  }
  canvas.oncontextmenu=e=>e.preventDefault()
  function pointed(x,y){
    const contains=box=>box&&x>=box[0]&&x<=box[2]&&y>=box[1]&&y<=box[3]
    if(contains(hits.detail?.box))return {name:hits.detail.owner,inset:true}
    if(contains(hits.meanSun?.label))return {name:'Sun',inset:true}
    const dist=h=>Math.hypot(h.x-x,h.y-y)
    return hits.find(h=>contains(h.label))||
      hits.filter(h=>dist(h)<Math.max(12,h.r)).sort((a,b)=>dist(a)-dist(b))[0]
  }
  canvas.onlostpointercapture=canvas.onpointercancel=e=>pointers.delete(e.pointerId)
  canvas.onpointerup=e=>{
    pointers.delete(e.pointerId)
    if(!down||!spatial)return
    const [x,y]=down
    down=null
    const hit=pointed(x,y)
    if(hit?.inset){
      const mode=model.options.indexOf(hit.name)
      if(mode>=0&&mode!==state.mode){
        $('view').value=mode
        $('view').dispatchEvent(new Event('change'))
        return
      }
    }
    if(!hit||hit.name===state.focus)return
    if(!reduceMotion.matches&&state.cycle==null)transition={...state,start:performance.now(),data:sceneFor(state,model)}
    Object.assign(state,{focus:hit.name,zoom:1,dx:0,dy:0,cycle:null})
    $('pullback').hidden=false
    changed=true
  }
  canvas.ondblclick=()=>{if(!state.focus)resetView()}
  active={choose,close}
  setPlaying(playing)
  dialog.showModal()
  // Space now controls playback instead of activating the first (exit) button.
  dialog.focus({preventScroll:true})
  choose(key)
  observer.observe(canvas)
  size()
  frame=requestAnimationFrame(render)
}
