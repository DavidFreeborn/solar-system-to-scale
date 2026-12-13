import {antikythera,planetaryDial,tau,deg} from './geometry.js'

export const antikytheraModel={
  key:'antikythera',name:'Antikythera mechanism',date:'c. 150–100 BC',
  title:'The Antikythera mechanism',
  options:['Whole instrument','Moon gearing','Back dials'],speed:1,span:365.25,start:9,
  lines:[
    'Turn the zodiac to see the Moon change phase and the back dials count the months.',
    'A pin turns at a steady rate and slides in a slot, making the Moon’s hand alternately gain and lose ground.',
    'The upper spiral counts calendar months and the lower one marks months when eclipses may occur.'
  ],
  text:[
    'Divers found fragments of this bronze calculator in a shipwreck off the Greek island of Antikythera. The two faces and the gears between them are shown side by side at different scales. Turn a dial to see them move together.',
    'The front dial shows directions in the sky as seen from Earth. The angle between the Sun and Moon sets the phase of the little black and white ball. The Moon travels round the zodiac 254 times in 19 years. In that time it gains 235 turns on the Sun, one for each cycle of phases.',
    'Scans reveal two wheels with 50 teeth each. Their axes are about 1.1 mm apart. A pin about 9.6 mm from the first axis drives a slot on the second wheel. Both wheels sit on a turning support. The close-up follows that support, so you can see the pin slide in and out.',
    'The planetary rings follow a proposal by Tony Freeth and colleagues. The inscriptions preserve periods of 462 years for Venus and 442 for Saturn. The other three planetary periods and most of the front gearing require reconstruction. The size of each planet’s apparent swing uses modern orbital distance ratios.',
    'The three gear pairs on the Moon gearing view show the numbers of teeth that set the Moon’s average speed. The pin and slot then vary its speed. The thin blue line on the front dial shows where the Moon would be if it moved steadily.',
    'The upper back dial spreads 235 lunar months over five turns. The lower dial spreads 223 months over four turns. After 223 months the Sun, Earth and Moon return to nearly the same alignment. An eclipse can recur about eight hours later in the day. The small dial counts three such cycles.',
    'The short strokes on the lower spiral show the eclipse scheme proposed in 2008. Bright dots mark 18 months with surviving traces reported in that study. A 2014 reconstruction adds a solar eclipse warning in month 149. The upper spiral has a small four-year dial for athletic festivals. The smaller dial on the lower spiral gives the correction to the time of an eclipse.',
    'The starting positions, materials, symbols and gearing layout are illustrative. The Sun turns at a constant speed. A month here means the average interval from one new moon to the next. The ancient calendar used months of 29 or 30 days. The simulation gives no historical dates or predictions of eclipse times.'
  ],
  refs:[
    ['Freeth and colleagues · X-ray evidence and gearing, 2006','https://doi.org/10.1038/nature05357'],
    ['Freeth and colleagues · Calendars and eclipses, 2008','https://doi.org/10.1038/nature07130'],
    ['The eclipse marks · Supplementary figures 16 and 20 (PDF)','https://archive.nyu.edu/bitstream/2451/60882/2/Freeth_Jones_Steele_Bitsakis_2008_supplementary.pdf#page=28'],
    ['Jones · The back dials and their starting points (PDF)','https://archive.nyu.edu/bitstream/2451/61000/2/Jones%202020%20Epoch%20dates%20of%20the%20Antikythera%20Mechanism%20ISAW%20Papers%2017.pdf#page=6'],
    ['Freeth · Reading the eclipse inscriptions, 2014','https://doi.org/10.1371/journal.pone.0103275'],
    ['Freeth and colleagues · A proposed reconstruction, 2021','https://doi.org/10.1038/s41598-021-84310-w'],
    ['JPL · Modern orbital distances','https://ssd.jpl.nasa.gov/planets/approx_pos.html']
  ]
}

