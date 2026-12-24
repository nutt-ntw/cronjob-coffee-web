// Coffee sculptures. The owner provides the scroll coordinate and clock so the
// same positions also work when scrubbing in reverse or jumping between drinks.
window.createRoastCloud = function createRoastCloud(canvas) {

  // This geometry builder has no DOM dependencies. The single-file version
  // can also run it in a worker without fetching a second script.
  function geometry(){
    const { PI, cos, sin, abs, sqrt, hypot, max, min, floor, round } = Math;
    const tau = PI * 2;
    const sat = t => min(1, max(0, t));
    let seed = 718, points;
    const rand = () => (seed = (1664525*seed+1013904223)>>>0)/4294967296;
    const shapes = [];
    const basket=[-.295,-.276];

    // Same 42-cell drawing grid as the espresso terminal. The static silhouette
    // is also sampled into dots to share the trajectory of the next sculpture.
    function character(t, px, py, rect) {
      for (let k = 0; k < 3; k++) {
        for (let i = 0; i < 6; i++) {
          rect(14+k*5+round(sin(k*1.5+t*3+i*1.1)),4+i,2,1,1,.34+i*.12);
        }
      }
      rect(10,12,20,10); rect(11,22,18,2); rect(13,24,14,1);
      rect(30,13,4,2); rect(33,14,2,6); rect(31,19,3,2); rect(30,20,2,2);
      rect(12,13,16,1,0); rect(8,26,24,1); rect(10,27,20,1);
      const blink=t%6>5.78;
      for(const x of [15,23]) rect(round(x+px),blink?19:round(16+py),2,blink?1:3,0);
      rect(18,20,1,1,0); rect(21,20,1,1,0); rect(19,21,2,1,0);
      rect(13,20,2,1,2); rect(25,20,2,1,2);
      for(const [x,y,k] of [[6,15,0],[31,7,1.8],[36,23,3.6]]) {
        const r=1+round(sin(t*1.6+k)*.97);
        rect(x-r,y,r*2+1,1,1); rect(x,y-r,1,r*2+1,1);
      }
    }

    function dot(x,y,z,nx,ny,nz,m=0,l=1) {
      const norm = hypot(nx,ny,nz)||1;
      points.push(x,y,z,nx/norm,ny/norm,nz/norm,m,l);
    }
    // Bake the milk/espresso boundary onto the liquid, so the tendrils turn
    // with the glass. Only the reflection of the window moves with the eye.
    function milk(a,y) {
      const u=a+1.25*y+.08*sin(7*y+3*a);
      const curl=.084*sin(5*u)+.05*cos(9*u-2*y)+.024*sin(17*u+3*y);
      const depth=sat((.008-y+curl)/.32+.46);
      const layer=depth*depth*(3-2*depth);
      return sat(.065+.89*layer+.035*sin(14*u-7*y)+.055*(rand()-.5));
    }
    // Spin a cross-section about its vertical axis. Each row describes radius,
    // height and an optional finish for the segment that ends at that row.
    function lathe(path, step=.025) {
      let row=0;
      for(let i=1; i<path.length; ++i) {
        const [r0,y0] = path[i-1], [r1,y1,m] = path[i];
        const dr=r1-r0, dy=y1-y0, count=Math.ceil(hypot(dr,dy)/step);
        for(let j=0; j<count; j++,row++) {
          const t=(j+.5)/count, r=r0+t*dr, y=y0+t*dy;
          const n=max(1,Math.round(tau*r/step));
          for(let k=0; k<n; k++) {
            const a=(k+(row%2)*.5)*tau/n;
            let light = 1;
            if(m===1) light=.5+.48*rand();
            if(m===3) light=.39+.61*sat((r-.34)*2);
            if(m===6) light=milk(a,y);
            if(m===7) light=.45+.55*rand();
            dot(r*cos(a), y, r*sin(a), dy*cos(a), -dr, dy*sin(a),m,light);
          }
        }
      }
    }
    function handle(cx,cy,w,h,skew,thickness) {
      for(let i=0;i<55;i++) {
        const a=i*Math.PI/55, x=cx+w*sin(a)+skew*cos(a), y=cy+h*cos(a);
        const b=Math.atan2(w*cos(a)-skew*sin(a),h*sin(a));
        for(let k=0;k<21;k++) {
          const v=(k+i%2*.5)*tau/21;
          const nx=cos(b)*cos(v), ny=sin(b)*cos(v), nz=sin(v);
          dot(x+thickness*nx,y+thickness*ny,thickness*nz,nx,ny,nz);
        }
      }
    }
    function portafilter(){
      // Turn the basket, bright rolled rim, underbody and single spout as one
      // steel part. The same offset centres the stream in the two pour passes.
      const [cx,cz]=basket;
      lathe([[.044,-.414],[.077,-.414,4],[.083,-.393,4],[.081,-.315,4],
        [.108,-.296,4],[.108,-.271,4],[.18,-.26,4],[.39,-.223,4],
        [.483,-.186,4],[.537,-.14,4],[.555,-.091,4],[.562,.096,4],
        [.573,.114,4],[.572,.143,4],[.553,.158],[.594,.164,4],
        [.61,.177,4],[.612,.224,4],[.594,.245,4],[.533,.245,4],
        [.516,.226,4],[.513,.184,4]],.019);
      for(let i=0;i<points.length;i+=8){
        points[i]+=cx;points[i+2]+=cz;
      }

      // The two locking ears follow the curvature of the group head.
      for(const angle of [-.47,PI-.47]){
        for(let i=0;i<24;i++){
          const a=angle+(i-11.5)*.02;
          for(let j=0;j<6;j++){
            for(const y of [.042,.135]){
              const r=.555+.021*j;
              dot(cx+r*cos(a),y,cz+r*sin(a),0,y>.1?1:-1,0,4);
            }
            dot(cx+.661*cos(a),.042+.017*j,cz+.661*sin(a),cos(a),0,sin(a),4);
          }
        }
      }

      // Random sub-grain heights and a loose conical mound keep the grounds
      // distinct from the smooth dark liquid in the finished Americano.
      for(let i=0;i<4350;i++){
        const r=.515*sqrt(rand()), a=tau*rand(), cap=1-r/.515;
        const y=.203+.171*cap+.032*rand()+.01*sin(7*a)*cap;
        dot(cx+r*cos(a),y,cz+r*sin(a),.39*cos(a),1,.39*sin(a),5,rand());
      }

      // Turn the stepped steel ferrule and wooden grip along an axis aimed
      // towards the viewer so that the rim and the grip stay in silhouette.
      const first=points.length;
      lathe([[.095,.49],[.106,.59,4],[.099,.676,4],[.075,.69,4],
        [.075,.775,4],[.114,.783,4],[.115,.834,4],[.105,.846,4],
        [.112,.858,9],[.145,.95,9],[.15,1.09,9],[.158,1.539,9],
        [.163,1.622,9],[.157,1.678,9],[.13,1.712,9],[.086,1.73,9],
        [.082,1.739,4],[.004,1.743,4]],.018);
      const h=cos(.143),v=sin(.143),d=Math.SQRT1_2;
      for(let i=first;i<points.length;i+=8){
        const axial=points[i+1];
        for(let j=i;j<=i+3;j+=3){
          const x=points[j],y=points[j+1],z=points[j+2],u=h*y+v*z;
          points[j]=d*(x+u);
          points[j+1]=h*z-v*y;
          points[j+2]=d*(u-x);
        }
        points[i]+=cx;points[i+1]+=.062;points[i+2]+=cz;
        if(points[i+6]===9){
          points[i+7]=.85+.15*sin(points[i]*51+axial*12+sin(axial*17));
        }
      }
    }
    function make(s) {
      if(shapes[s]) return shapes[s];
      points=[]; seed=718+s*53;
      if(s===3) {
        // Black Americano, porcelain cup and saucer.
        lathe([[.29,-.657],[.64,-.615],[.88,-.55],[.955,-.483],[.955,-.455],[.925,-.449],[.845,-.483,3],[.7,-.53,3],[.51,-.56,3],[.22,-.56,3]],.027);
        lathe([[.23,-.56],[.306,-.56],[.32,-.513],[.425,-.467],[.52,-.39],[.593,-.283],[.64,-.17],[.683,-.01],[.704,.207],[.706,.283],[.687,.302],[.65,.302],[.632,.283],[.625,.218,2],[.586,.213,1],[.01,.213,1]],.023);
        handle(.55,-.06,.393,.249,.113,.069);
      } else if(s===1) {
        // The two rounded lobes meet in a sinuous cleft.
        function bean(a,b) {
          const y=.936*cos(b), u=sin(b), x=.602*sin(a)*u;
          const d=x+.076*sin(y*4.8)+.038*y;
          const ridge=Math.exp(-abs(d)*15)*u*max(0,cos(a));
          const texture=.006*(sin(x*34+y*6)*cos(y*22)+sin(x*53-y*10));
          const z=.44*cos(a)*u-.23*ridge+texture;
          return [.852*x+.524*y+.03*u*u,.852*y-.524*x,z,ridge];
        }
        for(let i=0;i<132;i++) {
          const b=(i+.5)*Math.PI/132, n=Math.ceil(190*sin(b));
          for(let j=0;j<n;j++) {
            const a=(j+i%2*.5)*tau/n;
            const q=bean(a,b), h=bean(a+.009,b), v=bean(a,b+.009);
            for(let k=0;k<3;k++){ h[k]-=q[k]; v[k]-=q[k] }
            dot(q[0]*1.055,q[1]*1.055,q[2]*1.055,v[1]*h[2]-v[2]*h[1],v[2]*h[0]-v[0]*h[2],v[0]*h[1]-v[1]*h[0],0,(1-sat(q[3]*1.49))*(.68+rand()*.34));
          }
        }
      } else if(s===2) {
        portafilter();
      } else if(s===4) {
        // A clear rolled lip, thin crema line and weighted glass foot.
        lathe([[.06,-.864],[.348,-.864,2],[.381,-.838],[.386,-.785,2],
          [.39,-.754],[.458,.411,6],[.46,.445,7],[.465,.505,2],[.469,.525],
          [.465,.539],[.443,.54],[.438,.442,2],[.002,.442,7]],.019);
        // Hollow orange straw. A narrow dark ring makes its open end legible.
        for(let i=0;i<52;i++){
          const y=.43+min(48,i)*.011,r=.037-max(0,i-48)*.009;
          for(let j=0;j<18;j++){
            const a=j*tau/18;
            dot(.213+(y-.43)*.35+r*cos(a),y-.35*r*cos(a),-.119+r*sin(a),
                cos(a),-.35*cos(a),sin(a),10,i<49?1:i===49?1.2:0);
          }
        }
        // Tilted ice cubes with rounded edges and distinct facets above the rim.
        for(const [x,y,z,angle] of [[-.218,.532,-.128,.26],[.172,.516,.14,-.34],[-.123,.49,.183,.49]]){
          for(let axis=0;axis<3;axis++) for(const sign of [-1,1]) {
            for(let i=-9;i<=9;i++) for(let j=-9;j<=9;j++){
              const u=sign*.12,v=i*.013,w=j*.013;
              const a=[u,v,w][axis],b=[v,w,u][axis],c=[w,u,v][axis];
              const tilt=.32;
              // Project the corners onto a fillet instead of overlapping faces.
              const da=a-min(.094,max(-.094,a)),db=b-min(.094,max(-.094,b)),dc=c-min(.094,max(-.094,c));
              const inset=1-.026/hypot(da,db,dc);
              const nx=cos(angle)*da-sin(angle)*db, ny=sin(angle)*da+cos(angle)*db;
              const lx=cos(angle)*a-sin(angle)*b-inset*nx, ly=sin(angle)*a+cos(angle)*b-inset*ny,lz=c-inset*dc;
              const edge=max(abs(v),abs(w))>.099;
              dot(x+lx,y+ly*cos(tilt)-sin(tilt)*lz,z+ly*sin(tilt)+cos(tilt)*lz,
                  nx,ny*cos(tilt)-dc*sin(tilt),ny*sin(tilt)+dc*cos(tilt),8,edge?1:.28+rand()*.26);
            }
          }
        }
      } else {
        const cells=new Float32Array(42*34);
        character(0,0,0,(x,y,w,h,ink=1,alpha=1)=>{
          for(let j=y;j<y+h;j++) cells.fill(ink===2?2:ink*alpha,42*j+x,42*j+x+w);
        });
        cells.forEach((val,id)=>{
          if(!val) return;
          for(let i=0;i<6;i++) for(let j=0;j<6;j++){
            const x=id%42+(i+.5)/6, y=floor(id/42)+(j+.5)/6;
            dot((x-21)/19.152,(16.8-y)/19.152,0,0,0,1,11,val);
          }
        });
      }
      // Pair points by horizontal slices, then left-to-right within each slice.
      // Sorted positions stay close through the morph, including when reversed.
      const count=points.length/8, order=new Uint32Array(count);
      const heights=new Float32Array(count);
      for(let i=0;i<count;i++) {
        order[i]=i*8;
        heights[i]=points[i*8+1]-points[i*8+2]*incline[s];
      }
      order.sort((a,b)=>heights[a/8]-heights[b/8]);
      const cloud=new Float32Array(COUNT*8);
      for(let strip=0;strip<64;strip++){
        const left=floor(strip*count/64), right=floor((strip+1)*count/64);
        order.subarray(left,right).sort((a,b)=>points[a]-points[b]);
      }
      for(let i=0;i<COUNT;i++){
        const src=order[floor(i*count/COUNT)];
        for(let j=0;j<8;j++) cloud[i*8+j]=points[src+j];
      }
      points=null;
      return shapes[s]=cloud;
    }

    const COUNT=22528;
    const incline=[0,.105,.59,.342,.189];
    return {COUNT,incline,shapes,make,character,rand,basket};
  }
  const {COUNT,incline,shapes,make,character,rand,basket}=geometry();
  const { PI, cos, sin, abs, sqrt, hypot, max, min, floor, round } = Math;
  const tau=PI*2;
  const sat=t=>min(1,max(0,t));
  const smooth=t=>t*t*(3-2*t);
  let size=0;
  function resize() {
    const px = min(1300, round(canvas.clientWidth * min(1.6, window.devicePixelRatio || 1)));
    if (px && size !== px) canvas.width = canvas.height = size = px;
  }


  const lastShape=incline.length-1;
  const yaw=[0,.42,.23,.42,.335];
  const tilt=[0,.16,.125,.136,.118];
  const inks=[[.129,.106,.09],[1,.624,.282],[.976,.608,.514]];

  // One program handles the surface depth pass, visible particles, vapor and
  // the small rectangle mesh for the terminal. All sculpture buffers are static.
  const vertexSource = `#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec3 posA;
layout(location=1) in vec3 normA;
layout(location=2) in vec2 matA;
layout(location=3) in vec3 posB;
layout(location=4) in vec3 normB;
layout(location=5) in vec2 matB;
uniform vec4 view;   // cos/sin of yaw and pitch
uniform vec4 scene;  // center, scale, pixel size
uniform vec4 frame;  // fraction, seconds, vapor, terminal opacity
uniform int passId;
uniform int chapter;
uniform vec2 basket;
out vec4 ink;
out float rim;
const vec3 cream=vec3(1.,.948,.824);
const vec3 copper=vec3(.54,.249,.105);
const vec3 flame=vec3(1.,.396,.145);
const vec3 amber=vec3(1.,.624,.282);
float sat(float x){return clamp(x,0.,1.);}
vec3 orient(vec3 v){
  float z=view.x*v.z-view.y*v.x;
  return vec3(view.x*v.x+view.y*v.z, view.z*v.y-view.w*z, view.w*v.y+view.z*z);
}
void place(vec3 p, float depth){
  gl_Position=vec4(scene.xy+p.xy*scene.z,-.54*p.z+depth,1.);
}
vec4 material(vec3 p,vec3 n,vec2 mat){
  float m=mat.x, l=mat.y;
  float key=sat(dot(n,vec3(-.51,.55,.644))+.258);
  float edge=pow(1.-min(1.,abs(n.z)),3.);
  float shine=pow(sat(dot(n,vec3(-.335,.31,.89))),32.);
  float glow=smoothstep(.18,.85,n.x)*(1.-smoothstep(.28,.74,n.z));
  float light=(.13+key*.84+shine*.38+edge*.62)*l;
  vec3 hue=cream;
  if(m==1.){
    float crema=smoothstep(.555,.625,length(p.xz));
    light=light*.21+crema*.32;
    hue=amber;
  }
  if(m==2.) light=.18+.77*edge+.43*shine+.25*key;
  if(m==4.){
    float reflection=1.-smoothstep(.0,.235,abs(n.x+.31));
    light=.135+.29*key+.66*reflection+.75*edge+.56*max(0.,n.y)+.74*shine;
    hue=vec3(1.,.975,.89);
    glow*=.63;
  }
  if(m==5.){light=.19+.69*l*l+.08*key;hue=amber;glow=0.;}
  if(m==6.){
    vec3 espresso=mix(vec3(.43,.155,.055),vec3(1.,.603,.246),smoothstep(.0,.48,l));
    vec3 liquid=mix(espresso,cream,smoothstep(.36,.91,l));
    float windowLight=1.-smoothstep(.018,.067,abs(n.x+.69));
    float glint=.85*windowLight+.67*(1.-smoothstep(.0,.029,abs(n.x-.84)));
    float gleam=glint*smoothstep(-.72,-.47,p.y)*(1.-smoothstep(.24,.43,p.y));
    vec3 body=liquid*(.84+.16*key-.21*abs(n.x)*abs(n.x));
    return vec4(mix(body,vec3(1.,.99,.925),sat(gleam+.85*edge)),sat(.5+.48*l+gleam+edge));
  }
  if(m==7.) {light=.78*l+.22*key; hue=vec3(1.,.82,.5);glow=0.;}
  if(m==8.) {
    float ice=sat(.69*l+.23*key+.22*max(0.,n.y)+.23*edge);
    return vec4(mix(vec3(.67,.337,.132),vec3(1.,.99,.965),ice),ice);
  }
  if(m==9.){light=.09+.67*light+.16*edge;hue=mix(amber,cream,.24);glow*=.45;}
  if(m==10.){light=l*(.5+.46*key+.2*edge);hue=mix(flame,cream,shine*.73);glow=0.;}
  if(m==11.) {light=min(l,1.);hue=l==2.?vec3(1.,.55,.4):amber;glow=0.;}
  vec3 col=mix(copper,hue,smoothstep(.11,.96,light))*(.44+.56*sat(light*1.8));
  col=mix(col,flame,glow*.94);
  return vec4(col,sat(light+glow*.36));
}
void main(){
  float t=frame.x, time=frame.y;
  rim=0.;
  gl_PointSize=1.;
  if(passId==3){
    gl_Position=vec4(posA.xy,0.,1.);
    ink=vec4(normA,posA.z*frame.w);
    return;
  }
  if(passId==2){
    float id=float(gl_VertexID), k=mod(id,3.);
    float v=fract(id*.618034+time*(.209+.023*k));
    float w=fract(id*.754878+.23*sin(id)), h=fract(id*.43189);
    float x=(k-1.)*.185+(.043+v*.085)*sin(v*8.8-1.5*time+k*2.4)+(w-.5)*(.048+v*.083);
    float y=.25+v*.742+.032*sin(v*12.+1.58*time+4.*k)+(h-.5)*.07;
    place(vec3(x,y,0.),0.);
    gl_PointSize=max(1.65,scene.w*(.0036+h*.0031));
    ink=vec4(mix(amber,cream,.44+.56*v),frame.z*sin(3.14159*v)*(1.-.28*v));
    rim=.34;
    return;
  }

  // Fixed particle identities give every grain a reversible departure time.
  // All paths meet the original mesh exactly at both ends of the chapter.
  float sweep=chapter==0?0.:4.*t*(1.-t);
  float band=float(gl_VertexID)/22528.;
  ivec3 seq=ivec3(40503,49461,27147)*(gl_VertexID+1);
  vec3 seed=vec3((((seq^(seq>>8))&65535)*7919)&65535)/65536.;
  float local=t, flux=0., weight=1.;
  vec3 p=mix(posA,posB,t), accent=amber;
  if(chapter==0){
    // Fold the flat illustration into a foreshortened bean. From here on
    // every dot stays on that same rigid surface while the camera turns.
    float fold=smoothstep(.088,.246,t);
    float settle=smoothstep(.075,.73,t);
    vec3 bean=posB;
    bean.y=bean.y*(.59+.41*settle)-.102*(1.-settle);
    bean.x=bean.x*(.9+.10*settle)-.04*(1.-settle);
    vec3 cup=posA;
    if(cup.y>.29 && cup.x>-.42 && cup.x<.315 && fold<1.){
      float column=floor((cup.x*19.152+9.)/5.);
      float row=floor(16.8-cup.y*19.152)-4.;
      float angle=column*1.5+row*1.1;
      cup.x+=(round(sin(angle+time*3.))-round(sin(angle)))/19.152;
    }
    p=mix(cup,bean,fold);
    local=smoothstep(.06,.365,t);
  }else if(sweep>0. && chapter<=2){
    // Keep the origin and receiver distinct. A grain or drop peels away,
    // accelerates under gravity, then settles into the receiving vessel.
    bool grind=chapter==1;
    float duration=grind?.315:.218;
    // Deposit the loose grounds last. The steel basket and handle should
    // already have taken shape as the mound rises under the falling grains.
    float ground=grind && matB.x==5. ? 1. : 0.;
    float delay=(1.-duration)*mix(.77*seed.x+.23*band,.36+.64*seed.x,ground);
    float u=sat((t-delay)/duration);
    float leave=smoothstep(0.,.20,u), land=smoothstep(.78,1.,u);
    float fall=smoothstep(.13,.885,u);
    float a=1.-smoothstep(.0,.94,t), b=smoothstep(.06,1.,t);
    float top=(1.-a)*1.045+.072*sweep, bottom=(b-1.)*1.05-.048*sweep;
    vec3 origin=posA*a+vec3(0.,top,0.);
    vec3 receiver=posB*b+vec3(0.,bottom,0.);
    vec2 axis=basket*(grind?b:a);
    if(grind)origin.xz+=axis;
    else receiver.xz+=axis;
    float y0=top-a*(grind?.73:.392);
    float y1=bottom+b*(grind?.30:.23);
    y0=mix(y0,y1,smoothstep(.77,.994,t));
    y1=mix(y0,y1,smoothstep(.05,.24,t));
    float angle=6.283185*seed.y;
    // The dry shower fans out as it falls. Espresso stays in a single
    // filament until it splashes on the surface of the cup.
    fall*=fall;
    float radius=grind ? (.074+.173*fall)*sqrt(seed.z) : .009+.007*seed.z+.036*fall*fall;
    radius*=smoothstep(.0,.26,t)*(1.-smoothstep(.73,1.,t));
    vec3 flight=vec3(radius*cos(angle),mix(y0,y1,fall),radius*sin(angle));
    flight.xz+=axis;
    flight.x+=grind ? .03*sin(5.*fall) : .006*sin(3.14159*fall);
    p=mix(mix(origin,flight,leave),receiver,land);
    local=smoothstep(.16,.85,u);
    flux=leave*(1.-land);
    accent=grind?mix(copper,amber,seed.x):mix(copper,amber,.26+.74*seed.z);
    weight=mix(.76+.24*mix(a,b,local),grind?.64+.31*seed.y:.65,flux);
  }else if(sweep>0. && chapter==3){
    // A band of milk winds up the glass, in front and behind the coffee.
    if(seed.x<.72){
      local=smoothstep(.13,.455,t);
      p=mix(posA,posB,local);
    }else{
      float h=band;
      float leave=smoothstep(.04+.09*seed.y,.245+.09*seed.y,t);
      float land=smoothstep(.43+.25*h,.73+.25*h,t);
      float azimuth=11.3*h-5.1*t;
      float width=sin(3.14159*h);
      float radius=.382+.295*width+.095*(seed.z-.5)*width;
      vec3 ribbon=vec3(radius*cos(azimuth),1.42*h-.78+.13*(seed.y-.5)*width,radius*sin(azimuth));
      p=mix(mix(posA,ribbon,leave),posB,land);
      flux=leave*(1.-land);
      local=.5*(leave+land);
      accent=mix(amber,cream,.46+.54*seed.z);
      weight=1.-.22*flux;
    }
  }
  vec3 world=orient(p);
  if(passId==0){
    place(world,.039);
    gl_PointSize=max(2.,scene.w*(.015-.005*sweep-.006*flux));
    ink=vec4(0.);
    return;
  }
  place(world,0.);
  vec4 surface=material(posA,orient(normA),matA);
  if(t>0.)surface=mix(surface,material(posB,orient(normB),matB),local);
  vec3 col=mix(surface.rgb,accent,flux);
  rim=clamp(col.r-col.b+.35*flux,0.,1.);
  float diameter=.0034+surface.a*.00223;
  gl_PointSize=max(1.65,scene.w*diameter*weight*1.29);
  ink=vec4(col,1.-frame.w);
}`;
  const fragmentSource = `#version 300 es
precision highp float;
precision highp int;
uniform int passId;
in vec4 ink;
in float rim;
out vec4 frag;
void main(){
  float alpha=ink.a;
  if(passId==1 || passId==2){
    vec2 uv=abs(gl_PointCoord*2.-1.);
    float r=mix(max(uv.x,uv.y),length(uv),.52);
    float body=1.-smoothstep(.43,.85,r);
    float halo=(1.-smoothstep(.62,1.,r))*.37*rim;
    alpha*=max(body,halo);
    if(alpha<.01) discard;
  }
  frag=vec4(ink.rgb*alpha,alpha);
}`;

  function gpu(gl) {
    const program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const loc=name=>gl.getUniformLocation(program,name);
    gl.uniform2f(loc('basket'),basket[0],basket[1]);
    const view=loc('view'),scene=loc('scene'),frame=loc('frame'),passId=loc('passId'),chapter=loc('chapter');
    const buffers=[], pairs=[];
    function prepare(index){
      if(buffers[index]) return;
      const buffer=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,make(index),gl.STATIC_DRAW);
      buffers[index]=buffer;
    }
    function pair(start){
      if(pairs[start]) return pairs[start];
      const vao=gl.createVertexArray();
      gl.bindVertexArray(vao);
      for(let side=0;side<2;side++){
        prepare(start+side);
        gl.bindBuffer(gl.ARRAY_BUFFER,buffers[start+side]);
        for(let k=0;k<3;k++){
          const index=3*side+k;
          gl.enableVertexAttribArray(index);
          gl.vertexAttribPointer(index,k===2?2:3,gl.FLOAT,false,32,12*k);
        }
      }
      return pairs[start]=vao;
    }
    const pixels=new Float32Array(64*6*6);
    const face=gl.createVertexArray(), rects=gl.createBuffer();
    gl.bindVertexArray(face);
    gl.bindBuffer(gl.ARRAY_BUFFER,rects);
    gl.bufferData(gl.ARRAY_BUFFER,pixels.byteLength,gl.DYNAMIC_DRAW);
    for(let k=0;k<2;k++){
      gl.enableVertexAttribArray(k);
      gl.vertexAttribPointer(k,3,gl.FLOAT,false,24,k*12);
    }
    function mascot({time,px,py}){
      let count=0;
      const offset=4.2+round(sin(time*2.8)*4)/10;
      character(time,px,py,(x,y,w,h,color=1,alpha=1)=>{
        const ink=inks[color];
        for(let i=0;i<6;i++){
          pixels[count++]=(x+(i===1||i===3||i===4?w:0))/21-1;
          pixels[count++]=1-(y+offset+(i===2||i>=4?h:0))/21;
          pixels[count++]=alpha;
          pixels[count++]=ink[0];pixels[count++]=ink[1];pixels[count++]=ink[2];
        }
      });
      gl.bindVertexArray(face);
      gl.bindBuffer(gl.ARRAY_BUFFER,rects);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,pixels,0,count);
      gl.uniform1i(passId,3);
      gl.drawArrays(gl.TRIANGLES,0,count/6);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0,0,0,0);
    function draw(state){
      if(gl.isContextLost())return;
      const {start,t,time,cx,cy,ca,sa,cb,sb,scale,vapor,opacity}=state;
      gl.viewport(0,0,size,size);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(view,ca,sa,cb,sb);
      gl.uniform4f(scene,cx*2-1,1-cy*2,scale*2,size);
      gl.uniform4f(frame,t,time,vapor,opacity);
      gl.uniform1i(chapter,start);
      if(opacity<1){
        gl.bindVertexArray(pair(start));
        gl.enable(gl.DEPTH_TEST);
        // Wider depth-only splats bridge the spaces in each surface, keeping
        // the far wall of the glass and the saucer behind the nearer dots.
        gl.colorMask(false,false,false,false);
        gl.uniform1i(passId,0);
        gl.drawArrays(gl.POINTS,0,COUNT);
        gl.colorMask(true,true,true,true);
        gl.depthMask(false);
        gl.uniform1i(passId,1);
        gl.drawArrays(gl.POINTS,0,COUNT);
        gl.depthMask(true);
        gl.disable(gl.DEPTH_TEST);
        if(vapor>.005){
          gl.uniform1i(passId,2);
          gl.drawArrays(gl.POINTS,0,1050);
        }
      }
      if(opacity>0) mascot(state);
    }
    return {draw,prepare};
  }

  // Smaller, uniformly sampled point sets for machines without WebGL2.
  // Each ink has a reusable list of projected dots, with no per-dot allocation.
  function software(ctx){
    const n=COUNT/2, projected=new Float32Array(n*4);
    const depth=new Float32Array(96*96), cloud=[];
    const seeds=new Float32Array(n*4),paint=new Float32Array(n*4);
    const seed=x=>((((x^(x>>8))&65535)*7919)&65535)/65536;
    // Pick one particle per pair without repeating a pattern across the glass.
    const sample=i=>i*2+((i*2654435761)>>>31);
    for(let i=0;i<n;i++){
      const id=sample(i)+1;
      seeds[4*i]=seed(id*40503);
      seeds[4*i+1]=seed(id*49461);
      seeds[4*i+2]=seed(id*27147);
      seeds[4*i+3]=(id-1)/COUNT;
    }
    const ramp=(a,b,t)=>smooth(sat((t-a)/(b-a)));
    const mix=(a,b,t)=>a+(b-a)*t;
    const dust=Array.from({length:490},(_,i)=>[rand(),rand(),rand(),i%3]);
    const colors=[], counts=new Uint16Array(48);
    const batches=Array.from({length:48},()=>new Float32Array(n*3));
    for(const target of [[255,242,210],[255,101,37],[255,159,72]]){
      for(let j=0;j<16;j++){
        const f=j/15;
        colors.push('rgb('+target.map((v,i)=>round(([90,44,26][i]*(1-f)+v*f)*(.64+.36*sat(3*f)))).join(',')+')');
      }
    }
    function prepare(index){
      if(cloud[index])return;
      const full=make(index), small=new Float32Array(n*8);
      for(let i=0;i<n;i++){
        const p=sample(i)*8;
        for(let k=0;k<8;k++)small[i*8+k]=full[p+k];
      }
      cloud[index]=small;
    }
    function draw(state){
      const {start,t,time,px,py,cx,cy,ca,sa,cb,sb,scale,vapor,opacity}=state;
      ctx.clearRect(0,0,size,size);
      if(opacity>0){
        const step=size/42,off=4.2+round(sin(time*2.8)*4)/10;
        character(time,px,py,(x,y,w,h,color=1,alpha=1)=>{
          ctx.fillStyle=['#211b17','#ff9f48','#f99b83'][color];
          ctx.globalAlpha=alpha*opacity;
          ctx.fillRect(round(x*step),round((y+off)*step),round(w*step),round(h*step));
        });
        ctx.globalAlpha=1;
      }
      if(opacity===1)return;
      prepare(start); prepare(start+1);
      const opening=start===0;
      const a=cloud[start],b=cloud[start+1],sweep=opening?0:4*t*(1-t);
      const fold=smooth(sat((t-.088)/.158));
      const settle=smooth(sat((t-.075)/.655));
      const reveal=smooth(sat((t-.06)/.305));
      const shrink=1-ramp(0,.94,t),grow=ramp(.06,1,t);
      const top=(1-shrink)*1.045+.072*sweep,bottom=(grow-1)*1.05-.048*sweep;
      const grind=start===1,duration=grind?.315:.218;
      const axisX=basket[0]*(grind?grow:shrink),axisZ=basket[1]*(grind?grow:shrink);
      const outlet=top-shrink*(grind?.73:.392),rim=bottom+grow*(grind?.30:.23);
      const y0=mix(outlet,rim,ramp(.77,.994,t)),y1=mix(y0,rim,ramp(.05,.24,t));
      const taper=ramp(0,.26,t)*(1-ramp(.73,1,t));
      depth.fill(-3); counts.fill(0);
      for(let i=0;i<n;i++){
        const q=i*8,k=i*4;
        const r=seeds[k],s=seeds[k+1],w=seeds[k+2],band=seeds[k+3];
        let x,y,z,local=t,flux=0,weight=1;
        if(opening){
          let cupX=a[q];
          if(a[q+1]>.29 && cupX>-.42 && cupX<.315 && fold<1){
            const column=floor((cupX*19.152+9)/5),row=floor(16.8-a[q+1]*19.152)-4;
            const angle=column*1.5+row*1.1;
            cupX+=(round(sin(angle+time*3))-round(sin(angle)))/19.152;
          }
          x=cupX*(1-fold)+fold*(b[q]*(.9+.10*settle)-.04*(1-settle));
          y=a[q+1]*(1-fold)+fold*(b[q+1]*(.59+.41*settle)-.102*(1-settle));
          z=fold*b[q+2];
        }else if(!sweep){
          const fixed=t===0?a:b;
          x=fixed[q];y=fixed[q+1];z=fixed[q+2];
        }else if(start<=2){
          const delay=(1-duration)*(grind&&b[q+6]===5?.36+.64*r:.77*r+.23*band);
          const phase=sat((t-delay)/duration);
          const leave=ramp(0,.20,phase),land=ramp(.78,1,phase);
          const fall=ramp(.13,.885,phase)**2;
          const radius=taper*(grind?(.074+.173*fall)*sqrt(w):.009+.007*w+.036*fall*fall);
          const dx=radius*cos(tau*s)+(grind?.03*sin(5*fall):.006*sin(PI*fall));
          x=mix(mix(a[q]*shrink+(grind?axisX:0),dx+axisX,leave),b[q]*grow+(grind?0:axisX),land);
          y=mix(mix(a[q+1]*shrink+top,mix(y0,y1,fall),leave),b[q+1]*grow+bottom,land);
          z=mix(mix(a[q+2]*shrink+(grind?axisZ:0),radius*sin(tau*s)+axisZ,leave),b[q+2]*grow+(grind?0:axisZ),land);
          local=ramp(.16,.85,phase);
          flux=leave*(1-land);
          weight=mix(.76+.24*mix(shrink,grow,local),grind?.64+.31*s:.65,flux);
        }else if(start===3&&r<.72){
          local=ramp(.13,.455,t);
          x=mix(a[q],b[q],local);y=mix(a[q+1],b[q+1],local);z=mix(a[q+2],b[q+2],local);
        }else{
          const leave=ramp(.04+.09*s,.245+.09*s,t);
          const land=ramp(.43+.25*band,.73+.25*band,t);
          const angle=11.3*band-5.1*t,width=sin(PI*band);
          const radius=.382+.295*width+.095*(w-.5)*width;
          const dx=radius*cos(angle),dy=1.42*band-.78+.13*(s-.5)*width,dz=radius*sin(angle);
          weight=1-.22*leave*(1-land);
          x=mix(mix(a[q],dx,leave),b[q],land);
          y=mix(mix(a[q+1],dy,leave),b[q+1],land);
          z=mix(mix(a[q+2],dz,leave),b[q+2],land);
          local=.5*(leave+land);
          flux=leave*(1-land);
        }
        const z0=ca*z-sa*x;
        const u=cx+scale*(ca*x+sa*z),v=cy-scale*(cb*y-sb*z0),d=sb*y+cb*z0;
        // The close-up can move the foot of the glass outside the depth grid.
        if(u<0||u>=1||v<0||v>=1){projected[k+3]=-1;continue}
        const cell=floor(v*96)*96+floor(u*96);
        projected[k]=u*size;projected[k+1]=v*size;projected[k+2]=d;projected[k+3]=cell;
        paint[k]=local;paint[k+1]=flux;paint[k+3]=weight;
        if(d>depth[cell])depth[cell]=d;
      }
      ctx.globalAlpha=1-opacity;
      for(let i=0;i<n;i++){
        const k=i*4,q=i*8;
        const x=projected[k],y=projected[k+1],cell=projected[k+3];
        // A 96² cell already covers several dots. Expanding this footprint
        // across adjacent cells would cut gaps between the ice and the rim.
        if(cell<0||depth[cell]-projected[k+2]>.091+.094*sweep)continue;
        const src=opening||paint[k]>seeds[k+1]?b:a;
        const nx=ca*src[q+3]+sa*src[q+5],h=ca*src[q+5]-sa*src[q+3];
        const ny=cb*src[q+4]-sb*h,nz=sb*src[q+4]+cb*h;
        const m=src[q+6],tone=src[q+7];
        const key=sat(-.51*nx+.55*ny+.644*nz+.258), edge=(1-sat(abs(nz)))**3;
        const s=sat(-nx*.335+ny*.31+nz*.89),s4=s*s*s*s,s8=s4*s4,shine=s8*s8*s8*s8;
        let tint=nx>.36&&nz<.56?1:0;
        let light=(.13+key*.84+shine*.38+edge*.62)*tone+.29*tint;
        if(m===1){
          light=light*.21+.32*ramp(.555,.625,sqrt(src[q]**2+src[q+2]**2));
          tint=2;
        }
        if(m===2)light=.18+.77*edge+.43*shine+.25*key;
        if(m===4){
          const reflection=1-ramp(0,.235,abs(nx+.31));
          light=.135+.29*key+.66*reflection+.75*edge+.56*max(0,ny)+.74*shine;
        }
        if(m===5){light=.19+.69*tone*tone+.08*key;tint=2}
        if(m===6){
          const height=src[q+1];
          const glint=.85*(1-ramp(.018,.067,abs(nx+.69)))+.67*(1-ramp(0,.029,abs(nx-.84)));
          const gleam=glint*ramp(-.72,-.47,height)*(1-ramp(.24,.43,height));
          tint=tone<.48&&gleam+edge<.39?2:0;
          light=.16+.84*tone+.08*key-.18*nx*nx+gleam+edge;
        }
        if(m===7){light=.78*tone+.22*key;tint=2}
        if(m===8){light=.69*tone+.23*key+.22*max(0,ny)+.23*edge;tint=0}
        if(m===9){light=.09+.67*light+.16*edge;tint=2}
        if(m===10){light=tone*(.5+.46*key+.2*edge);tint=1}
        if(m===11){light=min(1,tone);tint=2}
        if(opening&&reveal<1){
          light=min(1,a[q+7])*(1-reveal)+light*reveal;
          if(reveal<.24 || (!tint && reveal<sat(.54+.29*nx-.15*ny)))tint=2;
        }
        if(sweep){
          const flux=paint[k+1],w=seeds[k+2];
          if(flux>0){
            const lit=start===3?.84+.16*w:.31+.69*(start===1?seeds[k]:w);
            light=mix(light,lit,flux);
            if(flux>seeds[k])tint=start===3?0:2;
          }
        }
        const c=round(sat(light)*15)+16*tint,j=counts[c];
        batches[c][j]=x;batches[c][j+1]=y;batches[c][j+2]=paint[k+3];counts[c]+=3;
      }
      for(let c=0;c<48;c++){
        if(!counts[c])continue;
        ctx.fillStyle=colors[c];
        const base=size*(.004+.0021*(c%16)/15),pixels=batches[c];
        for(let i=0;i<counts[c];i+=3){
          const d=base*pixels[i+2];
          ctx.fillRect(pixels[i]-d*.5,pixels[i+1]-d*.5,d,d);
        }
      }
      if(vapor>.005){
        ctx.fillStyle='#ffdda9';
        for(const [offset,w,h,k] of dust){
          const v=(offset+time*(.209+.023*k))%1;
          const x=(k-1)*.185+(.043+v*.085)*sin(v*8.8-1.5*time+k*2.4)+(w-.5)*(.048+v*.083);
          const y=.25+v*.742+.032*sin(v*12+1.58*time+4*k)+(h-.5)*.07;
          const d=size*(.0028+h*.0026);
          ctx.globalAlpha=vapor*sin(PI*v)*(1-.28*v);
          ctx.fillRect(size*(cx+x*scale),size*(cy-y*scale),d,d);
        }
      }
      ctx.globalAlpha=1;
    }
    return {draw,prepare};
  }

  let gl;
  try {gl=canvas.getContext('webgl2',{alpha:true,depth:true,antialias:false,premultipliedAlpha:true})}
  catch {gl=null}
  let renderer=gl?gpu(gl):software(canvas.getContext('2d'));
  canvas.dataset.renderer=gl?'webgl2':'2d';
  let last;
  if(gl){
    canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
    canvas.addEventListener('webglcontextrestored',()=>{
      renderer=gpu(gl);
      if(last)renderer.draw(last);
    });
  }
  resize();
  new ResizeObserver(()=>{
    const previous=size;
    resize();
    if(last&&size!==previous)renderer.draw(last);
  }).observe(canvas);

  // Transfer mesh buffers once. The synchronous make() is still available
  // if the viewer reaches a chapter before it is prepared, or workers are off.
  function preload(){
    let worker, url;
    const cleanup=()=>{
      if(worker)worker.terminate();
      if(url)URL.revokeObjectURL(url);
    };
    const idle=window.requestIdleCallback ?
      cb=>window.requestIdleCallback(cb,{timeout:700}):cb=>setTimeout(cb,45);
    function prepare(i){
      if(gl&&gl.isContextLost())return;
      renderer.prepare(i);
      // Warm the vertex arrays and shader paths for each pair as the worker
      // supplies it. Never paint a test frame once the live camera takes over.
      if(gl && i>0 && !last){
        render(i===1 ? .22 : i-.5);
        last=null;
      }
    }
    function fallback(i=0){
      idle(()=>{
        prepare(i);
        if(i<lastShape)fallback(i+1);
      });
    }
    try{
      const code='const build=('+geometry.toString()+')();'+
        'for(let i=0;i<build.incline.length;i++){const mesh=build.make(i);postMessage({i,mesh},[mesh.buffer])}';
      url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
      worker=new Worker(url);
      worker.onmessage=({data:{i,mesh}})=>{
        shapes[i]??=mesh;
        prepare(i);
        if(i===lastShape)cleanup();
      };
      worker.onerror=()=>{cleanup();fallback()};
    }catch{
      cleanup();
      fallback();
    }
  }
  preload();

  // The scroll glide already ramps velocity. Keep most of each pour linear
  // and round just the ends so a continuous gesture can cross chapters.
  function pourProgress(x){
    const edge=.13;
    if(x<edge)return x*x/(2*edge*(1-edge));
    if(x>1-edge)return 1-(1-x)*(1-x)/(2*edge*(1-edge));
    return (x-edge*.5)/(1-edge);
  }
  function render(position,time=0,px=0,py=0,push=0){
    if(!size)resize();
    if(!size)return;
    const pos=min(lastShape,max(0,position)),start=min(lastShape-1,floor(pos)),end=start+1;
    // Give the fold more scroll travel than the later colour and lighting
    // changes. Both ramps have zero slope at their start and finish.
    const t=start===0
      ? .45*smooth(sat((pos-.02)/.91))+.55*smooth(sat((pos-.55)/.44))
      : pourProgress(pos-start);
    const f=1-t, sweep=4*f*t;
    const lift=start===0?smooth(sat((t-.074)/.165)):1;
    const strength=start===0?t*lift:1;
    const turn=start===0 ? .64*smooth(sat((pos-.25)/.26))*(1-smooth(sat((pos-.51)/.48))) : sweep*.15;
    const bean=start===0?t:start===1?f:0;
    const idle=.076*sin(time*.73)*(1-bean)+.22*sin(time*.47)*bean;
    // Approach the rim in 3D before the photo takes over. Settle gaze and
    // pitch at the crema so reversing a swipe retraces the same close-up.
    const a=((yaw[start]*f+yaw[end]*t)*px*lift+idle*strength+turn)*(1-push)+1.16*push;
    const b=(lift*(incline[start]*f+incline[end]*t-(tilt[start]*f+tilt[end]*t)*py)+.021*sin(time)*strength)*(1-push)+.26*push;
    const framing=.456-.14*max(0,b-.344)-.023*sweep*lift-.047*strength+(start===0 ? .034*lift*(1-t) : 0);
    last={start,t,time,px,py,ca:cos(a),sa:sin(a),cb:cos(b),sb:sin(b),
      // Match the photographed cup's off-centre lip as the straw turns
      // into line with the stream. Keep all 3D points on the original mesh.
      scale:framing*(1-push)+.90*push,
      cx:.5-.01*strength-.05*push,
      cy:.5+.54*push+.01*sin(time*1.35)*strength*(1-push)+(1-lift)*round(sin(time*2.8)*4)/420,
      vapor:start===3?1-smooth(sat(t/.32)):end===3?smooth(sat((t-.79)/.21)):0,
      opacity:start===0?1-smooth(sat((t-.015)/.097)):0};
    renderer.draw(last);
  }
  return {render};
};
