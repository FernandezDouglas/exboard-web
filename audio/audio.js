const $=id=>document.getElementById(id);
const dirs=[
 {icon:'↖',name:'Frente izquierda',x:-1,z:-1,angle:-45},{icon:'↑',name:'Frente',x:0,z:-1,angle:0},
 {icon:'↗',name:'Frente derecha',x:1,z:-1,angle:45},{icon:'←',name:'Izquierda',x:-1,z:0,angle:-90},
 null,{icon:'→',name:'Derecha',x:1,z:0,angle:90},
 {icon:'↙',name:'Detrás izquierda',x:-1,z:1,angle:-135},{icon:'↓',name:'Detrás',x:0,z:1,angle:180},
 {icon:'↘',name:'Detrás derecha',x:1,z:1,angle:135}];
const heights={1:'Arriba',0:'Mismo nivel','-1':'Abajo'};
let ctx=null,eqInput=null,eqFilters=[],activeSources=[],answer=null,hits=0,total=0,streak=0,practiceHeight=0;
let yaw=0,pitch=0,padIndex=null,lastConfirm=0;

// Cuadrícula de práctica
dirs.forEach((d,i)=>{
  if(!d){const c=document.createElement('div');c.className='center';c.textContent='🎧';$('grid').appendChild(c);return;}
  const b=document.createElement('button');b.textContent=d.icon;b.title=d.name;b.setAttribute('aria-label',d.name);
  b.onclick=()=>{setAim(d.angle,practiceHeight*32);playSteps(d.x,practiceHeight,d.z);$('msg').textContent='🔊 '+d.name+' · '+heights[practiceHeight];};
  $('grid').appendChild(b);
});
$('heights').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;practiceHeight=+b.dataset.h;
  document.querySelectorAll('#heights button').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));
});

// Audio 3D HRTF con altura
const EQ_BANDS=[31,62,125,250,500,1000,2000,4000,8000,16000];
const EQ_PRESETS={
 pasos:[-6,-4,-2,0,2,4,6,7,5,2],
 competitivo:[-4,-3,-1,1,3,5,6,6,4,1],
 graves:[-8,-6,-4,-1,1,2,3,3,2,0],
 voces:[-5,-4,-2,0,2,5,6,4,2,0]};
let eqGains=[0,0,0,0,0,0,0,0,0,0];
function buildEq(c){
  eqInput=c.createGain();eqInput.gain.value=.9;
  let node=eqInput;eqFilters=[];
  EQ_BANDS.forEach((freq,i)=>{
    const f=c.createBiquadFilter();
    f.type=i===0?'lowshelf':(i===EQ_BANDS.length-1?'highshelf':'peaking');
    f.frequency.value=freq;f.Q.value=1.1;f.gain.value=eqGains[i];
    node.connect(f);node=f;eqFilters.push(f);
  });
  const master=c.createGain();master.gain.value=.95;node.connect(master);master.connect(c.destination);
}
function audio(){
  if(!ctx){
    ctx=new(window.AudioContext||window.webkitAudioContext)();
    buildEq(ctx);
    const l=ctx.listener;
    if(l.positionX){l.positionX.value=0;l.positionY.value=0;l.positionZ.value=0;l.forwardX.value=0;l.forwardY.value=0;l.forwardZ.value=-1;l.upX.value=0;l.upY.value=1;l.upZ.value=0;}
    else if(l.setPosition){l.setPosition(0,0,0);l.setOrientation(0,0,-1,0,1,0);}
  }
  return ctx;
}
async function ensureAudio(){
  const c=audio();
  if(c.state==='suspended'){try{await c.resume();}catch(e){}}
  return c;
}
function markSoundOn(){
  const b=$('activateSound');
  if(b){b.textContent='✅ Sonido activado';b.disabled=true;}
}
function step(x,y,z,t){
  const c=audio(),dur=.17,buf=c.createBuffer(1,Math.floor(c.sampleRate*dur),c.sampleRate),data=buf.getChannelData(0);
  for(let i=0;i<data.length;i++){const p=i/data.length;
    data[i]=(Math.random()*2-1)*Math.pow(1-p,2.1)*.85+Math.sin(2*Math.PI*72*i/c.sampleRate)*Math.pow(1-p,3)*.75;}
  const src=c.createBufferSource();src.buffer=buf;
  const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=y>0?1250:(y<0?620:900);
  const pan=c.createPanner();pan.panningModel='HRTF';pan.distanceModel='inverse';pan.refDistance=1;pan.maxDistance=24;pan.rolloffFactor=.8;
  const px=x*2.4,py=y*1.7,pz=z*2.4;
  if(pan.positionX){pan.positionX.value=px;pan.positionY.value=py;pan.positionZ.value=pz;}else pan.setPosition(px,py,pz);
  const g=c.createGain();g.gain.value=.95;
  src.connect(f);f.connect(pan);pan.connect(g);g.connect(eqInput);trackSource(src);src.start(t);
}
async function playSteps(x,y,z){const c=await ensureAudio();markSoundOn();const t=c.currentTime+.06;[0,.44,.88].forEach((o,i)=>{const k=1-i*.1;step(x*k,y,z*k,t+o);});}