const year=365.25, month=19*year/235
const mod=(x,n)=>((x%n)+n)%n
const pairs=[[64,38],[48,24],[127,32]]
// Selected months on the lower spiral, numbered from one. Freeth et al.
// (2008), supplementary figures 16 and 20. These are proposed eclipse
// warnings on an instrument, not a catalogue of eclipses that took place.
const lunarMonths=new Set([2,8,14,20,26,32,37,43,49,55,61,67,73,79,84,90,96,102,108,114,120,125,131,137,143,149,155,161,167,172,178,184,190,196,202,208,214,219])
const solarMonths=new Set([8,13,25,31,37,43,55,60,72,78,84,90,102,107,119,125,131,137,154,166,172,178,184,201,207,213,219])
const traces=new Set([13,20,25,26,67,72,78,79,114,119,120,125,131,137,172,178,184,190])
const kinds={face:year,pin:month*223/239,upper:month*235/5,lower:month*223/4}
const mark=n=>({lunar:lunarMonths.has(n),solar:solarMonths.has(n),trace:traces.has(n)})
export function instrument(days) {
  const lunar=antikythera(days),months=days/month
  const years=days/year,metonic=mod(months,235),saros=mod(months,223)
  const stages=[years]
  for(const [a,b] of pairs)stages.push(-stages.at(-1)*a/b)
  return {...lunar,rings:planetaryDial(days),months,metonic,saros,stages,
    phase:mod(lunar.moon-lunar.sun,tau),games:mod(years,4),
    warning:mark(Math.floor(saros)+1),exeligmos:mod(months/223,3)}
}

const gold='#f4ce8a',pale='#e3ebf7',sky='#91d1fa',dim='#bccbdc',mint='#83d8c6'
const copper='#c89b63',shadow='#0c1017',rim='#725335'
const bodies={Moon:pale,Mercury:'#c8bfd2',Venus:'#f7e1b2',Sun:'#ffd060',Mars:'#ff9472',Jupiter:'#e7ad74',Saturn:'#ebd7ab'}
const polar=(r,a)=>[r*Math.sin(a),-r*Math.cos(a)]
const pos=(r,a)=>[r*Math.cos(a),r*Math.sin(a)]
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const phaseNames=['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent']

// Logical centres in CSS pixels. Wide screens expose the construction from
// left to right. On a phone the two rear spirals sit below the front dial.
function layout(w,h,mode){
  const list=[]
  const portrait=w<h*1.06
  const add=(kind,x,y,W,H)=>{
    const r=Math.max(6,Math.min(W*.46,(H-56)*.49,H*.38))
    list.push({kind,x,y,r})
  }
  if(mode===2){
    if(portrait){
      add('upper',w*.5,h*.232,w,h*.45)
      add('lower',w*.5,h*.727,w,h*.45)
    }else{
      add('upper',w*.26,h*.5,w*.48,h)
      add('lower',w*.74,h*.5,w*.48,h)
    }
  }else if(mode===1){
    if(portrait){
      add('pin',w*.5,h*.277,w,h*.54)
      add('chain',w*.5,h*.79,w,h*.39)
    }else{
      add('pin',w*.275,h*.5,w*.54,h)
      add('chain',w*.765,h*.5,w*.45,h)
    }
  }else if(portrait){
    add('face',w*.5,h*.30,w,h*.6)
    for(const [i,kind] of ['pin','upper','lower'].entries())add(kind,w*(i+.5)/3,h*.8,w/3,h*.38)
  }else{
    const split=w/h<1.45?.52:.465
    const side=(1-split)/2
    add('face',w*split/2,h*.5,w*split,h)
    add('pin',w*(split+side*.5),h*.5,w*side,h*.87)
    add('upper',w*(1-side*.5),h*.25,w*side,h*.5)
    add('lower',w*(1-side*.5),h*.75,w*side,h*.5)
  }
  return list
}

