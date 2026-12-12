const $=id=>document.getElementById(id);let padIndex=null,lastSig="",lastT=0,intervals=[],hzHist=[],hidCount=0,hidLast=performance.now(),hidHz=0;
const names=["✕/A","○/B","□/X","△/Y","L1","R1","L2","R2","Share","Options","L3","R3","↑","↓","←","→","PS/Home","Touchpad"];
$("buttons").innerHTML=names.map((n,i)=>`<i id="b${i}">${n}</i>`).join("");
addEventListener("gamepadconnected",e=>{padIndex=e.gamepad.index;$("status").textContent="✅ Mando detectado: "+e.gamepad.id});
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
function pushHz(hz){hz=Math.round(hz);$("hz").textContent=hz;hzHist.push(hz);if(hzHist.length>90)hzHist.shift();
$("hzAvg").textContent=Math.round(hzHist.reduce((a,b)=>a+b)/hzHist.length);draw()}
function draw(){const c=$("chart"),x=c.getContext("2d");x.clearRect(0,0,c.width,c.height);
const max=Math.max(250,...hzHist)*1.15;x.strokeStyle="#00e5ff";x.lineWidth=3;x.beginPath();
hzHist.forEach((v,i)=>{const px=i/(89)*c.width,py=c.height-(v/max)*c.height;i?x.lineTo(px,py):x.moveTo(px,py)});x.stroke();
x.fillStyle="#fff";x.font="16px Rajdhani";[125,250,500,1000].forEach(v=>{if(v<max)x.fillText(v+" Hz",8,c.height-(v/max)*c.height)})}
$("driftBtn").onclick=()=>{let maxL=0,maxR=0,n=0;$("driftResult").textContent="Midiendo… no toques los joysticks.";
const t=setInterval(()=>{const gp=padIndex!==null?navigator.getGamepads()[padIndex]:null;if(gp){maxL=Math.max(maxL,Math.hypot(gp.axes[0],gp.axes[1]));maxR=Math.max(maxR,Math.hypot(gp.axes[2],gp.axes[3]));n++}
if(n>=30){clearInterval(t);const m=Math.max(maxL,maxR),pct=(m*100).toFixed(1);
$("driftResult").textContent=!n?"⚠️ No se detectó mando.":m<0.03?`✅ Sin drift (${pct}%). Tus sticks reposan en el centro.`:
m<0.10?`🟡 Drift leve (${pct}%). Izquierdo ${(maxL*100).toFixed(1)}% · Derecho ${(maxR*100).toFixed(1)}%.`:
`🔴 Drift severo (${pct}%). Izquierdo ${(maxL*100).toFixed(1)}% · Derecho ${(maxR*100).toFixed(1)}%. Probable desgaste mecánico.`}},100)};
requestAnimationFrame(loop);