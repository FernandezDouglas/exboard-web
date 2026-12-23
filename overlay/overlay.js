(() => {
  const slides = [...document.querySelectorAll('.slide')];
  const dots = [...document.querySelectorAll('.dots span')];
  let i = 0;
  setInterval(() => {
    slides[i].classList.remove('active');
    dots[i].classList.remove('on');
    i = (i + 1) % slides.length;
    slides[i].classList.add('active');
    dots[i].classList.add('on');
  }, 4200);
})();
