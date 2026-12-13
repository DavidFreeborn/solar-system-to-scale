#include <common>
#include <logdepthbuf_pars_vertex>
attribute float shadowing;
uniform float radius;
#ifdef ELEVATION
uniform sampler2D terrain;
uniform float displace;
#endif
varying vec3 n, p, eye, localDir;
varying vec2 coord;
varying float cavity;
void main(){
  // Work in body radii, even when the planet is kilometres from the tracked object.
  vec3 local=position;
  localDir=position;
  #ifdef ELEVATION
  if(displace>0.){
    // The blue channel stores elevation relative to the reference figure
    // at 128 m per count. Keep both poles welded around the meridian seam.
    vec2 grid=uv;
    if(abs(position.y)>.999999)grid.x=.5;
    local*=1.+(textureLod(terrain,grid,1.).b*255.-96.)*displace;
  }
  #endif
  p = mat3(modelMatrix) * local / radius;
  n = inverseTransformDirection(normalize(normalMatrix * normal), viewMatrix);
  eye = -(modelMatrix * vec4(local,1.)).xyz;
  coord = uv;
  cavity = shadowing;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(local,1.);
  #include <logdepthbuf_vertex>
}
