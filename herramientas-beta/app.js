let padIndex=null,lastTs=0,samples=[],history=[],traceL=[],traceR=[];
/* Lectura cruda WebHID igual a dualshock-tools: reporte USB 0x01,
   bytes 0..3 = LX,LY,RX,RY; sin deadzone ni suavizado de Gamepad API. */
let rawAxes=null,rawAxesAt=0,rawPadName='';
const rawAxis=b=>Math.round((b-127.5)/128*100)/100;
function currentAxes(p){return rawAxes&&performance.now()-rawAxesAt<1000?rawAxes:(p?p.axes:[0,0,0,0])}
const $=id=>document.getElementById(id);
addEventListener('gamepadconnected',e=>{padIndex=e.gamepad.index;$('dot').classList.add('on');$('status').textContent='Mando conectado';$('padName').textContent=e.gamepad.id});
addEventListener('gamepaddisconnected',()=>{padIndex=null;document.querySelectorAll('.hotspot.on').forEach(e=>e.classList.remove('on'));$('dot').classList.remove('on');$('status').textContent='Mando desconectado'});
$('connect').onclick=()=>{$('status').textContent='Pulsa cualquier botón del mando…';const p=[...navigator.getGamepads()].find(Boolean);if(p)dispatchEvent(new GamepadEvent('gamepadconnected',{gamepad:p}))};
$('hid').onclick=async()=>{try{if(!navigator.hid)throw Error('WebHID no disponible');const d=await navigator.hid.requestDevice({filters:[0x05c4,0x09cc,0x0ce6,0x0df2].map(productId=>({vendorId:0x054c,productId}))});$('status').textContent=d.length?'WebHID autorizado: '+d[0].productName:'Sin dispositivo';if(d.length)attachTouch(d[0]);}catch(e){$('status').textContent='WebHID: '+e.message}};
function drawCirc(id,trace,color){const c=$(id),x=c.getContext('2d');x.clearRect(0,0,300,300);x.strokeStyle='#334477';x.beginPath();x.arc(150,150,130,0,7);x.stroke();x.beginPath();x.arc(150,150,4,0,7);x.fillStyle='#fff';x.fill();x.strokeStyle=color;x.lineWidth=3;x.beginPath();trace.forEach((p,i)=>i?x.lineTo(150+p[0]*130,150+p[1]*130):x.moveTo(150+p[0]*130,150+p[1]*130));x.stroke()}
function circVal(trace){if(trace.length<40)return'—';let bins=new Array(36).fill(0);trace.forEach(p=>{let r=Math.hypot(p[0],p[1]);if(r>.75){let a=Math.floor(((Math.atan2(p[1],p[0])+Math.PI)/(2*Math.PI))*36)%36;bins[a]=Math.max(bins[a],Math.min(r,1))}});let covered=bins.filter(Boolean);if(covered.length<12)return Math.round(covered.length/36*100)+'% giro';let avg=covered.reduce((a,b)=>a+b,0)/covered.length;return Math.round(avg*100)+'%'}
function loop(ts){requestAnimationFrame(loop);const p=padIndex!==null?navigator.getGamepads()[padIndex]:[...navigator.getGamepads()].find(Boolean);if(!p&&!rawAxes)return;if(p&&padIndex===null){padIndex=p.index;$('dot').classList.add('on');$('status').textContent='Mando conectado';$('padName').textContent=p.id}
const [lx,ly,rx,ry]=currentAxes(p);$('nubL').style.transform=`translate(-50%,-50%) translate(${lx*14}px,${ly*14}px)`;$('nubR').style.transform=`translate(-50%,-50%) translate(${rx*14}px,${ry*14}px)`;$('nubL').classList.toggle('on',Math.hypot(lx,ly)>.12);$('nubR').classList.toggle('on',Math.hypot(rx,ry)>.12);
$('axesL').textContent=`${lx.toFixed(2)}, ${ly.toFixed(2)}`;$('axesR').textContent=`${rx.toFixed(2)}, ${ry.toFixed(2)}`;
if(p){[['bt',3],['br',1],['bb',0],['bl',2],['d12',12],['d13',13],['d14',14],['d15',15],['create',8],['options',9],['home',16],['touchpad',17],['b4',4],['b5',5],['stickL',10],['stickR',11]].forEach(([id,i])=>$(id).classList.toggle('on',!!p.buttons[i]?.pressed));
const l2=p.buttons[6]?.value||0,r2=p.buttons[7]?.value||0;$('b6').classList.toggle('on',l2>.05);$('b7').classList.toggle('on',r2>.05);$('b6').style.setProperty('--v',l2);$('b7').style.setProperty('--v',r2);$('l2').style.width=l2*100+'%';$('r2').style.width=r2*100+'%';$('l2v').textContent=Math.round(l2*100)+'%';$('r2v').textContent=Math.round(r2*100)+'%';}
if(Math.hypot(lx,ly)>.2){traceL.push([lx,ly]);if(traceL.length>900)traceL.shift()}if(Math.hypot(rx,ry)>.2){traceR.push([rx,ry]);if(traceR.length>900)traceR.shift()}
drawCirc('circL',traceL,'#00e5ff');drawCirc('circR',traceR,'#b388ff');$('circLv').textContent=circVal(traceL);$('circRv').textContent=circVal(traceR);
if(lastTs){let hz=Math.min(8000,Math.round(1000/Math.max(ts-lastTs,0.125)));samples.push(hz);if(samples.length>120)samples.shift();history.push(hz);if(history.length>120)history.shift();
$('hz').textContent=hz;$('avg').textContent=Math.round(samples.reduce((a,b)=>a+b,0)/samples.length);$('max').textContent=Math.max(...samples);
const c=$('graph'),x=c.getContext('2d');x.clearRect(0,0,600,180);x.strokeStyle='#00e5ff';x.lineWidth=3;x.beginPath();history.forEach((v,i)=>{let y=170-Math.min(v,1000)/1000*150;i?x.lineTo(i*5,y):x.moveTo(0,y)});x.stroke()}lastTs=ts}
requestAnimationFrame(loop);
$('clearCirc').onclick=()=>{traceL=[];traceR=[]};
$('driftBtn').onclick=async()=>{const p=[...navigator.getGamepads()].find(Boolean);if(!p&&!rawAxes){$('driftText').textContent='Conecta primero el mando por WebHID.';return}$('driftText').textContent='No toques el mando… midiendo 3 segundos.';let a=[];let end=Date.now()+3000;while(Date.now()<end){a.push([...currentAxes(p)]);await new Promise(r=>setTimeout(r,50))}
let avg=i=>a.reduce((s,v)=>s+Math.abs(v[i]),0)/a.length;let L=Math.hypot(avg(0),avg(1)),R=Math.hypot(avg(2),avg(3));$('driftL').textContent=(L*100).toFixed(1)+'%';$('driftR').textContent=(R*100).toFixed(1)+'%';
let m=Math.max(L,R);$('verdict').textContent=m<.03?'Bien':m<.08?'Leve':'Alto';$('verdict').className=m<.03?'ok':m<.08?'warn':'bad';
$('driftText').textContent=m<.03?'Centro sano. No necesitas calibrar.':m<.08?'Drift leve: prueba zona muerta antes de calibrar.':'Drift alto: puede ser desgaste; calibrar sin reparar puede empeorarlo.'};

