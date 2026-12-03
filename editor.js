(function(){
 'use strict';
 const original=JSON.parse(JSON.stringify(window.DOTORI_CONTENT));
 // 기존 content.js에 글꼴 설정이 없어도 명조체로 정상 작동합니다.
 if(!['serif','brush','pen'].includes(original.noteFont))original.noteFont='serif';
 const form=document.getElementById('editor-form');
 const frame=document.getElementById('site-preview');
 const status=document.getElementById('status');
 const groups=[
  ['현관의 인사',[['wordmark','영문 이름',24],['title','큰 제목',12],['subtitle','제목 아래 설명',22],['greeting','환영 인사',28],['question','방 선택 안내',32]]],
  ['연구실',[['rooms.research.title','방 이름',18],['rooms.research.description','짧은 설명',26],['rooms.research.badge','작은 표시 · 비워도 됩니다',8],['rooms.research.url','연결할 주소 · 지금은 비워두세요',1000,'url']]],
  ['응접실',[['rooms.reception.title','방 이름',18],['rooms.reception.description','짧은 설명',26],['rooms.reception.badge','작은 표시 · 예: 준비 중',8],['rooms.reception.url','연결할 주소 · 지금은 비워두세요',1000,'url']]],
  ['비밀 통로',[['rooms.passage.title','방 이름',18],['rooms.passage.description','짧은 설명',26],['rooms.passage.badge','작은 표시 · 비워도 됩니다',8],['rooms.passage.url','연결할 주소 · 지금은 비워두세요',1000,'url']]],
  ['집사의 관찰일지',[['noteTitle','제목',18],['noteText','아래에 적을 메모',48,'textarea'],['noteFont','아래 문장의 글꼴',0,'font-select'],['noteUrl','연결할 게시물 주소 · 비워도 됩니다',1000,'url']]],
  ['맨 아래 안내',[['footer','작은 소개 문장',90,'textarea'],['instagramLabel','인스타그램 링크에 보일 글자',45],['instagramUrl','인스타그램 프로필 주소',1000,'url']]]
 ];
 function get(d,path){return path.split('.').reduce((a,k)=>a[k],d);}
 function set(d,path,value){const p=path.split('.'),last=p.pop();p.reduce((a,k)=>a[k],d)[last]=value;}
 function validUrl(v){if(!v.trim())return true;if(/^https:\/\//i.test(v)){try{const u=new URL(v);return !u.username&&!u.password&&u.protocol==='https:';}catch{return false;}}return /^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.html(?:[?#][a-zA-Z0-9_?=&%#.-]*)?$/.test(v);}
 groups.forEach(([title,fields])=>{
  const fs=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent=title;fs.append(legend);
  if(title==='집사의 관찰일지')fs.id='note-settings';
  fields.forEach(([path,labelText,max,type])=>{
   const label=document.createElement('label');label.textContent=labelText;
   const input=document.createElement(type==='font-select'?'select':type==='textarea'?'textarea':'input');
   input.name=path;
   if(type==='font-select'){
    [['serif','단정한 명조 · 나눔명조'],['brush','붓글씨 · 나눔붓글씨'],['pen','정갈한 손글씨 · 나눔펜글씨']].forEach(([value,text])=>{
     const option=document.createElement('option');option.value=value;option.textContent=text;input.append(option);
    });
   }else input.maxLength=max;
   input.value=get(original,path);input.autocomplete='off';
   if(['title','subtitle'].includes(path)||path.endsWith('.title'))input.required=true;
   const hint=document.createElement('small');hint.textContent=type==='url'?'https://로 시작하는 주소 또는 research.html 같은 파일명. 비우면 준비 중 안내를 엽니다.':'최대 '+max+'자 · 길면 줄바꿈되므로 오른쪽 미리보기를 확인하세요.';
   if(type==='font-select')hint.textContent='관찰일지 아래 문장에만 적용됩니다. 제목·메뉴의 글꼴은 그대로입니다. 선택 후 미리보기에서 비교하세요.';
   if(path==='noteText')hint.textContent='최대 48자 · 월계수 안쪽에 최대 두 줄로 표시하고, 길면 글자 크기를 조금 줄입니다. 그래도 넘치면 …로 줄여 보이며, 메모를 누르면 전체 문장을 읽을 수 있습니다.';
   if(type==='url')input.inputMode='url';
   const changed=()=>{input.setCustomValidity(type==='url'&&!validUrl(input.value)?'https:// 주소 또는 영문 HTML 파일명을 입력해 주세요.':'');update();status.textContent='문구·글꼴은 미리보기만 바뀌었습니다. 파일 다운로드 → GitHub에 업로드해야 공개됩니다.';};
   input.addEventListener('input',changed);
   if(type==='font-select')input.addEventListener('change',changed);
   label.append(input,hint);fs.append(label);
  });form.append(fs);
 });
 function collect(){const d=JSON.parse(JSON.stringify(original));new FormData(form).forEach((value,key)=>set(d,key,String(value)));return d;}
 function update(){frame.contentWindow.postMessage({type:'dotori-preview',content:collect()},location.protocol==='file:'?'*':location.origin);}
 frame.addEventListener('load',update);
 document.getElementById('export').addEventListener('click',()=>{
  if(!form.reportValidity())return;
  const json=JSON.stringify(collect(),null,2).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
  const text='/* edit.html에서 내려받은 도토리 살롱 문구 파일입니다. */\nwindow.DOTORI_CONTENT = '+json+';\n';
  const url=URL.createObjectURL(new Blob([text],{type:'text/javascript;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='content.js';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  status.textContent='content.js를 내려받았습니다. GitHub의 기존 content.js를 교체하고 Commit changes를 눌러주세요.';
 });
 document.getElementById('reset').addEventListener('click',()=>{if(!confirm('방금 입력한 내용을 버리고, 현재 파일에 저장된 문구와 글꼴로 돌아갈까요?'))return;form.reset();form.querySelectorAll('input,textarea,select').forEach(el=>{el.value=get(original,el.name);el.setCustomValidity('');});update();status.textContent='파일에 저장된 문구와 글꼴로 돌아왔습니다.';});
 form.addEventListener('submit',e=>e.preventDefault());
})();
