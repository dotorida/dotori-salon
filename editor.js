(async function(){
 'use strict';
 const M=window.SalonModel,clone=M.clone;
 let initial;try{initial=await window.SalonFreshData.read();}catch(e){document.getElementById('status').textContent='최신 자료 확인에 실패했습니다. '+e.message+' 편집·공개를 시작하지 않았습니다.';document.getElementById('status').classList.add('error');return;}
 let base=M.clone(initial.state),lastExported=null;
 let state=clone(base),page='foyer',pending=new Map(),objectURLs=new Map(),previewTimer,draftTimer,dirty=false,fieldId=0,saving=false;
 const form=document.getElementById('editor-form'),frame=document.getElementById('site-preview'),status=document.getElementById('status');
 const targetOrigin=location.protocol==='file:'?'*':location.origin;
 function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
 function message(text,error=false){status.textContent=text;status.classList.toggle('error',error);}
 function uid(){return 'd-'+(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));}
 function value(path){return path.split('.').reduce((o,k)=>o[k],state);}
 function set(path,v){const bits=path.split('.'),last=bits.pop();bits.reduce((o,k)=>o[k],state)[last]=v;changed();}
 function changed(){dirty=true;clearTimeout(previewTimer);previewTimer=setTimeout(updatePreview,120);clearTimeout(draftTimer);draftTimer=setTimeout(saveDraft,700);message('수정 중입니다. ZIP을 내려받아 GitHub에 올리면 공개 화면에 반영됩니다.');}
 function updatePreview(){const p=clone(state);for(const k of M.keys)for(const post of p.rooms.rooms[k].posts)if(objectURLs.has(post.image))post.image=objectURLs.get(post.image);frame.contentWindow.postMessage({type:'dotori-preview',content:p.home,roomsData:p.rooms},targetOrigin);}
 frame.addEventListener('load',()=>{try{const next=frame.contentDocument.body.dataset.page;if(next&&next!==page){page=next;renderTabs();renderForm();}}catch{}updatePreview();});
 function field(parent,labelText,path,type='text',hint='',opts={}){
  const label=el('label','field',labelText),input=el(type==='textarea'?'textarea':type==='select'?'select':'input');
  input.id='f-'+(++fieldId);input.name=path;label.htmlFor=input.id;
  if(type==='select')for(const [v,t] of opts.options||[]){const o=el('option','',t);o.value=v;input.append(o);}else if(type!=='textarea')input.type='text';
  input.value=value(path)??'';input.autocomplete='off';if(opts.max)input.maxLength=opts.max;if(opts.url){input.inputMode='url';input.spellcheck=false;}if(opts.rows)input.rows=opts.rows;
  input.addEventListener(type==='select'?'change':'input',()=>set(path,input.value));label.append(input);if(hint)label.append(el('small','',hint));parent.append(label);return input;
 }
 function fieldset(title){const box=el('fieldset'),legend=el('legend','',title);box.append(legend);form.append(box);return box;}
 function button(parent,text,fn,cls='small'){const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);parent.append(b);return b;}
 function check(parent,text,path,fn){const label=el('label','check'),input=el('input');input.type='checkbox';input.name=path;input.checked=!!value(path);input.addEventListener('change',()=>{set(path,input.checked);if(fn)fn(input.checked);});label.append(input,document.createTextNode(text));parent.append(label);return input;}
 function renderTabs(){document.querySelectorAll('[data-page]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.page===page)));}
 function renderForm(){
  form.replaceChildren();fieldId=0;
  if(page==='foyer')renderFoyer();else renderRoom();
  const box=fieldset('이 공간의 집사 안내');const prefix=page==='foyer'?'rooms.guides.foyer':'rooms.rooms.'+page+'.guide';
  field(box,'팝업 제목',prefix+'.title','text','집사 아이콘을 눌렀을 때 표시됩니다.');field(box,'집사가 설명할 내용',prefix+'.text','textarea','줄바꿈은 그대로 반영됩니다. 길면 팝업 안에서 스크롤됩니다.',{rows:7});
  if(page==='foyer'){
   const labels=fieldset('모든 공간에서 쓰는 버튼 문구');for(const [k,label] of [['guide','집사 아이콘 이름'],['home','현관으로 돌아가기'],['all','전체 분류 이름'],['original','원문 보기'],['detail','내용 상세'],['close','팝업 닫기'],['photoHint','사진 아래 안내'],['noMatch','선택한 분류가 비었을 때']])field(labels,label,'rooms.labels.'+k);
  }
 }
 function renderFoyer(){
  const greeting=fieldset('현관의 인사');for(const [k,t,max] of [['wordmark','영문 이름',24],['title','큰 제목',12],['subtitle','제목 아래 설명',22],['greeting','환영 인사',28],['question','방 선택 안내',32]])field(greeting,t,'home.'+k,'text','현관은 장식 프레임이 정해져 있으므로 짧게 입력하고 미리보기를 확인하세요.',{max});
  for(const k of M.keys){const box=fieldset(base.home.rooms[k].title);field(box,'방 이름','home.rooms.'+k+'.title','text','이름은 현관과 해당 방에 함께 반영됩니다.',{max:18});field(box,'현관에 보일 짧은 설명','home.rooms.'+k+'.description','text','',{max:26});field(box,'작은 표시 · 비워도 됩니다','home.rooms.'+k+'.badge','text','예: 준비 중. 안내서를 등록하면 지워주세요.',{max:8});field(box,'현관에서 연결할 주소 · 보통은 비워두세요','home.rooms.'+k+'.url','text','비우면 만들어둔 해당 방으로 이동합니다. 기존 외부 주소가 있으면 그 주소를 유지합니다.',{url:true});button(box,'이 방으로 연결하기',()=>{state.home.rooms[k].url='';changed();renderForm();});}
  const note=fieldset('집사의 관찰일지');note.id='note-settings';field(note,'제목','home.noteTitle','text','',{max:18});field(note,'아래에 적을 메모','home.noteText','textarea','월계수 안쪽에 최대 두 줄로 보입니다. 넘치면 줄여 표시하고, 누르면 전체 글을 엽니다.',{max:48});field(note,'메모의 글꼴','home.noteFont','select','이 문장에만 적용됩니다.',{options:[['serif','단정한 명조 · 나눔명조'],['brush','붓글씨 · 나눔붓글씨'],['pen','정갈한 손글씨 · 나눔펜글씨']]});field(note,'관찰일지의 추가 링크 문구','home.noteLinkLabel','text','예: 물 속에서 발견된 그녀 보러가기. 팝업의 인스타그램 구경하기 위에 표시됩니다.',{max:120});field(note,'관찰일지의 추가 링크 주소','home.noteUrl','text','원하는 릴스·게시물의 https:// 주소를 넣어주세요. 비우면 추가 링크가 숨겨집니다.',{url:true});
  const footer=fieldset('맨 아래 안내');field(footer,'소개 문장','home.footer','textarea','',{max:150});field(footer,'인스타그램 링크에 보일 글자','home.instagramLabel');field(footer,'인스타그램 프로필 주소','home.instagramUrl','text','https://로 시작하는 주소를 입력하세요.',{url:true});
 }
 function renderRoom(){
  const prefix='rooms.rooms.'+page,d=state.rooms.rooms[page];
  const intro=fieldset('공간의 제목과 설명');field(intro,'방 이름','home.rooms.'+page+'.title','text','현관 메뉴의 이름도 함께 바뀝니다.',{max:18});field(intro,'제목 아래 소개',prefix+'.intro','textarea','짧게 쓰면 배경 일러스트와 잘 어울립니다.',{rows:2});field(intro,'기록장 제목',prefix+'.collectionTitle');field(intro,'게시물이 없을 때의 안내',prefix+'.emptyText','textarea');
  const categories=fieldset('분야 카테고리');categories.append(el('p','hint','전체 버튼은 자동으로 생깁니다. 카테고리는 가로 폭을 넘으면 다음 줄로 내려갑니다. 삭제해도 게시물은 전체 목록에 남습니다.'));
  d.categories.forEach((c,i)=>{
   const row=el('div','category-row'),input=el('input');input.value=c.label;input.setAttribute('aria-label','카테고리 '+(i+1)+' 이름');input.addEventListener('input',()=>{c.label=input.value;changed();});row.append(input);const actions=el('div','actions');row.append(actions);
   const up=button(actions,'↑',()=>move(d.categories,i,-1));up.setAttribute('aria-label',c.label+' 위로');up.disabled=i===0;const down=button(actions,'↓',()=>move(d.categories,i,1));down.setAttribute('aria-label',c.label+' 아래로');down.disabled=i===d.categories.length-1;
   button(actions,'삭제',()=>{if(d.posts.some(p=>p.categoryIds.includes(c.id))&&!confirm('이 분류를 지울까요? 게시물은 전체 목록에 그대로 남습니다.'))return;d.categories.splice(i,1);for(const p of d.posts)p.categoryIds=p.categoryIds.filter(x=>x!==c.id);changed();renderForm();});categories.append(row);
  });button(categories,'+ 카테고리 추가',()=>{d.categories.push({id:uid(),label:'새 분야'});changed();renderForm();const inputs=form.querySelectorAll('.category-row input');inputs[inputs.length-1].focus();});
  const posts=fieldset('게시물 · '+d.posts.length+'개');posts.append(el('p','hint','제목과 사진을 넣고 공개 설정을 켜주세요. 인스타그램 주소는 선택 사항입니다. ↑ ↓로 한 칸씩, 맨 위로·맨 아래로 버튼으로 처음이나 끝으로 옮길 수 있습니다.'));
  button(posts,'+ 새 게시물 추가',()=>{const p={id:uid(),title:'',summary:'',image:'',alt:'',url:'',categoryIds:[],published:false,hasDetails:false,detailTitle:'',details:''};d.posts.push(p);changed();renderForm();const item=document.getElementById('post-'+p.id);item.open=true;item.scrollIntoView({block:'center',behavior:'smooth'});item.querySelector('input[name$=".title"]').focus({preventScroll:true});},'primary');
  d.posts.forEach((p,i)=>renderPost(posts,p,i,prefix,d));
 }
 function move(array,i,delta){const j=i+delta;if(j<0||j>=array.length)return;[array[i],array[j]]=[array[j],array[i]];changed();renderForm();}
 function movePost(posts,from,to){
  if(from===to||to<0||to>=posts.length)return;
  const openIds=[...form.querySelectorAll('.post-edit[open]')].map(e=>e.id);
  const [post]=posts.splice(from,1);posts.splice(to,0,post);changed();renderForm();
  for(const id of openIds){const item=document.getElementById(id);if(item)item.open=true;}
  const item=document.getElementById('post-'+post.id);if(item){item.open=true;const heading=item.querySelector('summary');heading.tabIndex=-1;heading.focus({preventScroll:true});item.scrollIntoView({block:'nearest'});}
 }
 function renderPost(parent,p,i,prefix,d){
  const path=prefix+'.posts.'+i,details=el('details','post-edit');details.id='post-'+p.id;
  const summary=el('summary','',(i+1)+'. '+(p.title||'제목 없는 새 게시물')+(p.published?' · 공개':' · 비공개 초안'));details.append(summary);
  const body=el('div','post-fields'),tools=el('div','post-tools');body.append(tools);
  const first=button(tools,'맨 위로',()=>movePost(d.posts,i,0));first.disabled=i===0;
  const up=button(tools,'↑ 위로',()=>movePost(d.posts,i,i-1));up.disabled=i===0;const down=button(tools,'↓ 아래로',()=>movePost(d.posts,i,i+1));down.disabled=i===d.posts.length-1;
  const last=button(tools,'맨 아래로',()=>movePost(d.posts,i,d.posts.length-1));last.disabled=i===d.posts.length-1;
  button(tools,'게시물 삭제',()=>{if(!confirm('이 게시물을 목록에서 삭제할까요? 인스타그램 원문은 삭제되지 않습니다.'))return;d.posts.splice(i,1);changed();renderForm();},'small danger');
  const title=field(body,'게시물 제목',path+'.title');title.addEventListener('input',()=>summary.textContent=(i+1)+'. '+(p.title||'제목 없는 새 게시물')+(p.published?' · 공개':' · 비공개 초안'));
  field(body,'짧은 소개 · 선택',path+'.summary','textarea','카드에 바로 표시되는 짧은 설명입니다.',{rows:2});field(body,'인스타그램 게시물 주소 · 선택',path+'.url','text','비우면 홈페이지 자체 게시물이 됩니다. 주소를 넣을 때는 해당 게시물의 p/ 또는 reel/ 주소를 넣어주세요.',{url:true});
  const photo=el('div','photo-edit'),img=el('img');img.alt='선택한 대표 사진';if(p.image)img.src=objectURLs.get(p.image)||p.image;else img.hidden=true;const photoInputs=el('div'),label=el('label','','대표 사진 파일 선택'),file=el('input');file.type='file';file.accept='image/jpeg,image/png,image/webp,image/gif';file.setAttribute('aria-label','대표 사진 파일 선택');label.append(file);photoInputs.append(label,el('p','hint','JPG·PNG·WebP·GIF / 1장 최대 15MB. 가로·세로 비율을 유지합니다. HEIC는 JPG로 변환해 주세요.'));
  file.addEventListener('change',async()=>{const f=file.files[0];if(!f)return;try{if(!['image/jpeg','image/png','image/webp','image/gif'].includes(f.type))throw Error('JPG·PNG·WebP·GIF 사진을 골라주세요.');if(f.size>15*1024*1024)throw Error('사진 한 장은 15MB 이하로 준비해 주세요.');const url=URL.createObjectURL(f),test=new Image();try{await new Promise((resolve,reject)=>{test.onload=resolve;test.onerror=()=>reject(Error('사진을 읽지 못했습니다. 다른 이미지 파일을 골라주세요.'));test.src=url;});}catch(e){URL.revokeObjectURL(url);throw e;}
   const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'}[f.type],name='assets/posts/'+uid()+'.'+ext;pending.set(name,f);objectURLs.set(name,url);p.image=name;p.width=test.naturalWidth;p.height=test.naturalHeight;img.src=url;img.hidden=false;changed();message('사진을 넣었습니다. 원본 비율 '+p.width+' × '+p.height+'px로 표시됩니다. ZIP에 사진도 함께 담깁니다.');
  }catch(e){message(e.message,true);file.value='';}});photo.append(img,photoInputs);body.append(photo);
  field(body,'사진 설명 · 선택',path+'.alt','text','보조 기기로 읽거나 사진을 불러오지 못할 때 쓰는 설명입니다. 비우면 게시물 제목을 씁니다.');
  body.append(el('p','subheading','이 게시물의 카테고리 · 여러 개 선택 가능'));const tags=el('div','tag-options');
  for(const c of d.categories){const label=el('label','check'),box=el('input');box.type='checkbox';box.checked=p.categoryIds.includes(c.id);box.addEventListener('change',()=>{p.categoryIds=box.checked?[...p.categoryIds,c.id]:p.categoryIds.filter(x=>x!==c.id);changed();});label.append(box,document.createTextNode(c.label));tags.append(label);}if(!d.categories.length)tags.append(el('p','hint','카테고리를 먼저 추가하거나, 분류 없이 전체 목록에 넣을 수 있습니다.'));body.append(tags);
  const detailFields=el('div');field(detailFields,'상세 팝업 제목 · 선택',path+'.detailTitle','text','비우면 게시물 제목을 씁니다.');field(detailFields,'내용 상세에 넣을 긴 글',path+'.details','textarea','인스타그램 주소 없이도 이 글을 공개할 수 있습니다. 직접 입력한 글의 줄바꿈이 유지됩니다.',{rows:9});detailFields.hidden=!p.hasDetails;
  check(body,'「내용 상세」 버튼 표시',path+'.hasDetails',on=>detailFields.hidden=!on);body.append(detailFields);
  check(body,'방문자에게 이 게시물 공개',path+'.published',()=>{summary.textContent=(i+1)+'. '+(p.title||'제목 없는 새 게시물')+(p.published?' · 공개':' · 비공개 초안');});
  body.append(el('p','hint','제목과 사진이 있으면 인스타그램 주소 없이도 공개할 수 있습니다. 주소를 비우고 내용 상세를 켜면 사진을 눌러도 상세 글이 열립니다. 비공개 초안의 글도 파일에는 포함되므로 민감한 내용은 넣지 마세요.'));details.append(body);parent.append(details);
 }
 function validate(){
  const errors=[];if(!state.home.title.trim())errors.push('현관의 큰 제목을 입력해 주세요.');
  for(const path of ['instagramUrl','noteUrl'])if(state.home[path]&&!M.safeUrl(state.home[path]))errors.push(path==='instagramUrl'?'인스타그램 프로필 주소를 확인해 주세요.':'관찰일지의 연결 주소를 확인해 주세요.');
  for(const k of M.keys){const d=state.rooms.rooms[k];if(!state.home.rooms[k].title.trim())errors.push(k+' 방 이름을 입력해 주세요.');if(state.home.rooms[k].url&&!M.safeUrl(state.home.rooms[k].url))errors.push(state.home.rooms[k].title+'의 현관 연결 주소를 확인해 주세요.');
   if(d.categories.some(c=>!c.label.trim()))errors.push(state.home.rooms[k].title+'의 빈 카테고리 이름을 채워주세요.');
   d.posts.forEach((p,i)=>{if(!p.published)return;const name=state.home.rooms[k].title+' '+(i+1)+'번째 게시물: ';if(!p.title.trim())errors.push(name+'제목을 넣어주세요.');if(String(p.url||'').trim()&&!M.instagramUrl(p.url))errors.push(name+'인스타그램 게시물 주소를 확인하거나 주소 칸을 비워주세요.');if(!M.imagePath(p.image,false))errors.push(name+'사진을 선택해 주세요.');if(p.hasDetails&&!p.details.trim())errors.push(name+'상세 내용을 입력하거나 내용 상세 버튼을 꺼주세요.');});
  }return errors;
 }
 function script(name,data){return '/* edit.html에서 내보낸 도토리 살롱 설정입니다. */\nwindow.'+name+' = '+JSON.stringify(data,null,2).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')+';\n';}
 function usedPhotos(){return new Set(M.keys.flatMap(k=>state.rooms.rooms[k].posts.map(p=>p.image)));}
 function backup(){return {format:'dotori-salon-v2',home:state.home,rooms:state.rooms,base:M.clone(base),savedAt:new Date().toISOString()};}
 function download(blob,name){const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
 document.getElementById('export').addEventListener('click',async()=>{
  if(saving)return;const errors=validate();if(errors.length){message(errors.slice(0,4).join(' / '),true);status.scrollIntoView({block:'center',behavior:'smooth'});return;}
  saving=true;const b=document.getElementById('export');b.disabled=true;form.inert=true;document.querySelector('.page-tabs').inert=true;document.querySelector('.toolbar').inert=true;message('최신 저장본과 변경 내용을 확인하고 있습니다.');
  try{
   const latest=(await window.SalonFreshData.read()).state,equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
   for(const key of ['home','rooms'])if(equal(state[key],latest[key]))base[key]=clone(latest[key]);
   if(lastExported)for(const key of ['home','rooms'])if(equal(latest[key],lastExported[key]))base[key]=clone(latest[key]);
   const changedFiles=['home','rooms'].filter(key=>!equal(state[key],base[key]));
   if(!changedFiles.length){message('공개 자료와 같은 내용입니다. 보관하려면 작업 백업 ZIP 받기를 사용해 주세요.');return;}
   const conflicts=changedFiles.filter(key=>!equal(latest[key],base[key]));
   if(conflicts.length){await saveDraft();message('다른 저장본이 먼저 반영되어 공개용 ZIP 생성을 멈췄습니다. 작업 백업 ZIP을 받아 현재 입력을 보관하고, 새 탭에서 최신 자료를 확인해 주세요. 이전 내용으로 덮어쓰지 않았습니다.',true);return;}
   const files=[];if(changedFiles.includes('home'))files.push({name:'content.js',data:script('DOTORI_CONTENT',state.home)});else state.home=clone(latest.home);
   if(changedFiles.includes('rooms'))files.push({name:'rooms-content.js',data:script('DOTORI_ROOMS',state.rooms)});else state.rooms=clone(latest.rooms);
   base=clone(latest);files.push({name:'dotori-settings.json',data:JSON.stringify(backup(),null,2)});
   for(const name of usedPhotos())if(pending.has(name))files.push({name,data:pending.get(name)});
   const zip=await window.SalonZip.create(files);download(zip,'dotori-changes-'+new Date().toISOString().replace(/[:.]/g,'-')+'.zip');lastExported=clone(state);dirty=false;await saveDraft();
   renderForm();updatePreview();message('ZIP을 내려받았습니다. 이번에 수정한 설정 파일과 새 사진만 담았습니다. 압축을 푼 내용물을 업로드하고 기존 파일·사진은 지우지 마세요.');
  }
  catch(e){message('ZIP을 만들지 못했습니다. '+e.message,true);}finally{saving=false;b.disabled=false;form.inert=false;document.querySelector('.page-tabs').inert=false;document.querySelector('.toolbar').inert=false;}
 });
 document.getElementById('backup').addEventListener('click',async()=>{try{const files=[{name:'dotori-settings.json',data:JSON.stringify(backup(),null,2)}];for(const name of usedPhotos())if(pending.has(name))files.push({name,data:pending.get(name)});download(await window.SalonZip.create(files),'dotori-work-backup-'+Date.now()+'.zip');dirty=false;message('입력 중인 작업 백업을 받았습니다. 공개용 설정 파일은 포함하지 않았습니다. 이전 작업 ZIP 불러오기로 다시 열 수 있습니다.');}catch(e){message('백업을 만들지 못했습니다. '+e.message,true);}});
 document.getElementById('import-zip').addEventListener('change',async e=>{
  const f=e.target.files[0];if(!f)return;if(dirty&&!confirm('지금 편집 중인 내용을 대신하여 이전 ZIP의 작업을 불러올까요?')){e.target.value='';return;}
  try{const files=await window.SalonZip.read(f),bytes=files.get('dotori-settings.json');if(!bytes)throw Error('이 편집기에서 받은 수정 파일 ZIP을 골라주세요.');const data=JSON.parse(new TextDecoder().decode(bytes));if(data.format!=='dotori-salon-v2'||!data.home||!data.rooms)throw Error('도토리 살롱 설정을 찾지 못했습니다.');
   const next=M.normalize(data.home,data.rooms);assertState(next);if(!data.base){message('이전 버전 ZIP에는 작성 기준 정보가 없습니다. 덮어쓰기를 막기 위해 불러오지 않았습니다. 필요한 문구는 ZIP 안 dotori-settings.json에서 확인해 현재 작업에 복사해 주세요.',true);return;}const importBase=M.normalize(data.base.home,data.base.rooms);cleanupURLs();pending=new Map();objectURLs=new Map();state=next;base=clone(importBase);lastExported=null;
   for(const [name,bytes] of files)if(M.imagePath(name,false)){const type={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif'}[name.split('.').pop().toLowerCase()];const blob=new Blob([bytes],{type});pending.set(name,blob);objectURLs.set(name,URL.createObjectURL(blob));}
   dirty=true;renderForm();updatePreview();await saveDraft();message('이전 ZIP의 문구·사진을 불러왔습니다. 기존 공개 사진은 사이트에 그대로 있어야 보입니다.');
  }catch(err){message('작업을 불러오지 못했습니다. '+err.message,true);}finally{e.target.value='';}
 });
 function assertState(s){for(const v of Object.values(s.home))if(v!==null&&typeof v!=='string'&&typeof v!=='object')throw Error('설정 형식을 확인해 주세요.');for(const k of M.keys){const d=s.rooms.rooms[k];if(typeof s.home.rooms[k].title!=='string'||typeof d.intro!=='string'||typeof d.guide.text!=='string'||!d.posts.every(p=>typeof p.id==='string'&&typeof p.title==='string'&&typeof p.url==='string'))throw Error('설정 형식을 확인해 주세요.');}}
 function cleanupURLs(){for(const url of objectURLs.values())URL.revokeObjectURL(url);}
 document.querySelectorAll('.page-tabs button').forEach(b=>b.addEventListener('click',()=>{page=b.dataset.page;renderTabs();renderForm();frame.src=(page==='foyer'?'index':page)+'.html?preview=1&v=2.3';}));
 document.getElementById('preview-width').addEventListener('change',e=>frame.style.width=e.target.value+'px');
 document.getElementById('reset').addEventListener('click',async()=>{if(!confirm('지금 입력한 내용을 버리고 최신 공개 자료로 돌아갈까요? 먼저 작업 백업 ZIP으로 보관할 수 있습니다.'))return;let fresh;try{fresh=await window.SalonFreshData.read();}catch(e){message('최신 자료를 확인하지 못해 되돌리기를 멈췄습니다. '+e.message,true);return;}cleanupURLs();pending=new Map();objectURLs=new Map();base=clone(fresh.state);state=clone(base);lastExported=null;dirty=false;renderForm();updatePreview();await saveDraft();message('방금 확인한 최신 공개 설정으로 돌아왔습니다.');});
 form.addEventListener('submit',e=>e.preventDefault());window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
 let dbPromise;
 function db(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{if(!window.indexedDB){reject(Error('이 브라우저에서는 기기 초안 보관이 지원되지 않습니다.'));return;}const request=indexedDB.open('dotori-salon-editor',1);request.onupgradeneeded=()=>request.result.createObjectStore('drafts');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});return dbPromise;}
 const draftKey=location.pathname.replace(/edit\.html$/,'');
 async function saveDraft(){try{const database=await db(),used=usedPhotos(),photos=[...pending.entries()].filter(([name])=>used.has(name));await new Promise((resolve,reject)=>{const tx=database.transaction('drafts','readwrite');tx.objectStore('drafts').put({state:clone(state),base:clone(base),photos,updatedAt:Date.now()},draftKey);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}catch{message('미리보기는 정상입니다. 이 브라우저에는 초안을 보관할 수 없으니 창을 닫기 전에 ZIP을 받아주세요.');}}
 async function getDraft(){try{const database=await db();return await new Promise((resolve,reject)=>{const request=database.transaction('drafts','readonly').objectStore('drafts').get(draftKey);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}catch{return null;}}
 const restore=document.getElementById('restore-draft');getDraft().then(draft=>{if(draft&&JSON.stringify(draft.state)!==JSON.stringify(base)){restore.hidden=false;restore.textContent='기기에 남은 초안 복원 · '+new Date(draft.updatedAt).toLocaleString('ko-KR');}});
 restore.addEventListener('click',async()=>{const draft=await getDraft();if(!draft)return;if(!draft.base){message('이전 버전의 기기 초안은 덮어쓰기 보호를 위해 복원하지 않았습니다. 현재 공개 자료부터 편집해 주세요.',true);return;}if(dirty&&!confirm('지금 입력한 내용 대신 기기에 남아 있는 초안을 불러올까요?'))return;cleanupURLs();state=M.normalize(draft.state.home,draft.state.rooms);base=M.normalize(draft.base.home,draft.base.rooms);lastExported=null;pending=new Map(draft.photos||[]);objectURLs=new Map([...pending].map(([name,blob])=>[name,URL.createObjectURL(blob)]));dirty=true;renderForm();updatePreview();message('기기에 남은 초안을 복원했습니다. 공개하려면 ZIP을 받아 GitHub에 올려주세요.');});
 document.getElementById('export').disabled=false;message('최신 저장본을 확인했습니다. 수정한 파일만 내보내며, 저장 직전에도 다른 변경이 있는지 확인합니다.');
 renderTabs();renderForm();updatePreview();
})().catch(e=>{document.getElementById('status').textContent='편집 준비에 실패했습니다. '+e.message;document.getElementById('export').disabled=true;});