document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===t));document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('active',p.id==='panel-'+t.dataset.tab))});
let joyMode='normal';
document.querySelectorAll('.mode').forEach(b=>b.onclick=()=>{joyMode=b.dataset.mode;document.querySelectorAll('.mode').forEach(x=>x.classList.toggle('active',x===b));$('modeText').textContent=joyMode==='zoom'?'Zoom x10: ideal para ver drift en el centro.':joyMode==='circ'?'Gira cada stick pegado al borde para circularidad.':'Vista normal del centro.'});
function drawJoy(id,xv,yv,color,trace){const c=$(id),x=c.getContext('2d');const W=c.width,H=c.height,cx=W/2,cy=H/2,R=W*0.433;x.clearRect(0,0,W,H);
x.strokeStyle='#4a5568';x.lineWidth=2;x.beginPath();x.arc(cx,cy,R,0,7);x.stroke();
if(joyMode==='zoom'){x.beginPath();x.arc(cx,cy,R/2,0,7);x.stroke()}
x.beginPath();x.moveTo(cx-R,cy);x.lineTo(cx+R,cy);x.moveTo(cx,cy-R);x.lineTo(cx,cy+R);x.stroke();
let dx=xv,dy=yv;
if(joyMode==='zoom'){const dist=Math.hypot(xv,yv);if(dist>0){const nd=dist<=0.05?(dist/0.05)*0.5:0.5+((dist-0.05)/0.95)*0.5;dx=xv/dist*nd;dy=yv/dist*nd}}
if(joyMode==='circ'&&trace&&trace.length){x.strokeStyle=color;x.lineWidth=3;x.beginPath();trace.forEach((pt,i)=>i?x.lineTo(cx+pt[0]*R,cy+pt[1]*R):x.moveTo(cx+pt[0]*R,cy+pt[1]*R));x.stroke()}
let px=cx+dx*R,py=cy+dy*R;
x.strokeStyle='#9aa7b4';x.lineWidth=2;x.beginPath();x.moveTo(cx,cy);x.lineTo(px,py);x.stroke();
x.fillStyle='#00ff00';x.beginPath();x.arc(px,py,5,0,7);x.fill()}
function joyFrame(){requestAnimationFrame(joyFrame);const p=padIndex!==null?navigator.getGamepads()[padIndex]:[...navigator.getGamepads()].find(Boolean);
let t=currentAxes(p);
let f=v=>(v>=0?'+':'')+v.toFixed(2);
$('lx').textContent=f(t[0]);$('ly').textContent=f(t[1]);$('rx').textContent=f(t[2]);$('ry').textContent=f(t[3]);
drawJoy('joyL',t[0],t[1],'#00e5ff',traceL);drawJoy('joyR',t[2],t[3],'#b388ff',traceR);
if(p||rawAxes){$('infoState').textContent=rawAxes?'Conectado · lectura cruda WebHID':'Conectado · Gamepad (conecta WebHID para lectura cruda)';$('debugText').textContent=(rawAxes?'WebHID crudo':'Gamepad')+' · ejes LX '+f(t[0])+' LY '+f(t[1])+' RX '+f(t[2])+' RY '+f(t[3])}}
requestAnimationFrame(joyFrame);


