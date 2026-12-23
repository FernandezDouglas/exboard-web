(() => {
  const sparks=document.querySelector('.sparks');
  const bursts=[[.68,46,72],[1.18,34,38],[1.62,12,52],[5.58,47,60]];
  bursts.forEach(([t,left,top])=>{for(let i=0;i<16;i++){const s=document.createElement('i');s.className='spark';const a=Math.random()*Math.PI*2,d=45+Math.random()*150;s.style.left=left+'vw';s.style.top=top+'%';s.style.setProperty('--x',Math.cos(a)*d+'px');s.style.setProperty('--y',Math.sin(a)*d*.65+'px');s.style.setProperty('--d',(t+Math.random()*.08)+'s');sparks.appendChild(s)}});
  const restart=()=>{document.body.classList.remove('play');void document.body.offsetWidth;document.body.classList.add('play')};
  restart();setInterval(restart,8000);
})();
