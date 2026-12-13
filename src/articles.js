// Scientific and spacecraft names can also refer to people or mythology.
const titles={
  mercury:'Mercury (planet)',ceres:'Ceres (dwarf planet)',vesta:'4 Vesta',bennu:'101955 Bennu',
  itokawa:'25143 Itokawa',comet:'67P/Churyumov–Gerasimenko',arrokoth:'486958 Arrokoth',
  haumea:'Haumea',makemake:'Makemake',eris:'Eris (dwarf planet)',pallas:'2 Pallas',
  hygiea:'10 Hygiea',psyche:'16 Psyche',lutetia:'21 Lutetia',ida:'243 Ida',mathilde:'253 Mathilde',
  eros:'433 Eros',gaspra:'951 Gaspra',halley:"Halley's Comet",tempel:'Tempel 1',wild:'81P/Wild',
  hartley:'103P/Hartley',pioneer10:'Pioneer 10',pioneer11:'Pioneer 11',voyager1:'Voyager 1',
  voyager2:'Voyager 2',galileo:'Galileo (spacecraft)',ulysses:'Ulysses (spacecraft)',
  cassini:'Cassini–Huygens',rosetta:'Rosetta (spacecraft)',deepimpact:'Deep Impact (spacecraft)',
  horizons:'New Horizons',stereo:'STEREO',dawn:'Dawn (spacecraft)',kepler:'Kepler space telescope',
  juno:'Juno (spacecraft)',osiris:'OSIRIS-REx',parker:'Parker Solar Probe',webb:'James Webb Space Telescope',
  iss:'International Space Station',hubble:'Hubble Space Telescope',chandra:'Chandra X-ray Observatory'
}
export function article(body){
  const title=titles[body.id]||body.name+(body.kind==='moon'&&body.id!=='moon'?' (moon)':'')
  return 'https://en.wikipedia.org/wiki/'+encodeURI(title.replaceAll(' ','_'))
}
