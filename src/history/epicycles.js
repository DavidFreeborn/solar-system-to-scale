// The model and the index use the same arms, including those shorter than
// a screen pixel in the whole view. The index shows their directions in
// the model plane. It never changes the geometry of the main drawing.
const colours=['#ffce78','#83e5da','#d2bbff','#ff9989','#93cfff']
export const cycleColour=i=>colours[i%colours.length]

export function cycleGroups(data){
  const groups=new Map()
  for(const ring of data.rings){
    if(!ring.epicycle||ring.guide)continue
    const owner=ring.owner
    if(!groups.has(owner))groups.set(owner,[])
    const group=groups.get(owner),order=group.length
    const arm=data.paths.find(p=>p.owner===owner&&p.epicycle&&p.points[0]===ring.centre)
    if(!arm)continue
    const [[x,y],[u,v]]=arm.points
    group.push({owner,order,ring,arm,title:ring.title||ring.name||'Epicycle',
      colour:cycleColour(order),angle:Math.atan2(y-v,u-x)})
  }
  return [...groups.values()].filter(g=>g.length)
}

// Follow a selected arm at its actual position as the deferent turns.
// The camera changes scale. The construction and the angles do not.
export function frameCycle(data,index){
  if(index==null||!data.detail)return
  const selected=cycleGroups(data).find(group=>group[0].owner===data.detail)?.[index]
  if(!selected)return
  const {ring}=selected
  data.cameraExtent=data.baseExtent
  data.centre=ring.centre
  data.baseExtent=data.extent=ring.radius*2.1
  data.selectedCycle=ring
}

// Direction of the bright endpoint = direction of the arm. The circle
// itself stays fixed, so rotation is stable even when playback reverses.
function spoke(item){
  const element=document.createElement('i')
  element.setAttribute('aria-hidden','true')
  element.style.color=item.colour
  element.title=item.title
  return element
}

export function cycleKey(panel,onSelect){
  const list=panel.querySelector('div')
  let signature='',rows=[]
  return function update(data,state){
    const groups=data&&state.epicycles!==false?cycleGroups(data):[]
    const individual=!!data?.detail
    const items=individual?groups.flat().map(c=>[c]):groups
    const key=items.length?[state.key,state.mode,...items.map(i=>i[0].owner+i.length)].join('-'):''
    if(signature!==key){
      signature=key
      panel.hidden=!items.length
      const title=items.length&&groups.every(g=>g.every(c=>c.ring.rolling))?'Rolling circles':
        state.key==='nilakantha'?'Correction circles':'Epicycles'
      panel.querySelector('p span').textContent=title
      panel.setAttribute('aria-label',title)
      panel.classList.toggle('individual',individual)
      panel.style.setProperty('--count',items.length)
      rows=items.map(group=>{
        const {owner,title,order}=group[0],button=document.createElement('button')
        const label=document.createElement('span'),wheels=document.createElement('span')
        label.textContent=individual?title:owner
        const diagrams=group.map(spoke)
        wheels.append(...diagrams)
        button.append(label,wheels)
        button.dataset.owner=owner
        button.title=individual?'Show '+owner+' · '+title.toLowerCase():
          owner+' · '+group.map(c=>c.title).join(', ')
        button.setAttribute('aria-label',button.title)
        button.onclick=()=>onSelect(owner,individual?order:null)
        return {button,diagrams}
      })
      list.replaceChildren(...rows.map(row=>row.button))
    }
    for(const [i,group] of items.entries()){
      const {button,diagrams}=rows[i]
      if(individual)button.setAttribute('aria-pressed',String(state.cycle===group[0].order))
      for(const [j,c] of group.entries())diagrams[j].style.setProperty('--angle',c.angle+'rad')
    }
  }
}
