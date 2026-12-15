(() => {
'use strict';
const {items,styles,models,palette}=window.DOTT_KIT;
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const lang=document.documentElement.lang==='en'?'en':'pt', en=lang==='en', say=(pt,us)=>en?us:pt;
const file=en?'index-en.html':'index.html';
const T={
 specCompare:['Comparar fichas','Compare specs'],compareHead:['Uma peça, cinco paletas','One design, five palettes'],compareHint:['Escolha a peça e abra uma das cinco animações.','Choose an element, then open one of the five animations.'],component:['Elemento do kit','Kit element'],compareLink:['Copiar link da comparação','Copy comparison link'],allCopy:['Copiar pedido do kit','Copy kit brief'],
 kitBase:['Kit do vídeo','Video kit'],baseHint:['Aplica as cores às peças previstas. Os ajustes por hook têm prioridade.','Applies colors to the planned elements. Individual hook choices take priority.'],
 skip:['Ir ao catálogo','Jump to catalogue'],studio:['Capas','Thumbnails'],kit:['Kit DottWatch','DottWatch kit'],library:['Biblioteca completa','Full library'],
 intro:['Cada kit reúne 25 aplicações, cinco vinhetas e o par de legenda e título.','Each kit includes 25 applications, five intros and a matching caption and title.'],
 see:['Ver catálogo ↓','Browse catalogue ↓'],plan:['Montar pedido','Build a brief'],pair:['Copiar pedido do par','Copy caption and title brief'],
 caption:['Legenda e título','Caption and title'],link:['Copiar link','Copy link'],copyIntro:['Copiar pedido da vinheta','Copy intro brief'],
 vTitle:['Vinhetas de lista','List intros'],timing:['Escolha o desenho para ver a prévia acima. A vinheta entra aos 5 s de cada hook e dura 5,7 s.','Pick a design to preview it above. Each intro starts 5 seconds into its hook and lasts 5.7 seconds.'],
 allIntros:['Ver as 25 combinações ↓','See all 25 combinations ↓'],cat:['Catálogo visual','Visual library'],no:['Nenhuma peça encontrada com esses filtros.','No items match these filters.'],reset:['Limpar filtros','Clear filters'],
 base:['Paleta oficial e regras de aplicação','Official palette and usage'],
 brand:['DOTT é o padrão. Use Georgia Italic nos nomes e Plus Jakarta Sans nos dados e legendas. Mantenha as cores reais do relógio. Clique em uma cor para copiar o código HEX.','DOTT is the default. Use Georgia Italic for names and Plus Jakarta Sans for data and captions. Preserve the actual watch colors. Select any swatch to copy its HEX code.'],
 rules:['As alternativas são opcionais. Trocar a vinheta não altera a legenda nem o título. A legenda na imagem usa caixa alta. O SRT e o TXT mantêm a grafia original. Preços, modelos e cupons nas prévias são exemplos.','Alternative styles are optional. Changing the intro leaves the caption and title unchanged. On-screen captions use uppercase. SRT and TXT files preserve their original capitalization. Prices, models and codes in previews are examples.'],
 previous:['Regras anteriores (PT) ↗','Earlier guidelines (PT) ↗'],legacy:['Histórico dos testes de legenda','Caption test archive'],history:['Estudos anteriores à aprovação dos quatro estilos opcionais. Use a seleção no topo para consultar as opções atuais.','These studies predate the four optional styles. See the selector at the top for the current versions.'],
 resources:['Guias e arquivos anteriores','Earlier guides and resources'],resourcesNote:['Referências históricas em português. As opções atuais aparecem no catálogo acima.','Historical references in Portuguese. The current options are in the catalogue above.'],
 top:['Voltar aos estilos ↑','Back to styles ↑'],prev:['← Anterior','← Previous'],next:['Próxima →','Next →'],copy:['Copiar pedido','Copy brief'],save:['Baixar TXT','Download TXT'],
 how:['Escolha um ou mais hooks. O primeiro começa com a vinheta em exibição. Legenda e título podem variar separadamente. Deixe em “Manter” para preservar a edição.','Choose one or more hooks. The first starts with the current intro. You can vary captions and titles independently. Select “Keep” to preserve the current edit.']
};
const groups={all:['Tudo','All'],grafica:['Cards e notas','Cards and notes'],tipo:['Legendas e títulos','Captions and titles'],vinhetas:['Vinhetas','Intros'],series:['Séries e Reels','Series and Reels'],youtube:['YouTube','YouTube'],movimento:['Movimento e leitura','Motion and readability'],listas:['Vinheta anterior','Original intro']};
const names={classica:'Classic',mostrador:'Dial',janela:'Window',assinatura:'Signature',faixas:'Bands'};
const motions={
 classica:['Dois filetes se abrem e o título sobe até o centro.','Two rules open as the title rises into the center.'],
 mostrador:['O aro se forma e os ponteiros param às dez e dez ao lado do título.','A dial forms beside the title. Its hands settle at ten past ten.'],
 janela:['A janela de calendário revela o destaque da lista.','A calendar window reveals the key detail.'],
 assinatura:['Um filete conduz o olhar até o nome sobre o degradê.','A rule leads the eye to the name over a soft gradient.'],
 faixas:['Tema, título e destaque deslizam por lados alternados.','The topic, title and highlight slide in from alternating sides.']
};
const refs=[
 ['Giro da Semana','agents-skills-giro-da-semana-skill-821915'],['Passa no Débito','agents-skills-passa-no-debito-skill-99e006'],['Review','agents-skills-review-relogios-skill-bc2eb1'],['Listas','agents-skills-video-de-lista-skill-b14575'],['Opinião','agents-skills-opiniao-sobre-relogios-skill-4172f1'],['Unboxing','agents-skills-unboxing-skill-5bce89'],['Thumbnails','agents-skills-titulos-e-thumbnails-skill-fde861'],['Editor','agents-skills-editor-video-skill-61b3d4'],['HyperFrames','agents-skills-hyperframes-skill-ee6ca1'],['CLI','agents-skills-hyperframes-cli-skill-4c9033'],['Registry','agents-skills-hyperframes-registry-skill-565a8b'],['Media','agents-skills-media-use-skill-9d98d2'],['Kit · SSB481','agents-skills-editor-video-references-teste-kit-visual-96713b'],['Fluxo','agents-31e78f']
];
const t=key=>say(...T[key]),g=key=>say(...groups[key]);
const modelName=k=>en?names[k]:models[k];
const introId=(m,s)=>'vinheta-'+m+'-'+s;
const media=(id,ext)=>'previews/'+id+'.'+ext;
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el};
const button=(cls,title,fn)=>{const b=node('button',cls,title);b.type='button';b.onclick=fn;return b};
const anchor=(text,url,download=false)=>{const a=node('a','',text);a.href=url;if(download)a.download='';else{a.target='_blank';a.rel='noopener'}return a};
const select=(el,key,label)=>el.add(new Option(label,key));
const has=(obj,id)=>Object.prototype.hasOwnProperty.call(obj,id);
let style='dott', model='classica',group='all',selected='',visible=[],timer;
const get=(k,r=items[k])=>r.model?[modelName(r.model)+' · '+styles[r.style],say(...motions[r.model])+' '+say('A prévia começa no quarto segundo da abertura.','This preview starts four seconds into the hook.'),say('Use a vinheta '+models[r.model]+' em '+styles[r.style]+' aos 5 s da abertura da lista. Mantenha a legenda e o título do projeto.','Use the '+models[r.model]+' intro in '+styles[r.style]+' at 5 s in the list opening. Keep the current captions and title.')]:r[lang];
function route(){
 const h='#estilos/'+style+'/'+model;
 return h;
}
function languageLinks(){
 for(const a of $$('[data-language]')){
  const dest=a.dataset.language;
  a.href=(dest==='en'?'index-en.html':'index.html')+location.search+location.hash;
  a.setAttribute('aria-pressed',String(dest===lang));
 }
}
function url(hash){try{history.replaceState(null,'',hash)}catch{}languageLinks()}
function hashState(){
 const [key,s,m]=location.hash.slice(1).split('/');
 if(key==='estilos'&&has(styles,s)){style=s;model=has(models,m)?m:'classica'}
 if(has(styles,key))style=key;
 return key;
}
async function copy(text,b){
 try{await navigator.clipboard.writeText(text)}
 catch{return window.prompt(say('Copie o texto','Copy this text'),text)}
 const flash=$('#flash');(b.closest('dialog')||document.body).append(flash);
 flash.hidden=false;flash.textContent=say('Copiado','Copied');clearTimeout(timer);
 timer=setTimeout(()=>{flash.hidden=true},1600);
}
function colorChips(list,roles=[]){
 const row=node('div','chips');
 list.forEach((hex,i)=>{
  const b=button('chip','',()=>copy(hex,b));const chip=node('i');chip.style.background=hex;
  b.title=(roles[i]?roles[i]+' · ':'')+say('Copiar ','Copy ')+hex;b.setAttribute('aria-label',b.title);
  b.append(chip,hex);row.append(b);
 });return row;
}
function swatchGroup(parent,colors){
 const sw=node('span','swatchGroup');sw.setAttribute('aria-hidden','true');
 colors.forEach(c=>{const i=node('i');i.style.background=c;sw.append(i)});parent.append(sw);
}
function demo(el,id,name){
 if(el.dataset.id===id)return;
 el.dataset.id=id;el.setAttribute('aria-label',name);el.pause();el.poster=media(id,'jpg');el.src=media(id,'mp4');
}
function showStyle(scroll=false){
 const [base,cap,ops,titleFont,captionFont]=palette[style],isDott=style==='dott';
 document.documentElement.style.setProperty('--tone',style==='marfim'?'#EEEAE2':base[2]);
 $$('.choice').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.style===style)));
 $('#styleName').textContent=styles[style];$('#allCopy').textContent=say('Copiar kit ','Copy kit ')+styles[style];$('#tag').textContent=isDott?say('Oficial','Official'):say('Opcional','Optional');
 $('#description').textContent=isDott?say('Cada palavra fica verde quando é dita. No título, o filete aparece primeiro, seguido do nome e da linha de apoio.','Words turn green as they are spoken. The rule appears first, followed by the name and supporting line.'):get('par-'+style)[1];
 $('#swatches').replaceChildren();
 const pct=n=>String(n).replace('.',en?'.':',')+'%';
 for(const [title,info,colors] of [
  [say('Título e vinheta','Title and intro'),titleFont+' · '+say('Fundo do título ','Title background ')+pct(ops[0])+say(' · Vinheta ',' · Intro ')+pct(ops[1]),base],
  [say('Legenda','Caption'),captionFont+' · '+say('Fundo ','Background ')+pct(ops[2]),cap]]){
   const wrap=node('div','colorRow');
   wrap.append(node('h3','',title),node('small','',info),colorChips(colors,[say('Fundo','Background'),say('Texto','Text'),say('Destaque','Accent'),say('Texto ativo','Active text')]));
   $('#swatches').append(wrap);
 }
 demo($('#type'),'par-'+style,styles[style]+' · '+t('caption'));
 $('#models').replaceChildren();
 for(const key in models){
  const title=modelName(key);
  const b=button('pick','',()=>{model=key;showIntro();url(route());$('#opener').scrollIntoView({block:'center',behavior:'instant'});$('#opener').play().catch(()=>{})});
  const cover=node('span','crop'),img=node('img');img.src=media(introId(key,style),'jpg');img.alt='';cover.append(img);
  b.dataset.model=key;b.title=title+' · '+styles[style];b.append(cover,node('b','',title));$('#models').append(b);
 }
 showIntro();
 if(scroll)$('#estilos').scrollIntoView({block:'start'});
}
function showIntro(){
 $$('.pick').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.model===model)));
 $('#which').textContent=say('Vinheta · ','Intro · ')+modelName(model);
 demo($('#opener'),introId(model,style),$('#which').textContent+' · '+styles[style]);
 $('#modelDescription').textContent=say(...motions[model]);
}
function makeStyles(){
 for(const [key,name] of Object.entries(styles)){
  const col=palette[key][0];
  const b=button('choice','',()=>{setKit(key)});
  b.dataset.style=key;['--fill','--fg','--high'].forEach((prop,i)=>b.style.setProperty(prop,col[i]));
  swatchGroup(b,col);b.append(name);$('#tabs').append(b);
 }
 $('#brand').append(colorChips(['#4CAF7D','#7DCBA0','#2A6A47','#0F2318','#F0F7F2','#FFFFFF','#ADC8B8']));
 $('#copyIntro').onclick=e=>copy(get(introId(model,style))[2],e.currentTarget);
 $('#pairCopy').onclick=e=>copy(say('Use o par '+styles[style]+' na legenda e no título desta edição. Mantenha a vinheta do projeto.','Use the '+styles[style]+' style for captions and titles. Keep the current intro.'),e.currentTarget);
 $('#share').onclick=e=>copy(location.href.split('#')[0]+route(),e.currentTarget);
}

