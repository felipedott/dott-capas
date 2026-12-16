(() => {
'use strict';
const {items,styles,models,palette}=window.DOTT_KIT;
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const lang=document.documentElement.lang==='en'?'en':'pt', en=lang==='en', say=(pt,us)=>en?us:pt;
const file=en?'index-en.html':'index.html';
const T={
 flow:['Fluxo','Workflow'],formats:['Formatos','Formats'],trio:['Short com três hooks · kits completos','Short with three hooks · full kits'],
 skip:['Ir ao catálogo','Jump to catalogue'],kit:['Kit DottWatch','DottWatch kit'],studio:['Capas','Thumbnails'],library:['Biblioteca completa','Full library'],
 styles:['Estilos','Styles'],compare:['Comparar','Compare'],catalog:['Catálogo','Catalogue'],plan:['Montar pedido','Build a brief'],
 stylePrompt:['Escolha a paleta','Choose a palette'],details:['Cores e tipografia','Colors and type'],introLabel:['Vinheta','Intro'],
 caption:['Legenda e título','Captions and title'],pair:['Copiar pedido do par','Copy pair brief'],copyIntro:['Copiar vinheta','Copy intro brief'],allCopy:['Copiar kit','Copy kit'],link:['Copiar link','Copy link'],compareLink:['Copiar link','Copy link'],
 allIntros:['Ver as 25 vinhetas →','All 25 intros →'],no:['Nenhuma peça encontrada.','No matching items.'],reset:['Limpar filtros','Clear filters'],
 base:['Cores oficiais','Official colors'],brand:['Clique em uma cor para copiar o código HEX.','Select a swatch to copy its HEX code.'],
 rules:['DOTT é o padrão. Preserve as cores das fotos e dos relógios. A legenda na imagem usa caixa alta. SRT e TXT mantêm a grafia original. Preços e cupons são exemplos.','DOTT is the default. Preserve the colors of photos and watches. On-screen captions use uppercase. SRT and TXT files retain the original case. Prices and coupon codes are examples.'],
 prev:['← Anterior','← Previous'],next:['Próxima →','Next →'],copy:['Copiar pedido','Copy brief'],save:['Baixar TXT','Download TXT'],
 kitBase:['Kit do vídeo','Video kit'],baseHint:['Os ajustes por hook têm prioridade.','Individual hook choices take priority.'],
 how:['Escolha um ou mais hooks. O primeiro começa com a vinheta em exibição. Legenda e título podem variar separadamente. Deixe em “Manter” para preservar a edição.','Choose one or more hooks. The first starts with the current intro. You can vary captions and titles independently. Select “Keep” to preserve the current edit.']
};
const groups={all:['Tudo','All'],'video-lista':['Vídeo de Lista','Watch lists'],grafica:['Cards e notas','Cards and notes'],tipo:['Legendas e títulos','Captions and titles'],vinhetas:['Vinhetas','Intros'],series:['Séries e Reels','Series and Reels'],youtube:['YouTube','YouTube'],movimento:['Movimento e leitura','Motion and readability'],listas:['Vinheta anterior','Original intro']};
const names={classica:'Classic',mostrador:'Dial',janela:'Window',assinatura:'Signature',faixas:'Bands'};
const motions={
 classica:['Dois filetes se abrem e o título sobe até o centro.','Two rules open as the title rises into the center.'],
 mostrador:['O aro se forma e os ponteiros param às dez e dez ao lado do título.','A dial forms beside the title. Its hands settle at ten past ten.'],
 janela:['A janela de calendário revela o destaque da lista.','A calendar window reveals the key detail.'],
 assinatura:['Um filete conduz o olhar até o nome sobre o degradê.','A rule leads the eye to the name over a soft gradient.'],
 faixas:['Tema, título e destaque deslizam por lados alternados.','The topic, title and highlight slide in from alternating sides.']
};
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
 el.dataset.id=id;el.setAttribute('aria-label',name);if(!el.paused)el.pause();el.poster=media(id,'jpg');el.src=media(id,'mp4');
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
 showIntro();
 if(scroll)$('#estilos').scrollIntoView({block:'start'});
}
function showIntro(){
 $('#models').value=model;
 const name=modelName(model)+' · '+styles[style];
 demo($('#opener'),introId(model,style),name);
 $('#modelDescription').textContent=modelName(model)+' · '+say(...motions[model])+say(' Entra aos 5 s e dura 5,7 s.',' Starts at 5 s and lasts 5.7 s.');
}
function makeStyles(){
 for(const key in models)select($('#models'),key,modelName(key));
 $('#models').onchange=()=>{model=$('#models').value;showIntro();url(route());$('#opener').play().catch(()=>{})};

 for(const [key,name] of Object.entries(styles)){
  const col=palette[key][0];
  const b=button('choice','',()=>{setKit(key)});
  b.dataset.style=key;['--fill','--fg','--high'].forEach((prop,i)=>b.style.setProperty(prop,col[i]));
  swatchGroup(b,col);b.append(node('span','choiceName',name));if(key==='dott')b.append(node('small','official',say('Oficial','Official')));$('#tabs').append(b);
 }
 $('#brand').append(colorChips(['#4CAF7D','#7DCBA0','#2A6A47','#0F2318','#F0F7F2','#FFFFFF','#ADC8B8']));
 $('#copyIntro').onclick=e=>copy(get(introId(model,style))[2],e.currentTarget);
 $('#pairCopy').onclick=e=>copy(say('Use o par '+styles[style]+' na legenda e no título desta edição. Mantenha a vinheta do projeto.','Use the '+styles[style]+' style for captions and titles. Keep the current intro.'),e.currentTarget);
 $('#share').onclick=e=>copy(location.href.split('#')[0]+route(),e.currentTarget);
}

function buildGrid(){
 const filter=$('#styleFilter');select(filter,'',say('Todos os estilos','All styles'));
 for(const k in styles)select(filter,k,styles[k]);
 const category=$('#filters');
 for(const k in groups)select(category,k,k==='all'?say('Todas as categorias','All categories'):g(k));
 category.onchange=()=>{group=category.value;if(['movimento','listas'].includes(group))filter.value='';update()};
 for(const [k,r] of Object.entries(items)){
  const [title,desc]=get(k),tag=g(r.group);
  const card=button('piece','',()=>show(k)),body=node('span','piece-body'),art=node('span','art'+(r.vertical?' vert':''));
  card.setAttribute('aria-label',say('Assistir · ','Play · ')+title);
  card.dataset.key=k;card.dataset.group=r.group;
  const img=node('img');img.loading='lazy';img.alt='';img.src=media(k,'jpg');art.style.setProperty('--poster','url("'+img.src+'")');
  art.append(img,node('span','play','▶  '+String(r.seconds).replace('.',en?'.':',')+' s'));
  body.append(node('span','tag',tag),node('h3','',title));card.append(art,body);$('#grid').append(card);
  card.dataset.search=norm([k.replaceAll('-',' '),...groups[r.group],title,desc,k.startsWith('preco-')?'preço à vista cash price':'',...(r.model?[models[r.model],names[r.model],'list intro abertura hook vinheta']:[...r.pt.slice(0,2),...r.en.slice(0,2)])].join(' '));
 }
 $('#search').placeholder=say('Buscar nome ou aplicação','Search by name or use');
 $('#search').oninput=update;filter.onchange=()=>{style=filter.value||'dott';showStyle();if(filter.value&&['movimento','listas'].includes(group))group='all';update()};
 $('#clear').onclick=()=>{group='all';$('#search').value=filter.value='';style='dott';showStyle();update()};
 $('#backPage').onclick=()=>changePage(-1);
 $('#forwardPage').onclick=()=>changePage(1);
 update();
}
let page=0;
const pageSize=9;
function changePage(dir){
 page=Math.max(0,page+dir);paintPage();$('.head').scrollIntoView({block:'start'});
}
function paintPage(){
 const total=Math.max(1,Math.ceil(visible.length/pageSize));
 page=Math.max(0,Math.min(page,total-1));
 const shown=new Set(visible.slice(page*pageSize,(page+1)*pageSize));
 for(const card of $$('.piece')){
  card.hidden=!shown.has(card.dataset.key);
  if(!card.hidden)paintCard(card,card.dataset.key,activeKit());
 }
 $('.pager').hidden=total===1;
 $('#pageNo').textContent=(page+1)+' / '+total;
 $('#backPage').disabled=page===0;
 $('#forwardPage').disabled=page+1>=total;
}
function intros(){
 group='vinhetas';$('#search').value=$('#styleFilter').value='';update();
}
function update(){
 const q=norm($('#search').value.trim()).split(/\s+/).filter(Boolean),tone=$('#styleFilter').value;
 $('#filters').value=group;
 visible=[];page=0;
 for(const card of $$('.piece')){
  const {key,search}=card.dataset,r=items[key],chosen=activeKit(),s=r.kits?chosen:r.style||(key==='legenda'?'dott':'');
  card.hidden=!(group==='all'||group===r.group)||!!(tone&&tone!==s)||!q.every(word=>(search+' '+norm(styles[s]||'')).includes(word));

  if(!card.hidden)visible.push(key);
 }
 const total=tone?kitKeys.length+Object.keys(models).length+1:Object.keys(items).length;
 $('#result').textContent=say(visible.length+(visible.length===1?' peça':' peças'),visible.length+(visible.length===1?' item':' items'));
 $('#empty').hidden=visible.length>0;paintPage();
}
const kitKeys=Object.keys(items).filter(k=>items[k].kits);
const stem=(k,s=style)=>items[k]?.kits?.[s]||k;
const activeKit=()=>$('#styleFilter').value||style;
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
 return [name+' · '+styles[s],spec?say(...fnotes[s])+(s!=='dott'?say(' Proposta em avaliação.',' Proposal under review.'):''):description,command+say(' Aplique a paleta '+styles[s]+' a esta peça.',' Apply the '+styles[s]+' palette to this element.')+(spec?' '+say(...fnotes[s]):'')];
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
 const sheet=k==='specs'||k==='estudo-ficha'||k==='lista-comparativo';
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
 $('#compareNote').textContent=k==='lista-comparativo'?say('As cinco versões da ficha comparativa de Lista estão aprovadas.','All five list comparison cards are approved.'):sheet?say('A ficha DOTT continua em marfim. As quatro adaptações são propostas em avaliação.','The DOTT card keeps its ivory panel. The four alternatives are proposals under review.'):say('Abra qualquer prévia e troque a paleta no player para comparar o mesmo instante.','Open any preview and change the palette in the player to compare the same moment.');
}
function compareRoute(){
 return compareKey==='specs'?'#fichas':'#comparar/'+compareKey;
}
function chooseComponent(k){compareKey=k;drawCompare();url(compareRoute())}
function buildCompare(){
 const pick=$('#compareSelect');
 for(const k of kitKeys)select(pick,k,get(k)[0]);
 pick.onchange=()=>chooseComponent(pick.value);
 $('#compareLink').onclick=e=>copy(location.href.split('#')[0]+compareRoute(),e.currentTarget);
 $('#allCopy').onclick=e=>copy(fullBrief(style),e.currentTarget);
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
   $('#player').close();setKit(s);goView('catalogo');
  }));
  downloads.append(button('text',say('Comparar paletas','Compare palettes'),()=>{
   $('#player').close();compareKey=k;goView('fichas');
  }));
 }
 if(r.links&&(!r.kits||s==='dott')){
  downloads.append(anchor(say('Modelo DOTT ↗','DOTT template ↗'),r.links[0]),anchor(say('Guia original ↗','Original guide (PT) ↗'),r.links[1]));
 }
 if(k.startsWith('preco-'))downloads.append(anchor(say('Modelo ','Template ')+styles[s]+' ↗','modelos/preco-com-desconto/index.html?estilo='+s+(k==='preco-com-desconto'?'&referencia=1':'')),anchor(say('Guia ↗','Guide (PT) ↗'),'guia/agents-skills-editor-video-references-preco-com-desconto-f990b9.html'));
 if(r.style||k==='legenda')downloads.append(button('text',say('Abrir estilo ↑','View style ↑'),()=>{
  $('#player').close();if(r.model)model=r.model;setKit(r.style||'dott');goView('estilos');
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
 document.addEventListener('play',e=>{$$('video').forEach(v=>{if(e.target!==v&&!v.paused)v.pause()})},true);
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
 const trio=$('#threeHooks'),second=$('#secondKit'),third=$('#thirdKit');
 for(const k in styles)if(k!=='dott'){select(second,k,styles[k]);select(third,k,styles[k])}
 second.value='marfim';third.value='grafite';
 const keepDistinct=()=>{for(const x of third.options)x.disabled=x.value===second.value;if(third.value===second.value)third.value=Array.from(third.options).find(x=>!x.disabled).value};
 trio.onchange=second.onchange=third.onchange=()=>{dirty=true;keepDistinct();brief()};
 function brief(){
  const lines=[];
  $('#trioOptions').hidden=!trio.checked;
  for(const el of [choices,baseKit.parentElement,$('#baseHint'),$('#builder [data-t="how"]')])el.hidden=trio.checked;
  if(trio.checked){
   lines.push('Hook 1 · YouTube Shorts · DOTT','Hook 2 · Instagram · '+styles[second.value],'Hook 3 · Instagram · '+styles[third.value],
    say('Use as três aberturas gravadas com um único corte do corpo. Aplique o kit de cada hook até o fim, incluindo legenda, título, vinheta e cards previstos. Preserve as cores do relógio.','Use the three recorded openings and one shared main edit. Apply each hook’s kit through the end, including planned captions, titles, intro and cards. Preserve the watch colors.'));
   $('#selection').textContent=lines.join('\n');$('#save').disabled=$('#planCopy').disabled=false;return;
  }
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
    if(i===1&&key==='modelo'&&($('#formatos').hidden||location.hash.includes('video-de-lista')))sel.value=model;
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
$$('[data-t]').forEach(n=>n.textContent=t(n.dataset.t));
$$('[data-portal-route]').forEach(a=>a.href=({kit:'',editor:'capas/',library:'biblioteca/'})[a.dataset.portalRoute]+file);
try{localStorage.setItem('dott.portal.language',lang)}catch{}
const initial=hashState();
makeStyles();showStyle();buildGrid();buildCompare();buildPlayer();buildPlan();
const formats=window.initFormats({items,styles,t:say,get,norm,media,stem,node,button,copy,url,optionTag,
 setStyle:s=>{if(style!==s){style=s;showStyle();if($('#styleFilter').value)$('#styleFilter').value=s;update()}},
 openItem:(k,s)=>{if(!items[k].kits&&!visible.includes(k)){group='all';$('#styleFilter').value=$('#search').value='';update()}show(k,s,!!items[k].kits)}
});

// The public guide contains editorial prompts only. No project records or media inventory.
function renderFlow(){
 const pane=$('#fluxo'), [,current,kind]=location.hash.split('/');
 const entries=[
  ['review-relogios',say('Review longo','Long review'),say('Mostre cada detalhe quando a fala pedir. Volte à câmera nas viradas pessoais e reserve um plano forte para fechar. Use 65–85% de B-roll como referência flexível.','Show details as they come up. Return to camera for personal observations and save a strong closing shot. Treat 65–85% B-roll as a flexible guide.')],
  ['mini',say('Mini-review','Mini review'),say('Demonstre uma ideia por vez. Se duas medidas ajudarem, mantenha a ficha abaixo do mostrador.','Demonstrate one idea at a time. If two measurements help, keep the spec strip below the dial.')],
  ['video-de-lista',say('Vídeo de Lista','Watch list'),say('Escolha o subformato pela fala. Confira ordem, versões, moedas e condições. Marque a vinheta aos 5 segundos de cada abertura, com duração de 5,7 segundos.','Use the narration to identify the list type. Check order, variants, currencies and terms. Place the 5.7-second intro five seconds into each opening.')],
  ['giro-da-semana',say('Giro da Semana','Weekly roundup'),say('Use a montagem B por bloco. Preserve o humor e apresente a marca antes das fotos. Na tela dividida, um relógio por vez e sem preço.','Use edit B for each story. Preserve the joke and introduce the brand before the stills. On split screen, show one watch at a time and leave out prices.')],
  ['opiniao-sobre-relogios',say('Opinião','Opinion'),say('Deixe a tese conduzir a montagem. Preserve o gesto e retorne à câmera para a conclusão.','Let the argument lead. Keep the gesture and return to camera for the conclusion.')],
  ['passa-no-debito','Passa no Débito',say('Compare câmera, produto e reação sobre a mesma fala. Use a assinatura uma vez e movimento suave nas fotos em tela cheia.','Compare presenter, product and reaction openings over the same speech. Use one signature and gentle motion on full-screen stills.')],
  ['unboxing','Unboxing',say('Preserve a abertura, a revelação e o som da caixa. Depois, combine a estrutura A, os detalhes C e o encerramento D.','Preserve the opening, reveal and natural box sounds. Then combine structure A, details C and ending D.')]
 ];
 const stages=[
  ['retomar',say('Retomar','Resume'),say('Qual foi a última decisão?','What was the last decision?'),say('Confira a versão escolhida e a próxima ação. Sinalize qualquer divergência antes de editar.','Check the chosen version and next action. Flag discrepancies before editing.'),say('Onde paramos? Resuma a etapa, a última decisão confirmada e o próximo passo. Não altere o projeto.','Where did we stop? Summarize the stage, last confirmed decision and next step. Leave the project unchanged.')],
  ['corte',say('Corte bruto','Rough cut'),say('A fala funciona sozinha?','Does the speech stand on its own?'),say('Compare as tomadas pela intenção. Confira os finais de palavra e os respiros na emenda.','Compare the intent of each take. Check word endings and breaths at each join.'),say('Prepare só o corte bruto. Reaproveite a transcrição da mesma gravação, preserve o ritmo natural e marque as aberturas realmente gravadas.','Prepare the rough cut only. Reuse the transcript of the same recording, keep natural pacing and mark the openings actually recorded.')],
  ['imagens','B-roll',say('Qual plano comprova a fala?','Which shot supports the point?'),say('Confira referência, cor, gesto, orientação e intervalo útil. Use imagens disponíveis na resolução original.','Check reference, color, gesture, orientation and usable range. Use available images at original resolution.'),say('Consulte o catálogo pela fala. Liste os planos úteis por trecho e reúna as pastas que preciso baixar em uma única resposta. Deixe as transferências comigo.','Check the catalogue against the narration. List useful shots by passage and tell me which folders to download in one reply. I will handle transfers.')],
  ['montagem',say('Montagem','Edit'),say('Onde entra o relógio?','When do we see the watch?'),say('Trabalhe sobre o corte escolhido. Abra a prévia do formato para comparar o ritmo e a aplicação das peças.','Build on the chosen cut. Check the format preview for pacing and graphic placement.'),say('Monte a prévia sobre o corte escolhido. Inclua as peças pertinentes à fala e indique lacunas de imagem.','Build the preview from the selected cut. Include relevant graphics and flag any footage gaps.')],
  ['hooks',say('Hooks e kits','Hooks & kits'),say('Cada abertura tem seu próprio ritmo?','Does each opening have its own rhythm?'),say('Nos Shorts com três hooks, confira as três junções. A identidade acompanha toda a versão, inclusive títulos, legendas e cards quando usados.','For Shorts with three hooks, check all three joins. Apply the chosen style throughout each version, including titles, captions and cards where used.'),say('Use apenas as aberturas gravadas. Para três hooks, mantenha H1 em DOTT para YouTube. Use dois kits alternativos distintos em H2 e H3 para Instagram. Preserve o corpo e recalcule os tempos.','Use recorded openings only. For three hooks, keep H1 in DOTT for YouTube. Use two different alternative kits for H2 and H3 on Instagram. Preserve the body and retime the layers.')],
  ['acabamento',say('Acabamento','Finishing'),say('O texto funciona em movimento?','Is the text readable in motion?'),say('Leia os textos sobre o quadro mais claro e o mais escuro. Ouça a voz nas entradas de efeitos.','Read the text on the brightest and darkest frames. Listen to the voice when effects come in.'),say('Confira as camadas do kit escolhido, a legibilidade e o sincronismo. Preserve a montagem. Para legendas DOTT, confira o fundo de 60% e o verde progressivo.','Check style consistency, readability and sync. Keep the edit. For DOTT captions, check the 60% background and progressive green highlight.')],
  ['capas',say('Capas','Thumbnails'),say('O relógio se destaca em tamanho pequeno?','Does the watch stand out at small sizes?'),say('Varie pulso, mesa e macro. Verifique foco, reflexos e espaço para texto.','Vary wrist, tabletop and macro shots. Check focus, glare and room for text.'),say('Separe de 15 a 20 frames distintos do relógio em PNG original, sem rosto. Priorize o B-roll. Entregue só as imagens na pasta de capas do vídeo finalizado. Avise se faltarem opções.','Select 15–20 distinct watch frames at native resolution as PNGs, with no faces. Prioritize B-roll. Deliver only the images in the final video’s thumbnail folder. Flag any shortfall.')],
  ['reuso',say('Reaproveitar','Reuse'),say('A legenda anterior ficou coberta?','Is the previous caption fully covered?'),say('Parta de um vídeo vertical pronto. Confira a cobertura em cada troca de legenda e a sincronia de áudio.','Start from a finished vertical video. Check coverage at every caption change and verify audio sync.'),say('Preserve a montagem pronta. Gere A com zoom de 110% a 1,02× e B com 105% na velocidade original e outra legenda cobrindo integralmente a anterior.','Keep the finished edit. Create A at 110% zoom and 1.02× speed, and B at 105% and original speed with a different caption style fully covering the old one.')],
  ['entrega',say('Conferir entrega','Check delivery'),say('O que falta para fechar?','What remains before delivery?'),say('Compare imagem, áudio e duração com a versão escolhida. A conferência é separada da exportação e da publicação.','Compare picture, sound and duration with the chosen version. Export and publishing are separate actions.'),say('Confira a versão escolhida, o som, a resolução e os arquivos de legenda. Indique pendências antes da exportação. Não exporte, publique ou remova arquivos.','Check the chosen version, sound, resolution and caption files. List remaining issues before export. Do not export, publish or remove files.')]
 ];
 const active=stages.find(x=>x[0]===current)||stages[0];
 const form=entries.find(x=>x[0]===kind)||entries[0];
 const nav=node('nav','flow-steps'), box=node('div','flow-body');
 nav.setAttribute('aria-label',say('Etapas de edição','Editing stages'));
 stages.forEach(([key,name],i)=>{
  const a=node('a');a.href='#fluxo/'+key+'/'+form[0];
  a.append(node('span',null,String(i+1).padStart(2,'0')),name);
  if(key===active[0])a.setAttribute('aria-current','step');
  nav.append(a);
 });
 const field=node('label','flow-field',say('Formato','Format')), select=node('select');
 for(const [key,name] of entries)select.add(new Option(name,key,false,key===form[0]));
 select.onchange=()=>{location.hash='#fluxo/'+active[0]+'/'+select.value};
 field.append(select);
 const preview=node('a','text',say('Ver exemplo','View preview')+' ↗');
 preview.href='#formatos/'+(form[0]==='mini'?'review-relogios':form[0])+'/'+style+(form[0]==='mini'?'/estudo-mini':'');
 const top=node('div','row');top.append(field,preview);
 const title=node('h2',null,active[2]);title.tabIndex=-1;
 box.append(top,title,node('p','flow-check',active[3]));
 const brief=node('div','flow-brief'),action=node('button','btn primary',say('Copiar pedido','Copy brief'));
 const detail=active[0]==='montagem'?' '+form[2]:'';
 const prompt=form[1]+' · '+active[4]+detail;
 action.onclick=()=>copy(prompt,action);
 brief.append(node('p',null,prompt),action);
 box.append(brief);
 const previous=pane.contains(document.activeElement)?document.activeElement.tagName:'';
 pane.replaceChildren(nav,box);
 if(previous==='SELECT')select.focus({preventScroll:true});
 else if(previous==='A')nav.querySelector('[aria-current]').focus({preventScroll:true});
}
const sections={formatos:'navFormats',fluxo:'navFlow',estilos:'navStyle',fichas:'navCompare',catalogo:'navCatalog'};
function reveal(view){
 document.querySelectorAll('video').forEach(v=>{if(!v.paused)v.pause()});
 for(const [key,link] of Object.entries(sections)){
  $('#'+key).hidden=view!==key;
  if(key===view)$('#'+link).setAttribute('aria-current','page');
  else $('#'+link).removeAttribute('aria-current');
 }
 languageLinks();
 window.scrollTo({top:0,behavior:'instant'});
}
function goView(view){
 const hash=view==='fluxo'?'#fluxo':view==='formatos'?'#formatos'+(style==='dott'?'':'/todos/'+style):view==='estilos'?route():view==='fichas'?compareRoute():'#catalogo';
 if(view==='fichas')drawCompare();
 if(view==='fluxo')renderFlow();
 if(location.hash!==hash){try{history.pushState(null,'',hash)}catch{}}
 if(view==='formatos'){formats.reset();formats.render(style)}
 reveal(view);
}
function readView(key){
 const arg=location.hash.slice(1).split('/')[1];
 if(key==='fluxo'){reveal('fluxo');renderFlow()}else if(!key||key==='formatos'){reveal('formatos');formats.render(style)}else if(key==='comparar'||key==='fichas'){
  compareKey=kitKeys.includes(arg)?arg:'specs';drawCompare();reveal('fichas');
 }else if(key==='catalogo'||key==='todos-videos'){
  if(key==='catalogo'&&arg==='video-lista'){group='video-lista';$('#styleFilter').value='';$('#search').value='';update()}
  else if(key==='todos-videos')intros();
  else if(group==='vinhetas'&&!$('#styleFilter').value){group='all';update()}
  reveal('catalogo');
 }else{
  if(arg||has(styles,key))setKit(style);
  else showStyle();
  reveal('estilos');
  if(key==='guia')$('.settings').open=true;
 }
}
for(const [view,id] of Object.entries(sections))$('#'+id).onclick=e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 e.preventDefault();
 if(view==='catalogo'&&location.hash==='#todos-videos'){group='all';$('#search').value='';update()}
 goView(view);
};
$('#allIntros').onclick=e=>{e.preventDefault();intros();history.pushState(null,'','#todos-videos');reveal('catalogo')};
$('.skip').onclick=e=>{e.preventDefault();goView('catalogo');$('#search').focus()};
window.addEventListener('hashchange',()=>readView(hashState()));
readView(initial);
window.dottPortalLanguage={get:()=>lang,set:l=>{if(['pt','en'].includes(l)&&l!==lang)location.href=(l==='en'?'index-en.html':'index.html')+location.hash}};
})();