// Mirada: yaw -180..180 (0=frente), pitch -55..55 (positivo=arriba)
function normYaw(a){while(a>180)a-=360;while(a<=-180)a+=360;return a;}
function nearestDir(a){let best=null,bd=999;dirs.forEach(d=>{if(!d)return;const dd=Math.abs(normYaw(a-d.angle));if(dd<bd){bd=dd;best=d;}});return best;}
function aimHeight(){return pitch>18?1:(pitch<-18?-1:0);}
function setAim(y,p){
  yaw=normYaw(y);pitch=Math.max(-55,Math.min(55,p));
  const d=nearestDir(yaw),h=aimHeight();
  $('aimHud').textContent='Mirando: '+d.name+' · '+heights[h];
  $('compass').textContent='🧭 '+d.name+' · '+heights[h];
  const scene=$('scene'),r=scene.getBoundingClientRect();
  const cx=r.width/2+Math.sin(yaw*Math.PI/180)*r.width*.34;
  const cy=r.height/2-pitch/55*r.height*.34;
  $('crosshair').style.left=cx+'px';$('crosshair').style.top=cy+'px';
  $('heightDot').style.top=(50-pitch/55*38)+'%';
  $('buildings').style.transform='translateX('+(-Math.sin(yaw*Math.PI/180)*46)+'px) translateY('+(pitch*.45)+'px)';
  $('windows').style.transform='translateX('+(-Math.sin(yaw*Math.PI/180)*58)+'px) translateY('+(pitch*.55)+'px)';
  $('soldier').style.transform='translateX(calc(-50% + '+(Math.sin(yaw*Math.PI/180)*26)+'px)) rotate('+(Math.sin(yaw*Math.PI/180)*4)+'deg)';
  $('headGun').setAttribute('transform','rotate('+(-pitch*.45)+' 150 110) translate('+(Math.sin(yaw*Math.PI/180)*10)+' 0)');
}
setAim(0,0);
$('resetAim').onclick=()=>setAim(0,0);

// Mouse / táctil: arrastrar para mirar
let dragging=false,lastX=0,lastY=0;
const scene=$('scene');
scene.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;scene.setPointerCapture(e.pointerId);});
scene.addEventListener('pointermove',e=>{if(!dragging)return;setAim(yaw+(e.clientX-lastX)*.45,pitch-(e.clientY-lastY)*.45);lastX=e.clientX;lastY=e.clientY;});
scene.addEventListener('pointerup',()=>dragging=false);
scene.addEventListener('pointercancel',()=>dragging=false);
addEventListener('keydown',e=>{
  const k=e.key;
  if(k==='ArrowLeft'){setAim(yaw-9,pitch);e.preventDefault();}
  else if(k==='ArrowRight'){setAim(yaw+9,pitch);e.preventDefault();}
  else if(k==='ArrowUp'){setAim(yaw,pitch+7);e.preventDefault();}
  else if(k==='ArrowDown'){setAim(yaw,pitch-7);e.preventDefault();}
  else if(k==='Enter'&&answer)confirmAnswer();
});

