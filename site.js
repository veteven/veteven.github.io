'use strict';
(() => {
  const $ = (q,el=document) => el.querySelector(q);
  const $$ = (q,el=document) => [...el.querySelectorAll(q)];

  // All stills remain visible and link to the original if script is disabled.
  const view = $('#viewer'), full = $('#full'), pan = $('.pan'), zoom = $('.zoom');
  let origin;
  function scalePhoto(point) {
    const big = pan.classList.toggle('zoomed');
    zoom.textContent = big ? 'Fit to screen' : 'Zoom in';
    if (!big) {
      full.removeAttribute('style');
      pan.scrollTo(0,0);
      return;
    }
    const {width:w,height:h,top,left} = pan.getBoundingClientRect();
    const ratio = Math.min(w/full.naturalWidth,h/full.naturalHeight);
    const x = point ? .5+(point.clientX-left-w/2)/(full.naturalWidth*ratio) : .5;
    const y = point ? .5+(point.clientY-top-h/2)/(full.naturalHeight*ratio) : .5;
    const multiplier = Math.max(1,ratio*2.25);
    const fw=full.naturalWidth*multiplier, fh=full.naturalHeight*multiplier;
    full.style.width = fw+'px';
    full.style.height = fh+'px';
    full.style.margin = Math.max(0,(h-fh)/2)+'px auto';
    pan.scrollTo(fw*x-w/2,fh*y-h/2);
  }
  if (view.showModal) {
    $$('[data-photo]').forEach(a => a.addEventListener('click', e=>{
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      origin=a;
      full.src=$('img',a).src; full.alt=$('img',a).alt;
      $('#photo-caption').textContent=$('figcaption',a.parentNode).textContent;
      view.showModal();
      $('.close').focus({preventScroll:true});
    }));
    $('.close').onclick = () => view.close();
    zoom.onclick=()=>scalePhoto();
    full.addEventListener('click',scalePhoto);
    view.onclose=()=>{
      if (pan.classList.contains('zoomed')) scalePhoto();
      full.removeAttribute('src');origin?.focus({preventScroll:true});
    };
  }

  // Keep the full-resolution still underneath each loop as it loads.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clips = new Map();
  const observer = 'IntersectionObserver' in window && new IntersectionObserver(entries=>{
    for (const entry of entries) clips.get(entry.target).show(entry.isIntersecting);
  }, {rootMargin:'180px 0px'});

  for (const frame of $$('.clip .frame')) {
    const poster = $('.poster',frame);
    const control = $('.loop-switch',frame);
    const use = $('use',control);
    const motion = new Image();
    motion.className = 'motion';
    motion.alt = '';
    motion.decoding = 'async';
    let near = !observer;
    let choice = null;
    let failed = false;
    let playing = false;
    let fallback = false;

    function update() {
      const enabled = choice ?? !(reduced.matches || navigator.connection?.saveData);
      playing = enabled && near && !document.hidden && !failed;
      if (playing) {
        if (!motion.hasAttribute('src')) motion.src = poster.dataset.webp;
        if (!motion.parentNode) frame.insertBefore(motion,control);
      } else {
        motion.remove();
      }
      control.hidden = failed;
      const label = (playing ? 'Show still image' : 'Play loop') + ' — ' + control.dataset.name;
      control.setAttribute('aria-label',label);
      control.title = label;
      use.setAttribute('href',playing ? '#i-pause' : '#i-play');
    }
    motion.onerror = () => {
      if (!fallback && poster.dataset.gif) {
        fallback = true;
        motion.src = poster.dataset.gif;
      } else {
        failed = true;
        update();
      }
    };
    control.addEventListener('click',()=>{
      choice = !playing;
      near = true;
      update();
    });
    clips.set(frame, {
      show(visible) { near = visible; update(); },
      reset() { choice = null; update(); },
      update
    });
    if (observer) observer.observe(frame);
    update();
  }
  document.addEventListener('visibilitychange',()=>clips.forEach(clip=>clip.update()));
  reduced.addEventListener?.('change',()=>clips.forEach(clip=>clip.reset()));

  // Same line clipping and minimum length as hatch_lines_in_square in the offline Python sample.
  const input = $('#angle');
  function draw(){
    const angle=Number(input.value), t=angle*Math.PI/180;
    const ux=Math.cos(t), uy=Math.sin(t), nx=-uy, ny=ux;
    const a=5, pitch=.07;
    const n=Math.floor(2*a*(Math.abs(nx)+Math.abs(ny))/pitch+1e-9)+1;
    const pieces=[];
    let d0=-(n-1)*pitch/2;
    for(let i=0;i<n;i++){
      const d=d0+i*pitch, px=d*nx,py=d*ny;
      let lo=-Infinity,hi=Infinity;
      for (const [p,u] of [[px,ux],[py,uy]]){
        if(Math.abs(u)<1e-12){if(Math.abs(p)>a+1e-9){hi=-Infinity;break;}continue;}
        const x=(-a-p)/u,y=(a-p)/u;
        lo=Math.max(lo,Math.min(x,y));hi=Math.min(hi,Math.max(x,y));
      }
      if(hi-lo<.05)continue;
      const pt=k=>(px+k*ux).toFixed(5)+','+(py+k*uy).toFixed(5);
      pieces.push(pieces.length%2===0?'M'+pt(lo)+'L'+pt(hi):'M'+pt(hi)+'L'+pt(lo));
    }
    $('#hatch').setAttribute('d',pieces.join(''));
    $('#vectors').value=pieces.length+' scan lines';
    $('#degrees').value=angle+'°';
    input.setAttribute('aria-valuetext',angle+' degrees, '+pieces.length+' scan lines');
    $('#paths').setAttribute('aria-label','10 mm square, '+pieces.length+' lines at '+angle+' degrees with a 6× magnified detail.');
  }
  input.addEventListener('input',draw);draw();

  const items = $$('nav a').map(a=>[a,$(a.hash)]);
  let ticking=false;
  function activeSection(){
    let active=items[0][0];
    for(const [link,block] of items){
      if(block.getBoundingClientRect().top<=Math.min(180,innerHeight*.31))active=link;
    }
    if(innerHeight+scrollY>document.documentElement.scrollHeight-4) active=items.at(-1)[0];
    for(const [link] of items){
      if(active===link)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    ticking=false;
  }
  function schedule(){if(!ticking){ticking=true;requestAnimationFrame(activeSection);}}
  window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
  activeSection();
})();
