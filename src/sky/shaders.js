// The sky and point-spread functions write display values to the sRGB canvas.
// No depth writes. The orrery's opaque globes are rendered over both layers.
export const skyVertex=`
  varying vec3 ray;
  void main(){
    vec2 focal=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
    ray=vec3((position.xy+projectionMatrix[2].xy)/focal,-1.)*mat3(viewMatrix);
    gl_Position=vec4(position.xy,0.,1.);
  }`
export const skyFragment=`
  varying vec3 ray;
  uniform sampler2D backgroundMap;
  uniform mat3 galactic;
  uniform vec3 light;
  uniform float solarChord,visibleSun,pixel,exposure,atlas;
  uniform bool showMap,corona;
  void main(){
    vec3 dir=normalize(ray);
    vec3 rgb=vec3(0.);
    if(showMap){
      vec3 g=galactic*dir;
      // Galactic longitude increases to the left in NASA's all-sky map.
      vec2 uv=vec2(.5-atan(g.y,g.x)/6.283185307,.5+asin(clamp(g.z,-1.,1.))/3.141592654);
      // Correct the derivatives across the Galactic anticentre seam.
      vec2 dx=dFdx(uv),dy=dFdy(uv);
      dx.x-=round(dx.x);dy.x-=round(dy.x);
      vec3 m=textureGrad(backgroundMap,uv,dx,dy).rgb;
      float grey=dot(m,vec3(.213,.715,.072));
      rgb=mix(vec3(grey),m,mix(.20,.90,atlas))*mix(.18,.36,atlas)*sqrt(exposure);
    }
    // A glow outside the physical limb, and a point response when the Sun
    // itself falls below one screen pixel. The mesh sets its actual size.
    float d=length(dir-light);
    float edge=max(d/max(solarChord,1.e-10)-1.,0.);
    float glow=.62*exp(-edge*6.)+.21*exp(-edge*1.6)+.04*exp(-edge*.32);
    float unresolved=(1.-smoothstep(.22,.6,solarChord/pixel))*min(1.,solarChord/(pixel*.018));
    float psf=unresolved*exp(-1.4*d*d/(pixel*pixel));
    rgb+=vec3(1.,.85,.65)*visibleSun*max(glow,psf);
    // A smooth illustrative corona, occulted by the same lunar mesh as
    // the photosphere. No historical streamer pattern is assumed.
    if(corona){
      float radius=max(1.,d/max(solarChord,1.e-10));
      float exposed=1.-smoothstep(.00001,.018,visibleSun);
      rgb+=vec3(.91,.94,1.)*exposed*(.79*pow(radius,-8.)+.31*pow(radius,-3.7));
    }
    gl_FragColor=vec4(rgb,1.);
  }`

export const pointVertex=`
  uniform vec3 observerPc,light;
  uniform float years,dpr,exposure,atlas,solarChord,visibleSun;
  attribute vec3 velocity,tint;
  attribute float inversePc,magnitude;
  varying vec3 colour;
  varying float spread,intensity;
  void main(){
    vec3 relative=position+years*velocity-observerPc*inversePc;
    vec3 direction=normalize(relative);
    vec3 eye=mat3(viewMatrix)*direction;
    gl_Position=projectionMatrix*vec4(eye,1.);
    gl_Position.z=0.;
    // Pogson flux ratio for the V passband, diluted by distance squared.
    float flux=exp2(-1.328771238*magnitude)*exposure/dot(relative,relative);
    float m=-.752574989*log2(max(1.e-14,flux));
    float limit=mix(6.70,8.40,atlas);
    float fade=1.-smoothstep(limit-.5,limit,m);
    float d=length(direction-light);
    fade*=1.-visibleSun*(1.-smoothstep(solarChord,max(.012,solarChord*3.),d));
    if(fade<=0.||eye.z>=0.){
      gl_Position=vec4(2.,2.,2.,1.);
      gl_PointSize=1.;
      return;
    }
    // Display compression and a finite optical response keep bright sources
    // visible without assigning them a fictitious physical diameter.
    intensity=min(3.,1.53*pow(flux,.295))*fade;
    float hot=1.-smoothstep(-1.,4.5,m);
    float sigma=.49+.23*hot;
    float diameter=ceil((3.5+6.5*hot)*dpr);
    spread=diameter/(dpr*sigma);
    gl_PointSize=diameter;
    colour=mix(vec3(1.),tint,mix(.39+.39*hot,.94,atlas));
  }`
export const pointFragment=`
  varying vec3 colour;
  varying float spread,intensity;
  void main(){
    vec2 point=(gl_PointCoord-.5)*spread;
    float r2=dot(point,point);
    float core=exp(-.5*r2);
    float halo=.075*smoothstep(.65,1.5,intensity)*exp(-.085*r2);
    gl_FragColor=vec4(colour*(intensity*(core+halo)),1.);
  }`
