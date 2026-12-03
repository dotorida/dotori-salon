(function(){
 'use strict';
 const M=window.SalonModel;
 const preview=new URLSearchParams(location.search).get('preview')==='1';
 let state={home:window.DOTORI_CONTENT,rooms:window.DOTORI_ROOMS},focusBefore,scrollY=0;
 function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
 const dialog=el('dialog','salon-dialog');dialog.id='salon-dialog';dialog.setAttribute('aria-labelledby','salon-dialog-title');
 const shell=el('div','modal-shell'),header=el('header','modal-header'),eyebrow=el('p','modal-eyebrow','DOTORI SALON'),title=el('h2','','');title.id='salon-dialog-title';
 const close=el('button','modal-x','×');close.type='button';close.setAttribute('aria-label','닫기');const body=el('div','modal-body');body.tabIndex=0;
 const footer=el('footer','modal-footer'),done=el('button','salon-button','닫기');done.type='button';const original=el('a','salon-button');original.target='_blank';original.rel='noopener noreferrer';
 header.append(eyebrow,title,close);footer.append(original,done);shell.append(header,body,footer);dialog.append(shell);document.body.append(dialog);
 function showModal(heading,text,url,kind){focusBefore=document.activeElement;title.textContent=heading;body.textContent=text;body.scrollTop=0;done.textContent=state.rooms.labels.close;close.setAttribute('aria-label',state.rooms.labels.close);original.href=M.instagramUrl(url)||'#';original.textContent=state.rooms.labels.original;original.hidden=!M.instagramUrl(url);dialog.dataset.kind=kind||'detail';eyebrow.textContent=kind==='guide'?'A NOTE FROM THE BUTLER':'DOTORI SALON · ARCHIVE';if(!dialog.open){scrollY=window.scrollY;document.body.style.top=-scrollY+'px';document.body.classList.add('modal-open');dialog.showModal();}close.focus();}
 function shut(){dialog.close();}
 close.addEventListener('click',shut);done.addEventListener('click',shut);dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)shut();}});
 dialog.addEventListener('close',()=>{document.body.classList.remove('modal-open');document.body.style.top='';window.scrollTo(0,scrollY);if(focusBefore&&focusBefore.isConnected)focusBefore.focus({preventScroll:true});});
 const guide=el('button','butler-guide');guide.type='button';guide.setAttribute('aria-haspopup','dialog');const img=el('img');img.src='assets/butler.svg';img.alt='';img.width=42;img.height=42;const label=el('span');guide.append(img,label);document.body.append(guide);
 function update(){label.textContent=state.rooms.labels.guide;guide.setAttribute('aria-label',state.rooms.labels.guide+' · '+(document.body.dataset.page==='foyer'?state.home.title:state.home.rooms[document.body.dataset.page].title));window.dispatchEvent(new CustomEvent('salon:change',{detail:state}));}
 guide.addEventListener('click',()=>{const key=document.body.dataset.page||'foyer';const d=key==='foyer'?state.rooms.guides.foyer:state.rooms.rooms[key].guide;showModal(d.title,d.text,'','guide');});
 if(preview){window.addEventListener('message',e=>{const same=location.protocol==='file:'?e.origin==='null':e.origin===location.origin;if(e.source!==window.parent||!same||!e.data||e.data.type!=='dotori-preview')return;state=M.normalize(e.data.content,e.data.roomsData);window.DOTORI_CONTENT=state.home;window.DOTORI_ROOMS=state.rooms;update();});document.addEventListener('click',e=>{const a=e.target.closest('a');if(!a||a.target==='_blank')return;try{const u=new URL(a.href,location.href);if(/\/(?:index|research|reception|passage)\.html$/.test(u.pathname)&&(location.protocol==='file:'||u.origin===location.origin)){u.searchParams.set('preview','1');u.searchParams.set('v','2.0');a.href=u.href;}}catch{}});}
 // 하단 안내가 화면에 들어오면 버튼을 안내 영역 안으로 옮겨 방 이동을 가리지 않습니다.
 const dock=document.querySelector('.room-footer,.site-footer');
 if(dock&&'IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{const atFooter=entries[0].isIntersecting;if(atFooter&&!guide.classList.contains('at-footer')){guide.classList.add('at-footer');dock.prepend(guide);}else if(!atFooter&&guide.classList.contains('at-footer')){guide.classList.remove('at-footer');document.body.append(guide);}},{threshold:0});observer.observe(dock);
 }
 window.Salon={get state(){return state;},preview,el,showModal};update();
})();
