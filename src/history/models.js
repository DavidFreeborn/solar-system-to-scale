import { antikytheraModel } from './antikythera.js'
import { order, solarOrder } from './systems.js'

const jpl=['JPL · Planetary periods','https://ssd.jpl.nasa.gov/planets/phys_par.html']
const distances=['JPL · Orbital elements','https://ssd.jpl.nasa.gov/planets/approx_pos.html']
const revised=['Ramasubramanian, Srinivas and Sriram · Nīlakaṇṭha’s revision (PDF)','https://iks.iitgn.ac.in/wp-content/uploads/2016/02/The-Traditional-Indian-Planetary-Model-and-its-Revision-by-Nilakantha-Somayaji-K-Ramasubramanian-MD-Srinivas-MS-Sriram-2011.pdf']
const cop='https://www.reed.edu/math/wieting/mathematics537/DeRevolutionibus.pdf'
const early='https://themcclungs.net/physics/curriculum/files/Astronomy/Commentariolus%20Text.pdf'
const comparison=['Nikfahm-Khubravan and Ragep · The Mercury models of Ibn al-Shāṭir and Copernicus','https://doi.org/10.1017/S0957423918000085']
const ancient=['C. M. Linton · The Ptolemaic universe, pp. 52–85 (PDF)','https://web.math.princeton.edu/~eprywes/F22FRS/Linton/From_Eudoxus_to_Einstein_A_History_of_Mathematical..._----_%283_The_Ptolemaic_universe%29.pdf#page=33']
const pair=['University of Virginia · The Ṭūsī couple','https://galileoandeinstein.phys.virginia.edu/more_stuff/Applets/Tusi%20Couple/tusi_couple.html']
const linton=['C. M. Linton · From Eudoxus to Einstein, chapters 4–5 (book details, PDF)','https://assets.cambridge.org/97805218/27508/frontmatter/9780521827508_frontmatter.pdf']
const basic={speed:8,span:1096,start:545}
const bodies=['Whole system',...order]
const planets=['Whole system','Orbit ratios',...solarOrder]
const scheme='The large circles use separate scales. Each smaller circle keeps its ratio to the large one that carries it. This layout can make circles from different constructions overlap.'
const wiki=slug=>'https://en.wikipedia.org/wiki/'+slug
const separate='Each body has its own distance scale. Globe sizes are illustrative.'
const spacing='Orbit spacing and globe sizes are illustrative.'
const proportions='Planetary distances share one scale. The Moon’s orbit and the globes are enlarged.'
const lunar='The first epicycle follows the mean Moon. The second increases the correction near the quarter phases.'
const diagrams=[
  {
    ...basic,key:'eudoxus',name:'Eudoxus of Cnidus',date:'4th century BC',centre:'Earth',wiki:wiki('Eudoxus_of_Cnidus'),
    options:['Whole system','Daily rotation',...order],speeds:{1:.035},start:42,
    scale:'Every sphere shares Earth’s centre. Sizes and spacing are illustrative.',
    lines:[
      'Earth stands still. Each planet traces a figure eight as its spheres carry it around the zodiac.',
      'The outer sphere makes one turn a day. Each inner sphere shares this motion.',
      'The Moon follows a tilted circle. The line where it crosses the zodiac turns slowly backwards.',
      'Mercury and Venus share the Sun’s yearly motion. Each has its own figure eight.',
      'The two innermost spheres turn at equal speeds in opposite directions. Their tilted axes produce the figure eight.',
      'A slight tilt lets the Sun stray above and below the zodiac, as some Greek astronomers believed it did.',
      'Mars reverses direction every 260 days. The real interval is about 780 days, three times as long.',
      'As Jupiter traces the figure eight, its slower drift round the zodiac sometimes reverses.',
      'Saturn takes thirty years to travel around the zodiac. Its two inner spheres turn in just over a year.'
    ],
    text:[
      'All the heavens turn around a stationary Earth. The traditional count gives 27 spheres. One carries the stars, three each carry the Sun and Moon, and four carry each of the five planets.',
      'The first sphere of each set turns daily with the stars. The second carries a planet east through the zodiac. The last two turn oppositely about tilted axes. Together they trace a figure eight called a hippopede. Each figure eight moves with the second sphere.',
      'The whole system follows the stars. Daily rotation shows the common westward turn against a fixed Earth. The grid marks the sphere of the stars.',
      'Eudoxus’s account is lost. This follows one interpretation of the later testimony in Simplicius. The periods are rounded. The tilts of the paired spheres are Dreyer’s trial values. The Sun’s tilt and slow drift are particularly uncertain.'
    ],
    refs:[['Alan Bowen · Simplicius on Eudoxus, translation and commentary (PDF)','https://www.sciamvs.org/files/SCIAMVS_09_025-131_Bowen.pdf#page=34'],
      ['J. L. E. Dreyer · The homocentric spheres (PDF)','https://www.mathship.com/900/Astronomy/Dreyer-AHistoryOfAstronomyFromThalesToKepler1953.pdf#page=111'],
      ['Henry Mendell · Reconstructions of the spheres','https://web.calstatela.edu/faculty/hmendel/Ancient%20Mathematics/Eudoxus/Astronomy/EudoxusHomocentricSpheres.htm']]
  },
  {...antikytheraModel,centre:'Earth',scale:'The dials show directions. Their radii do not represent distances.',wiki:wiki('Antikythera_mechanism')},
  {
    ...basic,key:'ptolemy',name:'Ptolemy',date:'2nd century',centre:'Earth',wiki:wiki('Ptolemy'),options:[...bodies,'Planetary shells','Inner shells'],start:545,
    scale:separate,scales:{8:'Shell boundaries share one scale. Markers sit at the outer edges.',9:'Inner shell boundaries share one scale. Markers sit at the outer edges.'},
    lines:[
      'Earth stands still. Each of the five planets rides an epicycle, a circle whose centre travels on a larger circle.',
      'The centre of the Moon’s large circle turns around Earth. The epicycle changes direction as the Moon gains on the Sun.',
      'Mercury’s large circle has a moving centre. A smaller circle carries its centre backwards once a year.',
      'The centre of Venus’s epicycle keeps pace with the Sun’s average motion, so Venus stays near the Sun in our sky.',
      'Earth lies slightly off centre in the Sun’s circle. This makes the Sun appear to change speed along the zodiac.',
      'When Mars passes near Earth, its motion on the small circle briefly reverses its direction across the sky.',
      'Seen from the equant, the centre of Jupiter’s epicycle turns at a steady rate.',
      'Saturn’s epicycle is the smallest relative to its main circle. Its yearly loops come from that small circle.',
      'Ptolemy stacked the shells around Earth. Saturn’s outer edge lies 19,865 Earth radii away.',
      'The shell of Mercury meets those of the Moon and Venus. Ptolemy’s figures leave a gap between Venus and the Sun.'
    ],
    text:[
      'An epicycle is a circle whose centre moves on a larger circle, the deferent. For each of the five planets, the centre of the epicycle turns at a steady rate when seen from a point called the equant. The radii, offsets and directions of greatest distance follow the Almagest.',
      'Ptolemy used the Sun’s average motion to set the pace of the epicycle centres of Mercury and Venus. For Mars, Jupiter and Saturn, it sets the pace of the final arm. The Sun itself moves on an off-centre circle.',
      'A rotating crank moves the centre of Mercury’s deferent. The Moon’s deferent also has a moving centre. The point opposite that centre across Earth determines the direction from which to measure the Moon’s turn on its epicycle.',
      'That gives six body-carrying epicycles in the longitude models, one each for the five planets and the Moon. The circles moving the centres of Mercury’s and the Moon’s deferents have a different job.',
      'The angular rates come from the Almagest. The planetary views add a trail. The drawing leaves out latitude, daily rotation and the tables for particular dates.',
      scheme,
      'Planetary shells uses a different work, the Planetary Hypotheses. The rings show near and far limits in Earth radii. Each marker uses its direction from the Almagest and sits on the outer boundary. Its distance shows the outer limit. The actual distance would vary.'
    ],
    refs:[ancient,['Jones and Duke · Planetary mean motions (PDF)','https://www.sc.fsu.edu/~dduke/plan_mean_motions.pdf'],['University of Michigan · Ptolemy’s model','https://www.early-astronomy-um.org/ancient_almagest1.php'],['Alexander Jones · Planetary parameters, table 2 (PDF)','https://archive.nyu.edu/bitstream/2451/61289/2/10.%20Jones.pdf#page=18'],['Dennis Duke · Mars in the Almagest (PDF)','https://people.sc.fsu.edu/~dduke/outer3.pdf#page=8'],jpl]
  },
  {
    ...basic,key:'capella',name:'Martianus Capella',date:'5th century',centre:'Earth',scale:spacing,wiki:wiki('Martianus_Capella'),options:bodies,
    lines:[
      'Mercury and Venus orbit the Sun. The Sun, Moon and outer planets orbit Earth.',
      'The Moon circles Earth each month. The Sun circles Earth each year.',
      'Mercury’s small circle travels with the Sun as the Sun goes round Earth.',
      'Venus orbits the moving Sun. The gold path shows the Sun’s annual journey round Earth.',
      'The Sun orbits Earth, carrying Mercury and Venus with it.',
      'Mars circles Earth on a larger orbit than the Sun.',
      'Jupiter takes nearly twelve years to circle Earth. The Sun completes a circuit every year.',
      'Saturn takes the longest route round Earth. One circuit takes almost thirty years.'
    ],
    text:[
      'In book VIII of The Marriage of Philology and Mercury, Capella places the centres of the paths of Venus and Mercury at the Sun. This drawing shows the two solar circles nested inside each other.',
      'The text gives an arrangement of bodies. The spacing of the circles is illustrative and the animation uses rounded modern periods. Daily rotation is omitted.'
    ],
    refs:[['Martianus Capella · Book VIII, §857','https://lacabalesta.it/biblioteca/MarzianoCapella/Eng/MC_Eng_08_Astronomy.html'],jpl]
  },
  {
    ...basic,key:'ibn',name:'Ibn al-Shāṭir',date:'14th century',centre:'Earth',wiki:wiki('Ibn_al-Shatir'),options:[...bodies,'Ṭūsī couple'],
    flatModes:[8],speeds:{8:9},scale:separate,scales:{8:'The small circle has half the diameter of the large one.'},
    lines:[
      'The mean Sun is an imaginary point that circles Earth at a steady rate. It carries the first of two epicycles that locate the true Sun.',
      'The angle between the mean Sun and the Moon’s main arm sets the turn of the second lunar epicycle.',
      'The mean Sun sets the pace of Mercury’s main circle. Two rolling circles move the planet along its final arm.',
      'The mean Sun sets the pace of Venus’s main circle. Two small epicycles carry the centre of the large one.',
      'The mean Sun marks where the first epicycle begins. The second carries the true Sun, which appears to speed up and slow down.',
      'Two small epicycles carry a larger one. Its arm turns with the mean Sun and makes Mars loop back in the sky.',
      'The final arm points in the direction of the mean Sun. Its steady yearly turn makes Jupiter appear to reverse course.',
      'Saturn rides the third epicycle. Its arm turns with the mean Sun, so Saturn makes a loop roughly once a year.',
      'Two equal arms vary the length of Mercury’s epicycle radius. As they turn in opposite directions, the endpoint moves along a straight line.'
    ],
    text:[
      'Ibn al-Shāṭir, a timekeeper in Damascus, explained changes in apparent speed by combining steady rotations. An epicycle is a circle whose centre travels around another circle. Here the Sun and Moon each need two, and each of the five planets needs three.',
      'The mean Sun is an imaginary point that circles Earth evenly once a year. It gives the position of the first solar epicycle’s centre. The two epicycles carry the true Sun ahead of this point or behind it. The same steady yearly motion governs one arm of each planetary model.',
      'The Moon’s two small radii are 6 + 35⁄60 and 1 + 25⁄60 when the main radius is 60. The first two epicycles of each outer planet have radii in the ratio three to one. Venus has its own pair. Mercury adds two opposite rotations to change the length of its final arm.',
      'An epicycle can carry the centre of the next one. Al-Ṭūsī had already used extra epicycles to replace the equant in the 13th century. The Ṭūsī couple shows how a point can move along a straight line through two rotations.',
      'The Sun and Moon use the rates given by Roberts. The planetary rates and directions of apogee follow Penchèvre’s edition of Ibn al-Shāṭir. Each apogee, the direction of greatest distance, advances one degree in 60 years. The starting positions are illustrative. The drawing omits latitude.',
      scheme
    ],
    refs:[['Erwan Penchèvre · Ibn al-Shāṭir’s planetary models, pp. 455, 474–476 and 482–484 (PDF)','https://www.penchevre.fr/ibnalshatir.pdf#page=456'],pair,['Owen Gingerich · Islamic astronomy','https://faculty.kfupm.edu.sa/phys/alshukri/PHYS215/Islamic_astronomy.htm'],['Kennedy and Roberts · The planetary theory of Ibn al-Shāṭir','https://doi.org/10.1086/348774'],comparison,['Victor Roberts · Solar and lunar theory (PDF)','https://www2.kenyon.edu/Depts/Math/Aydin/Teach/Fall21/128/PreCopernican.pdf#page=5'],linton]
  },
  {
    ...basic,key:'nilakantha',name:'Nīlakaṇṭha Somayājī',date:'Around 1500',centre:'Earth',scale:spacing,scales:{1:proportions,9:'The five rings show steps in the calculation. Blue marks the mean Sun’s direction.'},wiki:wiki('Nilakantha_Somayaji'),options:['Whole system','Orbit ratios',...order,'Mars in four steps'],
    lines:[
      'The five planetary circles need a centre that moves steadily around Earth. The mean Sun is that imaginary point. The true Sun varies in speed.',
      'The mean Sun marks the moving centre of all five planetary circles. Its annual motion carries them round Earth.',
      'The Moon circles Earth directly. The mean Sun carries the five planetary circles round Earth once a year.',
      'The mean Sun carries Mercury’s circle round Earth. The small epicycle corrects Mercury’s position on that circle.',
      'Venus circles the mean Sun, which moves steadily round Earth. The line from Earth to Venus gives its direction in the sky.',
      'The mean Sun gives a steady reference for measuring changes in the true Sun’s position. The short arm shows the correction.',
      'The mean Sun carries Mars’s circle around Earth. The line from Earth to Mars gives its direction in the sky.',
      'The mean Sun marks the moving centre of Jupiter’s circle. The small epicycle changes radius as Jupiter moves.',
      'The mean Sun carries Saturn’s circle around Earth. Its centre moves steadily even as the true Sun changes speed.',
      'The direction of the mean Sun enters the second and fourth corrections. Read outwards to find the final direction of Mars.'
    ],
    text:[
      'Earth is fixed. The mean Sun is an imaginary point that travels at a steady rate round Earth once a year. The blue diamond marks this point. It serves as the moving centre for the five planetary circles. The Moon circles Earth directly.',
      'The true Sun is where the model places the visible Sun. The small circle on the dashed blue path gives the correction to the Sun’s position. Its radius varies, and the arm always points in the same direction. The true Sun follows the gold path. The inset magnifies the gap.',
      'This drawing follows Ramasubramanian, Srinivas and Sriram’s reading of Nīlakaṇṭha’s commentary on Āryabhaṭa. His Tantrasaṅgraha gives the rates and corrections.',
      'The small circle on each planet’s path gives the first correction, called manda. The line from Earth to the corrected planet gives the second change in direction, called śīghra. The second step uses the changing distance from the mean Sun.',
      'The whole system shows the two-step geometry. The separate Mars diagram shows the four-step method in the text for the three outer planets. The first view compresses distances. Orbit ratios restores the planetary distance scale. We omit latitude.'
    ],refs:[['Ramasubramanian and Sriram · Tantrasaṅgraha, §§2.26–28 (PDF)','https://www.ms.uky.edu/~sohum/ma330/files/chennai_talks/Tantrasangraha%20%20-%20Ramasubramanian_Sriram%20%282011%29.pdf#page=167'],revised]
  },
  {
    ...basic,key:'commentariolus',name:'Copernicus’s first model',date:'By 1514',centre:'Sun',scale:spacing,scales:{1:proportions},wiki:wiki('Commentariolus'),options:planets,start:629,
    lines:[
      'The five planets and the Moon each have two epicycles. The first carries the centre of the second, which carries the body.',
      'Earth’s circle and the five planetary circles share a centre a little way from the Sun. Each planet keeps its two epicycles.',
      'Two rolling circles move the first epicycle closer to the Sun and farther away. The second epicycle carries Mercury.',
      'Venus’s first epicycle carries a smaller one. Its arm turns twice each Earth year.',
      'Earth travels on a single circle. The distance from its centre to the Sun is one twenty-fifth of its radius.',
      lunar,
      'The first arm stays parallel to a fixed direction among the stars. The second turns twice during each circuit of Mars.',
      'The first arm is three times as long as the second. Their combined motion changes Jupiter’s speed across the sky.',
      'The second epicycle turns twice per circuit of Saturn. Earth’s own motion makes Saturn sometimes appear to go backwards.'
    ],
    text:[
      'Copernicus circulated an early account of his system, now called the Commentariolus, by about 1514. Earth travels round the Sun and carries the Moon with it. A planet can seem to reverse course because we observe it from a moving Earth.',
      'An epicycle is a circle whose centre travels on another circle. Each of the five planets and the Moon has two nested epicycles. Together they account for changes in speed and distance. Mercury has an additional pair of rolling circles that slide the centre of its first epicycle back and forth.',
      'Watch the first epicycle of Mars. Its arm always points the same way because it turns backwards as fast as its centre goes forwards. The second arm turns twice during each circuit of the large circle.',
      'Copernicus counted 34 circles in all. That figure includes Earth’s rotation and motions that tilt the orbits. This diagram shows the complete chains for longitude, the direction measured along the zodiac. It omits the tilts and the turning of Earth’s axis.',
      'The radii follow Edward Rosen’s translation. For Mars we use its stated 29 months, considerably longer than the measured period. The Moon’s periods and the directions of the orbital axes are approximate. The starting positions are illustrative.',
      'In On the Revolutions, published in 1543, Copernicus revised this construction. Compare Venus here with the moving centre in his later model.'
    ],refs:[['Copernicus · Commentariolus, translated by Edward Rosen (PDF)',early],['Stanford Encyclopedia of Philosophy · Nicolaus Copernicus','https://plato.stanford.edu/entries/copernicus/'],comparison,jpl]
  },
  {
    ...basic,key:'copernicus',name:'Nicolaus Copernicus',date:'1543',centre:'Sun',scale:spacing,scales:{1:proportions},wiki:wiki('Nicolaus_Copernicus'),options:planets,start:629,
    lines:[
      'Earth and the Moon each have two epicycles. Mars, Jupiter and Saturn each have one. Mercury slides across a small circle.',
      'The planetary circles now show the relative orbital sizes in Copernicus’s model. The Moon’s circle is enlarged.',
      'Two opposite turns slide Mercury across the diameter of its epicyclet. The centre of its large circle also moves.',
      'Copernicus replaced Venus’s two earlier epicycles with a moving centre. It circles twice in each Earth year.',
      'Two epicycles locate Earth. Copernicus showed that shifting the centre of the annual circle gives exactly the same position.',
      lunar,
      'As Earth overtakes Mars, the line of sight briefly turns backwards. A small epicycle also changes the motion of Mars.',
      'Jupiter’s small epicycle has a radius one third the distance between the centres of Jupiter’s and Earth’s large circles.',
      'Saturn’s small epicycle turns twice for each trip round the large circle.'
    ],
    text:[
      'Copernicus kept epicycles, small circles whose centres travel on larger circles. Earth’s motion explains why the outer planets appear to reverse course. Each still rides a small epicycle that varies its speed.',
      'In book III of On the Revolutions, Copernicus gives equivalent ways to locate Earth. Here the annual circle carries two nested epicycles. Their centres travel round the Sun in a year, but their arms change direction over thousands of years. Adding the same two offsets at the centre gives exactly the same position. The Moon has its own pair of epicycles around Earth.',
      'Mercury and Venus each travel on a circle whose centre turns twice a year. The two epicycles that Venus had in the earlier Commentariolus have gone. Mercury also slides along the diameter of a small circle, called an epicyclet. Two opposite turns produce that motion.',
      'This reconstruction shows the longitude constructions of books III to V, including the version of Mercury in chapter 25. Longitude measures direction along the zodiac. The lunar periods are rounded. Orbit ratios restores relative planetary distances. The diagram omits latitude, the full tables of slow changes and alternative constructions that serve the same purpose.'
    ],refs:[['On the Revolutions, book III (PDF)',cop+'#page=190'],['On the Revolutions, book V (PDF)',cop+'#page=278'],['Venus and Mercury, book V, chapters 22–31 (PDF)',cop+'#page=313'],['Aarhus University · Planetary models, tables 5.15–19 (PDF)','https://css.au.dk/fileadmin/CentreScienceStudies/2012_material/hosta002.pdf#page=76'],linton,comparison,['André Goddu · Relative orbital sizes (PDF)','https://bazhum.muzhp.pl/media/texts/organon/2006-tom-35/organon-r2006-t35-s43-57.pdf#page=7']]
  },
  {
    ...basic,key:'tycho',name:'Tycho Brahe',date:'1588',centre:'Earth',scale:spacing,scales:{1:proportions},wiki:wiki('Tycho_Brahe'),options:['Whole system','Orbit ratios',...order],
    lines:['The Sun carries five planets around a stationary Earth. The diamonds mark where the paths of Mars and the Sun cross.','The planetary radii now use modern distance ratios. Earth stays at the centre.',
      'The Moon circles Earth once a month. The Sun takes a year to make the same journey.',
      'Mercury orbits the Sun once in about 88 days. Its distance from the Sun stays constant in this diagram.',
      'Venus travels around the moving Sun in about 225 days.',
      'The Sun’s circle around Earth crosses Mars’s circle around the Sun at the two diamonds.',
      'Mars circles the Sun. Its path cuts the Sun’s circle around Earth at the two diamonds.',
      'Jupiter follows the Sun around Earth while taking nearly twelve years to circle the Sun.',
      'Saturn travels around the moving Sun in just under thirty years.'],
    text:[
      'Brahe made Earth the centre of the paths of the Moon and Sun. Mercury, Venus, Mars, Jupiter and Saturn revolve around the moving Sun. The crossing paths posed a problem for theories that put the planets on solid shells. A crossing need not mean a collision. The bodies reach the same place at different times.',
      'The drawing follows Brahe’s 1588 diagram. It gives the arrangement of the orbits and uses modern rounded periods. The second view uses modern orbital distances. Both views omit daily rotation and separate calculations of planetary inequalities.'
    ],refs:[['Edward Worth Library · Brahe’s diagram of 1588','https://astronomy.edwardworthlibrary.ie/astronomy-and-astronomers/the-brahe-system/'],jpl,distances]
  },
  {
    key:'kepler',name:'Kepler’s Platonic solids',date:'1596',centre:'Sun',scale:'The spheres follow the solids’ proportions. The globes mark each sphere.',wiki:wiki('Mysterium_Cosmographicum'),options:['All five solids'],
    speed:10,span:360,start:22,angle:true,
    lines:['Kepler fitted the five Platonic solids between six planetary spheres to explain the spacing of the planets.'],
    text:[
      'A Platonic solid is a convex shape whose faces are identical regular polygons. The same number of faces meet at every corner. Exactly five shapes meet these conditions.',
      'In The Cosmographic Mystery, Johannes Kepler asked why there were six planets. The five gaps between their spheres gave him a place for each solid.',
      'Starting at Saturn and moving inwards, Kepler placed the cube, tetrahedron, dodecahedron, icosahedron and octahedron. The corners of each solid touch the larger sphere. Its faces touch the smaller one.',
      'This idealisation uses spheres of zero thickness. Kepler allowed thickness to account for changes in planetary distance. The planet markers identify the spheres. The animation rotates the entire construction.',
      'The solids describe spacing, so they need no epicycles. The resulting proportions do not match the measured orbits.'
    ],refs:[['University of Michigan · The polyhedral hypothesis','https://www.early-astronomy-um.org/western_polyhedral.php'],['University of Oxford · The Cosmographic Mystery, 1596','https://www.cabinet.ox.ac.uk/node/242']]
  },
  {
    ...basic,key:'ellipse',name:'Kepler’s elliptical orbits',date:'1609',centre:'Sun',wiki:wiki('Astronomia_nova'),scale:spacing,scales:{1:proportions},options:planets,start:24,
    lines:['The Sun lies at one focus of each ellipse. Planets move faster when they are nearer the Sun.',
      'The six ellipses use modern distance ratios and eccentricities. The Sun lies at a focus of every orbit.'],
    text:[
      'In New Astronomy, Kepler described elliptical orbits and the law of equal areas after studying Brahe’s observations of Mars.',
      'Show arcs compares equal intervals half an orbit apart in time. A shorter arc farther from the Sun can sweep out the same area as a longer arc near the Sun. The sectors cover 60 days for Mars and one tenth of an orbit for the other planets.',
      'The diagrams apply the laws to rounded modern elements of the six planets known at the time. They show a common plane, a circular lunar orbit and illustrative starting phases.'
    ],refs:[['NASA · Kepler’s laws','https://science.nasa.gov/solar-system/orbits-and-keplers-laws/'],distances,jpl]
  }
]
const systems={
  eudoxus:'Geocentric',antikythera:'Geocentric dial',ptolemy:'Geocentric',
  capella:'Partly geo-heliocentric',ibn:'Geocentric',nilakantha:'Geo-heliocentric',
  commentariolus:'Heliocentric',copernicus:'Heliocentric',tycho:'Geo-heliocentric',
  kepler:'Heliocentric',ellipse:'Heliocentric'
}
export const models=diagrams.map(m=>({
  ...m,title:m.name,classification:systems[m.key],
  cycles:['ptolemy','ibn','nilakantha','commentariolus','copernicus'].includes(m.key)
}))
