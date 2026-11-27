
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createCafe } from './server.mjs';

async function start(options){
 const server=createCafe(options);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 return { origin:'http://127.0.0.1:'+server.address().port, close:()=>new Promise(resolve=>server.close(resolve)) };
}
function browser(origin){
 let cookie='';
 const visit=async(path,fields,customOrigin=origin)=>{
  const options={redirect:'manual',headers:{cookie}};
  if(fields){
   options.method='POST';
   options.headers.origin=customOrigin;
   options.body=new URLSearchParams({csrf:cookie.split('=')[1]||'',...fields});
  }
  const response=await fetch(origin+path,options);
  if(response.headers.has('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0];
  return {status:response.status,location:response.headers.get('location'),html:await response.text()};
 };
 return visit;
}
test('question to HR reply and notification survives restart with privacy and FAQ review',async()=>{
 const directory=mkdtempSync(join(tmpdir(),'benson-'));
 const database=join(directory,'test.sqlite');
 let app=await start({database,env:'test'});
 try{
  const employee=browser(app.origin), other=browser(app.origin), hr=browser(app.origin);
  assert.equal((await employee('/')).status,200);
  assert.equal((await employee('/admin')).status,403);
  assert.equal((await employee('/admin/questions',{id:'demo-0-0',status:'ANSWERED',answer:'차단'})).status,403);
  await other('/');
  await other('/session/demo',{account:'employee-b'});
  await hr('/');
  await hr('/session/demo',{account:'hr'});
  assert.equal((await hr('/admin')).status,200);
  const fields={category:'GROWTH',title:'비공개 테스트 질문',content:'<script>alert(1)</script>',visibility:'PRIVATE',requestId:randomUUID(),confirmed:'yes'};
  assert.equal((await employee('/questions/new',fields,'https://invalid.example')).status,403);
  assert.equal((await employee('/questions/new',{...fields,csrf:'invalid'})).status,403);
  assert.equal((await employee('/questions/new',{...fields,title:''})).status,422);
  const submitted=await employee('/questions/new',fields);
  assert.equal(submitted.status,303);
  assert.equal((await employee('/questions/new',fields)).location,submitted.location);
  const target=submitted.location.split('?')[0];
  const privateId=target.split('/').pop();
  assert.match((await employee(submitted.location)).html,/질문이 접수됐어/);
  assert.match((await employee(target)).html,/&lt;script&gt;/);
  assert.equal((await other(target)).status,404);
  assert.doesNotMatch((await other('/my-scoops')).html,/비공개 테스트 질문/);
  assert.doesNotMatch((await other('/questions?q=비공개')).html,/비공개 테스트 질문/);
  const answerPage=await hr(target);
  const updatedAt=answerPage.html.match(/name="updatedAt" value="([^"]+)"/)[1];
  assert.equal((await hr('/admin/questions',{id:privateId,status:'PREPARING',updatedAt,answer:'담당자가 작성한 비공개 답변'})).status,303);
  assert.equal((await hr('/admin/questions',{id:privateId,status:'FOLLOW_UP',updatedAt,answer:''})).status,409);
  assert.match((await employee(target)).html,/답변 완료/);
  const home=(await employee('/')).html;
  assert.match(home,/기다리던 답변이 도착했어/);
  const notification=home.match(/name="id" value="([a-f0-9-]{36})"/)[1];
  await other('/notifications/read',{id:notification});
  assert.match((await employee('/')).html,/읽음 처리/);
  await employee('/notifications/read',{id:notification});
  assert.doesNotMatch((await employee('/')).html,new RegExp('name="id" value="'+notification+'"'));
  const publication=await employee('/questions/new',{...fields,title:'함께 읽는 공개 질문',visibility:'PUBLIC',requestId:randomUUID()});
  const publicPath=publication.location.split('?')[0];
  assert.match((await other('/questions?q=함께')).html,/함께 읽는 공개 질문/);
  const publicDraft=await hr(publicPath);
  const publicUpdatedAt=publicDraft.html.match(/name="updatedAt" value="([^"]+)"/)[1];
  const source=publicPath.split('/').pop();
  await hr('/admin/questions',{id:source,status:'ANSWERED',updatedAt:publicUpdatedAt,answer:'FAQ로 정리할 답변',candidate:'1'});
  assert.match((await hr('/admin/faq')).html,/함께 읽는 공개 질문/);
  const faq={source,category:'GROWTH',question:'테스트 FAQ 검색 문구',answer:'검토된 안내',published:'1'};
  assert.equal((await hr('/admin/faq',{...faq,source:privateId,reviewed:'1'})).status,422);
  assert.equal((await hr('/admin/faq',faq)).status,422);
  assert.equal((await hr('/admin/faq',{...faq,reviewed:'1'})).status,303);
  assert.match((await other('/faq?q=테스트')).html,/검토된 안내/);
  await app.close();
  app=await start({database,env:'test'});
  const returning=browser(app.origin);
  await returning('/');
  assert.match((await returning(target)).html,/담당자가 작성한 비공개 답변/);
  assert.match((await returning('/faq?q=테스트')).html,/검토된 안내/);
  assert.throws(()=>createCafe({database,env:'production'}),/separate production database/);
 }finally{
  await app.close();
  rmSync(directory,{recursive:true,force:true});
 }
});
test('production disables demo switching and requires verified identity',async()=>{
 const app=await start({database:':memory:',env:'production'});
 try{
  const visit=browser(app.origin);
  assert.doesNotMatch((await visit('/')).html,/개발용 데모 계정/);
  assert.equal((await visit('/session/demo',{account:'hr'})).status,404);
  assert.equal((await visit('/my-scoops')).status,401);
  assert.equal((await visit('/admin')).status,401);
 }finally{await app.close();}
});
