(() => {
  const slides = [...document.querySelectorAll('.slide')];
  const dots = [...document.querySelectorAll('.dots span')];
  let i = 0;
  const next = () => {
    slides[i].classList.remove('active');
    dots[i].classList.remove('on');
    i = (i + 1) % slides.length;
    slides[i].classList.add('active');
    dots[i].classList.add('on');
  };
  // Cambia el mensaje mientras el banner está fuera de pantalla (pausa del ciclo de 7.2s)
  setTimeout(() => { next(); setInterval(next, 7200); }, 6350);
})();