// A clockwise turn of each part advances its own period. Wrapping at ±π
// prevents a jump as the pointer passes the left side of the dial.
export function antikytheraDrag(w,h,state,x0,y0,x,y){
  const {dx,dy,zoom,mode}=state
  for(const item of layout(w,h,mode)){
    const {kind,r}=item
    if(!kinds[kind])continue
    const cx=w/2+dx+(item.x-w/2)*zoom,cy=h/2+dy+(item.y-h/2)*zoom
    const d=Math.hypot(y0-cy,x0-cx)
    if(d<.12*r*zoom||d>1.07*r*zoom)continue
    const a=Math.atan2(y-cy,x-cx)-Math.atan2(y0-cy,x0-cx)
    return Math.atan2(Math.sin(a),Math.cos(a))*kinds[kind]/tau
  }
  return null
}

function draught(ctx){
  const path=(pts,col,lw=1,fill='',closed=false)=>{
    ctx.beginPath()
    for(let i=0;i<pts.length;i++)i?ctx.lineTo(...pts[i]):ctx.moveTo(...pts[i])
    if(closed)ctx.closePath()
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(col){ctx.lineWidth=lw;ctx.strokeStyle=col;ctx.stroke()}
  }
  const disc=(x,y,r,fill,col='',lw=1)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,tau)
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(col){ctx.lineWidth=lw;ctx.strokeStyle=col;ctx.stroke()}
  }
  const ring=(r,col,lw=1,fill='')=>disc(0,0,r,fill,col,lw)
  const shade=(r,colors,x=0,y=0)=>{
    const s=ctx.createRadialGradient(x-r*.25,y-r*.33,0,x,y,r)
    colors.forEach((c,i)=>s.addColorStop(i/(colors.length-1),c))
    return s
  }
  const label=(s,x,y,size,col=pale,serif=false,halo=false)=>{
    ctx.font=size+'px '+(serif?'"EB Garamond", Georgia, serif':'system-ui,sans-serif')
    ctx.textAlign='center';ctx.textBaseline='middle'
    if(halo){ctx.strokeStyle=shadow;ctx.lineWidth=3;ctx.strokeText(s,x,y)}
    ctx.fillStyle=col;ctx.fillText(s,x,y)
  }
  const rivet=(x,y,r,col=gold)=>disc(x,y,r,shade(r,['#fff4d9',col,'#785333'],x,y),shadow,.7)
  const plate=r=>{
    ring(r,copper,1.2,shade(r,['#463728','#221f1c','#493421','#231a14']))
    ring(.978*r,'#dfbf8985',.9)
    ring(.959*r,'#826543',.8,'#11131998')
  }
  const arm=(a,r,width,col)=>{
    const base=polar(-.13*r,a)
    path([base,polar(width,a-Math.PI/2),polar(r*.88,a-.011),polar(r,a),
      polar(r*.88,a+.011),polar(width,a+Math.PI/2)],shadow,.8,col,true)
  }
  const gear=(x,y,r,n,angle,edge,fill)=>{
    const pts=[]
    const depth=clamp(Math.PI/n,.021,.13)
    for(let i=0;i<n;i++){
      pts.push(pos(r*(1-depth),angle+(i-.5)*tau/n),pos(r*(1+depth),angle+i*tau/n))
    }
    ctx.save();ctx.translate(x,y)
    path(pts,edge,.85,fill,true)
    ring(r*(1-depth*1.5),edge,.6)
    ring(r*.69,edge,.6)
    for(let i=0;i<4;i++){
      const a=angle+i*tau/4
      path([pos(r*.18,a),pos(r*.66,a)],edge,.65)
    }
    ctx.restore()
  }
  return {ctx,path,disc,ring,shade,label,rivet,plate,arm,gear}
}

// Keep the previous frame's offset from each bead. Picking the shortest
// leader afresh on every frame made mirror-image answers swap places even
// when the angle had hardly changed. A scrub to another date starts afresh.
const placements=new WeakMap()

