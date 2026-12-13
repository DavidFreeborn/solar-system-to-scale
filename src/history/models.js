import { solids, shells } from './geometry.js'
import { antikytheraModel } from './antikythera.js'
import { order, solarOrder } from './systems.js'

const jpl=['JPL · Planetary periods','https://ssd.jpl.nasa.gov/planets/phys_par.html']
const distances=['JPL · Orbital elements','https://ssd.jpl.nasa.gov/planets/approx_pos.html']
const revised=['Ramasubramanian, Srinivas and Sriram · Nīlakaṇṭha’s revision (PDF)','https://iks.iitgn.ac.in/wp-content/uploads/2016/02/The-Traditional-Indian-Planetary-Model-and-its-Revision-by-Nilakantha-Somayaji-K-Ramasubramanian-MD-Srinivas-MS-Sriram-2011.pdf']
const cop='https://www.reed.edu/math/wieting/mathematics537/DeRevolutionibus.pdf'
const comparison=['Ragep · The Mercury models of Ibn al-Shāṭir and Copernicus','https://doi.org/10.1017/S0957423918000085']
const linton=['C. M. Linton · From Eudoxus to Einstein, chapters 4–5 (book details, PDF)','https://assets.cambridge.org/97805218/27508/frontmatter/9780521827508_frontmatter.pdf']
const basic={speed:8,span:1096,start:33}
const bodies=['Whole system',...order]
const planets=['Whole system','Orbit ratios',...solarOrder]
const scheme='Each body has a separate scale. The sizes of the circles within each construction preserve their ratios. Select a body to follow its construction while the other bodies continue moving.'
const lunar='The first epicycle follows the mean Moon. The second increases the correction near the quarter phases.'
const diagrams=[
  antikytheraModel,
  {
    ...basic,key:'ptolemy',name:'Ptolemy',date:'2nd century',options:bodies,start:143,
    lines:[
      'Each planet rides a small circle, or epicycle, whose centre travels around Earth on a larger circle.',
      'The centre of the Moon’s large circle turns around Earth. The epicycle changes direction as the Moon gains on the Sun.',
      'Mercury’s large circle has a moving centre. A smaller circle carries its centre backwards once a year.',
      'The centre of Venus’s epicycle keeps pace with the mean Sun, so Venus stays near the Sun in our sky.',
      'Earth lies slightly off centre in the Sun’s circle. This makes the Sun appear to change speed along the zodiac.',
      'When Mars passes near Earth, its motion on the small circle briefly reverses its direction across the sky.',
      'Seen from the equant, the centre of Jupiter’s epicycle turns at a steady rate.',
      'Saturn’s epicycle is the smallest relative to its main circle. Its yearly loops come from that small circle.'
    ],
    text:[
      'The five planetary constructions use the radii, offsets and directions of apogee reported for the Almagest. Seen from a point called the equant, the centre of each epicycle turns uniformly. The large circle is called the deferent.',
      'Mercury adds a rotating crank. The Moon uses the second lunar theory, with a moving centre and the opposite point that determines how the epicycle turns. The Sun follows an off-centre circle.',
      'The planetary detail views include a recent trail. The calculation uses rounded periods for most rates and holds the directions of apogee fixed. It leaves out latitude.',
      scheme
    ],
    refs:[['University of Michigan · Ptolemy’s model','https://www.early-astronomy-um.org/ancient_almagest1.php'],['Alexander Jones · Planetary parameters, table 2 (PDF)','https://archive.nyu.edu/bitstream/2451/61289/2/10.%20Jones.pdf#page=18'],['Dennis Duke · Mars in the Almagest (PDF)','https://people.sc.fsu.edu/~dduke/outer3.pdf#page=8'],jpl]
  },
  {
    ...basic,key:'capella',name:'Martianus Capella',date:'5th century',options:bodies,
    lines:['Mercury and Venus orbit the Sun. The Sun, Moon and outer planets orbit Earth.'],
    text:[
      'In book VIII of The Marriage of Philology and Mercury, Capella places the centres of the paths of Venus and Mercury at the Sun. This drawing shows the two solar circles nested inside each other.',
      'The text gives an arrangement of bodies. The spacing of the circles is illustrative and the animation uses rounded modern periods. Daily rotation is omitted.'
    ],
    refs:[['Martianus Capella · Book VIII, §857','https://lacabalesta.it/biblioteca/MarzianoCapella/Eng/MC_Eng_08_Astronomy.html'],jpl]
  },
  {
    key:'tusi',name:'The Ṭūsī couple',date:'13th century',options:['Show radii','Circles alone'],speed:30,span:360,start:55,angle:true,
    lines:['A point on a small circle moves in a straight line as the circle rolls inside one twice its size.'],
    text:[
      'Naṣīr al-Dīn al-Ṭūsī showed how two uniform rotations can produce a back-and-forth motion. The device appears in the Mercury constructions of Ibn al-Shāṭir and Copernicus.',
      'Relative to the arm carrying it, the small circle turns twice as fast in the opposite direction. The vertical motions cancel exactly. The dial measures the turn of the arm.'
    ],
    refs:[['Encyclopaedia Iranica · Al-Ṭūsī as an astronomer','https://www.iranicaonline.org/articles/tusi-nasir-al-din-mathematician-astronomer/'],['University of Virginia · The Ṭūsī couple','https://galileoandeinstein.phys.virginia.edu/more_stuff/Applets/Tusi%20Couple/tusi_couple.html']]
  },
  {
    ...basic,key:'ibn',name:'Ibn al-Shāṭir',date:'14th century',options:bodies,
    lines:[
      'Nested circles carry each body around Earth. The Moon and Sun each use two epicycles. The outer planets each use three.',
      lunar,
      'Two small circles at the end of Mercury’s arm move the planet back and forth along a straight line.',
      'Two small circles carry the centre of Venus’s large epicycle. The first arm stays parallel to the line of apsides.',
      'Two epicycles change both the direction and the distance of the Sun.',
      'The first two epicycles replace Ptolemy’s equant. The third produces the loop of Mars.',
      'The final arm turns once a year, in step with the mean Sun.',
      'The two small inner circles change the speed of Saturn’s epicycle as seen from Earth.'
    ],
    text:[
      'Ibn al-Shāṭir, a timekeeper in Damascus, built a system of uniform rotations. The first two epicycles of each outer planet have radii in the ratio three to one. Venus has its own pair of radii. Mercury adds a Ṭūsī couple to change the length of its arm.',
      'The Moon’s two small radii are 6 + 35⁄60 and 1 + 25⁄60 when the main radius is 60. Their combined effect varies over the lunar month. The Sun uses a different pair of epicycles.',
      'The diagrams use published radii with illustrative starting directions, fixed apsides and rounded planetary periods. They omit the separate calculations of latitude.',
      scheme
    ],
    refs:[['Kennedy and Roberts · The planetary theory of Ibn al-Shāṭir','https://doi.org/10.1086/348774'],comparison,['Victor Roberts · Solar and lunar theory (PDF)','https://www2.kenyon.edu/Depts/Math/Aydin/Teach/Fall21/128/PreCopernican.pdf#page=5'],linton]
  },
  {
    ...basic,key:'nilakantha',name:'Nīlakaṇṭha Somayājī',date:'Around 1500',options:['Whole system','Orbit ratios',...order],
    lines:[
      'All five planets follow the mean Sun, a point that circles Earth at a steady rate. Each planet has its own correction to that motion.',
      'The orbit sizes follow the distance ratios inferred from the Tantrasaṅgraha. The Moon’s circle is enlarged.',
      'The small circle changes the Moon’s direction as the line of apsides turns.',
      'Nīlakaṇṭha applied the first correction to Mercury’s own motion around the mean Sun.',
      'The first correction changes the direction of Venus from the mean Sun. The second gives its direction from Earth.',
      'The mean Sun moves steadily. The true Sun moves around it on a small correction circle.'
    ],
    text:[
      'Nīlakaṇṭha described this arrangement in his commentary on Āryabhaṭa. The Tantrasaṅgraha gives the revolution counts and the sizes of circles used to correct the motion.',
      'The small circle gives the first correction, called manda. The line from Earth to the corrected planet gives the second change in direction, called śīghra. The second step uses the changing distance from the mean Sun.',
      'The diagram uses the two-step interpretation, with illustrative directions of apogee and initial positions. The first view compresses distances. Orbit ratios restores the planetary distance scale. The lunar ring is enlarged. Latitude and further iterations are omitted.'
    ],refs:[revised]
  },
  {
    ...basic,key:'copernicus',name:'Nicolaus Copernicus',date:'1543',options:planets,
    lines:[
      'Earth carries the Moon around the Sun. Small circles still correct the motions of the planets.',
      'The planetary circles now show the relative orbital sizes in Copernicus’s model. The Moon’s circle is enlarged.',
      'Two opposite turns vary the radius of Mercury’s path. The centre of that path also moves.',
      'Venus travels on an epicycle whose centre follows an off-centre circle.',
      'Earth takes a year to travel around the mean Sun. The Moon accompanies it.',
      lunar,
      'As Earth overtakes Mars, the line of sight briefly turns backwards. A small epicycle also changes the motion of Mars.'
    ],
    text:[
      'In book V of On the Revolutions, Copernicus combined a displaced circle with a small epicycle. Its arm turns twice for each turn of the large circle. Mercury uses a moving centre and an additional oscillation.',
      'The outer planets use the parameters in Linton’s table 5.1. Mercury follows the proportions published by Ragep. The Venus correction uses the comparable pair of radii from Ibn al-Shāṭir as an approximation. Earth follows a uniform circle about the mean Sun. The Moon has two epicycles.',
      'The first view spreads the planets apart for clarity. Orbit ratios preserves the planetary proportions, with an enlarged lunar circle. The periods are rounded. The model omits the Earth’s small corrections, slow motion of the apsides and planetary latitude.'
    ],refs:[['On the Revolutions, book V (PDF)',cop+'#page=278'],linton,comparison,['André Goddu · Relative orbital sizes (PDF)','https://bazhum.muzhp.pl/media/texts/organon/2006-tom-35/organon-r2006-t35-s43-57.pdf#page=7']]
  },
  {
    ...basic,key:'tycho',name:'Tycho Brahe',date:'1588',options:['Whole system','Orbit ratios',...order],
    lines:['The Sun carries all five planets around a stationary Earth. The circle of Mars cuts across the path of the Sun.','The planetary radii now use modern distance ratios. Earth stays at the centre.'],
    text:[
      'Brahe made Earth the centre of the paths of the Moon and Sun. Mercury, Venus, Mars, Jupiter and Saturn revolve around the moving Sun. The crossing paths posed a problem for theories that put the planets on solid shells.',
      'The drawing follows Brahe’s 1588 diagram. It gives the arrangement of the orbits and uses modern rounded periods. The second view uses modern orbital distances. Both views omit daily rotation and separate calculations of planetary inequalities.'
    ],refs:[['Edward Worth Library · Brahe’s diagram of 1588','https://astronomy.edwardworthlibrary.ie/astronomy-and-astronomers/the-brahe-system/'],jpl,distances]
  },
  {
    key:'kepler',name:'Kepler’s nested solids',date:'1596',options:['All five solids',...solids],
    speed:10,span:360,start:22,angle:true,
    lines:['Kepler placed one regular solid between each pair of planetary spheres to explain the spacing of the six known planets.',
      ...solids.map((s,i)=>'The '+s.toLowerCase()+' touches the sphere of '+shells[i]+' at its corners and that of '+shells[i+1]+' at the centre of each face.')],
    text:[
      'In The Cosmographic Mystery, Johannes Kepler asked why there were six planets. Five convex regular solids exist, just enough to fill the gaps.',
      'This idealisation uses spheres of zero thickness. Kepler allowed thickness to account for changes in planetary distance. The planet markers identify the spheres. The animation rotates the entire construction.',
      'The resulting proportions do not match the measured orbits.'
    ],refs:[['University of Michigan · The polyhedral hypothesis','https://www.early-astronomy-um.org/western_polyhedral.php'],['University of Oxford · The Cosmographic Mystery, 1596','https://www.cabinet.ox.ac.uk/node/242']]
  },
  {
    ...basic,key:'ellipse',name:'Kepler’s elliptical orbits',date:'1609',options:planets,start:24,
    lines:['A planet sweeps out equal areas in equal times. Each shaded sector on the orbit of Mars takes 60 days to cross.',
      'The six ellipses use modern distance ratios and eccentricities. The Sun lies at a focus of every orbit.'],
    text:[
      'In New Astronomy, Kepler described elliptical orbits and the law of equal areas after studying Brahe’s observations of Mars.',
      'Choose a planet to see two equal intervals half an orbital period apart. The sectors cover 60 days for Mars and one tenth of an orbit for the other planets.',
      'The diagrams apply the laws to rounded modern elements of the six planets known at the time. They show a common plane, a circular lunar orbit and illustrative starting phases.'
    ],refs:[['NASA · Kepler’s laws','https://science.nasa.gov/solar-system/orbits-and-keplers-laws/'],distances,jpl]
  }
]
export const models=diagrams.map(m=>({...m,title:m.name}))
