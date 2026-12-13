#include <common>
#include <logdepthbuf_pars_vertex>
attribute float shadowing;
uniform float radius;
varying vec3 n, p, eye;
varying vec2 coord;
varying float cavity;
void main(){
  // Work in body radii, even when the planet is kilometres from the tracked object.
  p = mat3(modelMatrix) * position / radius;
  n = inverseTransformDirection(normalize(normalMatrix * normal), viewMatrix);
  eye = -(modelMatrix * vec4(position,1.)).xyz;
  coord = uv;
  cavity = shadowing;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  #include <logdepthbuf_vertex>
}
