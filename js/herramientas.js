const $=id=>document.getElementById(id);let padIndex=null,lastSig="",lastT=0,intervals=[],hzHist=[],hidCount=0,hidLast=performance.now(),hidHz=0;
const names=["✕/A","○/B","□/X","△/Y","L1","R1","L2","R2","Share","Options","L3","R3","↑","↓","←","→","PS/Home","Touchpad"];
$("buttons").innerHTML=names.map((n,i)=>`<i id="b${i}">${n}</i>`).join("");
addEventListener("gamepadconnected",e=>{window.exbTrack&&exbTrack("mando",true);padIndex=e.gamepad.index;$("status").textContent="✅ Mando detectado: "+e.gamepad.id});
addEventListener("gamepaddisconnected",()=>{padIndex=null;$("status").textContent="⏳ Mando desconectado. Conéctalo por cable y pulsa un botón."});
$("hidBtn").onclick=async()=>{if(!navigator.hid){$("status").textContent="⚠️ WebHID no disponible: usa Chrome o Edge en PC.";return}
try{const devs=await navigator.hid.requestDevice({filters:[]});if(!devs.length)return;const d=devs[0];await d.open();
$("status").textContent="✅ WebHID conectado: "+d.productName;d.addEventListener("inputreport",()=>{hidCount++});}catch(e){$("status").textContent="⚠️ No se pudo conectar por WebHID."}};
function fmt(v){return (v>=0?"+":"")+v.toFixed(2)}
function loop(now){requestAnimationFrame(loop);
if(now-hidLast>=1000){hidHz=hidCount*1000/(now-hidLast);hidCount=0;hidLast=now;if(hidHz>0)pushHz(hidHz)}
const gp=padIndex!==null?navigator.getGamepads()[padIndex]:[...navigator.getGamepads()].find(Boolean);
if(!gp)return;padIndex=gp.index;const [lx,ly,rx,ry]=gp.axes;
$("lx").textContent=fmt(lx);$("ly").textContent=fmt(ly);$("rx").textContent=fmt(rx);$("ry").textContent=fmt(ry);
$("padStickL").setAttribute("transform",`translate(${lx*20} ${ly*20})`);
$("padStickR").setAttribute("transform",`translate(${rx*20} ${ry*20})`);
gp.buttons.forEach((b,i)=>{const el=$("b"+i);if(el)el.className=b.pressed?"on":"";
const pv=$("pad-b"+i);if(pv)pv.classList.toggle("on",b.pressed||b.value>0.05)});
const l2=gp.buttons[6]?.value||0,r2=gp.buttons[7]?.value||0;
for(const[id,v]of[["pad-b6",l2],["pad-b7",r2]]){const g=$(id),r=g.querySelector("rect");
r.style.fill=v>0.02?`rgba(0,229,255,${0.25+v*0.75})`:"#171038";
r.style.filter=v>0.02?`drop-shadow(0 0 ${6+v*14}px #00e5ff)`:""}
$("pad-l2pct").textContent=Math.round(l2*100)+"%";$("pad-r2pct").textContent=Math.round(r2*100)+"%";
$("l2v").textContent=Math.round(l2*100)+"%";$("r2v").textContent=Math.round(r2*100)+"%";
const sig=gp.axes.map(v=>v.toFixed(3)).join()+gp.buttons.map(b=>b.value.toFixed(2)).join();
if(sig!==lastSig){if(lastT){const dt=now-lastT;if(dt>0&&dt<100)intervals.push(dt);if(intervals.length>240)intervals.shift()}lastSig=sig;lastT=now}
if(intervals.length>10&&!hidHz){const avg=intervals.reduce((a,b)=>a+b)/intervals.length;pushHz(1000/avg)}}
function pushHz(hz){window.exbTrack&&exbTrack("polling",true);hz=Math.round(hz);$("hz").textContent=hz;hzHist.push(hz);if(hzHist.length>90)hzHist.shift();
$("hzAvg").textContent=Math.round(hzHist.reduce((a,b)=>a+b)/hzHist.length);draw()}
function draw(){const c=$("chart"),x=c.getContext("2d");x.clearRect(0,0,c.width,c.height);
const max=Math.max(250,...hzHist)*1.15;x.strokeStyle="#00e5ff";x.lineWidth=3;x.beginPath();
hzHist.forEach((v,i)=>{const px=i/(89)*c.width,py=c.height-(v/max)*c.height;i?x.lineTo(px,py):x.moveTo(px,py)});x.stroke();
x.fillStyle="#fff";x.font="16px Rajdhani";[125,250,500,1000].forEach(v=>{if(v<max)x.fillText(v+" Hz",8,c.height-(v/max)*c.height)})}
$("driftBtn").onclick=()=>{let maxL=0,maxR=0,n=0;$("driftResult").textContent="Midiendo… no toques los joysticks.";
const t=setInterval(()=>{const gp=padIndex!==null?navigator.getGamepads()[padIndex]:null;if(gp){maxL=Math.max(maxL,Math.hypot(gp.axes[0],gp.axes[1]));maxR=Math.max(maxR,Math.hypot(gp.axes[2],gp.axes[3]));n++}
if(n>=30){clearInterval(t);if(n)window.exbTrack&&exbTrack("drift");const m=Math.max(maxL,maxR),pct=(m*100).toFixed(1);
$("driftResult").textContent=!n?"⚠️ No se detectó mando.":m<0.03?`✅ Sin drift (${pct}%). Tus sticks reposan en el centro.`:
m<0.10?`🟡 Drift leve (${pct}%). Izquierdo ${(maxL*100).toFixed(1)}% · Derecho ${(maxR*100).toFixed(1)}%.`:
`🔴 Drift severo (${pct}%). Izquierdo ${(maxL*100).toFixed(1)}% · Derecho ${(maxR*100).toFixed(1)}%. Probable desgaste mecánico.`}},100)};
requestAnimationFrame(loop);
// Centro, rango y circularidad (solo lectura)
let circRec=false,circPts={L:[],R:[]},circCenter={L:[],R:[]},circPhase=0,circT0=0;
function circDrawOne(id,k,col){const c=$(id),x=c.getContext("2d"),cx=170,cy=170,R=150;
x.clearRect(0,0,340,340);x.strokeStyle="#7c4dff88";x.lineWidth=2;
[1,.75,.5,.25].forEach(f=>{x.beginPath();x.arc(cx,cy,R*f,0,7);x.stroke()});
x.strokeStyle="#ffffff33";x.beginPath();x.moveTo(cx-R,cy);x.lineTo(cx+R,cy);x.moveTo(cx,cy-R);x.lineTo(cx,cy+R);x.stroke();
x.strokeStyle=col;x.lineWidth=2.5;x.beginPath();
circPts[k].forEach(([a,b],i)=>{const px=cx+a*R,py=cy+b*R;i?x.lineTo(px,py):x.moveTo(px,py)});x.stroke();
const cen=circCenter[k];if(cen.length){const mx=cen.reduce((s,v)=>s+v[0],0)/cen.length,my=cen.reduce((s,v)=>s+v[1],0)/cen.length;
x.fillStyle=col;x.beginPath();x.arc(cx+mx*R,cy+my*R,5,0,7);x.fill()}}
function circDraw(){circDrawOne("circL","L","#00e5ff");circDrawOne("circR","R","#b388ff")}
circDraw();
$("circReset").onclick=()=>{circRec=false;circPts={L:[],R:[]};circCenter={L:[],R:[]};circDraw();$("circResult").textContent="Aún sin medir.";["L","R"].forEach(k=>{$("circPct"+k).textContent="—%";$("circSem"+k).textContent="⚪";$("circDetail"+k).textContent="Centro y rango: aún sin medir."});$("circBtn").textContent="Iniciar medición"};
$("circBtn").onclick=()=>{circPts={L:[],R:[]};circCenter={L:[],R:[]};circRec=true;circPhase=1;circT0=performance.now();
$("circResult").textContent="⏳ Fase 1: deja los sticks quietos, sin tocarlos…";$("circBtn").textContent="Midiendo…"};
setInterval(()=>{if(!circRec)return;const gp=padIndex!==null?navigator.getGamepads()[padIndex]:null;
if(!gp){$("circResult").textContent="⚠️ No se detectó mando. Conéctalo por USB y pulsa un botón.";circRec=false;return}
const[lx,ly,rx,ry]=gp.axes,el=(performance.now()-circT0)/1000;
if(circPhase===1){circCenter.L.push([lx,ly]);circCenter.R.push([rx,ry]);circDraw();
if(el>=2){circPhase=2;circT0=performance.now();$("circResult").textContent="🔄 Fase 2: gira cada stick a fondo en círculos lentos, 3 vueltas por stick."}return}
circPts.L.push([lx,ly]);circPts.R.push([rx,ry]);circDraw();
const done=k=>{const q=[0,0,0,0];circPts[k].forEach(([a,b])=>{const r=Math.hypot(a,b);let i=b<0?(a>=0?0:1):(a<0?2:3);q[i]=Math.max(q[i],r)});return q};
if(el>=12){circRec=false;window.exbTrack&&exbTrack("circularidad");$("circBtn").textContent="Medir de nuevo";
const rep=k=>{const q=done(k),cen=circCenter[k],mx=cen.reduce((s,v)=>s+v[0],0)/cen.length,my=cen.reduce((s,v)=>s+v[1],0)/cen.length;
const off=Math.hypot(mx,my),min=Math.min(...q),avg=q.reduce((a,b)=>a+b)/4,pct=avg*100;
$("circPct"+k).textContent=pct.toFixed(0)+"%";
$("circSem"+k).textContent=pct>=95&&off<=0.03&&min>=0.90?"✅":pct>=90&&off<=0.10?"🟡":"🔴";
$("circDetail"+k).textContent=`Centro corrido ${off.toFixed(2)} ${off>0.10?"🔴":off>0.03?"🟡":"✅"} · rango mín ${min.toFixed(2)} ${min<0.90?"🔴 corto":"✅"}`};
rep("L");rep("R");$("circResult").textContent="✅ Medición lista: revisa cada stick en su panel."}},50);
