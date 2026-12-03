(function(){
 'use strict';
 const S=window.Salon,M=window.SalonModel,key=document.body.dataset.page,el=S.el;
 let active='';
 function render(){
  const {home,rooms}=S.state,d=rooms.rooms[key],labels=rooms.labels;
  document.title=home.rooms[key].title+' | '+home.title;
  document.getElementById('home-link').textContent='‹ '+labels.home;
  document.getElementById('brand-link').textContent=home.wordmark;
  document.getElementById('room-title').textContent=home.rooms[key].title;
  document.getElementById('room-intro').textContent=d.intro;
  document.getElementById('collection-title').textContent=d.collectionTitle;
  document.getElementById('photo-hint').textContent=labels.photoHint;
  document.getElementById('footer-brand').textContent=home.title;
  const ig=document.getElementById('instagram-return');ig.href=M.safeUrl(home.instagramUrl)||M.defaultHome.instagramUrl;ig.textContent=home.instagramLabel;
  const nav=document.getElementById('room-nav');nav.replaceChildren();for(const k of M.keys.filter(k=>k!==key)){const a=el('a','',home.rooms[k].title.replace(/^아갓쉬의\s*/,'' )+' ›');a.href=k+'.html';nav.append(a);}
  if(!d.categories.some(c=>c.id===active))active='';
  const filters=document.getElementById('filters');filters.replaceChildren();for(const c of [{id:'',label:labels.all},...d.categories]){const b=el('button','filter-chip',c.label);b.type='button';b.dataset.category=c.id;b.setAttribute('aria-pressed',String(active===c.id));b.addEventListener('click',()=>{active=c.id;render();document.querySelector('[data-category="'+CSS.escape(c.id)+'"]').focus({preventScroll:true});});filters.append(b);}
  const published=d.posts.filter(p=>p.published!==false&&M.imagePath(p.image,S.preview)&&(!String(p.url||'').trim()||M.instagramUrl(p.url)));
  if(published.some(p=>!M.instagramUrl(p.url))&&labels.photoHint===M.defaultRooms.labels.photoHint){document.getElementById('photo-hint').textContent='인스타그램 링크가 있는 사진은 원문으로, 링크 없이 내용 상세가 있는 사진은 상세 글로 이어집니다.';}
  const posts=published.filter(p=>!active||p.categoryIds.includes(active));
  const list=document.getElementById('posts');list.replaceChildren();list.className=key==='reception'?'guide-list':'post-grid';
  document.getElementById('archive-status').textContent=posts.length?posts.length+'개의 기록':'';
  const empty=document.getElementById('empty-room');empty.hidden=posts.length>0;document.getElementById('empty-text').textContent=active?labels.noMatch:d.emptyText;
  for(const p of posts){
   const card=el('article','post-card');card.dataset.id=p.id;
   const url=M.instagramUrl(p.url);
   const openDetails=()=>S.showModal(p.detailTitle||p.title,p.details||'',url,'detail');
   const photo=el(url?'a':p.hasDetails?'button':'div','post-photo'+(!url&&p.hasDetails?' post-photo-button':''));
   if(url){photo.href=url;photo.target='_blank';photo.rel='noopener noreferrer';photo.setAttribute('aria-label',(p.title||'게시물')+' · '+labels.original);}
   else if(p.hasDetails){photo.type='button';photo.setAttribute('aria-label',(p.title||'게시물')+' · '+labels.detail);photo.setAttribute('aria-haspopup','dialog');photo.addEventListener('click',openDetails);}
   const img=el('img');img.src=M.imagePath(p.image,S.preview);img.alt=p.alt||p.title||'';img.loading='lazy';img.decoding='async';if(p.width>0&&p.height>0){img.width=p.width;img.height=p.height;}
   img.addEventListener('error',()=>{const msg=el('span','image-missing','사진을 불러오지 못했습니다.'+(url?' 원문은 열어보실 수 있습니다.':p.hasDetails?' 상세 글은 열어보실 수 있습니다.':''));photo.replaceChildren(msg);},{once:true});photo.append(img);
   const copy=el('div','post-copy'),cats=p.categoryIds.map(id=>d.categories.find(c=>c.id===id)?.label).filter(Boolean);
   if(cats.length)copy.append(el('p','post-category',cats.join(' · ')));
   copy.append(el('h3','',p.title||'기록'));if(p.summary)copy.append(el('p','post-summary',p.summary));
   const actions=el('div','post-actions');
   if(url){const a=el('a','salon-button',labels.original);a.href=url;a.target='_blank';a.rel='noopener noreferrer';actions.append(a);}
   if(p.hasDetails){const b=el('button','salon-button detail-button',labels.detail);b.type='button';b.setAttribute('aria-haspopup','dialog');b.addEventListener('click',openDetails);actions.append(b);}
   if(actions.childElementCount)copy.append(actions);card.append(photo,copy);list.append(card);
  }
 }
 window.addEventListener('salon:change',render);render();
})();
