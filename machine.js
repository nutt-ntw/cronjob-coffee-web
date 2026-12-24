// Screen coordinates are measured in a 42 × 33.6 cell grid to match the point cloud.
window.createMachine = function createMachine(hero, sound, reduced, drinks, onBrewed) {
  const $ = sel => hero.querySelector(sel);
  const display = $('.crt canvas'), ctx = display.getContext('2d'), vap = $('.vapor').getContext('2d');
  const stream = $('.stream'), pool = $('.pool');
  const config = {glow:'#ff9f48',duration:3.6};
  const pale = ['#ffe7b0','#ffe3aa'];
  const clock = new Intl.DateTimeFormat('en-GB', {
    hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',timeZone:'Asia/Bangkok'
  });
  let lastFrame=-Infinity, gazeX=0, gazeY=0, selection=0, slot=-1, start=null, ready=false;
  let timer, printedAt;
  const status=$('#brew-status'), run=$('.run'), caption=$('.run span');
  const recommended=[0,1,1];
  function label() {
    const drink=drinks[selection], brewing=start!==null&&!ready;
    caption.textContent=ready?'Brew again':brewing?'Brewing':'Brew '+drink.name;
    run.setAttribute('aria-disabled',String(brewing));
    run.setAttribute('aria-label',caption.textContent+' · '+drink.label);
    status.textContent=ready?'ชง'+drink.label+'เสร็จแล้ว':brewing?'กำลังชง'+drink.label:'';
  }
  function clockTick() {
    const now = clock.format(new Date()), hour = Number(now.slice(0,2));
    const index=hour < 6 || hour >= 18 ? 2 : hour < 12 ? 0 : 1;
    if(index!==slot && start===null) {
      slot=index;
      selection=recommended[slot];
      ready=false;
      printedAt=null;
      label();
    }
  }
  clockTick();
  setInterval(clockTick,1000);

  function pix(x,y,w=1,h=1,c=config.glow){ctx.fillStyle=c;ctx.fillRect(Math.round(x)*10,Math.round(y)*10,w*10,h*10)}
  function heart(x,y,col){
   pix(x+1,y,2,1,col);pix(x+4,y,2,1,col);pix(x,y+1,7,2,col);
   for(let i=1;i<=3;i++)pix(x+i,y+i+2,7-i*2,1,col)
  }
  function santaHat(){
    const red='#f64441', trim='#fff6de';
    pix(16,3,8,1,red);pix(14,4,12,2,red);
    pix(13,6,10,2,red);pix(12,8,12,2,red);
    pix(25,5,3,2,red);pix(27,6,2,2,red);
    pix(12,10,12,2,trim);pix(11,11,14,1,trim);
    pix(27,7,3,3,trim);pix(26,8,5,1,trim);
  }
  function drawCup(t,p,done,hat){
   ctx.clearRect(0,0,420,336);ctx.save();
   const jiggle=p>0&&p<1?Math.round(Math.sin(t*48)*2):0;
   ctx.translate(jiggle,Math.round(Math.sin(t*2.8)*4));
   const dark='#211b17', shade=pale[selection];
   if(p<=0){
     // Restore the original steam before the cup hands off to the 3D scene.
     if(hat>0){ctx.globalAlpha=hat;santaHat()}
     for(let k=0;hat<1&&k<3;k++){
       for(let i=0;i<6;i++){
         ctx.globalAlpha=(1-hat)*(.34+i*.12);
         pix(14+k*5+Math.round(Math.sin(k*1.5+t*3+i*1.1)),4+i,2);
       }
     }
     ctx.globalAlpha=1;
   }else if(p<1){
     for(let i=0;i<4;i++){
       const f=(p*3+i*.25)%1;
       const a=f*5+i*2.25, x=19+Math.sin(a)*12*(1-f), y=2+f*12;
       pix(x,y,3,2,shade);pix(x+1,y-1,2,1,shade);pix(x,y+2,2,1,shade);pix(x+1,y+1,1,1,dark);
     }
   }else heart(16,3,'#ff9187');
   pix(10,12,20,10);pix(11,22,18,2);pix(13,24,14,1);
   pix(30,13,4,2);pix(33,14,2,6);pix(31,19,3,2);pix(30,20,2,2);
   pix(12,13,16,1,dark);pix(8,26,24,1);pix(10,27,20,1);
   const blink=t%4.65>4.43;
   if(done){for(let i of [14,23]){pix(i,18,1,1,dark);pix(i+1,17,2,1,dark);pix(i+3,18,1,1,dark)}}
   else for(let x of [15,23])pix(x+gazeX,blink?19:16+gazeY,2,blink?1:3,dark);
   pix(18,20,1,1,dark);pix(21,20,1,1,dark);pix(19,21,2,1,dark);
   pix(13,20,2,1,'#f99b83');pix(25,20,2,1,'#f99b83');
   if(p<=0 || done){
     for(const [x,y,k] of [[6,15,0],[31,7,1.8],[36,23,3.6]]){
       ctx.globalAlpha=(p<=0 && x===31)?1-hat:1;
       let r=1+Math.round(Math.sin(t*2.1+k)*.97);
       pix(x-r,y,r*2+1,1,shade);pix(x,y-r,1,r*2+1,shade)
     }
   }
   if(p>0&&p<1){
     pix(8,30,26,1,'#613719');pix(8,30,Math.ceil(p*26),1);
   }
   ctx.restore();
  }
  function drawSteam(t,k){
   vap.clearRect(0,0,308,200);
   if(!k)return;
   vap.lineCap='round';
   for(let j=0;j<3;j++){
    for(let i=0;i<50;i++){
     const a=i/50,phase=a*7-t*2.8+j*1.33;
     const x=154+(j-1)*(26+42*a)+(5+17*a)*Math.sin(phase), y=192-i*3.4;
     vap.fillStyle='rgba(255,249,222,'+(k*(.065+.025*Math.cos(phase))*(1-a))+')';
     vap.beginPath();vap.arc(x,y,4+a*9,0,Math.PI*2);vap.fill();
    }
   }
  }

  function brew(choice) {
    if(hero.classList.contains('working')&&!Number.isInteger(choice))return;
    if(Number.isInteger(choice))selection=choice;
    clearTimeout(timer);
    printedAt=null;
    lastFrame=-Infinity;
    start=performance.now();
    ready=false;
    hero.classList.toggle('milk',selection===1);
    hero.classList.add('working');
    label();
    if(!reduced.matches)sound.brew(config.duration);
    // Brewing continues while the user looks at another scene. Only the
    // machine scene can open the finished slip automatically.
    timer=setTimeout(finish,reduced.matches?0:config.duration*1000);
    render(start,0,0);
  }

  function finish(){
    ready=true;
    printedAt=clock.format(new Date());
    hero.classList.remove('working');
    label();
    render(performance.now(),gazeX,gazeY);
    onBrewed(drinks[selection],printedAt);
  }

  function render(now,x,y,tracking=false,hat=1) {
    // Idle pixels change discretely, independently of the scroll animation.
    if(!tracking && start===null && now-lastFrame<60 && !reduced.matches) return;
    lastFrame=now;
    const t=reduced.matches ? 0 : now/1000;
    gazeX=x; gazeY=y;
    const elapsed=start===null?0:(now-start)/1000;
    const p=start===null?0:reduced.matches||ready?1:Math.min(1,elapsed/config.duration);
    if(ready && (elapsed>config.duration+2.6 || reduced.matches)) start=null;
    drawCup(t,p,ready&&p===1,hat);
    const pour=p>.21&&p<.9?Math.min(1,(p-.21)*18,(.9-p)*15):0;
    stream.style.transform='scale('+(.92+Math.sin(t*30)*.1)+','+pour+')';
    pool.style.transform='scale('+(ready?1:Math.min(1,Math.max(0,(p-.26)*1.62)))+')';
    const steam = start===null || reduced.matches || selection===1 ? 0 : Math.min(1, Math.max(0,(p-.45)*2), Math.max(0,config.duration+2.6-elapsed));
    drawSteam(t,steam);
  }
  return {brew,render,time:()=>clock.format(new Date()),drink:()=>drinks[selection],printedAt:()=>printedAt};
};