const modeTexts={diagnostico:'Diagnóstico activo: puedes probar todo sin riesgo; la calibración está bloqueada en este modo.',calibracion:'Calibración activa: acepta la alerta, conecta por WebHID y prueba en temporal antes de guardar.',verificacion:'Verificación activa: mide drift y circularidad otra vez; no se modifica el mando.'};
function setStep(id,cls){const e=$(id);if(e)e.className='fstep '+cls}
document.querySelectorAll('[data-flowmode]').forEach(b=>b.onclick=()=>{document.body.dataset.mode=b.dataset.flowmode;document.querySelectorAll('[data-flowmode]').forEach(x=>x.classList.toggle('active',x===b));$('modeNotice').textContent=modeTexts[b.dataset.flowmode];
 if(b.dataset.flowmode==='calibracion'){setStep('step-cal','now');document.querySelector('[data-tab="cal"]').click()}
 if(b.dataset.flowmode==='verificacion'){setStep('step-verify','now');document.querySelector('.drift-card').scrollIntoView({behavior:'smooth',block:'center'})}
 if(b.dataset.flowmode==='diagnostico')setStep('step-test','now');
 dispatchEvent(new Event('exboard-mode'));});
addEventListener('gamepadconnected',()=>{setStep('step-connect','done');setStep('step-test','now')});
$('driftBtn').addEventListener('click',()=>setTimeout(()=>{setStep('step-test','done');if(document.body.dataset.mode==='verificacion')setStep('step-verify','done');$('statHz').textContent=$('avg').textContent;$('statDrift').textContent=$('verdict').textContent;$('statCirc').textContent=$('circLv').textContent+' / '+$('circRv').textContent;$('statText').textContent='Resumen listo: compara antes y después de calibrar en modo Verificación.'},3400));
addEventListener('error',e=>{const t=$('errorText');if(t)t.textContent='Error: '+e.message+' · Revisa cable, navegador y permiso WebHID.'});

