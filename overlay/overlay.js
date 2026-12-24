(() => {
  const sparks = document.querySelector('.sparks');
  const bursts = [[.62,44,94],[1.13,24,94],[1.54,11,94],[1.83,6,94],[5.02,20,90]];
  bursts.forEach(([time,left,top]) => {
    for (let i=0;i<18;i++) {
      const s=document.createElement('i'); s.className='spark';
      const a=Math.random()*Math.PI*2, d=50+Math.random()*165;
      s.style.left=left+'vw'; s.style.top=top+'%';
      s.style.setProperty('--x',Math.cos(a)*d+'px');
      s.style.setProperty('--y',Math.sin(a)*d*.62+'px');
      s.style.setProperty('--d',(time+Math.random()*.07)+'s');
      sparks.appendChild(s);
    }
  });
  if(new URLSearchParams(location.search).has('camara'))document.body.classList.add('camera-mode');
  // Secuencia paginas una por una: 1 Tienda, 2 Tipsy, 3 Redes.
  // Cada pagina 7s visible + 4s pausa vacia para no saturar.
  const pages=[
    ['Tienda ExBoarD','exboardgaming.com'],
    ['Tipsy Audio','cupón: exboard'],
    ['Sígueme aquí','']
  ];
  const PAGE_MS=7000, PAUSE_MS=4000;
  let idx=0;
  const fill=(el,text,cls)=>{el.textContent='';[...text].forEach((c,i)=>{const s=document.createElement('span');s.className='ch '+cls;s.style.setProperty('--i',i);s.textContent=c===' '?'\u00a0':c;el.appendChild(s)})};
  const show=()=>{
    document.body.classList.remove('msg-0','msg-1','msg-2','blank','play');
    document.body.classList.add('msg-'+idx);
    const [t,d]=pages[idx];
    fill(document.getElementById('title'),t,'t');
    fill(document.getElementById('domainText'),d,'d');
    void document.body.offsetWidth;
    document.body.classList.add('play');
    idx=(idx+1)%pages.length;
    setTimeout(()=>{document.body.classList.remove('play');document.body.classList.add('blank');setTimeout(show,PAUSE_MS)},PAGE_MS);
  };
  show();
})();
