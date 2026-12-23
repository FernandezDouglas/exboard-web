(() => {
  const sparks = document.querySelector('.sparks');
  // Rebotes del logo + clic: [tiempo, x vw, y %]
  const bursts = [[.6,68,78],[1.08,47,24],[1.48,20,62],[5.3,49,60]];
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
  const restart=()=>{document.body.classList.remove('play');void document.body.offsetWidth;document.body.classList.add('play')};
  restart(); setInterval(restart,8000);
})();