// Mando: stick derecho (ejes 2 y 3), confirmar R2/RT (7) o X/A (0)
function padStatus(){
  const pads=navigator.getGamepads?navigator.getGamepads():[];
  let found=null;
  for(const p of pads){if(p&&p.connected){found=p;break;}}
  padIndex=found?found.index:null;
  const name=found?String(found.id||'').replace(/\s*\(.*?$/,'').slice(0,42):'';
  $('padHud').textContent=found?'🎮 Mando conectado: '+name:'🎮 Mando: sin conectar';
  $('padHud').classList.toggle('on',!!found);
  if(!found)$('padTest').textContent='🎮 Mando: conéctalo y pulsa cualquier botón para que el navegador lo detecte.';
  return found;
}
addEventListener('gamepadconnected',e=>{padStatus();$('msg').textContent='🎮 Mando conectado: '+String(e.gamepad.id||'').slice(0,42)+'. Mueve el stick derecho y mira los ejes.';});
addEventListener('gamepaddisconnected',padStatus);
$('connectPad').onclick=async()=>{await ensureAudio();markSoundOn();const p=padStatus();
  $('msg').textContent=p?'🎮 Mando conectado. Mueve el stick derecho: los ejes deben cambiar en pantalla. Confirma con R2 / RT.':'🎮 Aún no lo veo: conecta el mando y pulsa cualquier botón del mando, luego toca Conectar mando otra vez.';};
function pollPad(){
  const pads=navigator.getGamepads?navigator.getGamepads():[];
  let p=padIndex!==null?pads[padIndex]:null;
  if(!p||!p.connected){const f=padStatus();p=f;}
  if(p&&p.connected){
    const dead=.16;let x=p.axes[2]||0,y=p.axes[3]||0;
    if(Math.abs(x)<dead)x=0;if(Math.abs(y)<dead)y=0;
    if(x||y)setAim(yaw+x*3.4,pitch-y*2.6);
    const nowMs=performance.now();
    if(nowMs-(pollPad.lastShow||0)>120){pollPad.lastShow=nowMs;
      $('padTest').textContent='🎮 Stick derecho → X '+x.toFixed(2)+' · Y '+y.toFixed(2)+(x||y?' ✅ se mueve':' (muévelo para probar)');}
    const pressed=(p.buttons[7]&&p.buttons[7].pressed)||(p.buttons[0]&&p.buttons[0].pressed);
    const now=performance.now();
    if(pressed&&answer&&now-lastConfirm>700){lastConfirm=now;confirmAnswer();}
  }
  requestAnimationFrame(pollPad);
}
padStatus();requestAnimationFrame(pollPad);

// Juego
function newRound(){
  const choices=dirs.filter(Boolean);
  const d=choices[Math.floor(Math.random()*choices.length)];
  const h=[-1,0,1][Math.floor(Math.random()*3)];
  answer={dir:d,height:h};
  playSteps(d.x,h,d.z);
  $('msg').innerHTML='👂 Escucha… mira hacia los pasos y confirma.';
  $('confirm').disabled=false;$('replay').disabled=false;
}
$('activateSound').onclick=async()=>{
  const c=await ensureAudio();
  const t=c.currentTime+.03,osc=c.createOscillator(),g=c.createGain();
  osc.type='sine';osc.frequency.setValueAtTime(587,t);osc.frequency.setValueAtTime(880,t+.16);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.22,t+.04);
  g.gain.exponentialRampToValueAtTime(.0001,t+.38);
  osc.connect(g);g.connect(eqInput);trackSource(osc);osc.start(t);osc.stop(t+.42);
  markSoundOn();
  $('msg').textContent=c.state==='running'
    ?'✅ Sonido activado. Ahora toca Jugar o una dirección.'
    :'⚠️ El navegador aún no deja sonar. Revisa que la pestaña no esté silenciada y toca de nuevo.';
};
$('quiz').onclick=async()=>{await ensureAudio();markSoundOn();newRound();};
$('replay').onclick=()=>{if(answer)playSteps(answer.dir.x,answer.height,answer.dir.z);};
function confirmAnswer(){
  if(!answer)return;
  total++;
  const dirOk=Math.abs(normYaw(yaw-answer.dir.angle))<=24;
  const heightOk=aimHeight()===answer.height;
  const ok=dirOk&&heightOk;
  if(ok){hits++;streak++;}else streak=0;
  setAim(answer.dir.angle,answer.height*32);
  $('msg').innerHTML=ok
    ?'✅ <span class="good">¡Esa era!</span> '+answer.dir.name+' · '+heights[answer.height]
    :'❌ <span class="bad">Era:</span> '+answer.dir.name+' · '+heights[answer.height]+(dirOk?' (dirección bien, altura no)':heightOk?' (altura bien, dirección no)':'');
  $('hits').textContent=hits;$('total').textContent=total;$('streak').textContent=streak;
  answer=null;$('confirm').disabled=true;$('replay').disabled=true;
  $('quiz').textContent='▶ Siguiente ronda';
}
$('confirm').onclick=confirmAnswer;
$('share').onclick=async()=>{
  const text='🎧 En la prueba de audio de ExBoarD acerté '+hits+' de '+total+' direcciones de pasos. ¿Tú distingues arriba, abajo, frente y detrás? '+location.href;
  try{if(navigator.share){await navigator.share({title:'Prueba de audio ExBoarD',text,url:location.href});}
  else{await navigator.clipboard.writeText(text);$('msg').textContent='📣 Puntaje copiado para compartir.';}}
  catch(e){/* cancelado por el usuario */}
};

