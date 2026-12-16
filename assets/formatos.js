window.initFormats=function({items,styles,t,get,norm,media,stem,node,button,copy,url,optionTag,setStyle,openItem}){
const page=document.querySelector('#formatos'),all=window.dottFormats(t,items,get);
const official=t('Padrão','Standard'),approved=t('Aprovado','Approved'),example=t('Exemplo','Example');
const text=(tag,cls,str)=>node(tag,cls,str),box=(cls,...children)=>{const el=node('div',cls);el.append(...children);return el};
const link=(cls,title,href)=>{const a=node('a',cls,title);a.href=href;return a};
const dir='previews/formatos/',has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
let tone='dott',pal,query='';
const homeUrl=()=>tone==='dott'?'#formatos':'#formatos/todos/'+tone;
const dest=(f,c=f.clips[0],index=0)=>'#formatos/'+f.key+'/'+tone+'/'+c.id+(index?'/'+index:'');
const item=(key,label=get(key)[0])=>button('ft-text',label,()=>openItem(key,tone));
function palettes(onChange){
 pal=box('ft-colors');
 pal.setAttribute('role','group');pal.setAttribute('aria-label',t('Paleta da prévia','Preview palette'));
 for(const [s,name] of Object.entries(styles)){
  const b=button('ft-color',name,()=>{
   if(s===tone)return;
   tone=s;setStyle(s);paint();onChange();
  });
  b.prepend(optionTag(s));b.dataset.tone=s;pal.append(b);
 }
 paint();return pal;
}
function paint(){for(const b of pal.children)b.setAttribute('aria-pressed',String(tone===b.dataset.tone))}
function fold(title,rows){
 const d=node('details','ft-fold');d.append(node('summary','',title));
 for(const [k,v] of rows){const p=text('p','',v);p.prepend(text('strong','',k+' · '));d.append(p)}
 return d;
}
function guide(){
 const d=fold(t('Edição, hooks e entrega','Editing, hooks and delivery'),[
 [t('Primeira edição','First edit'),t('Confira a fala e o roteiro. Para três aberturas gravadas, mantenha um corpo comum. Hook 1 em DOTT para YouTube Shorts. Hooks 2 e 3 com kits alternativos distintos para Instagram. A paleta de cada versão acompanha legenda, título, vinheta e cards até o final.','Check speech against the script. For three recorded openings, keep one shared body. Hook 1 uses DOTT for YouTube Shorts. Hooks 2 and 3 use distinct alternate kits for Instagram. Carry each kit through captions, titles, intros and graphics to the end.')],
 [t('Identidade','Identity'),t('DOTT é oficial. Marfim, Traço, Tarja e Grafite são opcionais. Na ficha técnica e na compacta, as quatro adaptações estão em avaliação. As cinco peças de Lista têm todas as cores aprovadas.','DOTT is official. Marfim, Traço, Tarja and Grafite are alternatives. Alternate full and compact spec sheets are under review. All five list elements are approved in every palette.')],
 [t('Reutilização de vídeo pronto','Reusing a finished video'),t('A mantém o corte com escala de 110% e velocidade de 1,02×. B usa 105% e legenda alternativa de outra cor e formato cobrindo a anterior. Confira o enquadramento e a leitura.','A retains the edit at 110% scale and 1.02× speed. B uses 105% and a different caption style and color covering the original. Check framing and readability.')],
 [t('Capas e exportação','Thumbnails and export'),t('Priorize imagens originais de apoio do relógio, sem rosto. Monte a capa no Estúdio. Revise áudio, legenda e enquadramento. Após a exportação solicitada e conferida, mantenha originais e arquivos de texto junto da entrega.','Prefer original watch B-roll frames without faces. Build the thumbnail in the studio. Check audio, captions and framing. After the requested export is verified, keep originals and text files with the deliverables.')]
 ]);
 const controls=box('ft-links'),panel=box('ft-reuse');panel.hidden=true;
 for(const id of ['a','b'])controls.append(button('ft-text',t('Reutilização ','Reuse ')+id.toUpperCase()+' ▶',()=>{
  let v=panel.querySelector('video');if(!v){v=node('video');v.controls=v.playsInline=true;panel.append(v)}
  panel.hidden=false;v.setAttribute('aria-label',t('Reutilização ','Reuse ')+id.toUpperCase());v.src=dir+'reuso-'+id+'.mp4';v.play().catch(()=>{});
 }));
 controls.append(item('estudo-limpa'),item('estudo-gravada'),link('ft-text',t('25 vinhetas','25 intros'),'#todos-videos'));
 d.append(controls,panel);d.ontoggle=()=>{if(!d.open)panel.querySelector('video')?.pause()};return d;
}
function home(){
 page.replaceChildren();
 const input=node('input','ft-search');input.type='search';input.id='formatSearch';input.value=query;
 input.placeholder=t('Buscar formato, peça ou detalhe','Find a format, graphic or detail');input.setAttribute('aria-label',input.placeholder);
 const find=box('ft-find',input),grid=box('ft-grid'),results=box('ft-results'),count=node('span','ft-count');
 count.setAttribute('role','status');
 const bar=box('ft-toolbar',palettes(()=>{url(homeUrl());draw()}),find);
 const explain=node('p','ft-info');
 page.append(bar,explain,grid,count,results,guide());
 function draw(){
  const words=norm(query.trim()).split(/\s+/).filter(Boolean),matches=str=>words.every(w=>norm(str).includes(w));
  explain.textContent=t('Escolha um formato para assistir em ','Choose a format to preview in ')+styles[tone]+'.';
  grid.replaceChildren();results.replaceChildren();
  const hits=[];
  for(const f of all){
   const title=f.key.replaceAll('-',' ')+' '+f.title;
   let c=f.clips[0],at=0,relevance=1;
   if(words.length&&!matches(title)){
    let hit=false;
    for(const e of f.clips){
     let j=e.marks.findIndex(m=>norm(m[1])===norm(query.trim()));if(j<0)j=e.marks.findIndex(m=>matches(title+' '+m[1]));
     if(j>=0||matches(title+' '+e.label+' '+e.id.replaceAll('-',' '))){c=e;at=Math.max(0,j);hit=true;break}
    }
    if(!hit)relevance=0;
    if(!hit&&!matches(title+' '+f.teaser+' '+f.info+' '+f.tips.flat().join(' ')+' '+f.clips.map(e=>e.tip).join(' ')))continue;
   }
   const card=link('ft-card','',dest(f,c,at));card.dataset.format=f.key;
   const im=node('img');im.alt='';im.src=dir+f.key+'.jpg';im.width=480;im.height=270;
   const caption=words.length?c.label+(at?' · '+c.marks[at][1]:''):f.teaser;
   const play=node('span','ft-play','▶');play.setAttribute('aria-hidden','true');
   card.append(im,box('ft-card-name',node('span','',caption),node('strong','',f.title)),play);
   if(words.length&&relevance)grid.prepend(card);else grid.append(card);
  }
  if(words.length){
   for(const [key,r] of Object.entries(items)){
    const title=get(key)[0],aliases=key.startsWith('preco-')?'preço à vista desconto cupom cash price':'';
    const wordsForItem=[key.replaceAll('-',' '),title,aliases,...(r.model?[t('vinheta','intro')]:[...r.pt.slice(0,2),...r.en.slice(0,2)])];
    if(!matches(wordsForItem.join(' ')))continue;
    const b=item(key,title);b.className='ft-hit';const pic=node('img');pic.src=media(stem(key,tone),'jpg');pic.alt='';pic.loading='lazy';
    b.prepend(pic);b.append(node('span','','▶'));hits.push(b);
   }
   results.append(...hits);
  }
  const n=grid.children.length+hits.length;
  count.hidden=!words.length;
  count.textContent=n?t(n===1?'1 resultado':n+' resultados',n===1?'1 result':n+' results'):t('Nada encontrado. Tente “fecho” ou “preço à vista”.','No matches. Try “clasp” or “cash price”.');
  results.hidden=!hits.length;grid.hidden=!grid.children.length;
 }
 input.oninput=()=>{query=input.value;draw()};draw();
}
function detail(f,id,chapter){
 page.replaceChildren();
 let clip=f.clips.find(x=>x.id===id)||f.clips[0],v,seq=0,mark=0;
 const back=link('ft-text',t('← Todos os formatos','← All formats'),homeUrl());
 const head=box('ft-top',back),select=node('select');select.setAttribute('aria-label',t('Formato','Format'));
 for(const other of all)select.add(new Option(other.title,other.key,false,other===f));
 select.onchange=()=>{location.hash=dest(all.find(x=>x.key===select.value))};head.append(select);
 const stage=box('ft-stage'),screen=box('ft-screen',stage),info=box('ft-copy');
 const choices=box('ft-choices'),tip=node('p','ft-tip'),badge=node('span','ft-badge'),caption=node('span','ft-badge'),status=box('ft-status',badge,caption);
 const marks=box('ft-marks'),download=link('ft-text',t('Baixar MP4 ↓','Download MP4 ↓'),'');download.download='';
 const share=button('ft-text',t('Copiar link','Copy link'),e=>{url(dest(f,clip,mark));copy(location.href,e.currentTarget)});
 const brief=button('btn primary',t('Copiar pedido','Copy brief'),e=>{
  let b=f.title+' · '+clip.label+'. '+f.prompt;
  if(themed())b+=t(' Use o kit ',' Use the ')+styles[tone]+t(' nas peças previstas. Preserve as cores do relógio.',' kit on the planned elements. Preserve the watch colors.');
  if(!themed()||isProposal()||clip.status===t('Opcional','Optional'))b+=t(' Use esta prévia como referência de comparação.',' Use this preview as a comparison reference.');
  if(!themed()&&f.key==='giro-da-semana')b+=' '+clip.tip;
  copy(b,e.currentTarget);
 });
 const related=box('ft-links',...f.related.map(k=>item(k)));
 if(f.key==='video-de-lista')related.prepend(link('ft-text',t('Ver 25 vinhetas','All 25 intros'),'#todos-videos'));
 const opts=palettes(()=>{
  back.href=homeUrl();switchTo(clip,v.currentTime,!v.paused);
 });
 info.append(status,node('h2','',f.title),node('p','ft-intro',f.info),choices,tip,opts,box('ft-actions',brief,share,download),fold(t('Como editar','Editing guide')+' · '+f.tips.length,f.tips),node('h3','ft-related',t('Peças relacionadas','Related elements')),related);
 screen.append(marks);page.append(head,box('ft-body',screen,info));
 for(const c of f.clips){
  const b=button('ft-variant',c.label,()=>{
   if(c===clip)return;
   const passtime=f.key==='passa-no-debito'&&c.id!=='apresentacao'&&clip.id!=='apresentacao';
   const match=f.key==='unboxing'&&c.marks.find(m=>m[1]===clip.marks[mark]?.[1]);
   switchTo(c,match?match[0]:passtime?v.currentTime:0,!v.paused);
  });
  b.dataset.cut=c.id;choices.append(b);
 }
 function themed(){return !!items[clip.id]?.kits||['review','giro','reacao','produto','flusso'].includes(clip.id)}
 function isProposal(){return tone!=='dott'&&['specs','estudo-ficha','flusso'].includes(clip.id)}
 function highlight(){
  let idx=0;clip.marks.forEach(([time],i)=>{if(time<=v.currentTime+.012)idx=i});
  mark=idx;Array.from(marks.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(idx===i)));
 }
 function switchTo(next,at,play){
  clip=next;const n=++seq,old=v;
  old?.pause();
  const key=clip.id,m=items[key],wide=m?!m.vertical:key==='review'||key==='gesto';
  const path=m?media(stem(key,tone),'mp4'):dir+key+(themed()?'-'+tone:'')+'.mp4';
  v=node('video');v.controls=v.playsInline=true;v.preload='auto';v.id='formatPlayer';
  v.volume=old?.volume??1;v.muted=old?.muted??false;
  v.setAttribute('aria-label',f.title+' · '+clip.label);screen.classList.toggle('ft-wide',wide);
  stage.classList.toggle('ft-square',key==='gesto');
  stage.replaceChildren(v);download.href=path;opts.hidden=!themed();
  if(m&&!at)v.poster=media(stem(key,tone),'jpg');
  badge.textContent=clip.status||(f.key==='video-de-lista'||f.key==='passa-no-debito'?approved:key==='review'?example+' · V2':key==='flusso'||key==='giro'?official:approved);
  caption.textContent=isProposal()?styles[tone]+t(' · Ficha em avaliação',' · Spec sheet under review'):themed()?styles[tone]:'';
  tip.textContent=clip.tip;
  for(const b of choices.children)b.setAttribute('aria-pressed',String(b.dataset.cut===key));
  marks.replaceChildren();marks.hidden=!clip.marks.length;
  const idx=Math.max(0,clip.marks.filter(m=>m[0]<=at+.012).length-1);
  clip.marks.forEach(([time,name],i)=>{
   const b=button('ft-mark',name,()=>{
    v.currentTime=time;highlight();url(dest(f,clip,i));v.play().catch(()=>{});
   });
   b.setAttribute('aria-pressed',String(idx===i));marks.append(b);
  });
  mark=idx;
  v.onloadedmetadata=()=>{if(seq!==n)return;if(at>0)v.currentTime=Math.min(at,v.duration-.04)};
  v.onloadeddata=v.ontimeupdate=()=>{if(seq===n)highlight()};
  v.onseeked=()=>{if(seq===n&&page.contains(v)&&!page.hidden){highlight();url(dest(f,clip,mark))}};
  v.onerror=()=>{if(seq===n)tip.textContent=t('Falha ao carregar. Abra o MP4 para tentar novamente.','Unable to load. Open the MP4 to retry.')};
  v.src=path;
  if(play)v.play().catch(()=>{});
  url(dest(f,clip,idx));
 }
 const target=clip.marks[Number(chapter)]?.[0]||0;
 switchTo(clip,target,false);
}
return {render(current){
 const [,key,s,id,chapter]=location.hash.slice(1).split('/');
 tone=has(styles,s)?s:(key?current:'dott');
 setStyle(tone);
 const f=all.find(x=>x.key===key);
 if(f)detail(f,id,chapter);else home();
},reset(){query=''}};
};
