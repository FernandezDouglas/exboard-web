(() => {
  const restart = () => {
    document.body.classList.remove('play');
    void document.body.offsetWidth;
    document.body.classList.add('play');
  };
  restart();
  setInterval(restart, 6200); // ciclo corto de testeo; subir este valor para pausas largas
})();
