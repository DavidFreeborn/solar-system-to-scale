#include <common>
#include <logdepthbuf_pars_fragment>
varying vec3 n, p, eye;
varying vec2 coord;
varying float cavity;
uniform bool natural, neptune, pluto;
uniform float relief;
uniform sampler2D terrain, surface, clouds, cities, rings;
uniform vec3 light, pole, axes, tint, air;
uniform vec4 occluder[6];
uniform int count;
uniform float solarRadius, sunDistance, exposure, airDensity, fill;
uniform bool mapped, earth, lunar, partialMap, titan, solar, ringed, rocky;

float segment(float a,float x){
  return a*a*acos(clamp(x/a,-1.,1.))-x*sqrt(max(0.,a*a-x*x));
}
float eclipse(vec3 ray, vec4 occ){
  vec3 v=occ.xyz-p;
  float along=dot(v,ray);
  if(along<=0.)return 0.;
  // atan2 of transverse and axial distances preserves narrow penumbras at small angles.
  float d=atan(length(v-along*ray),along)/solarRadius;
  float r=asin(min(1.,occ.w/length(v)))/solarRadius;
  if(d>=r+1.)return 0.;
  if(d<=abs(r-1.))return min(1.,r*r);
  float x=((d-r)*(d+r)+1.)/(2.*d);
  float y=sqrt(max(0.,1.-x*x));
  // For a large foreground planet the segment is the tiny difference of
  // two large terms. Expand in half-chord/radius to keep float precision.
  float cap=r>8.?y*y*y/r*(.66666667+.2*y*y/(r*r)):segment(r,d-x);
  return clamp((segment(1.,x)+cap)/PI,0.,1.);
}
float transmission(vec3 ray){
  float vis=1.;
  for(int i=0;i<6;i++){
    if(i>=count)break;
    vis*=1.-eclipse(ray,occluder[i]);
  }
  return vis;
}
float saturnU(float r) {
  // Piecewise registration of the C, B, Cassini and A boundaries in the strip.
  if(r<91975.)return mix(.054,.317,(r-74658.)/(91975.-74658.));
  if(r<117500.)return mix(.317,.673,(r-91975.)/(117500.-91975.));
  if(r<122050.)return mix(.673,.725,(r-117500.)/4550.);
  return mix(.725,.943,(r-122050.)/14720.);
}
vec4 saturnRing(float r){
  if(r<74658.||r>136770.||abs(r-133590.)<162.||abs(r-136505.)<21.)return vec4(0.);
  return texture2D(rings,vec2(saturnU(r),.5));
}
float hash(vec3 q) {
  q=fract(q*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float dust(vec3 q) {
  vec3 i=floor(q), f=fract(q);
  f=f*f*(3.-2.*f);
  vec3 e=vec3(0.,1.,0.);
  return mix(mix(mix(hash(i),hash(i+e.yxx),f.x),mix(hash(i+e),hash(i+e.yyx),f.x),f.y),
             mix(mix(hash(i+e.xxy),hash(i+e.yxy),f.x),mix(hash(i+e.xyy),hash(i+1.),f.x),f.y),f.z)-.5;
}
void main(){
  #include <logdepthbuf_fragment>
  vec3 N=normalize(n),V=normalize(eye);
  vec3 L=normalize(light-p/sunDistance);
  float horizon=dot(N,L), facing=clamp(dot(N,V),0.,1.);
  if(relief>0.){
    vec2 slope=(texture2D(terrain,coord).rg*255.-128.)/160.;
    vec3 east=normalize(cross(pole,N));
    N=normalize(N-east*slope.x-cross(N,east)*slope.y);
  }
  float mu=dot(N,L);
  vec2 uv=pluto?coord+vec2(.5,0.):coord;
  vec3 base=mapped?texture2D(surface,uv).rgb:vec3(1.);
  if(pluto){
    // Both source grids centre on 180°E. Keep USGS intensity and
    // borrow low-resolution chromaticity from the New Horizons colour map.
    vec3 colour=texture2D(clouds,uv).rgb;
    base*=clamp(colour/max(dot(colour,vec3(.2126,.7152,.0722)),.01),.55,1.7);
  }
  if(neptune){
    float bands=clamp(dot(base,vec3(.3,.48,.22))/.132,.15,2.5);
    base=vec3(.309,.542,.674)*mix(1.,bands,.28);
  }
  if(partialMap)base=mix(vec3(.19,.19,.205),base,smoothstep(.0001,.002,max(base.r,max(base.g,base.b))));
  base*=tint*exposure;
  if(titan)base=mix(vec3(.76,.384,.118),base,.12);
  if(solar){
    float bright=dot(base,vec3(.299,.587,.114));
    vec3 plasma=natural?vec3(1.,.975,.908)*(.84+.19*bright):vec3(1.6,.81,.265)*(.18+2.4*bright);
    gl_FragColor=vec4(plasma*(.4+.6*facing),1.);
  }else{
    float vis=transmission(L);
    if(ringed && abs(dot(pole,L))>.0001){
      float t=-dot(pole,p)/dot(pole,L);
      if(t>0.){
        float a=saturnRing(length(p+L*t)*58232.).a;
        vis*=pow(1.-a,min(4.,1./abs(dot(pole,L))));
      }
    }
    if(rocky&&!natural){
      vec3 q=vec3(cos(coord.x*2.*PI)*sin(coord.y*PI),sin(coord.x*2.*PI)*sin(coord.y*PI),cos(coord.y*PI));
      base*=max(.08,(1.-.76*cavity)*(1.+.31*dust(26.*q)+.38*dust(104.*q)+.28*dust(384.*q)));
    }
    float day=smoothstep(-solarRadius,solarRadius,horizon)*pow(max(0.,mu),.74)*vis;
    vec3 bounce=natural?vec3(.00008):vec3(.002,.003,.005);
    vec3 glow=vec3(0.);
    if(earth){
      float water=smoothstep(.003,.047,base.b-base.r);
      float foam=texture2D(clouds,coord).r;
      float shadow=texture2D(clouds,coord+vec2(.0006,.00035)).r;
      base*=1.-.22*shadow;
      base+=water*vec3(.002,.015,.039);
      float glitter=pow(max(0.,dot(reflect(-L,N),V)),80.);
      base+=water*vec3(.45,.36,.26)*glitter;
      base=mix(base,vec3(1.),.96*foam);
      glow+=texture2D(cities,coord).rgb*(1.-smoothstep(-.25,.02,mu))*1.7*(1.-.58*foam);
    }
    // Illustrative atmospheric reddening within Earth's shadow.
    if(lunar&&count>0&&mu>0.){
      float edge=length(cross(normalize(occluder[0].xyz-p),L))*length(occluder[0].xyz-p)/occluder[0].w;
      glow+=base*vec3(.54,.095,.035)*(1.-vis)*mu*(.38+edge);
    }
    float limb=pow(1.-facing,3.6);
    if(airDensity>0.){
      float scatter=smoothstep(-.14,.4,mu)*vis;
      glow+=air*airDensity*(.035+limb*.95)*scatter;
      if(earth) glow+=vec3(1.,.32,.06)*exp(-abs(mu)*29.)*limb*.36*vis;
    }
    vec3 color=base*(bounce+day*1.24)+glow;
    // A deliberately separate inspection light, never applied by default.
    color+=base*fill*(.19+.74*facing)*(1.-day);
    gl_FragColor=vec4(color,1.);
  }
  #include <colorspace_fragment>
}
