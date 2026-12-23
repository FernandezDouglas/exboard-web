(() => {
  const slides=[...document.querySelectorAll('.slide')];
  const dots=[...document.querySelectorAll('.dots span')];
  let i=0;
  const next=()=>{slides[i].classList.remove('active');dots[i]?.classList.remove('on');i=(i+1)%slides.length;slides[i].classList.add('active');dots[i]?.classList.add('on');};
  // Lee --overlay-ciclo del CSS: un solo parámetro para alargar la pausa luego.
  const ciclo=(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--overlay-ciclo'))||11)*1000;
  setTimeout(()=>{next();setInterval(next,ciclo);},ciclo*0.65);
})();
