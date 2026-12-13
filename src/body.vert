#include <common>
#include <logdepthbuf_pars_vertex>
attribute float shadowing;
uniform float radius;
#ifdef RING
uniform vec3 light;
varying vec3 localLight;
#endif
#ifdef ELEVATION
uniform sampler2D terrain;
uniform float displace;
uniform vec3 axes;
uniform bool sphericalDatum;
#endif
varying vec3 n, p, eye, localDir;
varying vec2 coord;
varying float cavity;
void main(){
  // Work in body radii, even when the planet is kilometres from the tracked object.
  vec3 local=position;
  vec3 localNormal=normal;
  localDir=position;
  #ifdef RING
  // Ring meshes rotate with the body and have one common scale. Transform
  // the Sun direction back to the body's principal axes.
  localLight=normalize(light*mat3(modelMatrix));
  #endif
  #ifdef ELEVATION
  if(displace>0.){
    // The blue channel stores elevation relative to the reference figure
    // at 128 m per count. Keep both poles welded around the meridian seam.
    vec2 grid=uv;
    if(abs(position.y)>.999999)grid.x=.5;
    float height=(textureLod(terrain,grid,1.).b*255.-96.)*displace;
    // Latitude is planetocentric. Find the reference radius along the grid
    // ray and add the height, compensating for the mesh's later scaling.
    // Mercury's DEM already includes flattening relative to its datum sphere.
    float reference=sphericalDatum?1.:1./length(position/axes);
    local=position*(reference+height)/axes;
    localNormal=sphericalDatum?normal*axes:normal/axes;
  }
  #endif
  p = mat3(modelMatrix) * local / radius;
  n = inverseTransformDirection(normalize(normalMatrix * localNormal), viewMatrix);
  eye = -(modelMatrix * vec4(local,1.)).xyz;
  coord = uv;
  cavity = shadowing;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(local,1.);
  #include <logdepthbuf_vertex>
}
