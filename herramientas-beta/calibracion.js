/* Calibración PlayStation vía WebHID — prototipo ExBoarD (no publicado en la web).
   Protocolo de comandos basado en DualShock Calibration GUI (dualshock-tools),
   Copyright (c) 2024 the_al, licencia MIT. Ver LICENSE-THIRD-PARTY.txt.
   No afiliado a Sony. Úsalo bajo tu responsabilidad. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const MODELS={0x05c4:{name:"DualShock 4 V1",type:"ds4"},0x09cc:{name:"DualShock 4 V2",type:"ds4"},
0x0ce6:{name:"DualSense",type:"ds5"},0x0df2:{name:"DualSense Edge",type:"ds5"}};
let dev=null,model=null,hasChanges=false,rangeActive=false,originalFinetune=null,busy=false;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function log(msg){const el=$("calLog");el.textContent=msg;}
function setStatus(msg){$("calStatus").textContent=msg;}
function checksOk(){return document.body.dataset.mode==="calibracion"&&$("calAccept").checked&&$("calBattery").checked&&$("calClone").checked;}
function refreshButtons(){
  $("calConnect").disabled=!checksOk()||busy;
  const ready=!!dev&&checksOk()&&!busy;
  $("calCenter").disabled=!ready||rangeActive;
  $("calRange").disabled=!ready||rangeActive;
  $("calRangeEnd").disabled=!ready||!rangeActive;
  $("calUndo").disabled=!ready||!hasChanges;
  if($("calFine"))$("calFine").disabled=!ready||rangeActive;
  if($("calReset"))$("calReset").disabled=!ready;
  $("calSave").disabled=!ready||!hasChanges;
}
["calAccept","calBattery","calClone"].forEach(id=>$(id).addEventListener("change",refreshButtons));

function allocReq(id,data){
  let maxLen=data.length;
  try{const fr=dev.collections[0].featureReports;
    const rep=fr.find(e=>e.reportId===id);
    const item=rep&&rep.items&&rep.items[0];
    if(item&&item.reportCount)maxLen=item.reportCount;}catch(e){}
  const out=new Uint8Array(maxLen);out.set(data.slice(0,maxLen));return out;
}
async function send(id,data){await dev.sendFeatureReport(id,allocReq(id,data));}
async function recv(id,timeoutMs){
  const p=dev.receiveFeatureReport(id);
  if(!timeoutMs)return p;
  return Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")),timeoutMs))]);
}
function u32(view){return view.buffer.byteLength>=4?view.getUint32(0,false):0;}

async function queryNv(){
  if(model.type==="ds5"){
    await send(0x80,[3,3]);const d=await recv(0x81,3000);
    const ret=d.buffer.byteLength>=5?d.getUint32(1,false):0;
    if(ret===0x03030201)return"locked";
    if(ret===0x03030200)return"unlocked";
    if(ret===0x15010100)return"pending_reboot";
    return"unknown";
  }
  await send(0x08,[0xff,0,12]);const d=await recv(0x11,3000);
  const ret=d.getUint8(1);
  return ret===1?"locked":ret===0?"unlocked":"unknown";
}
async function nvsLock(){
  if(model.type==="ds5"){await send(0x80,[3,1]);await recv(0x81,3000);}
  else await send(0xa0,[10,1,0]);
}
async function nvsUnlock(){
  if(model.type==="ds5"){await send(0x80,[3,2,101,50,64,12]);await recv(0x81,3000);}
  else await send(0xa0,[10,2,0x3e,0x71,0x7f,0x89]);
}
/* Antes de calibrar, el almacenamiento debe estar BLOQUEADO:
   así el cambio queda solo en memoria (temporal) y se pierde al apagar. */