export function dialNames(ctx,r,m,zoom,previous){
  const sz=clamp(r*.063,10/Math.min(zoom,1.6),16)
  ctx.font=sz+'px system-ui,sans-serif'
  const markers=m.rings.map(({name,longitude:a},i)=>{
    const [x,y]=polar(r*(i===0?.187:i===3?.46:.142+.091*(i+.5)),a)
    const radius=i===0?r*.062:i===3?r*.046:Math.max(2,r*.033)
    return {name,x,y,radius}
  })
  const pad=1.5/zoom
  const boxes=[{x:0,y:0,w:r*.105,h:r*.105},...markers.map(({x,y,radius:w})=>({x,y,w,h:w}))]
  const labels=[]
  // In a very small dial prioritise the two hands that determine phase.
  const order=r*zoom<82?[3,0]:[3,0,6,5,4,1,2]
  for(const i of order){
    const marker=markers[i],{name,x,y,radius}=marker
    const w=ctx.measureText(name).width/2+pad,h=sz*.6
    const before=previous?.find(l=>l.name===name)
    // Relax the offset once an obstruction has moved out of the way.
    const tx=before?x+before.x-before.marker.x:x
    const ty=before?y+before.y-before.marker.y:y
    const ease=before && before.gap>2*pad ? Math.min(.13,1.1/Math.hypot(tx-x,ty-y)) : 0
    let best
    // Restrict the label centre to the inside of the zodiac. For each
    // candidate column walk up and down to the nearest unoccupied gap.
    const column=(cx,wanted=ty+(y-ty)*ease)=>{
      const span=(.798*r)**2-(Math.abs(cx)+w)**2
      if(span<h*h)return
      const limit=Math.sqrt(span)-h
      const start=clamp(wanted,-limit,limit)
      for(const sign of [-1,1]){
        let cy=start
        for(;;){
          const b=boxes.find(b=>Math.abs(cx-b.x)<w+b.w+pad-.001&&Math.abs(cy-b.y)<h+b.h+pad-.001)
          if(!b)break
          cy=b.y+sign*(h+b.h+pad)
        }
        if(Math.abs(cy)>limit)continue
        const edgeX=clamp(x,cx-w,cx+w),edgeY=clamp(y,cy-h,cy+h)
        const gap=Math.hypot(edgeX-x,edgeY-y)-radius
        const cost=gap*gap*(1+(gap/(sz*2))**2)+.05*(3*(cy-y)**2+(cx-x)**2)+(before?3*((cy-ty)**2+(cx-tx)**2):0)
        if(!best||cost<best.cost-.001)best={name,marker,x:cx,y:cy,w,h,sz,edgeX,edgeY,gap,cost}
        if(cy===start)break
      }
    }
    const bound=Math.max(0,Math.sqrt(Math.max(0,(r*.798)**2-h*h))-w)
    column(clamp(tx,-bound,bound),ty)
    if(ease)column(clamp(tx+(x-tx)*ease,-bound,bound))
    column(clamp(x,-bound,bound),y)
    for(const b of boxes){
      column(b.x+b.w+w+pad)
      column(b.x-b.w-w-pad)
    }
    if(best){boxes.push(best);labels.push(best)}
  }
  return labels
}

