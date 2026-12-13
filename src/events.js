import {flightRows} from './flights.js'
// Times are starting viewpoints in UTC, including approaches before closest passage.
export const events=[
  ['Eclipses',[
    ['relativity','The eclipse that tested relativity','1919-05-29T13:08','earth'],
    ['cornwall','Total solar eclipse','1999-08-11T11:03','earth'],
    ['usa','Total solar eclipse','2017-08-21T18:26','earth'],
    ['longMoon','Total lunar eclipse','2018-07-27T20:22','moon'],
    ['solarEclipse','Total solar eclipse','2024-04-08T18:17','earth'],
    ['lunarEclipse','Total lunar eclipse','2025-03-14T06:58','moon'],
    ['spain','Total solar eclipse','2026-08-12T18:31','earth']
  ]],
  ['Transits and alignments',[
    ['venus04','Transit of Venus','2004-06-08T08:20','sun','earth',.82,600],
    ['venus12','Transit of Venus','2012-06-06T01:29','sun','earth',.82,600],
    ['mercury16','Transit of Mercury','2016-05-09T14:57','sun','earth',.78,600],
    ['mercury19','Transit of Mercury','2019-11-11T15:20','sun','earth',.72,600],
    ['conjunction','Conjunction of Jupiter and Saturn','2020-12-21T18:20','jupiter','earth',.31,3600]
  ]],
  ['Space missions',flightRows],
  ['Spacecraft encounters',[
    ['pioneer','Pioneer 10 at Jupiter','1973-12-03T22:30','jupiter','pioneer10',45,600],
    ['saturn79','Pioneer 11 at Saturn','1979-09-01T14:00','saturn','pioneer11',85,60],
    ['io79','Voyager 1 at Jupiter','1979-03-05T11:00','jupiter','voyager1',40,600],
    ['uranus86','Voyager 2 at Uranus','1986-01-24T17:25','uranus','voyager2',41,60],
    ['neptune89','Voyager 2 at Neptune','1989-08-25T02:00','neptune','voyager2',36,60],
    ['gaspra91','Galileo at Gaspra','1991-10-29T22:36','gaspra','galileo',1,10],
    ['ida93','Galileo at Ida','1993-08-28T16:52','ida','galileo',2.8,10],
    ['cassini04','Cassini at Saturn','2004-07-01T00:35','saturn','cassini',85,60],
    ['lutetia10','Rosetta at Lutetia','2010-07-10T15:43','lutetia','rosetta',4,10],
    ['vesta11','Dawn at Vesta','2011-07-17T12:00','vesta','dawn',3,600],
    ['pluto15','New Horizons at Pluto','2015-07-14T11:32','pluto','horizons',12,10],
    ['charon15','New Horizons at Charon','2015-07-14T12:03','charon','horizons',3,10],
    ['juno16','Juno at Jupiter','2016-07-05T01:00','jupiter','juno',52,60],
    ['parker24','Parker Solar Probe at perihelion','2024-12-24T11:53','sun','parker',17,600]
  ]],
  ['Comets',[
    ['halley10','Return of Halley’s comet','1910-04-20T12:00','halley-orbit',null,null,864000],
    ['halley86','Return of Halley’s comet','1986-02-09T11:00','halley-orbit',null,null,864000],
    ['halley61','Return of Halley’s comet','2061-07-28T12:00','halley-orbit',null,null,864000]
  ]]
]
export const moments=events.flatMap(([,rows])=>rows)