// --- Ecualizador personal ---
function trackSource(src){activeSources.push(src);src.onended=()=>{activeSources=activeSources.filter(x=>x!==src);};}
function stopSounds(){activeSources.slice().forEach(src=>{try{src.stop();}catch(e){}});activeSources=[];}
function setEqGains(gains,label){
  eqGains=gains.slice();
  if(ctx)eqFilters.forEach((f,i)=>f.gain.setTargetAtTime(eqGains[i],ctx.currentTime,.03));
  document.querySelectorAll('#eqBands input').forEach((input,i)=>{input.value=eqGains[i];input.nextElementSibling.textContent=(eqGains[i]>0?'+':'')+eqGains[i]+' dB';});
  if(label)$('eqMsg').textContent=label;
}
EQ_BANDS.forEach((freq,i)=>{
  const wrap=document.createElement('div');wrap.className='band';
  const name=freq>=1000?(freq/1000)+' kHz':freq+' Hz';
  wrap.innerHTML='<label for="band'+i+'">'+name+'</label><input id="band'+i+'" type="range" min="-12" max="12" step="1" value="0" aria-label="Banda '+name+'"><output>0 dB</output>';
  $('eqBands').appendChild(wrap);
  wrap.querySelector('input').addEventListener('input',e=>{
    audio();eqGains[i]=+e.target.value;
    eqFilters[i].gain.setTargetAtTime(eqGains[i],ctx.currentTime,.03);
    e.target.nextElementSibling.textContent=(eqGains[i]>0?'+':'')+eqGains[i]+' dB';
    document.querySelectorAll('#presets button').forEach(b=>b.setAttribute('aria-pressed','false'));
  });
});
$('presets').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;audio();
  document.querySelectorAll('#presets button').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));
  setEqGains(EQ_PRESETS[b.dataset.preset],'Preset aplicado: '+b.textContent.trim()+'. Escucha un sonido y ajusta a tu gusto.');
});
$('flatEq').onclick=()=>{audio();document.querySelectorAll('#presets button').forEach(b=>b.setAttribute('aria-pressed','false'));setEqGains([0,0,0,0,0,0,0,0,0,0],'Ecualizador plano: todas las bandas en 0 dB.');};
$('stopSound').onclick=stopSounds;