function dial(p,r,m,state){
  const {ctx,plate,ring,disc,rivet,arm,label,path,shade}=p
  plate(r)
  for(const f of [.815,.793,.13])ring(r*f,'#dec08a8f',.8)
  const step=r>=128?1:3
  for(let i=0;i<360;i+=step){
    const len=i%30===0?.793:i%10===0?.9:i%5===0?.918:.937
    path([polar(r*len,i*deg),polar(r*.956,i*deg)],i%5===0?'#e7c789':'#bb9a6a9c',i%30===0?1.15:.75)
  }
  if(r>66){
    const zodiac=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces']
    zodiac.forEach((name,i)=>{
      const a=(i+.5)*tau/12
      ctx.save();ctx.translate(...polar(r*.858,a))
      ctx.rotate(a+(Math.cos(a)<0?Math.PI:0))
      const full=r>=186
      label(full?name:name.slice(0,3),0,0,full?clamp(.065*r,12,19):clamp(.085*r,9,14),gold,true)
      ctx.restore()
    })
  }
  const pitch=r*.091
  for(let i=0;i<8;i++)ring(r*.142+pitch*i,'#d8b16884',.7)
  for(const i of [1,2,4,5,6]){
    const range=r*.142+pitch*(i+.5)
    ctx.beginPath();ctx.arc(0,0,range,0,tau)
    ctx.lineWidth=pitch*.75;ctx.strokeStyle=i%2?'#7b57302b':'#a48b6333';ctx.stroke()
  }
  // An even lunar hand lies behind the corrected one. The angular gap is
  // the very same signed correction that appears on the slotted wheel.
  path([[0,0],polar(r*.81,m.moon-m.correction)],sky,1.5)
  arm(m.sun,r*.818,r*.022,gold)
  arm(m.moon,r*.813,r*.016,pale)
  // A passing hand must leave all the markers visible, even at conjunction.
  for(const i of [1,2,4,5,6]){
    const {longitude:a,name}=m.rings[i],range=r*.142+pitch*(i+.5)
    const color=bodies[name]
    path([polar(range-pitch*.44,a),polar(range+pitch*.44,a)],color,1.5)
    const [x,y]=polar(range,a),size=Math.max(2,.033*r)
    disc(x,y,size,shade(size,['#fff8ed',color,'#432e20'],x,y),'#1a130a',.9)
  }
  rivet(...polar(.46*r,m.sun),r*.046,'#ffd154')
  const [x,y]=polar(.187*r,m.moon),radius=.062*r
  disc(x,y,radius,'#0a101a',pale,1)
  const side=m.phase<Math.PI?1:-1
  const limb=f=>Array.from({length:41},(_,i)=>{
    const a=Math.PI*i/40
    return [x+side*f*radius*Math.sin(a),y+radius*Math.cos(a)]
  })
  path([...limb(1),...limb(1-2*m.illumination).reverse()],'',0,pale,true)
  ring(.105*r,copper,1.1,shade(.105*r,['#57708a','#233f58','#10202f']))
  rivet(0,0,.028*r)
  const {labels,zoom,value}=state
  if(!labels||r*zoom<64)return
  const old=placements.get(state)
  const keep=old&&r===old.r&&zoom===old.zoom&&Math.abs(value-old.value)<4
  const names=keep&&old.value===value?old.names:dialNames(ctx,r,m,zoom,keep?old.names:null)
  placements.set(state,{names,value,r,zoom})
  for(const {name,marker:{x,y,radius},edgeX,edgeY,gap} of names){
    const a=Math.atan2(edgeY-y,edgeX-x)
    if(gap>0)path([[x+radius*Math.cos(a),y+radius*Math.sin(a)],[edgeX,edgeY]],bodies[name]+'cc',.9)
  }
  for(const {name,x,y,sz} of names)label(name,x,y,sz,bodies[name],false,true)
}