/* Touchpad DualSense/Edge por WebHID: 2 dedos 1920x1080 + clic.
   Gamepad API solo da el clic (boton 17); el dedo requiere WebHID.
   Reporte USB 0x01: dedos en bytes 32..39, clic en byte 9 bit 1. */
let hidTouchDev=null;
function parseTouchPoint(d,o){const c=d.getUint8(o);if(c&0x80)return null;
 const x=d.getUint8(o+1)|((d.getUint8(o+2)&0x0f)<<8);
 const y=(d.getUint8(o+2)>>4)|(d.getUint8(o+3)<<4);
 return{x:Math.min(x,1919),y:Math.min(y,1079)}}
function showFinger(id,pt){const e=$(id);if(!e)return;
 if(!pt){e.classList.remove('on');return}
 e.style.left=(53.2-15.5+pt.x/1920*31)+'%';
 e.style.top=(36-13+pt.y/1080*26)+'%';
 e.classList.add('on')}
function onHidReport(e){if(e.reportId!==1||e.data.byteLength<4)return;
 const d=e.data;
 rawAxes=[rawAxis(d.getUint8(0)),rawAxis(d.getUint8(1)),rawAxis(d.getUint8(2)),rawAxis(d.getUint8(3))];
 rawAxesAt=performance.now();
 $('dot').classList.add('on');$('status').textContent='Mando conectado · lectura cruda WebHID';
 if(rawPadName)$('padName').textContent=rawPadName;
 if(d.byteLength<40)return;
 const f1=parseTouchPoint(d,32),f2=parseTouchPoint(d,36);
 showFinger('finger1',f1);showFinger('finger2',f2);
 const click=!!(d.getUint8(9)&0x02);
 $('touchpad').classList.toggle('on',click);
 if($('touchClick'))$('touchClick').textContent=click?'sí':'no';
 if($('touchText'))$('touchText').textContent=
  f1?('dedo 1: '+f1.x+', '+f1.y+(f2?' · dedo 2: '+f2.x+', '+f2.y:'')):
  f2?('dedo 2: '+f2.x+', '+f2.y):'sin dedo';}
async function attachTouch(dev){if(!dev||hidTouchDev===dev)return;
 try{if(!dev.opened)await dev.open();
 dev.addEventListener('inputreport',onHidReport);hidTouchDev=dev;rawPadName=dev.productName||'Mando PlayStation';
 if($('touchText'))$('touchText').textContent='listo, toca el touchpad';
 }catch(err){if($('touchText'))$('touchText').textContent='WebHID: '+err.message}}
if(navigator.hid){navigator.hid.getDevices().then(ds=>{
 const d=ds.find(x=>x.vendorId===0x054c&&[0x05c4,0x09cc,0x0ce6,0x0df2].includes(x.productId));
 if(d)attachTouch(d)}).catch(()=>{});
 navigator.hid.addEventListener('connect',e=>{
  if(e.device.vendorId===0x054c)attachTouch(e.device)});
 navigator.hid.addEventListener('disconnect',e=>{
  if(e.device===hidTouchDev){hidTouchDev=null;rawAxes=null;rawAxesAt=0;$('status').textContent='Mando desconectado'}});}
