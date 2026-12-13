const el=id=>document.getElementById(id)
const groups={planet:'Planets',moon:'Moons',satellite:'Earth satellites',probe:'Space probes',asteroid:'Asteroids',comet:'Comets'}
const presets={planet:'system',satellite:'satellites',probe:'probes',asteroid:'belt',comet:'comets'}
export function layers(invalidate,visit){
  let natural=false,observer=false
  const quick=[el('labelToggle'),el('pathToggle')]
  const states=[true,true],all=[el('allNames'),el('allOrbits')]
  const columns=[{},{}],custom=new Set()
  const sync=()=>{
    quick.forEach((b,i)=>{
      b.hidden=i===1&&observer
      b.setAttribute('aria-pressed',!natural&&states[i]&&Object.values(columns[i]).some(c=>c.wanted))
      for(const c of Object.values(columns[i])){
        c.disabled=i===1&&observer
        c.checked=c.wanted&&!natural&&states[i]&&!c.disabled
      }
      const selected=Object.values(columns[i]).filter(c=>c.checked).length
      all[i].disabled=i===1&&observer
      all[i].checked=selected===Object.keys(groups).length
      all[i].indeterminate=selected>0&&!all[i].checked
    })
    document.getElementById('app').classList.toggle('coloured',el('colours').checked)
    el('natural').setAttribute('aria-pressed',natural)
    el('natural').textContent=natural?'Show guides':'Hide guides'
    el('natural').title=natural?'Restore map labels, paths and markers (N)':'Hide the map and adjust the sky to sunlight (N)'
    invalidate()
  }
  el('natural').onclick=()=>setNatural(!natural)
  all.forEach((toggle,i)=>{
    toggle.onchange=()=>{
      if(natural)states[1-i]=false
      natural=false;states[i]=toggle.checked
      for(const [key,c] of Object.entries(columns[i])){
        custom.add(i+key)
        c.wanted=true
      }
      sync()
    }
  })
  function setNatural(value){natural=value;sync()}
  for(const [id,title] of Object.entries(groups)){
    const row=document.createElement('tr'),th=document.createElement('th')
    const link=document.createElement('button')
    th.scope='row';link.textContent=title;link.className='layerVisit'
    link.onclick=()=>visit(presets[id]||'nearby')
    if(id==='satellite'){
      const small=document.createElement('small')
      small.textContent='Dec 2026';link.append(small)
    }
    th.append(link);row.append(th)
    columns.forEach((group,i)=>{
      const td=document.createElement('td'),label=document.createElement('label'),c=document.createElement('input')
      c.type='checkbox';c.id=(i?'lines-':'names-')+id
      c.wanted=true
      c.setAttribute('aria-label',title+(i?' orbits':' names'))
      c.onchange=()=>{
        if(natural)states[1-i]=false
        if(!states[i]||natural)for(const other of Object.values(group))other.wanted=false
        natural=false
        custom.add(i+id)
        c.wanted=c.checked
        states[i]=Object.values(group).some(b=>b.wanted)
        sync()
      }
      group[id]=c;label.append(c);td.append(label);row.append(td)
    })
    el('layers').append(row)
  }
  quick.forEach((b,i)=>{
    b.onclick=()=>{
      const show=b.getAttribute('aria-pressed')!=='true'
      if(natural)states[1-i]=false
      natural=false;states[i]=show
      if(show&&!Object.values(columns[i]).some(c=>c.wanted))for(const c of Object.values(columns[i]))c.wanted=true
      sync()
    }
  })
  const sky=['stars','exposure','fill']
  for(const id of ['highlight','belts','trojans','beyond','colours',...sky]){
    el(id).oninput=()=>{
      if(id!=='stars'&&id!=='exposure')natural=false
      delete el(id).dataset.temporary
      sync()
    }
  }
  function read(i){
    const values=Object.fromEntries(Object.entries(columns[i]).map(([k,c])=>[k,c.checked]))
    return {...values,on:states[i]&&!natural,highlight:el('highlight').checked,explicit:k=>custom.has(i+k)}
  }
  function show(i,group,force=false){
    natural=false
    if(force)states[i]=true
    columns[i][group].wanted=true
    sync()
  }
  function reset(key="earth"){
    custom.clear();natural=false;states.fill(true)
    for(const k of ['highlight','stars','belts','trojans','beyond'])el(k).checked=true
    el('colours').checked=false
    el('fill').checked=false
    delete el('fill').dataset.temporary
    el('exposure').value='0'
    setContext(key)
  }
  function setContext(key){
    for(const [i,c] of columns.entries())for(const id in c){
      if(custom.has(i+id))continue
      c[id].wanted=id==='planet'||id==='moon'||id==='satellite'||
        id==='asteroid'&&key==='belt'||id==='probe'&&(key==='probes'||key==='outer')||
        id==='comet'&&(key==='comets'||i===0&&['inner','belt','system'].includes(key))
    }
    sync()
  }
  setContext('earth')
  return {read,reset,show,setContext,setNatural,setObserver:value=>{observer=value;sync()},get natural(){return natural}}
}