function noiseBuffer(c,dur){const buf=c.createBuffer(1,Math.floor(c.sampleRate*dur),c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return buf;}
async function playTestSound(kind){
  const c=await ensureAudio();markSoundOn();stopSounds();const t=c.currentTime+.05;
  if(kind==='pasos'){[0,.45,.9,1.35,1.8].forEach((o,i)=>step(i%2?.35:-.35,0,-1,t+o));$('eqMsg').textContent='👣 Pasos al frente: busca que se escuchen claros sin que los graves tapen.';return;}
  if(kind==='avion'){
    const src=c.createBufferSource();src.buffer=noiseBuffer(c,4);
    const f=c.createBiquadFilter();f.type='bandpass';f.Q.value=.8;
    f.frequency.setValueAtTime(240,t);f.frequency.exponentialRampToValueAtTime(900,t+2);f.frequency.exponentialRampToValueAtTime(220,t+4);
    const pan=c.createStereoPanner?c.createStereoPanner():null;
    const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.55,t+1.6);g.gain.linearRampToValueAtTime(0,t+4);
    src.connect(f);if(pan){pan.pan.setValueAtTime(-1,t);pan.pan.linearRampToValueAtTime(1,t+4);f.connect(pan);pan.connect(g);}else f.connect(g);
    g.connect(eqInput);trackSource(src);src.start(t);src.stop(t+4.05);
    $('eqMsg').textContent='✈️ Avión pasando de izquierda a derecha: revisa que no sature en graves.';return;
  }
  if(kind==='disparos'){
    for(let n=0;n<6;n++){
      const start=t+n*.32,src=c.createBufferSource();src.buffer=noiseBuffer(c,.22);
      const f=c.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(5200,start);f.frequency.exponentialRampToValueAtTime(500,start+.2);
      const g=c.createGain();g.gain.setValueAtTime(.9,start);g.gain.exponentialRampToValueAtTime(.001,start+.22);
      const osc=c.createOscillator();osc.type='sine';osc.frequency.setValueAtTime(130,start);osc.frequency.exponentialRampToValueAtTime(48,start+.18);
      const og=c.createGain();og.gain.setValueAtTime(.7,start);og.gain.exponentialRampToValueAtTime(.001,start+.2);
      src.connect(f);f.connect(g);g.connect(eqInput);osc.connect(og);og.connect(eqInput);
      trackSource(src);trackSource(osc);src.start(start);osc.start(start);src.stop(start+.25);osc.stop(start+.25);
    }
    $('eqMsg').textContent='🔫 Disparos de tu arma: que peguen sin tapar los pasos ni doler en agudos.';return;
  }
  // ambiente: viento + retumbo lejano + disparos distantes
  const wind=c.createBufferSource();wind.buffer=noiseBuffer(c,5);wind.loop=true;
  const wf=c.createBiquadFilter();wf.type='lowpass';wf.frequency.value=420;
  const wg=c.createGain();wg.gain.setValueAtTime(0,t);wg.gain.linearRampToValueAtTime(.22,t+.8);wg.gain.linearRampToValueAtTime(0,t+5);
  wind.connect(wf);wf.connect(wg);wg.connect(eqInput);trackSource(wind);wind.start(t);wind.stop(t+5.05);
  [.7,1.9,3.1].forEach(o=>step(o>2?.8:-.8,0,1,t+o));
  $('eqMsg').textContent='🌆 Ambiente tipo Warzone: viento, pasos detrás y retumbo lejano para equilibrar todo.';
}
document.querySelectorAll('[data-sound]').forEach(b=>b.onclick=()=>playTestSound(b.dataset.sound));

function eqConfigText(){
  const maxGain=Math.max(0,...eqGains);
  const preamp=maxGain>0?-Math.ceil(maxGain):0;
  const lines=[
   '# Ecualizador personal ExBoarD',
   '# Generado en test.exboardgaming.com/audio/',
   '# Equalizer APO: guarda este archivo en C:\\Program Files\\EqualizerAPO\\config\\ e inclúyelo desde Configuration Editor.',
   '# Si escuchas distorsión, baja el Preamp unos dB.',
   'Preamp: '+preamp+' dB'];
  EQ_BANDS.forEach((freq,i)=>{
    const type=i===0?'LSC':(i===EQ_BANDS.length-1?'HSC':'PK');
    lines.push('Filter '+(i+1)+': ON '+type+' Fc '+freq+' Hz Gain '+(eqGains[i]>0?'+':'')+eqGains[i]+' dB'+(type==='PK'?' Q 1.10':''));
  });
  lines.push('# Bandas: '+EQ_BANDS.map((f,i)=>f+'Hz='+(eqGains[i]>0?'+':'')+eqGains[i]+'dB').join(' · '));
  return lines.join('\n')+'\n';
}
$('downloadEq').onclick=()=>{
  const blob=new Blob([eqConfigText()],{type:'text/plain;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='exboard-ecualizador.txt';
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  $('eqMsg').textContent='⬇️ Ecualizador descargado. En tu PC: Equalizer APO en tu salida de audífonos, Configuration Editor, incluye exboard-ecualizador.txt y prueba en Warzone.';
};
$('copyEq').onclick=async()=>{
  try{await navigator.clipboard.writeText(eqConfigText());$('eqMsg').textContent='📋 Configuración copiada. Pégala en Equalizer APO o guárdala como texto.';}
  catch(e){$('eqMsg').textContent='No se pudo copiar automáticamente; usa Descargar ecualizador.';}
};

addEventListener('resize',()=>setAim(yaw,pitch));
