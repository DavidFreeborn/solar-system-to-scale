// Offline repeat of the validation in PLANETS.md. Supply the folder containing
// the independently downloaded tables and the close-approach files.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { strict as assert } from 'node:assert'
import { planetPosition, dynamicalDays } from '../planets.js'
import { trajectories } from './small.js'

function errors(id, stem, stride = 1) {
  const source = readFileSync(join(process.argv[2], stem+'.txt'), 'utf8')
  const lines = source.split('$$SOE')[1].split('$$EOE')[0].trim().split('\n')
  const norms = []
  for (let i = stride-1; i < lines.length; i += stride) {
    const [jd,,x,y,z] = lines[i].split(',').map(Number)
    let utc = jd
    for (let k = 0; k < 2; ++k) utc += jd-2451545 - dynamicalDays(utc)
    const p = planetPosition(id, utc)
    norms.push(Math.hypot(p[0]-x,p[1]-y,p[2]-z))
  }
  return norms
}

function report(name, residuals) {
  residuals.sort((a,b) => a-b)
  console.log(name, {
    samples:residuals.length,
    medianKm:residuals[Math.floor(residuals.length/2)],
    maxKm:residuals.at(-1)
  })
  assert.ok(residuals.at(-1)<.8)
}

const grid = [], encounters = []
for (const [id,row] of Object.entries(trajectories)) {
  const regular = errors(id,id+'-verify')
  report(id, regular)
  grid.push(...regular)
  for (const fine of Object.values(row[5])) {
    encounters.push(...errors(id,id+'-'+(fine[4]+2451545),2))
  }
}
assert.equal(grid.length,17775)
assert.equal(encounters.length,8704)
report('Independent grid',grid)
report('Withheld encounter positions',encounters)
