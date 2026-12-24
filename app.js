(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  const mix = (a,b,t) => a+(b-a)*t;
  function smooth(a,b,x) {
    const t=clamp((x-a)/(b-a));
    return t*t*(3-2*t);
  }

  // Fill in the real shop details together before publishing the address.
  const shop={area:'',hours:'',mapUrl:''};
  if(shop.area && shop.hours && shop.mapUrl.startsWith('https://')){
    $('.visit .area').textContent=shop.area;
    $('.visit .hours').textContent=shop.hours;
    $('.visit a').href=shop.mapUrl;
    $('.visit').hidden=false;
  }

  // All customer-facing drink choices, including the machine, use this list.
  const drinks = [
    {
      key:'americano', tag:'Americano', kind:'อเมริกาโน่', name:'Americano', label:'อเมริกาโน่', price:55,
      notes:'ช็อตกาแฟกับน้ำเปล่า<br>หอมโกโก้ ปลายหวานแบบน้ำตาลอ้อย',
      detail:'เอสเปรสโซ 36 กรัม · น้ำ 120 มล.',
      recipe:'เติมน้ำร้อนลงในแก้ว แล้วค่อย ๆ รินช็อตกาแฟตามลงไป คนเบา ๆ ก่อนจิบ'
    },{
      key:'latte', tag:'Latte', kind:'ลาเต้', name:'Latte', label:'ลาเต้', price:65,
      notes:'เอสเปรสโซกับนมสด<br>นุ่ม หอมถั่วคั่ว มีรสหวานจากนม',
      detail:'เอสเปรสโซ 36 กรัม · นมสด 150 มล. · น้ำแข็ง',
      recipe:'เทนมสดลงในแก้ว ใส่น้ำแข็งแล้วค่อย ๆ รินช็อตกาแฟลงบนนมให้เห็นชั้นสี คนให้เข้ากันก่อนจิบ'
    }
  ];
  const scenes = [
    {
      key:'bean', tag:'Bean', kind:'เมล็ดกาแฟ', name:'Doi Chang', label:'เมล็ดกาแฟ', action:'เรื่องของเมล็ด',
      notes:'เมล็ดกาแฟจากดอยช้าง เชียงราย<br>คั่วกลาง หวานคล้ายน้ำตาลอ้อย',
      detail:'อาราบิก้าคั่วกลาง หอมถั่วอบและโกโก้',
      recipe:'ลองจิบอเมริกาโน่ตอนกาแฟอุ่นลง รสหวานแบบน้ำตาลอ้อยจะชัดขึ้น'
    },{
      key:'grind', tag:'Grind', kind:'เตรียมช็อต', name:'The Grind', label:'ด้ามชงกาแฟ', action:'วิธีเตรียมช็อต',
      notes:'บดกาแฟสดทีละแก้ว<br>สกัดช็อตแรกใน 28 วินาที',
      detail:'กาแฟ 18 กรัม · ช็อต 36 กรัม · 28 วินาที',
      recipe:'เกลี่ยผงกาแฟให้ทั่วตะแกรง กดให้เรียบ แล้วสกัดช็อตเดียวกันนี้เป็นฐานของทั้งอเมริกาโน่และลาเต้'
    },
    ...drinks
  ];
  const countLabel=i=>[i+1,scenes.length].map(n=>String(n).padStart(2,'0')).join(' / ');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const sound = window.coffeeSound;
  const stage=$('.stage'), journey=$('.journey'), intro=$('.intro'), hud=$('.hud');
  const cards=$('.cards'), selector=$('.selector'), rail=$('.rail'), labLink=$('.links a');
  const visual=$('.visual'), hardware=$('.hardware'), portal=$('.porthole'), sun=$('.sun');
  const winter=$('.winter'), snow=$('#snowfall'), snowfall=window.createSnowfall(snow);
  const lens=$('.lens'), glass=$('.glass');
  const screen=$('.crt'), sculpture=$('#sculpture');
  const story=$('.story'), figure=$('.story figure'), shot=$('.shot'), photo=$('.story img');
  const mast=$('.mast'), art=$('.art'), nextButton=$('#next');
  const schedule=story.querySelector('.eyebrow span');
  const storyLines=[
    ['.eyebrow',0],['h2',.045],['.prose',.112],['.menu-open',.175],['.visit',.175]
  ].map(([selector,delay])=>({el:story.querySelector(selector),delay}));
  const receipt=$('#receipt'), content=$('.receipt-content'), audio=$('#sound');
  const toggle=$('.mobile-menu'), dropdown=$('#mobile-nav');
  const machine=window.createMachine(stage,sound,reduced,drinks,onBrewed);
  const cloud=window.createRoastCloud(sculpture);
  const first=1.48, total=first+scenes.length-1;
  let h, range, box, frame, pendingBrew=null, current=-1, position=0, shape=0;
  let frameId=0, lastTime=0, mx=0, my=0, tx=0, ty=0, refresh=true;
  let inLab=false, speed=0, cameraProgress=0;
  // The image and particle canvas share the centre of the glass on the product.
  const crt={x:.4735,y:.2455,width:.376};
  const handoffStart=.14, handoffEnd=.265, labAt=.548;
  // Timers also reset the still highlights shown with reduced motion.
  function winterAction(button,effect,duration){
    let timer=0;
    function reset(){
      if(!timer)return;
      clearTimeout(timer);
      timer=0;
      button.classList.remove(effect);
    }
    function play(){
      if(position>.02 || winter.inert || receipt.open || timer)return;
      button.classList.add(effect);
      timer=setTimeout(reset,duration);
    }
    button.onclick=play;
    return {play,reset};
  }
  const snowman=winterAction($('.snowman'),'happy',1450);
  const tree=winterAction($('.pine'),'lit',2550);
  // Follow the actual star flare, including any pause, without a second clock.
  $('.starlight').onanimationstart=event=>{
    if(event.animationName==='crown')snowman.play();
  };
  $('#year').textContent=new Date().getFullYear();
  audio.onclick=()=>{
    const active=sound.enable(!sound.enabled);
    audio.setAttribute('aria-pressed',String(active));
    audio.setAttribute('aria-label',active?'ปิดเสียง':'เปิดเสียง');
    $('.sound-label').textContent=active?'Sound on':'Sound off';
    if(active) sound.toggle();
  };

  function nav(open) {
    dropdown.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'ปิดเมนูนำทาง':'เปิดเมนูนำทาง');
  }
  toggle.onclick=()=>nav(dropdown.hidden);
  document.addEventListener('pointerdown',e=>{
    if(!dropdown.hidden && !e.target.closest('#mobile-nav,.mobile-menu'))nav(false);
  });
  matchMedia('(max-width:740px)').addEventListener('change',()=>nav(false));

  // Each still frame has a real scroll position. Beyond Our Story, reading
  // and scrolling are completely native, including access to the footer.
  let stops=[], unit=1, lastY=0, gesture=null, glide=null, viewportHeight=0;
  let touching=false, dragging=false;
  const pageY=()=>Math.max(0,window.scrollY);
  const storyStart=()=>stops[stops.length-1];

  function destination(y,start,velocity){
    if(y>=storyStart()-1)return y;
    const index=stops.findIndex(stop=>stop>=y);
    if(index<=0)return 0;
    const a=stops[index-1], b=stops[index];
    // Count a small deliberate stroke or a quicker flick, but ignore a
    // resting finger's jitter. Hysteresis near a landing is independent.
    const threshold=clamp(.018*h,12,16)-3*smooth(.28,1.35,Math.abs(velocity));
    const margin=clamp(.06*h,24,54);
    // A short intentional swipe completes one scene. When a longer fling
    // already passed a stop, choose the closest one without skipping ahead.
    // A second swipe can start a few pixels before the previous landing.
    if(start>=a-margin && start<=b+margin && Math.abs(y-clamp(start,a,b))>=threshold){
      return y>start?b:a;
    }
    return y-a<b-y?a:b;
  }
  function settleAt(y,velocity=0,focus=null){
    gesture=null;
    const to=y/unit, distance=Math.abs(to-position), dir=Math.sign(to-position);
    const opening=Math.min(to,position)<first-.01 && Math.max(to,position)<first+.02;
    const finale=Math.max(to,position)>total+.01 && Math.min(to,position)>=total-.05;
    const fraction=distance/(opening?first:1);
    const impulse=smooth(.1,2.5,dir*velocity);
    // The CRT gets a longer tracking shot than the remaining pours. Scale the
    // remaining time by the distance left and the speed at release.
    const full=(finale?1.32:opening?1.22:.94)-impulse*(finale ? .22 : opening ? .19 : .16);
    const duration=Math.min(1.68,full*Math.sqrt(Math.min(1,fraction))+
      .15*Math.max(0,fraction-1));
    const initial=Math.max(0,speed*dir);
    const seconds=Math.max(.12,Math.min(duration,initial>0?distance*1.95/initial:Infinity));
    const v0=distance?Math.min(1.95,initial*seconds/distance):0;
    glide={start:pageY(),end:y,from:position,to,elapsed:0,seconds,v0,focus};
    request();
  }
  // Integrate a smooth velocity ramp rather than starting a new ease from
  // zero at release. The area under the curve is exactly one scene.
  function travel(g,dt){
    g.elapsed+=Math.min(dt,1/24);
    if(g.elapsed>=g.seconds || reduced.matches || g.to===g.from){
      speed=0;
      return g.to;
    }
    const t=g.elapsed/g.seconds, a=.24, b=.38;
    const cruise=(1-g.v0*a/2)/(1-(a+b)/2);
    const ramp=q=>q*q*q*(1-q*.5);
    let s;
    if(t<a){
      s=g.v0*t+(cruise-g.v0)*a*ramp(t/a);
    }else if(t>1-b){
      s=1-cruise*b*ramp((1-t)/b);
    }else{
      s=g.v0*a/2+cruise*(t-a/2);
    }
    const next=mix(g.from,g.to,s);
    speed=(next-position)/Math.max(dt,.001);
    return next;
  }
  function trackScroll(){
    // Rotation can clamp the page before ResizeObserver runs. Preserve
    // the previous reading offset instead of treating that clamp as input.
    if(window.innerHeight!==viewportHeight)measure();
    const y=pageY(), prev=lastY;
    if(y===prev)return;
    lastY=y;
    glide=null;
    if(y>=storyStart()-1 || receipt.open){
      gesture=null;
      if(y>=storyStart()-1)pendingBrew=null;
    }else{
      const now=performance.now();
      // Only count motion inside the lab. Native reading above this
      // boundary can produce one big wheel event or many tiny ones.
      const origin=Math.min(prev,storyStart());
      if(!gesture)gesture={start:origin,peak:origin};
      const {start,peak}=gesture;
      const dir=Math.sign(peak-start);
      if(dir*(y-peak)<-9){gesture.start=peak;gesture.velocity=0}
      if(dir===0 || dir*(y-peak)>0 || gesture.start===peak)gesture.peak=y;
      const ms=clamp(now-(gesture.time??(now-16)),6,120);
      const instant=clamp((y-origin)/ms,-4,4);
      gesture.velocity=mix(gesture.velocity??instant,instant,1-Math.exp(-ms/42));
      gesture.time=now;
      gesture.until=now+mix(84,52,smooth(.15,2,Math.abs(gesture.velocity)));
    }
    request();
  }
  function interrupt(){
    if(glide){
      const resume=glide.end, focus=glide.focus;
      glide=null;
      lastY=pageY();
      // Scroll pixels can lead the optical zoom. Apply the next delta to
      // what is on screen so a reversal never moves the lens farther in.
      gesture={start:lastY,peak:lastY,resume,focus,cameraGap:position*unit-lastY};
    }
    if(gesture)gesture.until=performance.now()+68;
    request();
  }
  // Do not pull the page away from a held touch or a scrollbar drag.
  function touch(e){
    touching=e.touches.length>0;
    interrupt();
  }
  for(const type of ['touchstart','touchend','touchcancel']){
    window.addEventListener(type,touch,{passive:true});
  }
  window.addEventListener('wheel',e=>{
    if(e.deltaY&&!e.ctrlKey&&!receipt.open)interrupt();
  },{passive:true});
  window.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch'){dragging=true;interrupt()}
  },{passive:true});
  function release(){
    if(dragging){dragging=false;interrupt()}
  }
  for(const type of ['pointerup','pointercancel','blur']){
    window.addEventListener(type,release,{passive:true});
  }
  window.addEventListener('keydown',e=>{
    if(!receipt.open&&['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))interrupt();
  });

  function jump(y,focus) {
    pendingBrew=null;
    nav(false);
    settleAt(y,0,focus);
  }
  function go(i,focus) {
    sound.tick();
    jump(stops[clamp(i+1,0,stops.length-1)],focus);
  }
  const sceneFor=hash=>scenes.findIndex(scene=>'#'+scene.key===hash);
  function navigate(hash){
    const index=sceneFor(hash);
    if(hash==='#story')go(scenes.length,story);
    else if(index>=0)go(index,slides[index]);
    else go(-1,intro);
  }
  all('a[href^="#"]').forEach(a=>a.onclick=e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    if(location.hash!==a.hash)history.pushState(null,'',a.hash);
    navigate(a.hash);
  });
  window.addEventListener('popstate',()=>navigate(location.hash));
  const advance=()=>go(current+1,current===scenes.length-1?story:null);
  nextButton.onclick=advance;
  $('#prev').onclick=()=>go(current-1);
  const chapters=scenes.map((item,i)=>{
    const btn=document.createElement('button');
    btn.textContent=item.tag;
    btn.setAttribute('aria-label',item.tag+' · '+item.kind);
    btn.onclick=()=>go(i);
    $('.chapters').append(btn);
    return btn;
  });
  const slides=scenes.map((item,i)=>{
    const card=document.createElement('article');
    card.className='slide '+item.key;
    const title=item.name.split(' ').map((word,n)=>n?'<span>'+word+'</span>':word).join(' ');
    card.tabIndex=-1;
    card.inert=true;
    card.innerHTML='<div class="kind"><em>'+countLabel(i)+'</em>'+item.kind+'</div>'+
      '<h2 lang="en">'+title+'</h2>'+
      '<p class="notes">'+item.notes+'</p>'+
      '<div class="recipe-line"><button class="show-recipe" aria-haspopup="dialog">'+
      (item.action||'ดูสูตรชง')+' <span aria-hidden="true">+</span></button>'+
      (item.price?'<span class="price">฿'+item.price+'</span>':'')+'</div>';
    card.querySelector('button').onclick=()=>showRecipe(i);
    cards.append(card);
    return card;
  });

  function showSlip(title, markup,printedAt) {
    sound.tick();
    $('#receipt-title').textContent=title;
    $('.receipt-time').textContent='BKK / '+(printedAt||machine.time());
    content.innerHTML=markup;
    if(!receipt.open) receipt.showModal();
    receipt.scrollTop=0;
    $('.close').focus({preventScroll:true});
  }
  function showMenu() {
    if(!dropdown.hidden){nav(false);toggle.focus({preventScroll:true})}
    const rows=drinks.map(s=>
      '<button class="drink" data-detail="'+scenes.indexOf(s)+'"><span>'+s.name+'</span><span>฿'+s.price+'</span><small>'+s.label+'</small></button>'
    ).join('');
    const time=machine.printedAt();
    const lastSlip=time ? '<button class="order" data-detail="'+scenes.indexOf(machine.drink())+'" data-receipt="'+time+'">ดูใบเสร็จล่าสุด <svg class="arrow" aria-hidden="true"><use href="#arrow"/></svg></button>' : '';
    showSlip('Brew menu',rows+lastSlip+'<button class="order" data-scene="0">ดูเมล็ดกาแฟที่ใช้ <svg class="arrow"><use href="#arrow"/></svg></button>');
  }
  function showRecipe(i,printedAt) {
    const s=scenes[i];
    const drinkIndex=drinks.indexOf(s);
    const brewOption=drinkIndex>=0&&!printedAt ? '<button class="order" data-brew="'+drinkIndex+'">ลองชงที่เครื่อง <span>↵</span></button>' : '';
    const destinationIndex=drinkIndex<0?i+1:i;
    const label=i===0?'ดูวิธีเตรียมช็อต':i===1?'ดูอเมริกาโน่':
      current===i&&inLab&&pageY()<=range+1?'กลับไปดูแก้วนี้':'ดูแก้วนี้ใน Brew Lab';
    showSlip(s.name,
      (printedAt?'<p class="brewed">ชงเสร็จแล้ว · Merry Christmas!</p>':'')+
      '<div class="recipe-notes">'+(s.price?'<span class="price">฿'+s.price+'</span>':'')+
      '<p>'+s.label+'</p><p>'+s.detail+'</p><p>'+s.recipe+'</p></div>'+
      '<button class="order highlight" data-scene="'+destinationIndex+'">'+label+' <svg class="arrow"><use href="#arrow"/></svg></button>'+
      brewOption+'<button class="order" data-menu>เมนูทั้งหมด <span>≡</span></button>',printedAt);
  }
  function onBrewed(drink,time){
    if(!receipt.open && !document.hidden && position<.07 && !gesture && !glide && dropdown.hidden){
      showRecipe(scenes.indexOf(drink),time);
    }
  }
  all('.menu-open').forEach(el=>el.onclick=showMenu);
  receipt.addEventListener('close',request);
  $('.close').onclick=()=>receipt.close();
  receipt.onclick=e=>{
    if(e.target===receipt){receipt.close();return}
    const button=e.target.closest('button');
    if(!button)return;
    const d=button.dataset;
    if('detail' in d) showRecipe(Number(d.detail),d.receipt);
    if('menu' in d) showMenu();
    if('scene' in d){receipt.close();go(Number(d.scene))}
    if('brew' in d){
      receipt.close();
      brewAtHome(Number(d.brew));
    }
  };

  // Queue the selected recipe until the machine is back in view.
  function brewAtHome(choice) {
    if(window.scrollY<2 && position<.07)machine.brew(choice);
    else {
      jump(0);
      pendingBrew={choice};
    }
  }
  $('.run').onclick=$('.power').onclick=()=>brewAtHome();
  document.addEventListener('keydown',e=>{
    if(receipt.open||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
    if(e.key==='Escape'&&!dropdown.hidden){nav(false);toggle.focus({preventScroll:true})}
    if(!inLab && e.key==='Enter'&&!e.target.closest('a,button'))brewAtHome();
    if(inLab && dropdown.hidden){
      if(e.key==='ArrowRight' && pageY()<=range+1)advance();
      if(e.key==='ArrowLeft' && pageY()<=storyStart()+1){
        if(pageY()>range+1)go(scenes.length-1,slides.at(-1));
        else go(current-1);
      }
    }
  });
  function select(i) {
    if(i===current)return;
    if(current!==-1 && !reduced.matches && inLab)sound.morph(i+1);
    current=i;
    sculpture.setAttribute('aria-label',scenes[i].label+'สามมิติ');
    $('.mobile-current .counter').textContent=countLabel(i);
    const last=i===scenes.length-1;
    nextButton.setAttribute('aria-label',last?'ถัดไป · Our Story':'ถัดไป');
    nextButton.classList.toggle('to-story',last);
    $('.mobile-current strong').textContent=scenes[i].name;
    chapters.forEach((el,n)=>{
      el.setAttribute('aria-pressed',String(n===i));
      slides[n].inert=n!==i;
    });
  }
  function measure(){
    const oldRange=range, oldH=h, readingOffset=lastY-storyStart();
    const oldStop=stops.findIndex(stop=>Math.abs(stop-lastY)<1);
    const destinationIndex=glide?stops.findIndex(stop=>Math.abs(stop-glide.end)<1):-1;
    viewportHeight=window.innerHeight;
    const maxY=document.documentElement.scrollHeight-viewportHeight;
    h=stage.clientHeight;
    range=Math.max(1,journey.offsetHeight-h);
    unit=range/total;
    stops=[0,...scenes.map((_,i)=>(first+i)*unit),
      Math.min(range+h,maxY)];
    if(oldRange!==range || oldH!==h){
      lastY=pageY();
      // Keep the same movie frame and destination through a rotation.
      // The start and end pixels change, but scene coordinates do not.
      const anchored=destinationIndex>=0 ? position*unit : readingOffset>=-1
        ? Math.min(storyStart()+Math.max(0,readingOffset),maxY)
        : stops[oldStop];
      if(anchored!=null && !gesture && Math.abs(anchored-lastY)>1){
        window.scrollTo({top:anchored,behavior:'instant'});
        lastY=pageY();
      }
      if(destinationIndex>=0){
        glide.start=glide.from*unit;
        glide.end=stops[destinationIndex];
        glide.to=glide.end/unit;
      }else{
        glide=null;
        gesture=lastY<storyStart() && !stops.some(s=>Math.abs(s-lastY)<1)
          ? {start:lastY,peak:lastY,until:performance.now()+100}:null;
      }
      refresh=true;
    }
    // Measure only the stationary layout boxes. Their animated children
    // never participate in geometry reads, even during a resize.
    const origin=visual.getBoundingClientRect();
    box={left:origin.left,top:origin.top-stage.getBoundingClientRect().top,width:origin.width};
    snowfall.resize(stage.clientWidth,h,box);
    const rect=figure.getBoundingClientRect();
    const w=rect.width, height=rect.height||figure.offsetHeight;
    frame={w,height,diameter:Math.min(w,height),
      dx:rect.left+w/2-(box.left+box.width/2),
      dy:rect.top-story.getBoundingClientRect().top+height/2-(box.top+box.width/2)};
    refresh=true;
    request();
  }
  function point(e){
    if(reduced.matches)return;
    const x=(e.clientX-box.left)/box.width;
    tx=clamp((x-mix(crt.x,.5,cameraProgress))*2,-1,1);
    ty=clamp(((e.clientY-box.top)/box.width-mix(crt.y,.5,cameraProgress))*2,-1,1);
  }
  function resetPointer(){tx=ty=0}
  window.addEventListener('pointermove',point,{passive:true});
  document.documentElement.addEventListener('pointerleave',resetPointer);
  window.addEventListener('pointercancel',resetPointer);
  window.addEventListener('pointerup',e=>{if(e.pointerType==='touch')resetPointer()});
  visual.addEventListener('pointerdown',e=>{
    if(!inLab)return;
    visual.setPointerCapture(e.pointerId);
    point(e);
  });

  // A heading leaves while the previous details are still legible. Derive
  // every line from the same camera clock so a reversal rewinds the stagger.
  const introRows=['h1','.tagline','.actions'].map(s=>intro.querySelector(s));
  const copyRows=slides.map(el=>[
    ['.kind',0],['h2',.012],['.notes',.132],['.recipe-line',.198]
  ].map(([selector,lag])=>({el:el.querySelector(selector),lag})));
  function reveal(el,alpha,dy=0,dx=0){
    el.style.opacity=alpha;
    el.style.transform=dx||dy?'translate3d('+dx+'px,'+dy+'px,0)':'none';
  }
  function updateCopy(u,still){
    const progress=clamp(u/first);
    const home=still?!inLab:progress<.72;
    intro.style.visibility=home?'visible':'hidden';
    if(home)introRows.forEach((el,i)=>{
      const fade=still?0:smooth(.35,.585,progress-.045*i);
      reveal(el,1-fade,-20*fade);
    });
    for(let i=0;i<slides.length;i++){
      const distance=u-first-i, el=slides[i];
      const enabled=still?inLab&&current===i:distance>-.6&&distance<.68;
      if(!enabled){
        el.style.visibility='hidden';
        continue;
      }
      el.style.visibility='visible';
      el.style.opacity=1;
      for(const line of copyRows[i]){
        // Title and label travel as one group, then notes and action.
        const lag=line.lag;
        const enter=still?1:smooth(.41+lag,.66+lag,1+distance);
        const exit=still?0:smooth(.24+lag,.47+lag,distance);
        reveal(line.el,enter*(1-exit),20*(1-enter-exit));
      }
    }
  }

  // The final drink and photograph share an aperture, not two separate
  // scroll animations. The same projection runs in reverse when swiping up.
  let lastStory=-1;
  function composeStory(p){
    if(p===lastStory&&!refresh)return;
    lastStory=p;
    const {w,height,diameter,dx,dy}=frame;
    const depart=smooth(0,.31,p);
    const shift=smooth(.075,.85,p);
    const expand=smooth(.31,.88,p);
    const develop=smooth(.18,.465,p);
    const retreat=1-.135*smooth(0,.45,p);
    const dip=h*.044*Math.sin(Math.PI*shift);
    const full=p===1;
    const move=(x,y,scale)=>'translate3d('+x+'px,'+y+'px,0) scale('+scale+')';

    // Fade the UI away from the centre, keep the moving lens opaque until
    // the photo fills it, then stop drawing the particle canvas entirely.
    reveal(mast,1-depart,-16*depart);
    reveal(rail,1-depart,18*depart);
    reveal(cards,1-depart,-24*depart);
    snow.style.setProperty('--scene-opacity',1-depart);
    art.style.transform=p===0?'none':move(dx*shift,dy*shift+dip,retreat);
    sculpture.style.transform=p===0?'none':'scale('+(1-.33*smooth(0,.34,p))+')';
    // Expose the espresso through dark glass instead of double-exposing
    // the iced drink and the ceramic cup. The rim outlasts the particles.
    sculpture.style.opacity=1-smooth(.095,.31,p);
    art.style.opacity=1-smooth(.36,.5,p);
    stage.style.visibility=full?'hidden':'visible';
    story.style.visibility=develop?'visible':'hidden';
    story.inert=!full;
    // In the rest pose the photograph is plain CSS, with no mask or zoom.
    // Clip a square out of its centre to match the incoming round window.
    if(develop){
      const scale=mix(.902*box.width*retreat/diameter,1,expand);
      const insetY=(height-diameter)*.5*(1-expand);
      const insetX=(w-diameter)*.5*(1-expand);
      const radius=mix(diameter/2,16,expand);
      shot.style.opacity=develop;
      const left=dx*(shift-1), top=dy*(shift-1)+dip;
      shot.style.transform=full?'none':move(left,top,scale);
      shot.style.clipPath=full?'none':'inset('+insetY+'px '+insetX+'px round '+radius+'px)';
      photo.style.transform=full?'none':move(0,height*.07*(1-expand),1+.28*(1-expand));
      // Keep the typesetting outside the moving edge, even on landscape
      // phones and wide tablets where the final frame is nearly square.
      const stacked=Math.abs(dy)>Math.abs(dx);
      const pushX=stacked||full?0:Math.max(0,left+(w/2-insetX)*scale-w/2);
      const pushY=!stacked||full?0:Math.max(0,top+(height/2-insetY)*scale-height/2);
      schedule.style.transform=pushX?'translateX('+(-pushX)+'px)':'none';
      for(const {el,delay} of storyLines){
        const a=smooth(.56+delay,.81+delay,p);
        reveal(el,a,pushY+14*(1-a),pushX);
      }
    }
  }

  // A single optical push into the real CRT. The camera keeps moving past the
  // bezel while the subject eases to its final framing inside the aperture.
  let lastCamera=-1;
  function camera(p){
    if(p===lastCamera && !refresh)return;
    lastCamera=p;
    const travel=smooth(0,.81,p);
    const zoom=1+2.36*travel*(.70+.30*travel);
    const center=smooth(0,.735,p);
    cameraProgress=center;
    const x=(.5-crt.x)*100, y=(.5-crt.y)*100;
    const iris=smooth(0,.173,p);
    const transfer=smooth(handoffStart,handoffEnd,p);
    const tone=smooth(.54,.805,p);
    // The foreground toys leave the frame on the same camera path as the
    // machine. Drive this from progress so even a reversed swipe stays in sync.
    const exit=smooth(.01,.26,p);
    // Keep the current pose through the fade, then retire both buttons.
    if(winter.inert!==(exit===1)){
      winter.inert=exit===1;
      if(winter.inert){snowman.reset();tree.reset()}
    }
    winter.style.opacity=1-exit;
    winter.style.visibility=exit===1?'hidden':'visible';
    winter.style.transform=exit?'scale('+(1+.46*exit)+')':'none';
    snow.style.setProperty('--snow-opacity',1-.78*smooth(.05,.55,p));
    lens.style.clipPath='circle('+mix(65,45.1,iris)+'% at 50% 50%)';
    sun.style.transform='scale('+(1+.036*iris)+')';
    hardware.style.transform='translate3d('+x*center+'%,'+y*center+'%,0) scale('+zoom+')';
    // The product stays opaque. Only conceal it when the dark glass fills the lens.
    hardware.style.visibility=tone===1?'hidden':'visible';
    glass.style.opacity=tone;
    screen.style.opacity=1-smooth(.48,1,transfer);
    portal.style.opacity=smooth(0,.75,transfer);
    portal.style.visibility=transfer>0?'visible':'hidden';

    // Match the mug pixel for pixel at first. A differentiable minimum avoids
    // a hard change of speed when the subject reaches the size of the circle.
    const diameter=.902;
    const physical=crt.width*zoom;
    const knee=.32;
    const overlap=Math.max(0,knee-Math.abs(diameter-physical));
    const size=Math.min(diameter,physical)-overlap*overlap/(4*knee);
    portal.style.transform='translate3d('+x*(center-1)+'%,'+y*(center-1)+'%,0) scale('+size+')';
  }

  function timeline(u){
    const still=reduced.matches;
    const p=clamp(u/first);
    const lab=p>=labAt;
    if(lab!==inLab || refresh){
      if(lab&&!inLab&&!refresh&&!still)sound.enter();
      inLab=lab;
      intro.inert=hardware.inert=hud.inert=lab;
      cards.inert=selector.inert=!lab;
      stage.classList.toggle('in-lab',lab);
      labLink.classList.toggle('active',lab);
    }
    const raw=clamp(u-first,0,scenes.length-1);
    select(Math.round(raw));
    shape=still?(lab?current+1:0):p<1?
      clamp((p-.235)/.765):1+raw;
    rail.style.setProperty('--progress',p<1?p/scenes.length:(1+raw)/scenes.length);
    camera(still?Number(lab):p);
  }

  // Exact critically damped response to the latest native scroll position.
  // A coarse wheel step eases in and out. Reversing never overshoots the target.
  function follow(target,dt) {
    if(glide)return travel(glide,dt);
    const d=target-position;
    if(refresh||reduced.matches||Math.abs(d)<.000075){
      speed=0;
      return target;
    }
    if(d*speed<0)speed=0;
    const opening=position<first && target<first+.84;
    const omega=opening?19:22;
    const t=Math.min(dt,1/24);
    const decay=Math.exp(-omega*t);
    const term=(omega*d-speed)*t;
    const step=d-(d+term)*decay;
    speed=(speed+omega*term)*decay;
    // A coarse wheel tick can cover most of the final viewport. Keep the
    // shared photo frame in view even if the native scroll is already done.
    const crossing=Math.max(position,target)>total && Math.min(position,target)>=total-.05;
    let limit=crossing?1.65:Math.max(3.6,Math.abs(d)*5);
    if(opening){
      // Spend the most frames on the fold, where both zoom and depth change.
      // Release the limit progressively for a fling past the entire opening.
      const p=position/first;
      const focus=smooth(.05,.41,p)*(1-smooth(.59,.91,p));
      limit=mix(3.18-1.97*focus,limit,smooth(first+.08,first+.84,target));
    }
    speed=clamp(speed,-limit,limit);
    return position+Math.sign(d)*Math.min(Math.abs(d),Math.abs(step),limit*t);
  }

  // Sample native input and complete any released gesture in the same frame
  // loop. Echoes from our own scroll writes are ignored by trackScroll().
  function request(){
    if(!frameId&&!document.hidden&&!receipt.open)frameId=requestAnimationFrame(paint);
  }
  function paint(now){
    frameId=0;
    if(document.hidden||receipt.open)return;
    trackScroll();
    let y=lastY;
    if(gesture && !touching && !dragging && now>=gesture.until){
      const resume=gesture.resume!=null && Math.abs(y-gesture.start)<10;
      const idle=now-(gesture.time??now);
      const velocity=(gesture.velocity||0)*Math.exp(-Math.max(0,idle-85)/100);
      const end=resume?gesture.resume:destination(y,gesture.start,velocity);
      const focus=resume?gesture.focus:null;
      gesture=null;
      if(end>1)pendingBrew=null;
      if(Math.abs(end-y)>1)settleAt(end,velocity,focus);
    }
    const target=glide?glide.to:clamp(y+(gesture?.cameraGap||0),0,storyStart())/unit;
    const still=reduced.matches;
    const dt=clamp((now-lastTime)/1000,0,.065);
    lastTime=now;
    const before=position;
    let focus;
    // Direct navigation from outside the final scene can skip the lab.
    // A fast fling from Latte still gets the continuous reveal.
    if(!glide && y>=storyStart()-1 && position<total-.05){
      position=target;
      speed=0;
    }else position=follow(target,dt);
    if(glide){
      const {from,to,start,end}=glide;
      const progress=position===to?1:clamp((position-from)/(to-from));
      const top=mix(start,end,progress);
      if(Math.abs(top-y)>.5 || progress===1){
        window.scrollTo({top,behavior:'instant'});
        lastY=y=pageY();
      }
      if(progress===1){
        focus=glide.focus;
        glide=null;
      }
    }
    const velocity=clamp((position-before)*.11/Math.max(dt,.001),-1,1);
    const reading=y>=storyStart()-1;
    const landed=reading && (still || position*unit>=storyStart()-1);
    const moved=refresh||before!==position||landed!==(lastStory===1);
    const tracking=!still && position>0 && position<first*.81 && moved;
    if(moved){
      const labPosition=Math.min(total,position);
      if(refresh||position<=total||before<=total){
        timeline(labPosition);
        updateCopy(labPosition,still);
      }
      const fraction=clamp((position*unit-range)/(storyStart()-range));
      composeStory(still||landed ? Number(landed) : fraction);
    }
    const controlsHidden=lastStory>=.31;
    if(stage.inert!==controlsHidden)stage.inert=controlsHidden;
    if(focus)focus.focus({preventScroll:true});
    if(pendingBrew&&y<2&&position<.07){
      machine.brew(pendingBrew.choice);
      pendingBrew=null;
    }
    refresh=false;
    // The page reads and scrolls natively after the last drink. Do not keep
    // painting an offscreen canvas; scroll/navigation will request a frame.
    if(landed && !glide && !gesture && !pendingBrew)return;
    if(lastStory<.31)snowfall.render(now,still,1-smooth(0,.26,position/first));
    mx=still?0:mix(mx,tx,1-Math.exp(-dt*8));
    my=still?0:mix(my,ty,1-Math.exp(-dt*8));
    if(still?!inLab:position<first*handoffEnd){
      machine.render(now,mx,my,tracking,still?1:1-smooth(0,first*handoffStart,position));
    }
    if((still?inLab:position>first*handoffStart) && lastStory<.31 && (moved||!still)){
      cloud.render(shape,still?0:now/1000,mx,my,velocity);
    }
    if(!still || glide || (gesture&&!touching&&!dragging))request();
  }
  window.addEventListener('scroll',trackScroll,{passive:true});
  window.addEventListener('resize',measure);
  const observer=new ResizeObserver(measure);
  [journey,stage,story].forEach(el=>observer.observe(el));
  reduced.addEventListener('change',measure);
  document.addEventListener('visibilitychange',request);
  measure();
  // A shared drink URL opens on the finished cup, ready for the first swipe.
  const entry=sceneFor(location.hash);
  if(entry===0)navigate(location.hash);
  if(entry>0){
    window.scrollTo({top:stops[entry+1],behavior:'instant'});
    lastY=pageY();
    gesture=null;
  }
})();
