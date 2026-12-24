// The page's animation loop owns timing, visibility and reduced motion.
window.createSnowfall = function createSnowfall(canvas) {
  const ctx=canvas.getContext('2d'), turn=2*Math.PI, pad=12;
  const crystal=new Path2D();
  for(let i=0;i<6;i++){
    const a=i*turn/6, x=Math.cos(a), y=Math.sin(a);
    crystal.moveTo(0,0);
    crystal.lineTo(x,y);
    for(const side of [-.26,.26]){
      crystal.moveTo(.55*x,.55*y);
      crystal.lineTo(.8*x-side*y,.8*y+side*x);
    }
  }

  // Layered depths, with a few larger crystals. Keep positions relative to
  // the viewport so rotating a phone does not randomise the whole scene.
  const flakes=[];
  let w=0,h=0,ratio=0,last=null,elapsed=0,frozen=false,art;
  function resize(width,height,box){
    art=box;
    if(!width || !height)return;
    const dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(2400000/(width*height)));
    if(width===w && height===h && dpr===ratio)return;
    w=width;h=height;ratio=dpr;
    canvas.width=Math.round(w*dpr);
    canvas.height=Math.round(h*dpr);
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    ctx.lineCap='round';
    frozen=false;
    const count=Math.max(32,Math.min(160,Math.round(w*h/6800)));
    flakes.length=Math.min(flakes.length,count);
    for(let i=flakes.length;i<count;i++){
      const star=i%19===2, depth=star ? .65+Math.random()*.35:Math.random();
      flakes.push({
        x:(i*.75488+Math.random()*.08)%1, y:(i*.56984+Math.random()*.08)%1,
        phase:Math.random()*turn, depth, star,
        r:star?6+Math.random()*4:.85+depth*depth*2.35,
        speed:12+depth*24+Math.random()*8,
        tint:!star && i%5===0?'#67978d':'#fff'
      });
    }
  }

  // Fade flakes softly over the two faces. Coordinates are relative to the
  // artboard, so the clear areas follow the machine on portrait screens.
  function cover(x,y){
    const u=(x-art.left)/art.width, v=(y-art.top)/art.width;
    const crt=((u-.4735)/.20)**2+((v-.2455)/.16)**2;
    const toy=((u-.84)/.135)**2+((v-.724)/.106)**2;
    return Math.max(0,Math.min(1,(1-Math.min(crt,toy))*1.6));
  }
  function render(now,still,home){
    if(!w || (still && frozen))return;
    // Bound the first step after opening a receipt or switching tabs.
    const dt=still||last===null?0:Math.min(.05,Math.max(0,(now-last)/1000));
    last=still?null:now;
    frozen=still;
    elapsed+=dt;
    const wind=4+5*Math.sin(elapsed*.34);
    ctx.clearRect(0,0,w,h);
    for(const f of flakes){
      const sway=Math.sin(elapsed*(.52+f.depth*.37)+f.phase);
      f.x=(1+f.x+dt*(wind+sway*(5+f.depth*11))/(w+2*pad))%1;
      f.y=(f.y+dt*f.speed/(h+2*pad))%1;
      const x=f.x*(w+2*pad)-pad, y=f.y*(h+2*pad)-pad;
      const visibility=home ? 1-home*cover(x,y):1;
      if(!visibility)continue;
      if(f.star){
        ctx.save();
        ctx.globalAlpha=visibility;
        ctx.translate(x,y);
        ctx.rotate(f.phase+sway*.28);
        ctx.scale(f.r,f.r);
        ctx.strokeStyle='rgba(255,255,255,.92)';
        ctx.lineWidth=.16;
        ctx.stroke(crystal);
        ctx.restore();
      }else{
        ctx.beginPath();
        ctx.arc(x,y,f.r,0,turn);
        ctx.fillStyle=f.tint;
        ctx.globalAlpha=visibility*(f.tint==='#fff' ? .45+.47*f.depth:.16);
        ctx.fill();
        ctx.globalAlpha=1;
      }
    }
  }
  return {resize,render};
};
