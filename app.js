(function(){
  'use strict';
  const defaults=window.DOTORI_CONTENT;
  let current=defaults;
  const keys=['research','reception','passage'];
  const dialog=document.getElementById('room-dialog');
  const note=document.querySelector('.note-handwriting');
  const noteButton=document.getElementById('note-button');
  let returnFocus=null;
  let fitFrame=0;
  function fitNote(){
    fitFrame=0;
    note.style.fontSize='';
    const preferred=parseFloat(getComputedStyle(note).fontSize);
    const heading=noteButton.querySelector('.note-title');
    const gap=parseFloat(getComputedStyle(noteButton).rowGap)||0;
    const available=noteButton.clientHeight-heading.getBoundingClientRect().height-gap;
    const minimum=Math.min(preferred,note.dataset.font==='serif'?12:Math.max(12,Math.min(14,available/2.6)));
    const tooLong=()=>note.scrollHeight>Math.ceil(parseFloat(getComputedStyle(note).lineHeight)*2)+1||note.scrollWidth>note.clientWidth+1||note.getBoundingClientRect().height>available+.2;
    let size=preferred;
    while(size>minimum+.05&&tooLong()){
      size=Math.max(minimum,size-.25);
      note.style.fontSize=size.toFixed(2)+'px';
    }
    const truncated=tooLong();
    note.dataset.truncated=String(truncated);
    noteButton.title=truncated?'메모를 눌러 전체 문장 읽기':'';
    noteButton.setAttribute('aria-label',current.noteTitle+'. '+current.noteText+(truncated?' · 전체 문장 읽기':''));
  }
  function queueNoteFit(){if(!fitFrame)fitFrame=requestAnimationFrame(fitNote);}
  function safeUrl(value){
    if(typeof value!=='string'||!value.trim())return '';
    const v=value.trim();
    if(/^https:\/\//i.test(v)){
      try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}
    }
    if(/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.html(?:[?#][a-zA-Z0-9_?=&%#.-]*)?$/.test(v))return v;
    return '';
  }
  function showNote(title,message,source){
    returnFocus=source;
    document.getElementById('dialog-title').textContent=title;
    document.getElementById('dialog-message').textContent=message;
    const link=document.getElementById('dialog-instagram');
    link.href=safeUrl(current.instagramUrl)||defaults.instagramUrl;
    link.textContent='인스타그램 구경하기 ↗';
    const related=document.getElementById('dialog-note-link');
    const relatedUrl=safeUrl(current.noteUrl);
    related.hidden=!relatedUrl;
    related.textContent=(typeof current.noteLinkLabel==='string'&&current.noteLinkLabel.trim())||'관련 기록 보러 가기';
    if(relatedUrl)related.href=relatedUrl;else related.removeAttribute('href');
    if(!dialog.open)dialog.showModal();
  }
  function apply(data){
    current=data;
    const noteFont=['serif','brush','pen'].includes(data.noteFont)?data.noteFont:'serif';
    document.querySelector('.note-handwriting').dataset.font=noteFont;
    document.querySelectorAll('[data-text]').forEach(el=>{
      const key=el.dataset.text;
      el.textContent=typeof data[key]==='string'?data[key]:defaults[key];
    });
    document.title=(data.title||defaults.title)+' | '+(data.subtitle||defaults.subtitle);
    keys.forEach(key=>{
      const d=data.rooms&&data.rooms[key]||defaults.rooms[key];
      const el=document.querySelector('[data-room="'+key+'"]');
      el.querySelector('.room-title').textContent=d.title;
      el.querySelector('.room-description').textContent=d.description;
      const badge=el.querySelector('.badge');badge.textContent=d.badge||'';badge.hidden=!d.badge;
      el.href=safeUrl(d.url)||key+'.html';
    });
    const ig=document.getElementById('instagram-link');
    ig.href=safeUrl(data.instagramUrl)||defaults.instagramUrl;
    ig.textContent=(data.instagramLabel||defaults.instagramLabel)+' ↗';
    queueNoteFit();
  }
  document.getElementById('note-button').addEventListener('click',e=>{
    showNote(current.noteTitle,current.noteText,e.currentTarget);
  });
  document.getElementById('dialog-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  dialog.addEventListener('close',()=>{if(returnFocus)returnFocus.focus();});
  if(new URLSearchParams(location.search).get('preview')==='1'){
    window.addEventListener('message',e=>{
      const sameOrigin=location.protocol==='file:'?e.origin==='null':e.origin===location.origin;
      if(e.source!==window.parent||!sameOrigin||!e.data||e.data.type!=='dotori-preview')return;
      const d=e.data.content;
      if(d&&typeof d.title==='string'&&d.rooms&&keys.every(k=>d.rooms[k]&&typeof d.rooms[k].title==='string'))apply(d);
    });
  }
  if('ResizeObserver' in window)new ResizeObserver(queueNoteFit).observe(document.querySelector('.foyer'));
  else window.addEventListener('resize',queueNoteFit);
  if(document.fonts){document.fonts.ready.then(queueNoteFit);document.fonts.addEventListener('loadingdone',queueNoteFit);}
  apply(defaults);
})();
