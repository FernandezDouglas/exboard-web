// Editores propios Textos/Descargas/Tienda: mismo sistema visual que Pedidos.
// Guardan los JSON reales del repo con la sesión OAuth de GitHub ya validada.
(function(){
  const {$,esc,findToken}=window.ExbAdmin;
  const REPO='FernandezDouglas/exboard-web';
  const SCHEMAS={
    textos:{title:'📝 Textos de la página',sub:'Portada, Bio, Redes, Descargas y Tienda. Cambia, guarda y en 1–2 minutos se ve en tu web.',path:'data/content.json',kind:'object',fields:[
      ['hero_tagline','1️⃣ Frase de la portada','textarea','La frase grande bajo tu nombre al entrar a la web.'],
      ['bio_sub','2️⃣ Texto corto de Bio','text','La línea pequeña bajo el título «Bio».'],
      ['redes_sub','3️⃣ Texto corto de Redes','textarea','La línea bajo «Mis redes».'],
      ['descargas_sub','4️⃣ Texto corto de Descargas','textarea','La línea bajo «Descargas».'],
      ['tienda_sub','5️⃣ Texto corto de Tienda','textarea','La línea bajo «Tienda».']]},
    descargas:{title:'⬇️ Descargas',sub:'Tus programas gratis para la comunidad, con confirmación antes de descargar.',path:'data/downloads.json',kind:'items',singular:'Programa',fields:[
      ['name','Nombre del programa','text','Ejemplo: Opti PollRate'],
      ['description','¿Para qué sirve?','textarea','Explícalo simple, como a tu comunidad.'],
      ['version','Versión','text','Ejemplo: v3.1.0'],
      ['size','Tamaño del archivo','text','Ejemplo: 13.2 MB'],
      ['file','Archivo para descargar','upload','Sube .exe/.zip (máx. 25 MB) o deja la ruta actual.','downloads'],
      ['icon','Emoji de la tarjeta','text','Un solo emoji, ejemplo: 🎮']]},
    tienda:{title:'🛒 Tienda',sub:'Productos con foto, precio y botón para pedir por Discord o comprar.',path:'data/products.json',kind:'items',singular:'Producto',fields:[
      ['name','Nombre del producto','text','Ejemplo: Optimización Pro'],
      ['description','¿Qué incluye?','textarea','Qué recibe el cliente, en líneas cortas.'],
      ['price','Precio','text','Ejemplo: $75 USD'],
      ['image','Foto del producto','upload','Imagen cuadrada se ve mejor (máx. 25 MB).','assets/products'],
      ['order_url','Enlace del botón «Pedir»','text','Invitación de Discord o enlace de compra.'],
      ['button_label','Texto del botón (opcional)','text','Vacío = «Pedir por Discord». Afiliados: Comprar'],
      ['badge','Etiqueta (opcional)','text','Ejemplo: Recomendado por ExBoarD'],
      ['note','Aviso bajo el botón (opcional)','textarea','Para afiliados: comisión sin costo extra.'],
      ['confirm_title','Título de confirmación (opcional)','text','Ejemplo: ¿Comprar en Razer?']]}
  };
  let current='', sha='', data=null, dirty=false;
  const headers=()=>({Authorization:'Bearer '+findToken(),Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'});
  const b64utf8=s=>{const b=new TextEncoder().encode(s);let bin='';b.forEach(c=>bin+=String.fromCharCode(c));return btoa(bin);};
  const unb64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g,'')),c=>c.charCodeAt(0)));
  let toastTimer=null;
  function toast(t,type){
    let el=$('exb-editor-toast');
    if(!el){el=document.createElement('div');el.id='exb-editor-toast';el.setAttribute('role','status');el.setAttribute('aria-live','polite');document.body.appendChild(el);}
    el.className='show '+(type||'info'); el.textContent=t;
    clearTimeout(toastTimer);
    if(type!=='saving')toastTimer=setTimeout(()=>{el.className='';},type==='error'?9000:6500);
  }
  function msg(t,type){
    const el=$('exb-editor-msg'); el.textContent=t||''; el.className='mut editor-msg '+(type||'');
    if(t&&(type==='success'||type==='error'||type==='warning'||type==='saving'))toast(t,type);
  }
  function fieldHtml(f,val){
    const [name,label,type,hint]=f;
    const input=type==='textarea'
      ? '<textarea data-field="'+name+'" rows="4">'+esc(val||'')+'</textarea>'
      : '<input data-field="'+name+'" type="text" value="'+esc(val||'')+'">';
    const upload=type==='upload' ? '<input type="file" data-upload="'+name+'" data-folder="'+f[4]+'">' : '';
    return '<label>'+esc(label)+input+upload+(hint?'<small>'+esc(hint)+'</small>':'')+'</label>';
  }
  function render(){
    const sch=SCHEMAS[current];
    $('exb-editor-title').textContent=sch.title;
    $('exb-editor-sub').textContent=sch.sub;
    if(sch.kind==='object'){
      $('exb-editor-body').innerHTML='<div class="card"><form class="form editor-form" data-item="0">'+sch.fields.map(f=>fieldHtml(f,data[f[0]])).join('')+'</form></div>';
    }else{
      const items=data.items||[];
      $('exb-editor-body').innerHTML=items.map((it,i)=>
        '<div class="card editor-item"><div class="toolbar"><h2 style="margin:0">'+esc(it.icon||'')+' '+esc(it.name||sch.singular+' '+(i+1))+'</h2><span class="sp"></span>'+
        '<button class="btn ghost" type="button" data-move="-1" data-i="'+i+'">↑</button><button class="btn ghost" type="button" data-move="1" data-i="'+i+'">↓</button>'+
        '<button class="btn ghost danger" type="button" data-del="'+i+'">Eliminar</button></div>'+
        '<form class="form editor-form" data-item="'+i+'">'+sch.fields.map(f=>fieldHtml(f,it[f[0]])).join('')+'</form></div>').join('')+
        '<div class="toolbar"><button class="btn ghost" id="exb-editor-add" type="button">➕ Agregar '+esc(sch.singular.toLowerCase())+'</button></div>';
      const add=$('exb-editor-add'); if(add)add.onclick=()=>{collect();data.items.push({});dirty=true;render();msg('⚠️ Nuevo elemento agregado. Llénalo y pulsa Guardar / Publicar.','warning');};
      document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{collect();if(confirm('¿Eliminar este elemento? Se aplicará al guardar.')){data.items.splice(+b.dataset.del,1);dirty=true;render();msg('⚠️ Elemento eliminado en pantalla. Pulsa Guardar / Publicar para aplicar la eliminación.','warning');}});
      document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>{collect();const i=+b.dataset.i,j=i+ +b.dataset.move;if(j<0||j>=data.items.length)return;[data.items[i],data.items[j]]=[data.items[j],data.items[i]];dirty=true;render();});
    }
    document.querySelectorAll('#exb-editor-body [data-field]').forEach(el=>el.addEventListener('input',()=>{dirty=true;msg('⚠️ Cambios sin guardar. Pulsa Guardar / Publicar para aplicarlos.','dirty');}));
    document.querySelectorAll('#exb-editor-body [data-upload]').forEach(el=>el.addEventListener('change',()=>upload(el)));
  }
  function collect(){
    const sch=SCHEMAS[current]; if(!data)return;
    document.querySelectorAll('#exb-editor-body form[data-item]').forEach(form=>{
      const target=sch.kind==='object'?data:data.items[+form.dataset.item];
      form.querySelectorAll('[data-field]').forEach(el=>{
        const v=el.value.trim();
        if(v)target[el.dataset.field]=v; else delete target[el.dataset.field];
      });
    });
  }
  async function gh(path,opts){
    const r=await fetch('https://api.github.com/repos/'+REPO+path,{...opts,headers:{...headers(),...(opts&&opts.headers||{})}});
    const d=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(d.message||r.status);
    return d;
  }
  async function load(){
    const sch=SCHEMAS[current]; msg('Cargando datos…');
    const d=await gh('/contents/'+sch.path+'?ref=main');
    sha=d.sha; data=JSON.parse(unb64(d.content)); dirty=false; render(); msg('');
  }
  async function upload(input){
    const file=input.files[0]; if(!file)return;
    if(file.size>25*1024*1024){msg('❌ Archivo muy grande: máximo 25 MB. No se subió.','error');input.value='';return;}
    const folder=input.dataset.folder;
    const safe=file.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9._-]+/g,'-');
    const path=folder+'/'+safe;
    msg('⏳ Subiendo '+file.name+'…','saving');
    try{
      let oldSha=''; try{oldSha=(await gh('/contents/'+path+'?ref=main')).sha;}catch(e){}
      const buf=new Uint8Array(await file.arrayBuffer()); let bin='';
      for(let i=0;i<buf.length;i+=32768)bin+=String.fromCharCode.apply(null,buf.subarray(i,i+32768));
      await gh('/contents/'+path,{method:'PUT',body:JSON.stringify({message:'Admin: subir '+path,content:btoa(bin),branch:'main',...(oldSha?{sha:oldSha}:{})})});
      const form=input.closest('form'); form.querySelector('[data-field="'+input.dataset.upload+'"]').value='/'+path;
      dirty=true; msg('✅ Archivo subido: /'+path+'. Ahora pulsa Guardar / Publicar para aplicar el cambio.','success');
    }catch(e){msg('❌ No se pudo subir el archivo: '+e.message,'error');}
  }
  async function save(){
    collect();
    const sch=SCHEMAS[current];
    if(sch.kind==='items'&&(data.items||[]).some(it=>!it.name)){msg('❌ No se guardó: cada elemento necesita nombre antes de guardar.','error');return;}
    const btn=$('exb-editor-save'); btn.disabled=true; msg('⏳ Guardando en GitHub…','saving'); btn.textContent='⏳ Guardando…';
    try{
      const body={message:'Admin: actualizar '+current,content:b64utf8(JSON.stringify(data,null,2)+'\n'),sha,branch:'main'};
      const d=await gh('/contents/'+sch.path,{method:'PUT',body:JSON.stringify(body)});
      sha=d.content.sha; dirty=false; render(); msg('✅ Guardado correctamente. Se verá en tu web en 1–2 minutos.','success');
    }catch(e){
      msg('❌ No se guardó: '+e.message+'. Tus cambios siguen en pantalla; recarga los datos solo si hace falta y vuelve a intentarlo.','error');
    }
    btn.disabled=false; btn.textContent='💾 Guardar / Publicar';
  }
  async function open(name){
    if(!SCHEMAS[name])return;
    if(current!==name||!data){current=name;data=null;
      $('exb-editor-title').textContent=SCHEMAS[name].title;$('exb-editor-sub').textContent=SCHEMAS[name].sub;$('exb-editor-body').innerHTML='';
      try{await load();}catch(e){msg('❌ No se pudieron cargar los datos: '+e.message,'error');}
    }
  }
  $('exb-editor-save').onclick=save;
  $('exb-editor-reload').onclick=()=>{if(dirty&&!confirm('Hay cambios sin guardar. ¿Recargar y perderlos?'))return;load().catch(e=>msg('❌ No se pudieron recargar los datos: '+e.message,'error'));};
  window.ExbEditors={open,isDirty:()=>dirty};
})();
