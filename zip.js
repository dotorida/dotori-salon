/* 서버·CDN 없이 ZIP 내려받기/불러오기. 이 편집기가 만든 무압축 ZIP을 읽습니다. */
(function(){
 'use strict';
 const enc=new TextEncoder(),dec=new TextDecoder();
 const table=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;table[n]=c>>>0;}
 function crc(bytes){let c=0xffffffff;for(const b of bytes)c=table[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
 function block(n){const a=new Uint8Array(n);return [a,new DataView(a.buffer)];}
 async function create(files){
  const locals=[],central=[];let offset=0;const now=new Date();const time=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1),date=((Math.max(1980,now.getFullYear())-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
  for(const f of files){const name=enc.encode(f.name),data=typeof f.data==='string'?enc.encode(f.data):f.data instanceof Blob?new Uint8Array(await f.data.arrayBuffer()):f.data,checksum=crc(data);if(data.length>0xffffffff)throw Error('한 파일이 너무 큽니다.');
   const [head,v]=block(30);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(10,time,true);v.setUint16(12,date,true);v.setUint32(14,checksum,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);locals.push(head,name,data);
   const [entry,c]=block(46);c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint16(12,time,true);c.setUint16(14,date,true);c.setUint32(16,checksum,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,name.length,true);c.setUint32(42,offset,true);central.push(entry,name);offset+=30+name.length+data.length;
  }
  const size=central.reduce((a,b)=>a+b.length,0),[end,e]=block(22);e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,size,true);e.setUint32(16,offset,true);return new Blob([...locals,...central,end],{type:'application/zip'});
 }
 async function read(file){
  const bytes=new Uint8Array(await file.arrayBuffer()),v=new DataView(bytes.buffer);let end=-1;
  for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(v.getUint32(i,true)===0x06054b50){end=i;break;}
  if(end<0)throw Error('이 편집기에서 내려받은 ZIP 파일을 선택해 주세요.');
  const count=v.getUint16(end+10,true);let at=v.getUint32(end+16,true);const out=new Map();if(count>10000)throw Error('파일 수가 너무 많습니다.');
  for(let i=0;i<count;i++){
   if(v.getUint32(at,true)!==0x02014b50)throw Error('ZIP 구조를 읽지 못했습니다.');
   const method=v.getUint16(at+10,true),size=v.getUint32(at+24,true),nameSize=v.getUint16(at+28,true),extra=v.getUint16(at+30,true),comment=v.getUint16(at+32,true),start=v.getUint32(at+42,true),name=dec.decode(bytes.slice(at+46,at+46+nameSize));
   if(method!==0)throw Error('이 편집기에서 직접 내려받은 수정 파일 ZIP만 불러올 수 있습니다.');
   const dataStart=start+30+v.getUint16(start+26,true)+v.getUint16(start+28,true),data=bytes.slice(dataStart,dataStart+size);if(data.length!==size||crc(data)!==v.getUint32(at+16,true))throw Error('손상된 ZIP 파일입니다.');
   if(!name.includes('..')&&!name.startsWith('/'))out.set(name,data);at+=46+nameSize+extra+comment;
  }return out;
 }
 window.SalonZip={create,read};
})();
