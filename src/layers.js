const el=id=>document.getElementById(id)
const groups={planet:'Sun and planets',moon:'Moons',minor:'Small bodies',craft:'Spacecraft'}
export function layers(invalidate){
  let natural=false,observer=false
  const changed=new Set()
  const master=[el('names'),el('lines')]
  const quick=[el('labelToggle'),el('pathToggle')]
  const rows=[{},{}]
  const sync=()=>{
    for(const [i,b] of quick.entries()){
      b.hidden=i===1&&observer
      if(i===1)for(const box of [master[1],...Object.values(rows[1])])box.disabled=observer
      const enabled=!natural&&master[i].checked&&Object.values(rows[i]).some(c=>c.checked)
      b.setAttribute('aria-pressed',enabled)
    }
    el('moonToggle').setAttribute('aria-pressed',!natural&&master[0].checked&&rows[0].moon.checked&&el('wide').checked)
    el('natural').setAttribute('aria-pressed',natural)
    invalidate()
  }
  const setNatural=value=>{
    natural=value
    sync()
  }
  for(const [id,title] of Object.entries(groups)){
    const row=document.createElement('tr')
    row.innerHTML='<th scope="row">'+title+'</th>'
    master.forEach((m,i)=>{
      const td=document.createElement('td'),label=document.createElement('label'),c=document.createElement('input')
      c.type='checkbox';c.id=m.id+'-'+id;c.checked=['planet','moon'].includes(id)
      c.setAttribute('aria-label',title+' '+(i?'paths':'labels'))
      c.onchange=()=>{
        natural=false
        const key=i+id
        changed.add(key)
        const states=Object.values(rows[i]).map(x=>x.checked)
        m.checked=states.some(Boolean)
        m.indeterminate=m.checked&&!states.every(Boolean)
        sync()
      }
      rows[i][id]=c
      label.append(c);td.append(label);row.append(td)
    })
    el('layers').append(row)
  }
  for(const [i,m] of master.entries()){
    m.onchange=()=>{
      natural=false
      for(const [id,c] of Object.entries(rows[i])){c.checked=m.checked;changed.add(i+id)}
      sync()
    }
    quick[i].onclick=()=>{
      const enable=natural||!m.checked
      if(natural)master[1-i].checked=false
      natural=false
      if(enable){
        m.checked=true
        if(!Object.values(rows[i]).some(c=>c.checked))m.onchange()
      }else m.checked=false
      m.indeterminate=m.checked&&Object.values(rows[i]).some(c=>!c.checked)
      sync()
    }
  }
  el('natural').onclick=()=>setNatural(!natural)
  el('moonToggle').onclick=()=>{
    const on=el('moonToggle').getAttribute('aria-pressed')==='true'
    el('wide').checked=!on
    el('wide').onchange()
  }
  el('wide').onchange=()=>{
    if(el('wide').checked){
      rows[0].moon.checked=true
      rows[0].moon.onchange()
    }
    sync()
  }
  for(const id of ['highlight','stars','fill','belts','exposure']){
    el(id).oninput=()=>{
      if(id==='fill'||id==='belts'||id==='highlight')natural=false
      delete el(id).dataset.temporary
      sync()
    }
  }
  const read=i=>{
    const layer=Object.fromEntries(Object.entries(rows[i]).map(([k,c])=>[k,c.checked]))
    return {...layer,on:master[i].checked&&!natural,wide:el('wide').checked,
      highlight:el('highlight').checked,allMinor:layer.minor,allCraft:layer.craft}
  }
  function show(i,group){
    natural=false
    rows[i][group].checked=true
    master[i].checked=true
    sync()
  }
  function reset(){
    changed.clear()
    for(const m of master){m.checked=true;m.indeterminate=false}
    for(const columns of rows)for(const [id,c] of Object.entries(columns))c.checked=['planet','moon'].includes(id)
    for(const k of ['highlight','stars','belts'])el(k).checked=true
    for(const k of ['fill','wide'])el(k).checked=false
    el('exposure').value='0'
    sync()
  }
  function setContext(key){
    const extra=key==='belt'||key==='outer'?'minor':key==='satellites'||key==='probes'?'craft':''
    for(const [i,column] of rows.entries())for(const group of ['minor','craft']){
      if(!changed.has(i+group))column[group].checked=extra===group
    }
    sync()
  }
  return {read,reset,show,setContext,setNatural,setObserver:value=>{observer=value;sync()},get natural(){return natural}}
}