function buildGrid(){
 const filter=$('#styleFilter');select(filter,'',say('Todos os estilos','All styles'));
 for(const k in styles)select(filter,k,styles[k]);
 for(const k in groups){
  const b=button('',g(k),()=>{group=k;if(['movimento','listas'].includes(k))filter.value='';update()});b.dataset.filter=k;$('#filters').append(b);
 }
 for(const [k,r] of Object.entries(items)){
  const [title,desc]=get(k),tag=g(r.group);
  const card=button('piece','',()=>show(k)),body=node('span','piece-body'),art=node('span','art'+(r.vertical?' vert':''));
  card.setAttribute('aria-label',say('Assistir · ','Play · ')+title);
  card.dataset.key=k;card.dataset.group=r.group;
  const img=node('img');img.loading='lazy';img.alt='';img.src=media(k,'jpg');art.style.setProperty('--poster','url("'+img.src+'")');
  art.append(img,node('span','play','▶  '+String(r.seconds).replace('.',en?'.':',')+' s'));
  body.append(node('span','tag',tag),node('h3','',title),node('p','',desc));card.append(art,body);$('#grid').append(card);
  card.dataset.search=norm([k.replaceAll('-',' '),...groups[r.group],title,desc,...(r.model?[models[r.model],names[r.model],'list intro abertura hook vinheta']:[...r.pt.slice(0,2),...r.en.slice(0,2)])].join(' '));
 }
 $('#search').placeholder=say('Buscar nome ou aplicação','Search by name or use');
 $('#search').oninput=update;filter.onchange=()=>{style=filter.value||'dott';showStyle();if(filter.value&&['movimento','listas'].includes(group))group='all';update()};
 $('#clear').onclick=()=>{group='all';$('#search').value=filter.value='';style='dott';showStyle();update()};
 $('#allIntros').onclick=e=>{e.preventDefault();intros();url('#todos-videos')};
 update();
}
function intros(){
 group='vinhetas';$('#search').value=$('#styleFilter').value='';update();$('#catalogo').scrollIntoView();
}
function update(){
 const q=norm($('#search').value.trim()).split(/\s+/).filter(Boolean),tone=$('#styleFilter').value;
 $$('#filters button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===group)));
 visible=[];
 for(const card of $$('.piece')){
  const {key,search}=card.dataset,r=items[key],chosen=activeKit(),s=r.kits?chosen:r.style||(key==='legenda'?'dott':'');
  card.hidden=!(group==='all'||group===r.group)||!!(tone&&tone!==s)||!q.every(word=>(search+' '+norm(styles[s]||'')).includes(word));
  if(!card.hidden)paintCard(card,key,chosen);
  if(!card.hidden)visible.push(key);
 }
 const total=tone?kitKeys.length+Object.keys(models).length+1:Object.keys(items).length;
 $('#result').textContent=(tone?styles[tone]+' · ':'')+say(visible.length+' de '+total+' peças',visible.length+' of '+total+' items');
 $('#empty').hidden=visible.length>0;
}
const kitKeys=Object.keys(items).filter(k=>items[k].kits);
const stem=(k,s=style)=>items[k]?.kits?.[s]||k;
const activeKit=()=>$('#styleFilter').value||style;
const compNames={
 specs:['Ficha completa','Full specs'],'estudo-ficha':['Ficha compacta','Compact specs'],'estudo-mini':['Mini-review','Mini-review'],
 'apresentacao':['Apresentação','Watch card'],'preco-com-desconto':['Preço com desconto','Discounted price'],cupom:['Cupom','Coupon']};
const treatments={
 dott:['Editorial marfim','Editorial ivory'],marfim:['Cabeçalho verde','Green header'],traco:['Filete lateral','Side rule'],tarja:['Faixa menta','Mint bar'],grafite:['Destaques em laranja','Orange accents']};
const fnotes={
 dott:['A ficha DOTT preserva a página marfim, os valores escuros e a linha verde da versão oficial.','The DOTT card retains the official ivory panel, dark values and green rule.'],
 marfim:['O título ganha fundo verde para separar o cabeçalho das medidas.','The green header separates the title from the measurements.'],
 traco:['O filete verde acompanha a tabela clara sem disputar espaço com os dados.','A green rule frames the light table without crowding the data.'],
 tarja:['A faixa menta abre a tabela verde-escura. Os valores permanecem claros.','A mint header opens a dark green table with light values.'],
 grafite:['O fundo grafite recebe texto marfim. O laranja marca o título e os detalhes.','Ivory lettering sits on charcoal. Orange accents mark the heading and details.']
};
const fullBrief=s=>say('Use o Kit '+styles[s]+' nas peças gráficas previstas para este vídeo. Preserve a montagem, os sons, as cores das imagens e as legendas já incorporadas. Mantenha o desenho da vinheta escolhido para cada hook.','Apply the '+styles[s]+' kit to the graphics planned for this video. Preserve the edit, sounds, original image colors and embedded captions. Keep the selected intro design for each hook.');
let compareKey='specs',viewStyle='',compareMode=false;
function themedText(k,s){
 const [name,description,command]=get(k);
 if(!items[k].kits)return [name,description,command];
 const spec=k==='specs'||k==='estudo-ficha';
 return [name+' · '+styles[s],spec?say(...fnotes[s]):description,command+say(' Aplique a paleta '+styles[s]+' a esta peça.',' Apply the '+styles[s]+' palette to this element.')+(spec?' '+say(...fnotes[s]):'')];
}
function setKit(k,reset=true){
 style=k;
 if(reset){group='all';$('#search').value='';$('#styleFilter').value=k}
 showStyle();update();url(route());
}
function optionTag(s){
 const chip=node('i','dot');chip.style.background=palette[s][0][0];chip.style.borderColor=palette[s][0][2];chip.setAttribute('aria-hidden','true');return chip;
}
function drawCompare(){
 const k=compareKey, grid=$('#compareGrid');grid.replaceChildren();grid.dataset.key=k;
 $('#compareSelect').value=k;
 $$('#compareQuick button').forEach(b=>b.setAttribute('aria-pressed',String(k===b.dataset.key)));
 const sheet=k==='specs'||k==='estudo-ficha';
 for(const [s,name] of Object.entries(styles)){
  const b=button('compareCard','',()=>show(k,s,true));
  b.dataset.style=s;
  b.setAttribute('aria-label',get(k)[0]+' · '+name);
  const img=node('img');img.src=media(stem(k,s),'jpg');img.alt='';img.loading='lazy';
  const holder=node('span','compareShot'+(items[k].vertical?' vertical':''));
  holder.append(img);const label=node('span','compareName');label.append(optionTag(s),name,node('span','chevron','▶'));
  b.append(holder,label);if(sheet)b.append(node('span','compareDesc',say(...treatments[s])));
  grid.append(b);
 }
 $('#compareNote').textContent=sheet?say('A ficha DOTT continua em marfim. As demais mantêm a ordem de leitura e a entrada linha a linha.','The DOTT card keeps its ivory panel. The other palettes preserve the reading order and row-by-row reveal.'):say('Abra qualquer prévia e troque a paleta no player para comparar o mesmo instante.','Open any preview and change the palette in the player to compare the same moment.');
}
function compareRoute(){
 return compareKey==='specs'?'#fichas':'#comparar/'+compareKey;
}
function chooseComponent(k){compareKey=k;drawCompare();url(compareRoute())}
function buildCompare(){
 for(const key of Object.keys(compNames)) {
  const b=button('',say(...compNames[key]),()=>chooseComponent(key));b.dataset.key=key;$('#compareQuick').append(b);
 }
 const pick=$('#compareSelect');
 for(const k of kitKeys)select(pick,k,get(k)[0]);
 pick.onchange=()=>chooseComponent(pick.value);
 $('#compareLink').onclick=e=>copy(location.href.split('#')[0]+compareRoute(),e.currentTarget);
 $('#allCopy').onclick=e=>copy(fullBrief(style),e.currentTarget);
 $('#jumpSpecs').onclick=e=>{e.preventDefault();chooseComponent('specs');$('#fichas').scrollIntoView()};
 drawCompare();
}
function paintCard(card,k,s){
 const r=items[k],id=stem(k,s);
 if(card.dataset.media===id)return;
 card.dataset.media=id;
 const img=card.querySelector('img');
 img.src=media(id,'jpg');
 card.querySelector('.art').style.setProperty('--poster','url("'+img.src+'")');
 if(r.kits){
  const [title,description]=themedText(k,s);
  card.dataset.style=s;
  card.querySelector('.tag').textContent=g(r.group)+' · '+styles[s];
  card.querySelector('p').textContent=description;
  card.setAttribute('aria-label',say('Assistir · ','Play · ')+title);
 }
}
function switchPlayer(k,s,stay=false){
 const r=items[k],v=$('#watch'),id=stem(k,s);
 const last=stay?v.currentTime:0,play=!stay||!v.paused;
 viewStyle=s;
 const [name,desc,request]=themedText(k,s);
 $('#title').textContent=name;$('#about').textContent=desc;$('#command').textContent=request;
 const row=$('#modalStyles');
 row.hidden=!r.kits;
 if(r.kits){
  for(const b of row.children)b.setAttribute('aria-pressed',String(b.dataset.style===s));
 }
 const downloads=$('#downloads');downloads.replaceChildren(anchor(say('Baixar MP4 ↓','Download MP4 ↓'),media(id,'mp4'),true));
 if(r.kits){
  downloads.append(button('text',say('Ver kit ','View kit ')+styles[s]+' ↗',()=>{
   $('#player').close();setKit(s);$('#catalogo').scrollIntoView();
  }));
  downloads.append(button('text',say('Comparar paletas','Compare palettes'),()=>{
   $('#player').close();chooseComponent(k);$('#fichas').scrollIntoView();
  }));
 }
 if(r.links&&(!r.kits||s==='dott')){
  downloads.append(anchor(say('Modelo DOTT ↗','DOTT template ↗'),r.links[0]),anchor(say('Guia original ↗','Original guide (PT) ↗'),r.links[1]));
 }
 if(k.startsWith('preco-'))downloads.append(anchor(say('Modelo ','Template ')+styles[s]+' ↗','modelos/preco-com-desconto/index.html?estilo='+s+(k==='preco-com-desconto'?'&referencia=1':'')),anchor(say('Guia ↗','Guide (PT) ↗'),'guia/agents-skills-editor-video-references-preco-com-desconto-f990b9.html'));
 if(r.style||k==='legenda')downloads.append(button('text',say('Abrir estilo ↑','View style ↑'),()=>{
  $('#player').close();if(r.model)model=r.model;setKit(r.style||'dott');$('#estilos').scrollIntoView();
 }));
 const rate=stay?v.playbackRate:1;
 v.onloadedmetadata=null;
 const resume=()=>{
  if(v.dataset.id!==id)return;
  v.onloadedmetadata=null;
  v.playbackRate=rate;
  v.currentTime=Math.min(last,Math.max(0,v.duration-1/30));
  if(play&&$('#player').open)v.play().catch(()=>{});
 };
 const unchanged=v.dataset.id===id;
 v.preload='auto';
 demo(v,id,name);
 if(unchanged&&v.readyState>=1)resume();
 else{v.onloadedmetadata=resume;v.load()}
}
function show(k,s=activeKit(),comparison=false){
 const r=items[k],d=$('#player');
 selected=k;compareMode=comparison;
 $('#topic').textContent=g(r.group);
 const order=compareMode?kitKeys:visible;
 $('#counter').textContent=(order.indexOf(k)+1)+' / '+order.length;
 $('#prev').disabled=$('#next').disabled=order.length<2;
 if(!d.open)d.showModal();d.scrollTop=0;
 switchPlayer(k,s);
}

function buildPlayer(){
 const dialog=$('#player');
 dialog.onclose=()=>{$('#watch').pause()};
 $('#copy').onclick=e=>copy($('#command').textContent,e.currentTarget);
 for(const s in styles){
  const b=button('modalChoice','',()=>{if(viewStyle!==s)switchPlayer(selected,s,true)});
  b.dataset.style=s;b.append(optionTag(s),styles[s]);$('#modalStyles').append(b);
 }
 const step=n=>{const list=compareMode?kitKeys:visible;show(list[(list.indexOf(selected)+n+list.length)%list.length],viewStyle,compareMode)};
 $('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
 for(const d of $$('dialog')){
  d.querySelector('.quit').onclick=()=>d.close();
  d.setAttribute('aria-labelledby',d.id==='player'?'title':'plan');
  d.addEventListener('click',e=>{if(e.target===d){
    const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close();
  }});
 }
 document.addEventListener('play',e=>{$$('video').forEach(v=>{if(e.target!==v)v.pause()})},true);
}
function buildPlan(){
 const keep=say('Manter','Keep'),fields=[
  ['modelo',say('Vinheta','Intro'),models],
  ['estilo',say('Cor da vinheta','Intro style'),styles],
  ['legenda',say('Legenda','Captions'),styles],
  ['titulo',say('Título','Title'),styles]
 ];
 const choices=$('#choices'),baseKit=$('#baseKit');
 select(baseKit,'',keep);
 for(const s in styles)select(baseKit,s,styles[s]);
 baseKit.onchange=()=>{dirty=true;brief()};
 function brief(){
  const lines=[];
  if(baseKit.value)lines.push(fullBrief(baseKit.value),say('Ajustes específicos por hook têm prioridade.','Individual hook overrides take priority.'));
  $$('#choices fieldset').forEach((set,i)=>{
   const [m,s,c,t]=Array.from(set.querySelectorAll('select'));
   s.disabled=!m.value;
   const part=[];
   if(m.value)part.push(say('vinheta ','intro ')+models[m.value]+say(' em ',' in ')+styles[s.value]);
   if(c.value)part.push(say('legenda ','captions ')+styles[c.value]);
   if(t.value)part.push(say('título ','title ')+styles[t.value]);
   if(part.length)lines.push('Hook '+(i+1)+' — '+part.join(', ')+'.');
  });
  const empty=!lines.length;
  lines.push(empty?say('Escolha ao menos um elemento.','Select at least one element.'):say('Preserve os demais elementos e o corpo da edição.','Keep the other elements and the main edit unchanged.'));
  $('#selection').textContent=lines.join('\n');$('#save').disabled=$('#planCopy').disabled=empty;
 }
 let dirty=false; choices.onchange=()=>{dirty=true;brief()};
 $('#plan').onclick=()=>{
  document.querySelectorAll('video').forEach(v=>v.pause());
  if(dirty){$('#builder').showModal();return}
  baseKit.value=style;
  choices.replaceChildren();
  for(let i=1;i<=3;i++){
   const set=node('fieldset');set.append(node('legend','','Hook '+i));
   for(const [key,label,opts] of fields){
    const lab=node('label','',label),sel=node('select');sel.name=key;
    if(key!=='estilo')select(sel,'',keep);
    for(const [id,title] of Object.entries(opts))select(sel,id,key==='modelo'?modelName(id):title);
    if(i===1&&key==='modelo')sel.value=model;
    if(key==='estilo')sel.value=style;
    lab.append(sel);set.append(lab);
   }
   choices.append(set);
  }
  brief();$('#builder').showModal();
 };
 $('#planCopy').onclick=e=>copy($('#selection').textContent,e.currentTarget);
 $('#save').onclick=()=>{
  const url=URL.createObjectURL(new Blob([$('#selection').textContent+'\n'],{type:'text/plain;charset=utf-8'}));
  const link=anchor('',url,true);link.download='DottWatch-hooks.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1200);
 };
}
function extras(){
 refs.forEach(([label,file])=>$('#refs').append(anchor(label+' ↗','guia/'+file+'.html')));
 $('#refs').append(anchor(say('Transições','Transitions'),'estudos/Dott%20Transicoes/arquivos.html'),anchor(say('Destaque de detalhe','Detail highlight'),'estudos/Dott%20Destaque%20de%20Detalhe/arquivos.html'));
 const archive=[['editorial-marfim-progressiva','Marfim progressivo','Progressive ivory'],['editorial-marfim-sublinhado','Marfim sublinhado','Underlined ivory'],['verde-dott-tarja','Verde com tarja','Green highlight']];
 for(const [id,pt,us] of archive){
  const item=node('div'),v=node('video');v.controls=true;v.playsInline=true;v.preload='none';
  demo(v,'legenda-'+id,say(pt,us));item.append(node('b','',say(pt,us)),v,anchor('MP4 ↓',v.src,true));$('#archive').append(item);
 }
}
$$('[data-t]').forEach(n=>n.textContent=t(n.dataset.t));
$$('[data-portal-route]').forEach(a=>a.href=({kit:'',editor:'capas/',library:'biblioteca/'})[a.dataset.portalRoute]+file);
try{localStorage.setItem('dott.portal.language',lang)}catch{}
const key=hashState();languageLinks();makeStyles();showStyle();buildGrid();buildCompare();buildPlayer();buildPlan();extras();
function go(k){
 if(k==='fichas'||k==='comparar'){
  const arg=location.hash.split('/')[1];compareKey=kitKeys.includes(arg)?arg:'specs';drawCompare();$('#fichas').scrollIntoView();
 }
 else if(k==='todos-videos')intros();
 else if(k==='legendas-em-teste'){$('#legendas-em-teste').open=true;$('#legendas-em-teste').scrollIntoView()}
 else if(k==='estilos'||has(styles,k)){if(location.hash.includes('/')||has(styles,k)){$('#styleFilter').value=style;group='all';update()}$('#estilos').scrollIntoView()}
}
if(location.hash)requestAnimationFrame(()=>go(key));
window.addEventListener('hashchange',()=>{const k=hashState();showStyle();languageLinks();go(k)});
window.dottPortalLanguage={get:()=>lang,set:l=>{if(['pt','en'].includes(l)&&l!==lang)location.href=(l==='en'?'index-en.html':'index.html')+location.hash}};
})();
