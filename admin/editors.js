// Editores propios Marca/Textos/Descargas/Tienda: mismo sistema visual que Pedidos.
// Guardan los JSON reales del repo con la sesión OAuth de GitHub ya validada.
(function(){
  const {$,esc,findToken}=window.ExbAdmin;
  const REPO='FernandezDouglas/exboard-web';
  const SCHEMAS={
    marca:{title:'🎨 Marca',sub:'Nombre del gamer, título, logo, colores y redes. Cambia, guarda y en 1–2 minutos se ve en tu web.',path:'data/brand.json',kind:'object',fields:[
      ['name','1️⃣ Nombre del gamer','text','Ejemplo: ExBoarD. Se cambia en menú, portada, Bio, Tienda y pie.'],
      ['title','2️⃣ Título de la pestaña','text','El título que se ve en la pestaña del navegador.'],
      ['logo','3️⃣ Logo','upload','Sube PNG/JPG/WebP (máx. 25 MB) o pega una ruta/enlace https.','assets'],
      ['theme','4️⃣ Plantilla de colores','select','Elige una plantilla; abajo puedes ajustar los dos colores.','',[
        ['neon','Neón eléctrico (actual)'],['rojo','Rojo guerra'],['verde','Verde tóxico'],
        ['dorado','Dorado pro'],['rosa','Rosa neón'],['hielo','Azul hielo'],['personalizado','Personalizado']]],
      ['primary','5️⃣ Color principal','color','Botones, bordes y brillos.'],
      ['secondary','6️⃣ Color secundario','color','Segundo color del degradado.'],
      ['socials.facebook','Facebook','text','Enlace https completo.'],
      ['socials.instagram','Instagram','text','Enlace https completo.'],
      ['socials.tiktok','TikTok','text','Enlace https completo.'],
      ['socials.youtube','YouTube','text','Enlace https completo.'],
      ['socials.twitch','Twitch','text','Enlace https completo.'],
      ['socials.kick','Kick','text','Enlace https completo.'],
      ['socials.discord','Discord','text','Invitación https completa.']]},
    textos:{title:'📝 Textos de la página',sub:'Organizado por secciones: Portada, Etiquetas, Sobre y Redes. Cambia, guarda y en 1–2 minutos se ve en tu web.',path:'data/content.json',kind:'object',sections:[['🏠 Portada',['hero_tagline']],['🏷️ Etiquetas',['hero_tags']],['👤 Sobre',['bio_title_prefix','bio_sub','bio_long','bio_phrase','bio_card1_kicker','bio_card1_title','bio_card1_text','bio_card2_kicker','bio_card2_title','bio_card2_text','bio_card3_kicker','bio_card3_title','bio_card3_text','bio_card4_kicker','bio_card4_title','bio_card4_text']],['🔗 Redes',['redes_sub']]],fields:[
      ['hero_tagline','Frase de la portada','textarea','La frase grande bajo tu nombre al entrar a la web.'],
      ['hero_tags','Etiquetas bajo el título','taglist','Streamer, Gamer, Warzone Pro-Player… Agrega, elimina o reordena con ↑ ↓. Máximo 8.'],
      ['bio_title_prefix','Título de Sobre (antes del nombre)','text','Ejemplo: Sobre. El nombre del gamer se cambia en Marca.'],
      ['bio_sub','Texto corto de Bio','text','La línea pequeña bajo el título «Sobre».'],
      ['bio_long','Bio larga completa','textarea','El párrafo principal de Sobre. No pongas datos personales.'],
      ['bio_phrase','Frase / sello de la Bio','textarea','La frase final del párrafo principal.'],
      ['bio_card1_kicker','Tarjeta 1 de Bio · etiqueta','text','La palabra pequeña arriba de la tarjeta.'],
      ['bio_card1_title','Tarjeta 1 de Bio · título','text','Título visible de la tarjeta.'],
      ['bio_card1_text','Tarjeta 1 de Bio · texto','textarea','Texto visible de la tarjeta.'],
      ['bio_card2_kicker','Tarjeta 2 de Bio · etiqueta','text','La palabra pequeña arriba de la tarjeta.'],
      ['bio_card2_title','Tarjeta 2 de Bio · título','text','Título visible de la tarjeta.'],
      ['bio_card2_text','Tarjeta 2 de Bio · texto','textarea','Texto visible de la tarjeta.'],
      ['bio_card3_kicker','Tarjeta 3 de Bio · etiqueta','text','La palabra pequeña arriba de la tarjeta.'],
      ['bio_card3_title','Tarjeta 3 de Bio · título','text','Título visible de la tarjeta.'],
      ['bio_card3_text','Tarjeta 3 de Bio · texto','textarea','Texto visible de la tarjeta.'],
      ['bio_card4_kicker','Tarjeta 4 de Bio · etiqueta','text','La palabra pequeña arriba de la tarjeta.'],
      ['bio_card4_title','Tarjeta 4 de Bio · título','text','Título visible de la tarjeta.'],
      ['bio_card4_text','Tarjeta 4 de Bio · texto','textarea','Texto visible de la tarjeta.'],
      ['redes_sub','Texto corto de Redes','textarea','La línea bajo «Mis redes».']]},
    noticias:{title:'📰 Noticias y últimos videos',sub:'Título de la sección y tarjetas de video. Agrega, elimina o reordena con ↑ ↓; guarda y en 1–2 minutos se ve en tu web.',path:'data/news.json',kind:'news',singular:'Video',headerFields:[
      ['title','Título de la sección','text','Ejemplo: Noticias y últimos videos'],
      ['updated','Texto de actualización','text','Ejemplo: Actualizado el 15 de diciembre de 2026'],
      ['subtitle','Texto corto bajo el título','textarea','La línea que explica la sección.']],fields:[
      ['title','Título de la tarjeta','text','Ejemplo: ¿Jugar en PC es ventaja o excusa?'],
      ['thumb_title','Texto grande de la miniatura','text','Corto y llamativo. Ejemplo: PC vs PS5'],
      ['image','Miniatura (foto, opcional)','upload','Sube JPG/PNG/WebP (máx. 25 MB) o pega ruta/enlace https. Vacío = degradado con texto.','assets/noticias'],
      ['badge','Etiqueta (opcional)','text','Ejemplo: Nuevo'],
      ['date','Fecha / hora (opcional)','text','Ejemplo: 15 dic, 7:00 PM'],
      ['meta','Dato corto (opcional)','text','Ejemplo: Debate abierto o 1.000 vistas'],
      ['text','Texto de la tarjeta','textarea','Descripción corta del video.'],
      ['tags','Etiquetas','text','Separadas por comas. Ejemplo: Meta, Warzone, Debate. Máximo 8.'],
      ['facebook','Enlace Facebook (opcional)','text','Enlace https completo al video.'],
      ['tiktok','Enlace TikTok (opcional)','text','Enlace https completo al video.'],
      ['youtube','Enlace YouTube (opcional)','text','Enlace https completo al video.'],
      ['instagram','Enlace Instagram (opcional)','text','Enlace https completo al video.']]},
    descargas:{title:'⬇️ Descargas',sub:'Título, texto, visibilidad y programas gratis para la comunidad.',path:'data/downloads.json',kind:'items',singular:'Programa',headerTitle:'⬇️ Encabezado y visibilidad',headerFields:[['enabled','Sección en la web','toggle','Activa u oculta Descargas y su enlace del menú.'],['title','Título de la sección','text','Ejemplo: Descargas para la comunidad'],['subtitle','Texto bajo el título','textarea','La línea que explica la sección.'],['empty_title','Título si no hay programas','text','Ejemplo: Pronto'],['empty_text','Texto si no hay programas','textarea','Mensaje cuando la lista está vacía.']],fields:[
      ['name','Nombre del programa','text','Ejemplo: Opti PollRate'],
      ['description','¿Para qué sirve?','textarea','Explícalo simple, como a tu comunidad.'],
      ['version','Versión','text','Ejemplo: v3.1.0'],
      ['size','Tamaño del archivo','text','Ejemplo: 13.2 MB'],
      ['file','Archivo para descargar','upload','Sube .exe/.zip (máx. 25 MB) o deja la ruta actual.','downloads'],
      ['icon','Emoji de la tarjeta','text','Un solo emoji, ejemplo: 🎮']]},
    tienda:{title:'🛒 Tienda',sub:'Título, texto, visibilidad y productos con foto y precio.',path:'data/products.json',kind:'items',singular:'Producto',headerTitle:'🛒 Encabezado y visibilidad',headerFields:[['enabled','Sección en la web','toggle','Activa u oculta Tienda y su enlace del menú.'],['title','Título de la sección','text','Ejemplo: Tienda ExBoarD'],['subtitle','Texto bajo el título','textarea','La línea que explica la sección.'],['empty_title','Título si no hay productos','text','Ejemplo: Pronto'],['empty_text','Texto si no hay productos','textarea','Mensaje cuando la lista está vacía.']],fields:[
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
  const THEMES={neon:['#00e5ff','#7c4dff'],rojo:['#ff2a3c','#ff7a18'],verde:['#39ff6a','#00c2a8'],dorado:['#ffd23f','#ff8a00'],rosa:['#ff4fd8','#7c4dff'],hielo:['#7dd7ff','#2f6bff']};
  const getVal=(obj,path)=>path.split('.').reduce((o,k)=>o&&typeof o==='object'?o[k]:undefined,obj);
  function setVal(obj,path,val){const ks=path.split('.');let o=obj;ks.slice(0,-1).forEach(k=>{if(!o[k]||typeof o[k]!=='object')o[k]={};o=o[k];});if(val)o[ks[ks.length-1]]=val;else delete o[ks[ks.length-1]];}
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
    if(Array.isArray(val))val=val.join(', ');
    if(type==='toggle')return '<label>'+esc(label)+'<button class="section-toggle'+(val===false?' off':'')+'" type="button" data-header-toggle="'+name+'" aria-pressed="'+(val!==false)+'">'+(val===false?'🚫 Oculta en la web — tocar para activar':'✅ Activa en la web — tocar para ocultar')+'</button>'+(hint?'<small>'+esc(hint)+'</small>':'')+'</label>';
    let input;
    if(type==='textarea')input='<textarea data-field="'+name+'" rows="4">'+esc(val||'')+'</textarea>';
    else if(type==='select')input='<select data-field="'+name+'">'+(f[5]||[]).map(o=>'<option value="'+esc(o[0])+'"'+(o[0]===val?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select>';
    else if(type==='color')input='<span class="color-row"><input data-field="'+name+'" type="color" value="'+esc(/^#[0-9a-f]{6}$/i.test(val||'')?val:'#00e5ff')+'"><code data-color-code="'+name+'">'+esc(val||'')+'</code></span>';
    else input='<input data-field="'+name+'" type="text" value="'+esc(val||'')+'">';
    const upload=type==='upload' ? '<input type="file" data-upload="'+name+'" data-folder="'+f[4]+'">' : '';
    return '<label>'+esc(label)+input+upload+(hint?'<small>'+esc(hint)+'</small>':'')+'</label>';
  }
  function brandPreviewHtml(){
    if(current!=='marca')return '';
    return '<div class="card brand-preview"><img id="brand-preview-logo" alt="Logo"><div><b id="brand-preview-name"></b><span id="brand-preview-title"></span></div><button class="btn" type="button">Botón de ejemplo</button></div>';
  }
  function updateBrandPreview(){
    if(current!=='marca')return;
    const val=n=>{const el=document.querySelector('[data-field="'+n+'"]');return el?el.value.trim():'';};
    const primary=val('primary')||'#00e5ff',secondary=val('secondary')||'#7c4dff';
    const box=document.querySelector('.brand-preview');if(!box)return;
    box.style.setProperty('--cyan',primary);box.style.setProperty('--violet',secondary);
    $('brand-preview-name').textContent=val('name')||'Nombre del gamer';
    $('brand-preview-title').textContent=val('title')||'Título de la pestaña';
    const logo=val('logo');const img=$('brand-preview-logo');
    if(logo&&(logo.startsWith('/')||/^https:\/\//i.test(logo))){img.src=logo;img.hidden=false;}else img.hidden=true;
    document.querySelectorAll('[data-color-code]').forEach(el=>{el.textContent=val(el.dataset.colorCode);});
  }
  function tagListHtml(f,bare){
    const [name,label,,hint]=f;
    const tags=Array.isArray(data[name])?data[name]:[];
    return (bare?'':'<div class="card tag-editor"><h2 style="margin:0 0 6px">'+esc(label)+'</h2>')+
      (hint?'<p class="mut" style="margin:0 0 12px">'+esc(hint)+'</p>':'')+
      tags.map((tag,i)=>'<div class="tag-row"><input type="text" maxlength="40" data-tag-list="'+esc(name)+'" data-tag-index="'+i+'" value="'+esc(tag)+'" aria-label="Etiqueta '+(i+1)+'">'+
        '<button class="btn ghost" type="button" data-tag-move="-1" data-tag-name="'+esc(name)+'" data-tag-index="'+i+'" '+(i===0?'disabled':'')+' aria-label="Subir etiqueta">↑</button>'+
        '<button class="btn ghost" type="button" data-tag-move="1" data-tag-name="'+esc(name)+'" data-tag-index="'+i+'" '+(i===tags.length-1?'disabled':'')+' aria-label="Bajar etiqueta">↓</button>'+
        '<button class="btn ghost danger" type="button" data-tag-del="'+esc(name)+'" data-tag-index="'+i+'">Eliminar</button></div>').join('')+
      '<div class="toolbar"><button class="btn ghost" type="button" data-tag-add="'+esc(name)+'" '+(tags.length>=8?'disabled':'')+'>➕ Agregar etiqueta</button></div>'+(bare?'':'</div>');
  }
  function objectSectionsHtml(sch){
    const byName={}; sch.fields.forEach(f=>{byName[f[0]]=f;});
    return sch.sections.map(section=>{
      const title=section[0],names=section[1];
      const normal=names.map(n=>byName[n]).filter(f=>f&&f[2]!=='taglist');
      const lists=names.map(n=>byName[n]).filter(f=>f&&f[2]==='taglist');
      const bioCards=[1,2,3,4].map(n=>['bio_card'+n+'_kicker','bio_card'+n+'_title','bio_card'+n+'_text']);
      const bioNames=new Set(bioCards.flat());
      const intro=normal.filter(f=>!bioNames.has(f[0]));
      const hasBioCards=normal.some(f=>bioNames.has(f[0]));
      const fieldsHtml=intro.map(f=>fieldHtml(f,getVal(data,f[0]))).join('')+
        (hasBioCards?bioCards.map((card,i)=>'<div class="bio-card-row" aria-label="Tarjeta '+(i+1)+' de Bio">'+card.map(n=>byName[n]).filter(Boolean).map(f=>fieldHtml(f,getVal(data,f[0]))).join('')+'</div>').join(''):'');
      return '<section class="card editor-section"><h2 class="editor-section-title">'+esc(title)+'</h2>'+
        (normal.length?'<form class="form editor-form" data-item="0">'+fieldsHtml+'</form>':'')+
        lists.map(f=>tagListHtml(f,true)).join('')+'</section>';
    }).join('');
  }
  function render(){
    const sch=SCHEMAS[current];
    $('exb-editor-title').textContent=sch.title;
    $('exb-editor-sub').textContent=sch.sub;
    if(sch.kind==='object'){
      $('exb-editor-body').innerHTML=(sch.sections?objectSectionsHtml(sch):
        '<div class="card"><form class="form editor-form" data-item="0">'+sch.fields.filter(f=>f[2]!=='taglist').map(f=>fieldHtml(f,getVal(data,f[0]))).join('')+'</form></div>'+
        sch.fields.filter(f=>f[2]==='taglist').map(f=>tagListHtml(f)).join(''))+brandPreviewHtml();
    }else{
      const items=data.items||[];
      const headerHtml=sch.headerFields?'<section class="card editor-section"><h2 class="editor-section-title">'+esc(sch.headerTitle||'Encabezado de la sección')+'</h2><form class="form editor-form" data-item="header">'+sch.headerFields.map(f=>fieldHtml(f,data[f[0]])).join('')+'</form></section>':'';
      $('exb-editor-body').innerHTML=headerHtml+items.map((it,i)=>
        '<div class="card editor-item"><div class="toolbar"><h2 style="margin:0">'+esc(it.icon||'')+' '+esc(it.name||it.title||sch.singular+' '+(i+1))+'</h2><span class="sp"></span>'+
        '<button class="btn ghost" type="button" data-move="-1" data-i="'+i+'">↑</button><button class="btn ghost" type="button" data-move="1" data-i="'+i+'">↓</button>'+
        '<button class="btn ghost danger" type="button" data-del="'+i+'">Eliminar</button></div>'+
        '<form class="form editor-form" data-item="'+i+'">'+sch.fields.map(f=>fieldHtml(f,it[f[0]])).join('')+'</form></div>').join('')+
        '<div class="toolbar"><button class="btn ghost" id="exb-editor-add" type="button">➕ Agregar '+esc(sch.singular.toLowerCase())+'</button></div>';
      const add=$('exb-editor-add'); if(add)add.onclick=()=>{collect();data.items.push({});dirty=true;render();msg('⚠️ Nuevo elemento agregado. Llénalo y pulsa Guardar / Publicar.','warning');};
      document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{collect();if(confirm('¿Eliminar este elemento? Se aplicará al guardar.')){data.items.splice(+b.dataset.del,1);dirty=true;render();msg('⚠️ Elemento eliminado en pantalla. Pulsa Guardar / Publicar para aplicar la eliminación.','warning');}});
      document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>{collect();const i=+b.dataset.i,j=i+ +b.dataset.move;if(j<0||j>=data.items.length)return;[data.items[i],data.items[j]]=[data.items[j],data.items[i]];dirty=true;render();});
    }
    document.querySelectorAll('#exb-editor-body [data-field]').forEach(el=>el.addEventListener('input',()=>{
      if(current==='marca'&&el.dataset.field==='theme'&&THEMES[el.value]){
        const [a,b]=THEMES[el.value];
        const p=document.querySelector('[data-field="primary"]'),q=document.querySelector('[data-field="secondary"]');
        if(p)p.value=a;if(q)q.value=b;
      }else if(current==='marca'&&(el.dataset.field==='primary'||el.dataset.field==='secondary')){
        const t=document.querySelector('[data-field="theme"]');if(t)t.value='personalizado';
      }
      dirty=true;msg('⚠️ Cambios sin guardar. Pulsa Guardar / Publicar para aplicarlos.','dirty');updateBrandPreview();
    }));
    document.querySelectorAll('#exb-editor-body [data-tag-list]').forEach(el=>el.addEventListener('input',()=>{
      dirty=true;msg('⚠️ Cambios sin guardar. Pulsa Guardar / Publicar para aplicarlos.','dirty');
    }));
    document.querySelectorAll('#exb-editor-body [data-tag-add]').forEach(b=>b.onclick=()=>{
      collect();const name=b.dataset.tagAdd;if(!Array.isArray(data[name]))data[name]=[];
      if(data[name].length>=8){msg('❌ Máximo 8 etiquetas.','error');return;}
      data[name].push('Nueva etiqueta');dirty=true;render();
      msg('⚠️ Etiqueta agregada. Edítala y pulsa Guardar / Publicar.','warning');
    });
    document.querySelectorAll('#exb-editor-body [data-tag-del]').forEach(b=>b.onclick=()=>{
      collect();const name=b.dataset.tagDel,i=+b.dataset.tagIndex;
      if(confirm('¿Eliminar esta etiqueta? Se aplicará al guardar.')){
        data[name].splice(i,1);dirty=true;render();
        msg('⚠️ Etiqueta eliminada en pantalla. Pulsa Guardar / Publicar para aplicar la eliminación.','warning');
      }
    });
    document.querySelectorAll('#exb-editor-body [data-tag-move]').forEach(b=>b.onclick=()=>{
      collect();const name=b.dataset.tagName,i=+b.dataset.tagIndex,j=i+ +b.dataset.tagMove;
      if(j<0||j>=data[name].length)return;
      [data[name][i],data[name][j]]=[data[name][j],data[name][i]];
      dirty=true;render();msg('⚠️ Orden cambiado. Pulsa Guardar / Publicar para aplicarlo.','warning');
    });
    updateBrandPreview();
    document.querySelectorAll('#exb-editor-body [data-header-toggle]').forEach(b=>b.onclick=()=>{collect();const k=b.dataset.headerToggle;data[k]=data[k]===false;dirty=true;render();msg(data[k]?'⚠️ Sección activada en pantalla. Pulsa Guardar / Publicar para mostrarla en la web.':'⚠️ Sección oculta en pantalla. Pulsa Guardar / Publicar para ocultarla en la web.','warning');});
    document.querySelectorAll('#exb-editor-body [data-upload]').forEach(el=>el.addEventListener('change',()=>upload(el)));
  }
  function collect(){
    const sch=SCHEMAS[current]; if(!data)return;
    document.querySelectorAll('#exb-editor-body form[data-item]').forEach(form=>{
      const target=(sch.kind==='object'||form.dataset.item==='header')?data:data.items[+form.dataset.item];
      form.querySelectorAll('[data-field]').forEach(el=>setVal(target,el.dataset.field,el.value.trim()));
    });
    if(current==='noticias')(data.items||[]).forEach(it=>{if(typeof it.tags==='string')it.tags=it.tags.split(',').map(t=>t.trim()).filter(Boolean).slice(0,8);});
    sch.fields.filter(f=>f[2]==='taglist').forEach(f=>{
      data[f[0]]=Array.from(document.querySelectorAll('[data-tag-list="'+f[0]+'"]'))
        .sort((a,b)=>+a.dataset.tagIndex-+b.dataset.tagIndex)
        .map(el=>el.value.trim()).filter(Boolean);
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
      dirty=true; updateBrandPreview(); msg('✅ Archivo subido: /'+path+'. Ahora pulsa Guardar / Publicar para aplicar el cambio.','success');
    }catch(e){msg('❌ No se pudo subir el archivo: '+e.message,'error');}
  }
  async function save(){
    collect();
    const sch=SCHEMAS[current];
    if(sch.kind==='items'&&(data.items||[]).some(it=>!it.name)){msg('❌ No se guardó: cada elemento necesita nombre antes de guardar.','error');return;}
    if(current==='noticias'){
      const badUrl=v=>v&&!/^https:\/\//i.test(v);
      if(!data.title){msg('❌ No se guardó: Noticias necesita título de sección.','error');return;}
      if((data.items||[]).length>24){msg('❌ No se guardó: máximo 24 tarjetas de video.','error');return;}
      if((data.items||[]).some(it=>!it.title)){msg('❌ No se guardó: cada tarjeta necesita título.','error');return;}
      if((data.items||[]).some(it=>['facebook','tiktok','youtube','instagram'].some(k=>badUrl(it[k])))){msg('❌ No se guardó: los enlaces de video deben empezar con https://','error');return;}
      if((data.items||[]).some(it=>Array.isArray(it.tags)&&(it.tags.length>8||it.tags.some(t=>!t||t.length>30)))){msg('❌ No se guardó: usa máximo 8 etiquetas de hasta 30 caracteres por tarjeta.','error');return;}
      if((data.items||[]).some(it=>it.image&&!/^(https:\/\/|\/(?!\/))/.test(it.image))){msg('❌ No se guardó: la miniatura debe ser ruta /assets/... o enlace https.','error');return;}
    }
    if((current==='descargas'||current==='tienda')&&!data.title){msg('❌ No se guardó: la sección necesita título.','error');return;}
    if(current==='textos'){
      const tags=Array.isArray(data.hero_tags)?data.hero_tags:[];
      if(tags.length>8||tags.some(tag=>!tag||tag.length>40)){msg('❌ No se guardó: usa máximo 8 etiquetas de hasta 40 caracteres.','error');return;}
    }
    if(current==='marca'){
      const badUrl=v=>v&&!/^https:\/\//i.test(v);
      if(!data.name||!data.title){msg('❌ No se guardó: Marca necesita nombre y título.','error');return;}
      if(!/^#[0-9a-f]{6}$/i.test(data.primary||'')||!/^#[0-9a-f]{6}$/i.test(data.secondary||'')){msg('❌ No se guardó: elige colores válidos.','error');return;}
      if(data.logo&&!/^(https:\/\/|\/(?!\/))/.test(data.logo)){msg('❌ No se guardó: el logo debe ser una ruta /assets/... o enlace https.','error');return;}
      if(Object.values(data.socials||{}).some(badUrl)){msg('❌ No se guardó: los enlaces de redes deben empezar con https://','error');return;}
    }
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
