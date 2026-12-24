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
  // Secuencia paginas una por una: 1 Tienda, 2 Tipsy, 3 Calibrador, 4 Redes.
  // Cada pagina 7s visible + 45s pausa vacia para no saturar. Test rapido: ?rapido=1 (4s) o ?pausa=segundos.
  const pages=[
    ['Tienda ExBoarD','exboardgaming.com'],
    ['Tipsy Audio','cupón: exboard'],
    ['Calibra tu mando GRATIS','exboardgaming.com'],
    ['Sígueme aquí','']
  ];
  const PAGE_MS=7000;
  const _q=new URLSearchParams(location.search);
  const PAUSE_MS=_q.has('rapido')?4000:(_q.has('pausa')?Math.max(0,parseFloat(_q.get('pausa'))*1000||45000):45000);
  let idx=0;
  const fill=(el,text,cls)=>{el.textContent='';[...text].forEach((c,i)=>{const s=document.createElement('span');s.className='ch '+cls;s.style.setProperty('--i',i);s.textContent=c===' '?'\u00a0':c;el.appendChild(s)})};
  const show=()=>{
    document.body.classList.remove('msg-0','msg-1','msg-2','msg-3','blank','play');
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
