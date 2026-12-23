(() => {
  // Karaoke: envuelve cada palabra en span con índice para salir izquierda->derecha
  document.querySelectorAll('.top strong,.top span,.slide h1,.slide p').forEach(el=>{
    let i=0;
    const walk=node=>{
      [...node.childNodes].forEach(child=>{
        if(child.nodeType===3){
          const frag=document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(part=>{
            if(!part) return;
            if(/^\s+$/.test(part)){frag.appendChild(document.createTextNode(' '));return;}
            const s=document.createElement('span');s.className='kw';s.style.setProperty('--i',i++);s.textContent=part;frag.appendChild(s);
          });
          node.replaceChild(frag,child);
        } else if(child.nodeType===1) walk(child);
      });
    };
    walk(el);
  });
  const slides=[...document.querySelectorAll('.slide')];
  let i=0;
  const next=()=>{slides[i].classList.remove('active');i=(i+1)%slides.length;slides[i].classList.add('active');};
  const ciclo=(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--overlay-ciclo'))||16)*1000;
  setTimeout(()=>{next();setInterval(next,ciclo);},ciclo*0.96);
})();