async function ensureTemporaryMode(){
  let st=await queryNv();
  if(st==="pending_reboot")throw new Error("El mando tiene cambios guardados esperando reinicio. Desenchúfalo, espera 10 segundos, vuelve a enchufarlo y reconecta.");
  if(st==="unlocked"){log("Bloqueando almacenamiento para calibrar en modo temporal…");await nvsLock();await sleep(300);st=await queryNv();}
  if(st!=="locked")throw new Error("No se pudo confirmar el bloqueo de escritura ("+st+"). Por seguridad no se escribió nada. Reconecta el mando por USB e inténtalo de nuevo.");
}
async function readFinetune(){
  await send(0x80,[12,2]);await sleep(100);
  const d=await recv(0x81,3000);
  if(d.getUint8(0)!==129||d.getUint8(1)!==12||![2,4].includes(d.getUint8(2))||d.getUint8(3)!==2)return null;
  return Array.from({length:12},(_,i)=>d.getUint16(4+i*2,true));
}
async function verifyGenuine(){
  if(model.type==="ds5"){
    const view=await recv(0x20,3000);
    if(view.getUint8(0)!==0x20||view.buffer.byteLength!==64)throw new Error("Respuesta de información inválida: posible clon. Calibración bloqueada.");
    const build=new TextDecoder().decode(view.buffer.slice(1,12)).trim();
    const year=parseInt(build.slice(-4),10);
    if(!year||year>new Date().getFullYear())throw new Error("Fecha de firmware imposible ("+build+"): posible clon. Calibración bloqueada.");
    if(year<=2021)throw new Error("Firmware de "+year+" demasiado antiguo para calibrar. Actualiza el mando en una PS5 primero.");
    originalFinetune=await readFinetune();
    if(!originalFinetune)throw new Error("El mando no responde a la consulta de ajuste fino: posible clon. Calibración bloqueada.");
    try{localStorage.setItem("exboard-cal-original-"+dev.productId,JSON.stringify({date:new Date().toISOString(),values:originalFinetune}));}catch(e){}
    return "Firmware "+build+" · valores originales registrados: "+originalFinetune.join(", ");
  }
  const view=await recv(0xa3,3000);
  if(view.getUint8(0)!==0xa3||view.buffer.byteLength!==49)throw new Error("Respuesta de información inválida: posible clon. Calibración bloqueada.");
  await recv(0x81,1000); /* un original responde al instante */
  return "Mando reconocido como original. En DualShock 4 no hay valores de ajuste fino que registrar.";
}

$("calConnect").onclick=async()=>{
  if(!navigator.hid){setStatus("⚠️ WebHID no disponible: usa Chrome o Edge en PC/Mac.");return;}
  busy=true;refreshButtons();
  try{
    const filters=Object.keys(MODELS).map(p=>({vendorId:0x054c,productId:Number(p)}));
    const devs=await navigator.hid.requestDevice({filters});
    if(!devs.length){setStatus("No elegiste ningún mando.");return;}
    dev=devs[0];model=MODELS[dev.productId];
    if(!model)throw new Error("Ese mando no es un DualShock 4 / DualSense compatible.");
    if(!dev.opened)await dev.open();
    setStatus("🔍 Verificando "+model.name+"…");
    const info=await verifyGenuine();
    const st=await queryNv();
    hasChanges=false;rangeActive=false;
    setStatus("✅ "+model.name+" conectado y verificado. "+info+" Estado de almacenamiento: "+st+".");
    if($("infoState"))$("infoState").textContent="Conectado y verificado";
    if($("infoType"))$("infoType").textContent=model.name+" (original verificado)";
    if($("infoFirmware"))$("infoFirmware").textContent=model.type==="ds5"?"Verificado (ver estado)":"—";
    log("Listo. Primero calibra en modo temporal, prueba en un juego y solo guarda si quedó mejor.");
  }catch(e){dev=null;model=null;setStatus("⛔ "+e.message);log("No se escribió nada en el mando.");}
  finally{busy=false;refreshButtons();}
};

async function calibCmd(kind,step){
  /* kind: 1=centro, 2=rango · step: 1=iniciar, 3=muestrear, 2=terminar */
  if(model.type==="ds5"){
    await send(0x82,[step,1,kind]);
    const d=await recv(0x83,3000);
    const expected=(0x83<<24)|(1<<16)|(kind<<8)|(step===2?2:1);
    if(u32(d)!==(expected>>>0))throw new Error("El mando rechazó el comando (respuesta inesperada). No sigas: desenchufa, espera 10 s y reconecta.");
  }else{
    await send(0x90,[step,1,kind]);await sleep(200);
    const d1=await recv(0x91,3000),d2=await recv(0x92,3000);
    const e1=((0x91<<24)|(1<<16)|(kind<<8)|(step===2?2:1))>>>0;
    const e2=((0x92<<24)|(1<<16)|(kind<<8)|(step===2?1:0xff))>>>0;
    if(u32(d1)!==e1||u32(d2)!==e2)throw new Error("El mando rechazó el comando (respuesta inesperada). No sigas: desenchufa, espera 10 s y reconecta.");
  }
}

$("calCenter").onclick=async()=>{
  busy=true;refreshButtons();
  try{
    await ensureTemporaryMode();
    log("Suelta los sticks y deja el mando plano sobre la mesa. Midiendo el centro en 3…");
    await sleep(3000);
    await calibCmd(1,1);
    for(let i=0;i<5;i++){await sleep(120);await calibCmd(1,3);}
    await calibCmd(1,2);
    hasChanges=true;document.getElementById("step-cal").className="fstep done";document.getElementById("step-save").className="fstep now";
    log("✅ Centro calibrado en modo TEMPORAL. Pruébalo ahora en el test de arriba o en un juego. Si quedó peor, pulsa Deshacer. Si quedó bien, pulsa Guardar permanente y confirma dos veces.");
  }catch(e){log("⛔ "+e.message);}
  finally{busy=false;refreshButtons();}
};