function pinDrive(p,r,m,labels){
  const {ctx,gear,path,disc,rivet,label}=p
  const u=r/14, offset=1.1*u
  // The two wheels occupy parallel planes. The translucent top wheel
  // exposes the driver. Angles are in the rotating support's frame.
  ctx.save();ctx.translate(-offset/2,0)
  gear(0,0,12.6*u,50,m.anomaly,sky+'cb','#1c4059')
  ctx.setLineDash([3,4]);disc(0,0,9.6*u,'',sky+'b0');ctx.setLineDash([])
  gear(offset,0,12.6*u,50,m.slot,gold+'d8','#ac793742')
  const pin=pos(9.6*u,m.anomaly)
  const radial=t=>[offset+Math.cos(m.slot)*u*t,Math.sin(m.slot)*u*t]
  path([[0,0],pin],sky,Math.max(1,r*.019))
  path([[offset,0],radial(8.7)],gold,Math.max(1,r*.018))
  const slot=[radial(7.55),radial(11.52)]
  ctx.lineCap='round'
  path(slot,gold,u*1.68);path(slot,shadow,u*1.12)
  ctx.lineCap='butt'
  const size=Math.max(1.6,.34*u)
  disc(0,0,size,sky,shadow)
  disc(offset,0,size,gold,shadow)
  rivet(...pin,.50*u,pale)
  if(labels&&r>=83){
    const s=clamp(.081*r,11,15)
    const text=(x,y,msg,c)=>label(msg,x,y,s,c,false,true)
    // The axes are stationary in this frame. Keep their names in the
    // central hub, with the moving captions out near the toothed rim.
    for(const [x,dir,c,msg] of [[0,-1,sky,'Pin axis'],[offset,1,gold,'Slot axis']]){
      const end=x+dir*3.8*u
      path([[x,0],[x+dir*1.15*u,-u],[end,-u]],c,1)
      text(end,-2.1*u,msg,c)
    }
    const caption=pos(9.95*u,m.anomaly-.40)
    path([pin,caption],pale,.8)
    text(...caption,'Pin',pale)
    if(r>119){
      const other=pos(10.45*u,m.slot+.42)
      other[0]+=offset
      path([radial(10.8),other],gold,.8)
      text(...other,'Slot',gold)
    }
    rivet(...pin,.50*u,pale)
  }
  ctx.restore()
}

function train(p,r,m,labels){
  const {ctx,gear,rivet,label,path}=p
  // In each row the tooth pitch is identical, so the pitch circles meet.
  // One pair's output and the next pair's input share the same turn count.
  const pitch=r/147
  for(const [i,[n,k]] of pairs.entries()){
    const unit=pitch*1.08
    const a=unit*n/2,b=unit*k/2
    const cy=[-.72,-.16,.53][i]*r
    const cx=-(a+b)*.5-.22*r
    const phi=m.stages[i]*tau,psi=m.stages[i+1]*tau+Math.PI+Math.PI/k
    for(const [x,radius,count,angle,edge,fill] of [[cx,a,n,phi,gold,'#463322'],[cx+a+b,b,k,psi,sky,'#1c394c']]){
      gear(x,cy,radius,count,angle,edge,fill)
      path([[x,cy],[x+Math.cos(angle)*radius*.8,cy+Math.sin(angle)*radius*.8]],edge,1.7)
      rivet(x,cy,Math.max(1.2,radius*.075),edge)
    }
    if(labels)label(n+' to '+k,.60*r,cy,clamp(.10*r,11,19),pale)
  }
}

function spiral(p,r,m,upper,labels){
  const {ctx,plate,ring,path,disc,rivet,label}=p
  plate(r)
  const count=upper?235:223,turns=upper?5:4,phase=upper?Math.PI:0
  const t=upper?m.metonic:m.saros,pitch=.59*r/(turns+1)
  const point=(i,f=0)=>polar(.32*r+pitch*(i*turns/count+f),phase+tau*i*turns/count)
  for(const f of [0,1]){
    const pts=Array.from({length:count*3+1},(_,j)=>point(j/3,f))
    path(pts,'#cead75c0',.8)
  }
  for(let i=0;i<=count;i++){
    path([point(i,.02),point(i,.98)],'#dbbb8382',.6)
    if(!upper){
      const {trace,solar,lunar}=mark(i+1)
      if(solar)path([point(i+.5,.55),point(i+.5,.92)],gold,Math.max(1,r*.014))
      if(lunar)path([point(i+.5,.08),point(i+.5,.45)],pale,Math.max(1,r*.014))
      if(trace)disc(...point(i+.5,.5),Math.max(1,r*.014),mint)
    }
  }
  // Small auxiliary dials. The Games dial runs anticlockwise, while
  // the Exeligmos correction dial turns clockwise over three Saros cycles.
  const sections=upper?4:3,origin=upper?0:Math.PI/6,sub=r*.166
  ctx.save();ctx.translate(r*.161,-r*.052)
  ring(sub,copper,.85,'#0c1520')
  for(let i=0;i<sections;i++){
    const a=origin+(upper?-1:1)*i*tau/sections
    path([[0,0],polar(sub,a)],copper,.6)
    if(labels&&r>105)label(String(upper?i+1:i*8),...polar(sub*.62,a+(upper?-1:1)*Math.PI/sections),clamp(sub*.51,8,14),pale)
  }
  const hand=origin+tau*(upper?-m.games:m.exeligmos)/sections
  path([[0,0],polar(sub*.91,hand)],sky,Math.max(1,r*.009))
  rivet(0,0,Math.max(1,r*.014))
  ctx.restore()
  const tip=point(t,.5)
  path([[0,0],tip],shadow,Math.max(2,r*.037))
  path([[0,0],tip],gold,Math.max(1,r*.019))
  rivet(0,0,r*.046)
  disc(...tip,Math.max(2,r*.029),pale,shadow,.9)
}

