import { solids, shells } from './geometry.js'

const jpl = ['JPL · Planetary periods','https://ssd.jpl.nasa.gov/planets/phys_par.html']
const f = ['Ramasubramanian, Srinivas and Sriram · Nīlakaṇṭha’s revision of Indian astronomy (PDF)','https://iks.iitgn.ac.in/wp-content/uploads/2016/02/The-Traditional-Indian-Planetary-Model-and-its-Revision-by-Nilakantha-Somayaji-K-Ramasubramanian-MD-Srinivas-MS-Sriram-2011.pdf']
const cop = 'https://www.reed.edu/math/wieting/mathematics537/DeRevolutionibus.pdf'
const planetary = {speed:9,span:1096,start:0}
export const models = [
  {
    key:'antikythera',name:'Antikythera mechanism',date:'c. 150–100 BC',title:'The heavens on a dial',
    options:['Moon phases','Planet rings','Pin and slot'],speed:1,span:59,start:9,
    lines:[
      'The hands track the Sun and Moon around the zodiac. Their separation gives the phase of the Moon.',
      'In one proposed reconstruction, seven rings show the Moon, the Sun and the five planets against the zodiac.',
      'The two gears turn on different axes. As the pin slides in its slot, the Moon’s hand speeds up and slows down.'
    ],
    text:[
      'Only fragments of the mechanism survive. Scans reveal a pin on one gear that fits into a slot on another. The second diagram follows the pair of gears as their support turns.',
      'The Moon makes 254 circuits of the zodiac in 19 years, gaining 235 turns on the Sun. The variation in speed repeats 239 times in 223 lunar months. The axis spacing and pin radius follow estimates of 1.1 and 9.6 mm.',
      'The planetary rings illustrate a proposal by Tony Freeth and colleagues. Inscriptions preserve periods for Venus and Saturn. The other three follow the authors’ reconstruction. The size of each planet’s apparent swing uses modern orbital distance ratios.',
      'The Sun moves uniformly. The dial design, phase symbol and starting alignment are illustrative. The calendars and indicators of the lunar nodes are omitted.'
    ],
    refs:[
      ['Freeth and colleagues · X-ray evidence and gearing, 2006','https://doi.org/10.1038/nature05357'],
      ['Freeth and colleagues · A proposed reconstruction, 2021','https://www.nature.com/articles/s41598-021-84310-w'],
      ['JPL · Modern orbital distances','https://ssd.jpl.nasa.gov/planets/approx_pos.html']
    ]
  },
  {
    key:'ptolemy',name:'Ptolemy',date:'2nd century',title:'The loop of Mars',
    options:['Trace Mars','Circles alone'],speed:12,span:1560,start:143,
    lines:['Mars rides a small circle called an epicycle. When it passes close to Earth, its motion across the sky briefly reverses.'],
    text:[
      'Ptolemy described three separate points. Earth is the observer. The centre of the large circle lies halfway to the equant. Seen from the equant, the centre of the epicycle turns at a constant angular speed.',
      'Here the large circle has radius 60. The distance from Earth to the equant is 12, and the epicycle has radius 39½. The dashed gold ray starts at the equant. The blue line shows the view from Earth.',
      'The red curve traces the past 560 days in the orbital plane. This reconstruction uses the mean motions in the Almagest and leaves out latitude and long-term changes in orientation.'
    ],
    refs:[
      ['University of Michigan · Ptolemy’s planetary model','https://www.early-astronomy-um.org/ancient_almagest1.php'],
      ['Dennis Duke · Mars in the Almagest (PDF)','https://people.sc.fsu.edu/~dduke/outer3.pdf#page=8']
    ]
  },
  {
    key:'capella',name:'Martianus Capella',date:'5th century',title:'Two planets follow the Sun',
    ...planetary,options:['All planets','Inner planets'],
    lines:['Mercury and Venus circle the Sun as it travels around Earth. This keeps both planets close to the Sun in our sky.'],
    text:[
      'In book VIII of The Marriage of Philology and Mercury, Capella places the centres of the paths of Venus and Mercury at the Sun. The outer planets still circle Earth.',
      'This is one reading of a short passage. The two nested solar circles are a diagrammatic choice. The spacing is illustrative and the motion uses rounded modern periods. The daily turning of the sky is omitted.'
    ],
    refs:[
      ['Martianus Capella · Book VIII, §857','https://lacabalesta.it/biblioteca/MarzianoCapella/Eng/MC_Eng_08_Astronomy.html'],
      jpl
    ]
  },
  {
    key:'tusi',name:'Naṣīr al-Dīn al-Ṭūsī',date:'13th century',title:'A straight line from two circles',
    options:['Show radii','Circles alone'],speed:30,span:360,start:55,angle:true,
    lines:['As the small circle rolls inside the large one, a point on its rim moves along a straight line.'],
    text:[
      'Al-Ṭūsī showed how astronomers could make a back-and-forth motion entirely from uniform rotations. The construction is now called the Ṭūsī couple.',
      'The small circle has half the radius of the large one. Relative to the arm carrying it, the small circle turns twice as fast in the opposite direction. The vertical motions cancel exactly. The dial measures the turn of the arm.'
    ],
    refs:[
      ['Encyclopaedia Iranica · Al-Ṭūsī as an astronomer','https://www.iranicaonline.org/articles/tusi-nasir-al-din-mathematician-astronomer/'],
      ['University of Virginia · The Ṭūsī couple','https://galileoandeinstein.phys.virginia.edu/more_stuff/Applets/Tusi%20Couple/tusi_couple.html']
    ]
  },
  {
    key:'ibn',name:'Ibn al-Shāṭir',date:'14th century',title:'Two circles carry the Moon',
    options:['Lunar orbit','Epicycles'],speed:.85,span:59,start:5,
    lines:[
      'One small circle rides on a larger one and carries a third. Together they vary the Moon’s speed and distance from Earth.',
      'The two arms reinforce each other near quarter Moon. Near new and full Moon they point in opposite directions.'
    ],
    text:[
      'Ibn al-Shāṭir, a timekeeper in Damascus, modelled a variation in lunar motion called evection. The small circles are epicycles. The centre of the first follows the mean position of the Moon.',
      'For a large circle of radius 60, the small radii are 6 + 35⁄60 and 1 + 25⁄60. The second arm turns relative to the first at twice the rate at which the mean Moon gains on the mean Sun.',
      'This view follows the planar part of the model, using rates reported by Victor Roberts. It leaves out the tilt of the orbit and the turning of its line of nodes. The gold ray gives the mean direction of the Sun.'
    ],
    refs:[['Victor Roberts · The solar and lunar theory, 1957 (PDF)','https://www2.kenyon.edu/Depts/Math/Aydin/Teach/Fall21/128/PreCopernican.pdf#page=5']]
  },
  {
    key:'nilakantha',name:'Nīlakaṇṭha Somayājī',date:'Around 1500',title:'The planets and the mean Sun',
    ...planetary,options:['Through Mars','All planets','Mercury'],
    lines:[
      'Mercury, Venus and Mars follow the mean Sun, a point that circles Earth at a steady rate.',
      'All five planets follow the mean Sun around Earth. The Moon circles Earth directly.',
      'To find Mercury’s direction from the Sun, Nīlakaṇṭha applied a correction to Mercury’s own motion. The small circle shows its size.'
    ],
    text:[
      'Nīlakaṇṭha described this arrangement in his commentary on Āryabhaṭa. He linked the sizes of circles in the calculations to ratios of distances from the mean Sun.',
      'The planetary radii here use average ratios from the Tantrasaṅgraha. Taking the Earth–Sun distance as one, the radii for Mercury and Venus are 0.368 and 0.725. For the outer planets we take the reciprocals of 0.656, 0.194 and 0.106.',
      'The two system views show mean motions. The separate Mercury diagram shows the first correction to its longitude. The radius of the small circle is one sixth of the current distance from the mean Sun to the corrected point.',
      'The direction of the farthest point is illustrative. The diagrams omit orbital tilts and the subsequent conversion of Mercury’s corrected longitude to a direction as seen from Earth.'
    ],
    refs:[f]
  },
  {
    key:'copernicus',name:'Nicolaus Copernicus',date:'1543',title:'Earth among the planets',
    ...planetary,options:['Planets','Epicycle'],
    lines:[
      'Earth carries the Moon around the Sun. When Earth overtakes Mars, Mars appears to move backwards against the stars.',
      'Copernicus kept small epicycles. Here the planet turns on a circle one third the size of the offset between the two centres.'
    ],
    text:[
      'Book I of On the Revolutions gives a strikingly simple order. Here the periods follow that introductory chapter, including 80 days for Mercury and nine months for Venus. The spacing is schematic and the Moon uses a rounded modern period.',
      'The second view follows the construction in book V for a planet on a small circle. The centre of that circle moves uniformly around a point displaced from the centre of Earth’s orbit. Its radius is a third of the displacement.',
      'To make the effect visible the offset is set to 24% of the large radius. The example takes two years. It illustrates the rule independently of the tables for individual planets.'
    ],
    refs:[
      ['Copernicus · On the Revolutions, I.10 (PDF)',cop+'#page=31'],
      ['Copernicus · The small epicycle, book V (PDF)',cop+'#page=278']
    ]
  },
  {
    key:'tycho',name:'Tycho Brahe',date:'1588',title:'Earth stands still',
    ...planetary,options:['All planets','Through Mars'],
    lines:['The Sun carries all five planets around Earth. The circle of Mars cuts across the path of the Sun.'],
    text:[
      'Brahe kept Earth at rest and made it the centre of the paths of the Moon and Sun. Mercury, Venus, Mars, Jupiter and Saturn revolve around the moving Sun.',
      'The crossings in the diagram raised a problem for the idea that solid, transparent shells carried the planets. A crossing of two paths need not mean that two bodies meet.',
      'This view reconstructs the arrangement in Brahe’s diagram. The circles are spaced for clarity, with rounded modern periods, and omit daily rotation and corrections to planetary motion.'
    ],
    refs:[['Edward Worth Library · Brahe’s diagram of 1588','https://astronomy.edwardworthlibrary.ie/astronomy-and-astronomers/the-brahe-system/'],jpl]
  },
  {
    key:'kepler',name:'Kepler’s solids',date:'1596',title:'Five solids, six worlds',
    options:['All five solids',...solids],
    speed:10,span:360,start:22,angle:true,
    lines:['Kepler tried to explain the spacing of the six known planets. Between each pair of spheres he fitted one regular solid.',
      ...solids.map((s,i)=>'The '+s.toLowerCase()+' touches the sphere of '+shells[i]+' at its corners and the sphere of '+shells[i+1]+' at the centre of each face.')],
    text:[
      'In The Cosmographic Mystery, Kepler asked why there were six planets. Five convex regular solids exist, just enough to fill the gaps. The model starts with Saturn and works inwards to Mercury.',
      'Choose a solid to see its vertices touch one sphere and its faces touch the next. The rotation turns your view of the construction.',
      'This idealisation uses spheres of zero thickness. Kepler allowed thickness to account for changes in planetary distance. The solid orientations and the cutaway colours are illustrative. The resulting proportions do not match the measured orbits.'
    ],
    refs:[['University of Michigan · The polyhedral hypothesis','https://www.early-astronomy-um.org/western_polyhedral.php'],['University of Oxford · The Cosmographic Mystery, 1596','https://www.cabinet.ox.ac.uk/node/242']]
  },
  {
    key:'ellipse',name:'Kepler’s ellipse',date:'1609',title:'Equal areas in equal times',
    options:['Mars','Long ellipse'],speed:22,span:686.98,start:24,
    lines:[
      'The two shaded regions each take 60 days to sweep out. Mars travels farther in that time when it is closer to the Sun.',
      'An exaggerated ellipse makes the change in speed easier to see. Each shaded region still takes 60 days to sweep out.'
    ],
    text:[
      'After years of studying Brahe’s observations of Mars, Kepler published two laws in New Astronomy. A planet travels on an ellipse with the Sun at one focus. The line from Sun to planet sweeps out equal areas in equal times.',
      'The moving sector covers the last 60 days. The other lies half an orbital period earlier. The two dots on the long axis are the foci.',
      'This calculation illustrates the laws using a modern rounded period of 686.98 days and eccentricity of 0.0934. The exaggerated view changes eccentricity to 0.6 and keeps the same period.'
    ],
    refs:[['NASA · Kepler’s laws','https://science.nasa.gov/solar-system/orbits-and-keplers-laws/'],['NASA · Mars fact sheet','https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html']]
  }
]
