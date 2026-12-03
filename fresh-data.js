/* 편집기는 캐시된 설정 대신 최신 저장본을 확인합니다. 토큰·로그인 정보는 사용하지 않습니다. */
(function(){
 'use strict';
 function parse(source,name){const start=new RegExp('(?:^|\\n)\\s*window\\.'+name+'\\s*=\\s*').exec(source);if(!start)throw Error('설정 파일의 형식을 확인할 수 없습니다.');let json=source.slice(start.index+start[0].length).trim();if(json.endsWith(';'))json=json.slice(0,-1);return JSON.parse(json);}
 async function request(url){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);try{const r=await fetch(url,{cache:'no-store',credentials:'omit',signal:controller.signal});if(!r.ok)throw Error('최신 자료를 가져오지 못했습니다 ('+r.status+').');return r;}finally{clearTimeout(timer);}}
 async function read(){
  const M=window.SalonModel;
  if(location.protocol==='file:')throw Error('게시물 보호를 위해 공개 홈페이지의 edit.html에서 편집해 주세요. 로컬 파일에서는 최신 공개 자료를 확인할 수 없습니다.');
  let prefix='',revision='';const nonce=Date.now()+'-'+Math.random().toString(36).slice(2),body=document.body;
  if(location.hostname==='dotorida.github.io'&&body.dataset.githubRepo==='dotori-salon'){
   const ref=await (await request('https://api.github.com/repos/dotorida/dotori-salon/git/ref/heads/main?fresh='+nonce)).json();revision=ref.object&&ref.object.sha;if(!/^[a-f0-9]{40}$/.test(revision||''))throw Error('최신 저장 이력을 확인하지 못했습니다.');prefix='https://raw.githubusercontent.com/dotorida/dotori-salon/'+revision+'/';
  }
  const readFile=async(file,name)=>{const url=new URL(prefix+file,location.href);url.searchParams.set('fresh',nonce);return parse(await (await request(url.href)).text(),name);};
  const [home,rooms]=await Promise.all([readFile('content.js','DOTORI_CONTENT'),readFile('rooms-content.js','DOTORI_ROOMS')]);
  if(!home||typeof home.title!=='string'||!home.rooms||!rooms||!rooms.rooms||!M.keys.every(k=>rooms.rooms[k]&&Array.isArray(rooms.rooms[k].posts)))throw Error('기존 자료가 완전하지 않아 편집을 시작하지 않았습니다.');
  return {state:M.normalize(home,rooms),revision};
 }
 window.SalonFreshData={read};
})();