function legend(p,kind,m,r,mode,compact){
  const {label}=p
  const diff=m.correction/deg,light=Math.round(100*m.illumination)
  const suffix=phaseNames[Math.round(m.phase*8/tau)%8]
  const message={
    face:['Front · proposed rings',compact?light+'% lit':suffix+'  ·  '+light+'% lit'],
    pin:[compact?'Pin & slot':'Pin and slot',compact?'Moon '+(diff>=0?'+':'−')+Math.abs(diff).toFixed(1)+'°':
      'Moon '+(diff>=0?'ahead by ':'behind by ')+Math.abs(diff).toFixed(1)+'°'],
    upper:[compact?'Calendar':'Metonic calendar','Month '+(Math.floor(m.metonic)+1)+' of 235'],
    lower:[compact?'Eclipses':'Saros cycle','Month '+(Math.floor(m.saros)+1)+' of 223'],
    chain:['Teeth per wheel','254 turns in 19 years']
  }
  const [title,line]=message[kind]
  const sz=compact?11:clamp(.098*r,12,16)
  label(title,0,-r-16,compact?14:clamp(.15*r,16,25),gold,true)
  label(line,0,r+16,sz,pale)
  if(!mode||r<85)return
  if(kind==='upper')label('Games · year '+(Math.floor(m.games)+1)+' of 4',0,r+36,sz,sky)
  if(kind==='lower'){
    const {solar,lunar}=m.warning
    const what=lunar&&solar?'Lunar and solar':lunar?'Lunar':solar?'Solar':''
    label(what?what+' · add '+Math.floor(m.exeligmos)*8+' h':'Dots mark surviving entries',0,r+36,sz,mint)
  }
  if(kind==='pin')label('50 teeth on each wheel',0,r+36,sz,sky)
  if(kind==='chain')label('Mean motion of the Moon',0,r+36,sz,sky)
}

export function drawAntikythera(ctx,width,height,state){
  const {mode,value,zoom,dx,dy,labels}=state
  ctx.clearRect(0,0,width,height)
  const m=instrument(value),p=draught(ctx)
  ctx.save()
  ctx.translate(width/2+dx,height/2+dy)
  ctx.scale(zoom,zoom)
  ctx.translate(-width/2,-height/2)
  ctx.lineJoin='round'
  for(const {kind,x,y,r} of layout(width,height,mode)){
    ctx.save()
    ctx.translate(x,y)
    if(kind==='face')dial(p,r,m,state)
    else if(kind==='pin')pinDrive(p,r,m,labels)
    else if(kind==='chain')train(p,r,m,labels)
    else spiral(p,r,m,kind==='upper',labels)
    if(labels)legend(p,kind,m,r,mode,r<78)
    ctx.restore()
  }
  ctx.restore()
}
