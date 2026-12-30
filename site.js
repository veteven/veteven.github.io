'use strict';
(function(){
  const one=(root,selector)=>root.querySelector(selector);
  const viewer=document.getElementById('viewer');
  const full=document.getElementById('full');
  const large=one(viewer,'.large');
  let active, opener;
  const label=n=>String(n).padStart(2,'0');
  const arrow='<svg aria-hidden="true"><use href="#right"/></svg>';
  function showFull(){
    const photo=active.photos[active.pos];
    const source=one(photo,'img');
    full.src=source.src;full.alt=source.alt;
    large.classList.remove('zoom');
    large.scrollLeft=0;large.scrollTop=0;
    one(viewer,'#count').textContent=active.name+'   /   '+active.count();
    one(viewer,'#fulltext').textContent=source.alt;
    one(viewer,'.controls').hidden=active.photos.length<2;
  }
  function openPhoto(g,button){
    active=g;opener=button;showFull();
    viewer.showModal();
  }
  viewer.addEventListener('close',()=>{
    opener?.focus({preventScroll:true});
    full.removeAttribute('src');
  });
  one(viewer,'.close').onclick=()=>viewer.close();
  viewer.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();active.move(e.key==='ArrowLeft'?-1:1);
    }
  });
  one(viewer,'.next').onclick=()=>active.move(1);
  one(viewer,'.prev').onclick=()=>active.move(-1);
  full.addEventListener('click',e=>{
    const r=full.getBoundingClientRect(),rx=(e.clientX-r.left)/r.width,ry=(e.clientY-r.top)/r.height;
    if(large.classList.toggle('zoom')){
      large.scrollLeft=rx*large.scrollWidth-large.clientWidth/2;
      large.scrollTop=ry*large.scrollHeight-large.clientHeight/2;
    }
  });
  for(const el of document.querySelectorAll('[data-gallery]')){
    const screen=one(el,'.screen');
    const photos=Array.from(screen.querySelectorAll('figure'));
    const strip=document.createElement('div');
    strip.className='strip';
    strip.innerHTML='<span class="index"></span><span class="desc" aria-live="polite"></span><div class="controls"><button class="prev" aria-label="Previous photo">'+arrow+'</button><button class="next" aria-label="Next photo">'+arrow+'</button></div>';
    el.append(strip);
    const expand=document.createElement('button');
    expand.className='enlarge';
    expand.innerHTML='<svg aria-hidden="true"><use href="#expand"/></svg>';
    screen.append(expand);
    const g={
      name:el.getAttribute('aria-label'),photos,pos:0,
      count(){return label(this.pos+1)+' / '+label(photos.length)},
      move(delta){
        this.pos=(this.pos+delta+photos.length)%photos.length;
        photos.forEach((p,i)=>{p.hidden=i!==this.pos});
        const cap=one(photos[this.pos],'figcaption').textContent;
        one(strip,'.index').textContent=this.count();
        one(strip,'.desc').textContent=cap;
        expand.setAttribute('aria-label','Enlarge photo of '+cap);
        if(viewer.open && active===this)showFull();
      }
    };
    expand.onclick=()=>openPhoto(g,expand);
    one(strip,'.next').onclick=()=>g.move(1);
    one(strip,'.prev').onclick=()=>g.move(-1);
    one(strip,'.controls').hidden=one(strip,'.index').hidden=photos.length<2;
    el.setAttribute('role','group');
    el.onkeydown=e=>{
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault();g.move(e.key==='ArrowLeft'?-1:1);
      }
    };
    g.move(0);
  }
  const target=one(document,'.proof');
  target.onclick=e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey)return;
    e.preventDefault();
    let shot=document.createElement('figure'),img=new Image();
    img.src=target.href;img.alt='My microscope image of a 1951 USAF resolution target. Group 7, element 6 has 2.19 µm bars.';
    shot.append(img);
    openPhoto({name:'Optical metrology',photos:[shot],pos:0,count:()=> '01 / 01',move:()=>{}},target);
  };
  document.body.classList.add('js');
})();
