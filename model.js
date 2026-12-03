/* 도토리 살롱 공통 자료 구조 · 외부 서버 없이 동작합니다. */
(function(){
 'use strict';
 const keys=['research','reception','passage'];
 const defaultHome={wordmark:'DOTORI SALON',title:'도토리 살롱',subtitle:'과몰입 아갓쉬의 저택',greeting:'어서 오십시오, 레이디.',question:'어떤 취향을 구경하시겠습니까?',noteTitle:'집사의 관찰일지',noteText:'이번에는 물속에서 발견되셨습니다.',noteFont:'serif',noteUrl:'',noteLinkLabel:'관련 기록 보러 가기',footer:'좋아하는 것을 도토리처럼 모으는 다람 아갓쉬의 작은 살롱.',instagramUrl:'https://www.instagram.com/dotori.da/',instagramLabel:'Instagram · @dotori.da',rooms:{research:{title:'아갓쉬의 연구실',description:'티타임 기록',badge:'',url:''},reception:{title:'아갓쉬의 응접실',description:'취향 입문 가이드',badge:'준비 중',url:''},passage:{title:'아갓쉬의 비밀 통로',description:'아갓쉬의 별난 취미생활',badge:'',url:''}}};
 const defaultRooms={schemaVersion:2,labels:{home:'현관으로',all:'전체',original:'원문 보기 ↗',detail:'내용 상세',close:'닫기',guide:'집사 안내',photoHint:'사진을 누르면 인스타그램 원문으로 이동합니다.',noMatch:'이 분류에는 아직 기록이 없습니다.'},guides:{foyer:{title:'저택을 안내해 드리지요.',text:'어서 오십시오, 레이디.\n저희 아갓쉬께서는 좋아하는 것에 조금 진심이신 분입니다.\n\n아름다운 티타임은 연구실에서, 취향을 시작하는 안내서는 응접실에서 만나보실 수 있습니다.\n조금 더 별난 세계가 궁금하시다면 비밀 통로를 둘러보시지요.'}},rooms:{research:{intro:'차와 디저트의 기록을 모아두었습니다.',collectionTitle:'티타임 기록',emptyText:'티타임 기록을 차근차근 옮겨오는 중입니다.',categories:[{id:'tea',label:'티타임'},{id:'notes',label:'티 노트'}],posts:[],guide:{title:'아갓쉬의 연구실',text:'이곳은 차와 디저트를 즐긴 기록을 보관하는 연구실입니다.\n분류를 누르면 원하는 기록만 골라보실 수 있습니다.\n\n저희 아갓쉬께서는 쓴맛과 떫은맛에 조금 까다로우십니다. 우림 조건이 적혀 있다면 아갓쉬 개인의 취향에 맞춘 기록이라는 점을 참고해 주십시오.\n사진이나 원문 보기로 인스타그램을, 내용 상세로 이곳에 따로 정리한 글을 여실 수 있습니다.'}},reception:{intro:'취향의 첫걸음을 함께해 드리지요.',collectionTitle:'취향 입문 가이드',emptyText:'안내서는 차근차근 채워집니다.',categories:[{id:'tea',label:'티타임'},{id:'cosplay',label:'코스프레'},{id:'diving',label:'다이빙'},{id:'underwater',label:'수중촬영'},{id:'experience',label:'특별한 체험'}],posts:[],guide:{title:'아갓쉬의 응접실',text:'잠시 앉아 차 한 잔 드시겠습니까?\n이곳에는 아갓쉬가 직접 경험하며 알게 된 취향 입문 안내서를 모아둡니다.\n\n위쪽 분류로 관심 있는 분야를 골라보십시오. 내용 상세가 있는 글은 이곳에서도 천천히 읽으실 수 있습니다.\n아갓쉬의 실제 경험과 객관적인 정보는 구분하여 전해드리겠습니다.'}},passage:{intro:'좋아하는 세계를 직접 살아본 기록',collectionTitle:'아갓쉬의 별난 취미생활',emptyText:'아갓쉬의 과몰입 기록을 정리하고 있습니다.',categories:[{id:'fantasy',label:'판타지'},{id:'experience',label:'취향의 기록'}],posts:[],guide:{title:'아갓쉬의 비밀 통로',text:'조금 더 별난 세계가 궁금하셨습니까?\n이곳에는 아갓쉬의 다양한 과몰입 취미생활이 이어집니다.\n\n어느 날은 상상 속 인물이 되시고, 어느 날은 얼음 위에 계시더니, 급기야 물속에서 발견되시기도 하셨지요.\n……이번에는 또 어디로 가셨는지, 함께 살펴보시겠습니까?'}}}};
 const clone=x=>JSON.parse(JSON.stringify(x));
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
 function merge(base,value){const out=clone(base);if(!obj(value))return out;for(const [k,v] of Object.entries(value)){if(['__proto__','prototype','constructor'].includes(k))continue;out[k]=obj(v)&&obj(base[k])?merge(base[k],v):clone(v);}return out;}
 function normalize(home,rooms){
  const h=merge(defaultHome,home),r=merge(defaultRooms,rooms);
  if(!['serif','brush','pen'].includes(h.noteFont))h.noteFont='serif';
  for(const k of keys){const d=r.rooms[k];d.categories=Array.isArray(d.categories)?d.categories.filter(x=>obj(x)&&typeof x.id==='string'&&typeof x.label==='string'):[];d.posts=Array.isArray(d.posts)?d.posts.filter(obj).map(p=>({...p,categoryIds:Array.isArray(p.categoryIds)?p.categoryIds:[]})):[];}
  return {home:h,rooms:r};
 }
 function safeUrl(value){if(typeof value!=='string'||!value.trim())return '';const v=value.trim();try{if(/^https:\/\//i.test(v)){const u=new URL(v);return !u.username&&!u.password?u.href:'';}}catch{return '';}return /^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.html(?:[?#][a-zA-Z0-9_?=&%#.-]*)?$/.test(v)?v:'';}
 function instagramUrl(value){try{const u=new URL(String(value).trim());return u.protocol==='https:'&&['instagram.com','www.instagram.com'].includes(u.hostname)&&!u.username&&!u.password&&/^\/(?:p|reel|tv)\/[^/]+/.test(u.pathname)?u.href:'';}catch{return '';}}
 function imagePath(value,preview){if(typeof value!=='string')return '';if(preview&&/^(?:blob:|data:image\/(?:png|jpeg|webp|gif);base64,)/.test(value))return value;return /^(?:assets\/posts|images)\/[a-zA-Z0-9_./-]+\.(?:png|jpe?g|webp|gif)$/i.test(value)&&!value.includes('..')?value:'';}
 window.SalonModel={keys,defaultHome,defaultRooms,clone,normalize,safeUrl,instagramUrl,imagePath};
 const initial=normalize(window.DOTORI_CONTENT,window.DOTORI_ROOMS);
 window.DOTORI_CONTENT=initial.home;window.DOTORI_ROOMS=initial.rooms;
})();
