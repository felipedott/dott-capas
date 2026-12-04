const $=s=>document.querySelector(s),all=window.CATALOG;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let group='Todas',query='',tag='',onlyFav=false,limit=36,current=null,mode='long',theme='escuro',values={};
let saved=new Set();try{saved=new Set(JSON.parse(localStorage.getItem('framework-atlas-favorites')||'[]'));}catch(e){}
const groups=['Todas','Legendas','Ganchos','Composições','Receitas de edição','Motion clássico','Peças HyperFrames do editor','Recursos de edição','Kit 2D','Kit 3D','Blocos HyperFrames','Componentes HyperFrames','Exemplos completos','Sons'];
function persist(){try{localStorage.setItem('framework-atlas-favorites',JSON.stringify([...saved]));}catch(e){}}
function toggle(id){saved.has(id)?saved.delete(id):saved.add(id);persist();render();if(current)$('#save-item').textContent=saved.has(current.id)?'♥ Opção guardada':'♡ Guardar opção';}
function norm(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
function thumb(d){return d.poster||d.preview?.poster||d.variants?.long?.poster||d.variants?.short?.poster||'';}
function render(){
 $('#total').textContent=all.length;$('#fav-count').textContent=saved.size;
 $('#groups').innerHTML=groups.map(g=>`<button class="${g===group?'active':''}" data-group="${esc(g)}">${esc(g)}<span>${g==='Todas'?all.length:all.filter(x=>x.group===g).length}</span></button>`).join('');
 const aliases={legendas:'caption captions',titulos:'title typography kinetic',transicoes:'transition wipe dissolve',camera:'camera zoom pan',produto:'product showcase carousel',graficos:'chart data graph',texturas:'grain noise texture shader',interface:'ui interface chat notification'};
 let list=all.filter(d=>(group==='Todas'||d.group===group)&&(!onlyFav||saved.has(d.id))&&(!query||norm([d.id,d.name,d.description,d.tags?.join(' ')].join(' ')).includes(norm(query)))&&(!tag||aliases[tag].split(' ').some(k=>norm([d.id,d.name,d.tags?.join(' ')].join(' ')).includes(k))));
 $('#section-title').textContent=onlyFav?'Sua seleção':group==='Todas'?'Todas as opções':group;
 $('#shown').textContent=`${list.length} opções${list.length>limit?' · mostrando '+Math.min(limit,list.length):''}`;
 $('#grid').innerHTML=list.slice(0,limit).map(d=>{let p=thumb(d);return `<article class="card" tabindex="0" role="button" data-id="${esc(d.id)}" aria-label="Ver ${esc(d.name)}"><div class="thumb">${p?`<img loading="lazy" src="${esc(p)}" alt="Prévia de ${esc(d.name)}">`:`<div class="fallback"><span class="glyph">${d.kind==='audio'?'♪':d.name.charAt(0)}</span>${esc(d.name)}</div>`}<span class="kind">${d.kind==='audio'?'OUVIR':d.preview?.video?(d.generatedPreview?'PRÉVIA LOCAL':'PRÉVIA OFICIAL'):d.kind==='registry'?'EXEMPLO INTERATIVO':'CURTO + LONGO'}</span><span class="play">${d.kind==='audio'?'♪':'▶'}</span></div><div class="card-content"><h3>${esc(d.name)}</h3><p>${esc(d.description)}</p><div class="card-foot"><span>${esc(d.group)}</span><button class="star ${saved.has(d.id)?'saved':''}" data-save="${esc(d.id)}" aria-label="Favoritar">${saved.has(d.id)?'♥':'♡'}</button></div></div></article>`}).join('');
 $('#more').hidden=list.length<=limit;$('#empty').hidden=list.length>0;$('#favorites').classList.toggle('active',onlyFav);
 $('#quick').innerHTML=Object.keys(aliases).map(k=>`<button data-tag="${k}" class="${tag===k?'active':''}">${{titulos:'Títulos',transicoes:'Transições',camera:'Câmera',produto:'Produto',graficos:'Gráficos',texturas:'Texturas',interface:'Interface',legendas:'Legendas'}[k]}</button>`).join('');
}
function resizeFrames(){for(const f of document.querySelectorAll('.registry-frame')){const w=+f.dataset.w,h=+f.dataset.h;const p=f.parentElement;const scale=Math.min(p.clientWidth/w,p.clientHeight/h);f.style.width=w+'px';f.style.height=h+'px';f.style.transform=`translate(${(p.clientWidth-w*scale)/2}px,${(p.clientHeight-h*scale)/2}px) scale(${scale})`;}}
function makeFrame(d,m){
 const wrap=document.createElement('div');wrap.className='frame-wrap'+(m==='short'?' portrait':'');
 if(d.kind==='audio'){wrap.innerHTML=`<div style="display:grid;place-items:center;height:100%;color:#d7f36b"><div><p>♪ ${esc(d.name)}</p><audio src="${esc(d.audio)}" controls></audio></div></div>`;return wrap;}
 if(d.kind==='registry'){
  if(d.preview?.video){let v=document.createElement('video');v.src=d.preview.video;v.controls=true;v.loop=true;v.muted=true;v.autoplay=true;v.playsInline=true;wrap.append(v);}
  else if(d.demo){let f=document.createElement('iframe');f.title=d.name;f.className='registry-frame';f.dataset.w=d.demo.width;f.dataset.h=d.demo.height;f.src=d.demo.file+'?vars='+encodeURIComponent(JSON.stringify(values));wrap.append(f);}
 }else{let f=document.createElement('iframe');f.title=d.name+' · '+m;f.src='demo-base.html?id='+encodeURIComponent(d.id)+'&mode='+m+'&theme='+theme;f.allow='autoplay';wrap.append(f);}
 return wrap;
}
function players(){
 const p=$('#players'),displayMode=['registry','audio'].includes(current.kind)?'long':mode;p.replaceChildren();p.classList.toggle('compare',displayMode==='compare');
 if(displayMode==='compare'){p.append(makeFrame(current,'long'),makeFrame(current,'short'));}else p.append(makeFrame(current,displayMode));
 $('#ratio-buttons').hidden=current.kind==='registry'||current.kind==='audio';
 if(current.kind==='registry'){
  const dims=current.previewDimensions||current.demo;const portrait=dims&&dims.height>dims.width;p.firstElementChild?.classList.toggle('portrait',portrait);
 }
 for(const b of document.querySelectorAll('[data-mode]'))b.classList.toggle('active',b.dataset.mode===mode);
 setTimeout(resizeFrames,40);
 let note=current.kind==='registry'?(current.preview?.video?(current.generatedPreview?'Prévia gerada localmente a partir da implementação original. Proporção preservada.':'Prévia oficial do autor, preservada localmente. A proporção original é mantida.'):'Implementação original em prévia interativa. Alguns componentes respondem a hover ou clique. Adaptação para outro enquadramento é feita na montagem.'):(current.kind==='motion'?'Animação do renderer original · 9 temas disponíveis · exemplos sem relação com os dados do vídeo.':current.kind==='caption'?'Curto: palavras alinhadas ao áudio real do corte. Longo: comparação visual silenciosa com o mesmo texto ilustrativo.':'Demonstração de layout/receita com trechos reais; textos e dados visuais são apenas exemplos.');
 if(current.id==='layout-tela-verde')note+=' Pessoa recortada de um quadro real, sobre b-roll em movimento; demonstração de composição, sem simular recorte de vídeo já concluído.';
 $('#preview-note').textContent=note;
}
function open(id){
 current=all.find(d=>d.id===id);if(!current)return;values={};theme='escuro';
 $('#detail-name').textContent=current.name;$('#detail-group').textContent=current.group;$('#detail-description').textContent=current.description;
 $('#detail-id').textContent=current.id;$('#detail-origin').textContent=current.origin||'Framework base';$('#detail-status').textContent=current.kind==='registry'?(current.preview?.video?(current.generatedPreview?'Vídeo local da implementação original':'Vídeo oficial do componente'):'Código original em ambiente de demonstração'):current.kind==='recipe'?'Receita ilustrada, não preset automático':current.kind==='audio'?'Arquivo de áudio original':'Exemplo produzido com o recurso original';
 $('#detail-tags').innerHTML=(current.tags||[]).slice(0,12).map(t=>`<span>${esc(t)}</span>`).join('');
 $('#save-item').textContent=saved.has(id)?'♥ Opção guardada':'♡ Guardar opção';$('#copy-status').textContent='';
 $('#theme-label').hidden=current.kind!=='motion';$('#theme').innerHTML=(current.themes||[]).map(t=>`<option value="${t}">${t.replaceAll('_',' ')}</option>`).join('');
 const links=[];if(current.source)links.push(`<a href="${esc(current.source)}" target="_blank">Arquivo original ↗</a>`);if(current.upstream)links.push(`<a href="${esc(current.upstream)}" target="_blank" rel="noreferrer">Referência do autor ↗</a>`);if(current.demo)links.push(`<a href="${esc(current.demo.file)}" target="_blank">Abrir exemplo interativo ↗</a>`);
 $('#detail-links').innerHTML=links.join('');$('#parameters').textContent=current.parameters?JSON.stringify(current.parameters,null,2):current.variables?.length?JSON.stringify(current.variables,null,2):'Texto, posição e permanência podem ser adaptados ao vídeo.';
 $('#variables').replaceChildren();
 if(current.kind==='registry'&&!current.preview?.video)for(const variable of (current.variables||[]).slice(0,12)){
  const label=document.createElement('label');label.textContent=variable.label||variable.id;let field;
  if(variable.options){field=document.createElement('select');for(const o of variable.options){const option=document.createElement('option');option.value=o.value??o;option.textContent=o.label??o;field.append(option);}}
  else {field=document.createElement('input');field.type=variable.type==='number'?'number':variable.type==='color'?'color':'text';if(variable.min!=null)field.min=variable.min;if(variable.max!=null)field.max=variable.max;}
  if(variable.default!=null)field.value=variable.default;field.onchange=()=>{values[variable.id]=variable.type==='number'?+field.value:field.value;players();};label.append(field);$('#variables').append(label);
 }
 if(!$('#viewer').open)$('#viewer').showModal();players();
}
document.addEventListener('click',e=>{
 const save=e.target.closest('[data-save]');if(save){e.stopPropagation();toggle(save.dataset.save);return;}
 const g=e.target.closest('[data-group]');if(g){group=g.dataset.group;limit=36;render();return;}
 const t=e.target.closest('[data-tag]');if(t){tag=tag===t.dataset.tag?'':t.dataset.tag;limit=36;render();return;}
 const card=e.target.closest('.card');if(card){open(card.dataset.id);return;}
 const m=e.target.closest('[data-mode]');if(m){mode=m.dataset.mode;players();}
});
document.addEventListener('keydown',e=>{if(e.key==='/'&&!$('#viewer').open&&e.target.tagName!=='INPUT'){e.preventDefault();$('#search').focus();}if(e.key==='Enter'&&e.target.classList.contains('card'))open(e.target.dataset.id);});
$('#search').oninput=e=>{query=e.target.value;limit=36;render();};$('#favorites').onclick=()=>{onlyFav=!onlyFav;limit=36;render();};$('#more').onclick=()=>{limit+=36;render();};
$('#close').onclick=()=>$('#viewer').close();$('#viewer').addEventListener('close',()=>{if(!$('#viewer').open)$('#players').replaceChildren();});$('#viewer').onclick=e=>{if(e.target===$('#viewer'))$('#viewer').close();};
$('#replay').onclick=players;$('#theme').onchange=e=>{theme=e.target.value;players();};$('#save-item').onclick=()=>toggle(current.id);
$('#copy-item').onclick=async()=>{const text=`Quero testar a opção "${current.name}" [${current.id}] do CATALOGO FRAMEWORK BASE no vídeo [NOME DO VÍDEO]. ${current.kind==='motion'?'Tema: '+theme+'. ':''}Use a biblioteca soberana Editando Com Codex, preserve o corte e adapte o visual ao conteúdo real. Faça uma amostra curta antes de incluir no kit. Não considerar esta seleção uma aprovação permanente.`;try{await navigator.clipboard.writeText(text);$('#copy-status').textContent='Pedido copiado.';}catch(e){const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();document.execCommand('copy');t.remove();$('#copy-status').textContent='Pedido copiado.';}};
$('#export').onclick=()=>{const data=all.filter(d=>saved.has(d.id)).map(d=>({id:d.id,name:d.name,group:d.group}));const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({catalog:'Framework base',date:new Date().toISOString(),selection:data},null,2)],{type:'application/json'}));a.download='minha-selecao-framework.json';a.click();URL.revokeObjectURL(a.href);};
window.addEventListener('resize',resizeFrames);render();window.__atlasReady=true;
