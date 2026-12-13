#include <common>
#include <logdepthbuf_pars_fragment>
varying vec3 p, eye;
uniform vec3 pole, light, axes, tint;
uniform float fill, opacity, solarRadius;
uniform bool ringed;
uniform sampler2D rings;
RING_PROFILE
void main(){
  #include <logdepthbuf_fragment>
  vec4 a=ringed?saturnRing(length(p)*58232.):vec4(tint,opacity);
  if(a.a<.001)discard;
  // Distance to the light ray after scaling the polar axis to a unit sphere.
  vec3 q=p/axes.x+pole*dot(p,pole)*(1./axes.y-1./axes.x);
  vec3 ray=normalize(light/axes.x+pole*dot(light,pole)*(1./axes.y-1./axes.x));
  float t=max(0.,-dot(q,ray));
  float soft=max(.00015,t*solarRadius);
  float visible=smoothstep(1.-soft,1.+soft,length(q+t*ray));
  float inc=dot(light,pole);
  float elev=dot(normalize(eye),pole);
  float lit=inc*elev>0.?1.:.18+.57*(1.-a.a);
  float power=(.43+.62*sqrt(abs(inc)))*lit*visible;
  float density=ringed?1.-pow(1.-a.a,1./max(.16,abs(elev))):a.a;
  gl_FragColor=vec4(a.rgb*(.004+power+fill*.22),density);
  #include <colorspace_fragment>
}
