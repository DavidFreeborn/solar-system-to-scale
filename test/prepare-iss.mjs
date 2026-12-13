// Optional asset build. See CRAFT.md for the input and licence.
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import sharp from 'sharp'

const input = await readFile(process.argv[2] || new URL('../../work/craft-ISS-D.glb', import.meta.url))
const sha256 = createHash('sha256').update(input).digest('hex')
if (sha256 !== '57cecfaf332efb2127d07796c4b65ca570d95a11516c8e046feb5a12efee491d') {
  throw new Error('Expected the NASA International Space Station (D) IGOAL GLB')
}
const jsonEnd = 20 + input.readUInt32LE(12)
const source = JSON.parse(input.toString('utf8', 20, jsonEnd))
const model = {
  ...source,
  asset: { version: '2.0', generator: 'prepare-iss.mjs', copyright: 'Adapted from NASA IGOAL' },
  accessors: [], bufferViews: [], textures: [], images: [], meshes: [], materials: [],
  extensionsRequired: ['KHR_draco_mesh_compression', 'EXT_texture_webp']
}
const data = []
let cursor = 0
const bytesAt = index => {
  const view = source.bufferViews[index]
  const start = jsonEnd + 8 + (view.byteOffset ?? 0)
  return input.subarray(start, start + view.byteLength)
}
function save(bytes) {
  const index = model.bufferViews.push({ buffer: 0, byteOffset: cursor, byteLength: bytes.length }) - 1
  const pad = (4 - bytes.length % 4) % 4
  data.push(bytes, Buffer.alloc(pad))
  cursor += bytes.length + pad
  return index
}

// Keep the full spatial hierarchy. Omit fine hardware from the downloadable
// mesh. Preserve NASA's encoded Draco buffers and area coverage of the arrays.
const materialIndices = new Map()
const accessor = index => model.accessors.push(source.accessors[index]) - 1
for (const node of model.nodes) {
  if (node.mesh === undefined) continue
  if (/Details|GITAI_Final|Payload_STP_H7/.test(node.name)) {
    delete node.mesh
    continue
  }
  const mesh = source.meshes[node.mesh]
  node.mesh = model.meshes.push(mesh) - 1
  for (const primitive of mesh.primitives) {
    primitive.indices = accessor(primitive.indices)
    for (const key of Object.keys(primitive.attributes)) primitive.attributes[key] = accessor(primitive.attributes[key])
    const draco = primitive.extensions.KHR_draco_mesh_compression
    draco.bufferView = save(bytesAt(draco.bufferView))
    if (!materialIndices.has(primitive.material)) {
      const material = source.materials[primitive.material]
      materialIndices.set(primitive.material, model.materials.push(material) - 1)
    }
    primitive.material = materialIndices.get(primitive.material)
  }
}

const imageIndices = new Map()
for (const material of model.materials) {
  delete material.normalTexture
  delete material.occlusionTexture
  const pbr = material.pbrMetallicRoughness
  delete pbr.metallicRoughnessTexture
  pbr.metallicFactor = 0.08
  pbr.roughnessFactor = 0.63
  if (material.alphaMode === 'BLEND') material.alphaMode = 'MASK'
  if (!pbr.baseColorTexture) continue
  const sourceImage = source.textures[pbr.baseColorTexture.index].source
  if (!imageIndices.has(sourceImage)) {
    const image = source.images[sourceImage]
    const limit = /Truss|IROSA/i.test(material.name) ? 1536 : 512
    const texture = await sharp(bytesAt(image.bufferView))
      .resize(limit, limit, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 88 }).toBuffer()
    const index = model.images.push({ name: image.name, mimeType: 'image/webp', bufferView: save(texture) }) - 1
    const ref = { sampler: 0, extensions: { EXT_texture_webp: { source: index } } }
    imageIndices.set(sourceImage, model.textures.push(ref) - 1)
  }
  pbr.baseColorTexture.index = imageIndices.get(sourceImage)
}

model.buffers = [{ byteLength: cursor }]
const json = Buffer.from(JSON.stringify(model))
const padding = Buffer.alloc((4 - json.length % 4) % 4, 32)
const size = json.length + padding.length
const words = (...values) => {
  const out = Buffer.alloc(values.length * 4)
  values.forEach((n, i) => out.writeUInt32LE(n, i * 4))
  return out
}
const header = words(0x46546c67, 2, 28 + size + cursor, size, 0x4e4f534a)
const output = Buffer.concat([header, json, padding, words(cursor, 0x004e4942), ...data])
await writeFile(new URL('../assets/craft/iss.glb', import.meta.url), output)
console.log(model.meshes.length, 'meshes,', output.length, 'bytes')
