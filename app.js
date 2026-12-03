(function(){
  'use strict';
  const defaults=window.DOTORI_CONTENT;
  let current=defaults;
  const keys=['research','reception','passage'];
  const dialog=document.getElementById('room-dialog');
  let returnFocus=null;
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
    document.getElementById('dialog-instagram').href=safeUrl(current.instagramUrl)||defaults.instagramUrl;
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
      el.href=safeUrl(d.url)||'#'+key;
    });
    const ig=document.getElementById('instagram-link');
    ig.href=safeUrl(data.instagramUrl)||defaults.instagramUrl;
    ig.textContent=(data.instagramLabel||defaults.instagramLabel)+' ↗';
  }
  keys.forEach(key=>{
    const el=document.querySelector('[data-room="'+key+'"]');
    el.addEventListener('click',e=>{
      const d=current.rooms[key];
      if(safeUrl(d.url))return;
      e.preventDefault();
      showNote(d.title,'레이디, 이 공간은 아직 준비 중입니다.\n지금은 저택의 현관을 먼저 열어두었습니다.\n기록을 정리하는 대로 이곳에서 안내해 드리겠습니다.',el);
    });
  });
  document.getElementById('note-button').addEventListener('click',e=>{
    const url=safeUrl(current.noteUrl);
    if(url){window.location.assign(url);return;}
    showNote(current.noteTitle,current.noteText+'\n\n이 문장은 현관 시안에 담긴 집사의 짧은 메모입니다. 연결할 게시물은 아직 지정하지 않았습니다.',e.currentTarget);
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
  apply(defaults);
})();