$("calRange").onclick=async()=>{
  busy=true;refreshButtons();
  try{
    await ensureTemporaryMode();
    await calibCmd(2,1);rangeActive=true;
    log("🔄 Gira AMBOS sticks a fondo en círculos lentos, 4 vueltas completas cada uno, tocando todos los bordes. Cuando termines, pulsa «Finalizar rango».");
  }catch(e){log("⛔ "+e.message);}
  finally{busy=false;refreshButtons();}
};
$("calRangeEnd").onclick=async()=>{
  busy=true;refreshButtons();
  try{
    await calibCmd(2,2);rangeActive=false;hasChanges=true;
    log("✅ Rango calibrado en modo TEMPORAL. Pruébalo en el mapa de circularidad o en un juego. Si quedó peor, pulsa Deshacer. Si quedó bien, pulsa Guardar permanente y confirma dos veces.");
  }catch(e){log("⛔ "+e.message+" Si el mando quedó en modo rango, desenchúfalo 10 segundos para salir sin guardar.");rangeActive=false;}
  finally{busy=false;refreshButtons();}
};

$("calUndo").onclick=async()=>{
  if(!confirm("Deshacer reinicia el mando y descarta la calibración temporal. ¿Seguir?"))return;
  busy=true;refreshButtons();
  try{
    if(model.type==="ds5")await send(0x80,[1,1]);else await send(0xa0,[4,1,0]);
    hasChanges=false;rangeActive=false;dev=null;
    setStatus("↩️ Mando reiniciado: la calibración temporal se descartó y volvió la guardada. Vuelve a conectarlo si quieres reintentar.");
    log("Sin cambios permanentes.");
  }catch(e){log("Desconecta el mando, mantén PS unos 10 segundos para apagarlo y vuelve a enchufarlo: eso descarta lo temporal.");hasChanges=false;dev=null;}
  finally{busy=false;refreshButtons();}
};

$("calSave").onclick=async()=>{
  if(!confirm("⚠️ ¿Guardar la calibración de forma permanente? Esto sobrescribe la calibración almacenada en el mando y NO se puede deshacer con un botón. ¿Ya probaste en temporal que quedó mejor?"))return;
  if(!confirm("Segunda confirmación: ¿confirmas guardar permanente ahora? No desenchufes el cable ni cierres la página mientras guarda."))return;
  busy=true;refreshButtons();
  try{
    log("Guardando… no desenchufes el cable.");
    await nvsUnlock();await sleep(300);await nvsLock();await sleep(300);
    const st=await queryNv();
    hasChanges=false;document.getElementById("step-save").className="fstep done";document.getElementById("step-verify").className="fstep now";
    log("✅ Calibración guardada permanente (estado: "+st+"). Desenchufa el mando, espera 10 segundos y vuelve a enchufarlo para que tome el cambio en todos lados, incluida la PS5/PS4.");
  }catch(e){log("⛔ Error al guardar: "+e.message+" No desenchufes aún; reconecta y revisa el estado antes de reintentar.");}
  finally{busy=false;refreshButtons();}
};

if($("calFine"))$("calFine").onclick=async()=>{
  busy=true;refreshButtons();
  try{
    if(model.type!=="ds5"){log("Ajuste fino: en DualShock 4 no hay valores de ajuste fino que leer. Usa centro y rango en modo temporal.");return;}
    const v=await readFinetune();
    if(!v)throw new Error("El mando no devolvió valores de ajuste fino.");
    log("Ajuste fino actual (solo lectura, no se escribió nada): "+v.join(", ")+". Originales al conectar: "+(originalFinetune?originalFinetune.join(", "):"—"));
  }catch(e){log("⛔ "+e.message);}
  finally{busy=false;refreshButtons();}
};
if($("calReset"))$("calReset").onclick=async()=>{
  if(!confirm("Reiniciar el controlador descarta la calibración temporal no guardada. ¿Seguir?"))return;
  busy=true;refreshButtons();
  try{
    if(model.type==="ds5")await send(0x80,[1,1]);else await send(0xa0,[4,1,0]);
    hasChanges=false;rangeActive=false;dev=null;
    setStatus("↩️ Controlador reiniciado. Vuelve a conectarlo para calibrar.");
    log("Sin cambios permanentes.");
  }catch(e){log("Desconecta el mando, mantén PS unos 10 segundos y vuelve a enchufarlo.");hasChanges=false;dev=null;}
  finally{busy=false;refreshButtons();}
};
addEventListener("exboard-mode",refreshButtons);refreshButtons();
})();
