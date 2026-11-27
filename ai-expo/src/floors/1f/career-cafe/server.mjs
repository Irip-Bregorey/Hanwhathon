
import { createServer } from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { openDb, transaction, menus, states, demoUsers } from './data.mjs';
import * as v from './views.mjs';

const fresh = ()=>randomBytes(32).toString('hex');
const digest = token=>createHash('sha256').update(token).digest('hex');
const owns = (object,key)=>Object.hasOwn(object,key);
const assets = {
 '/style.css':['style.css','text/css'],
 '/app.js':['app.js','text/javascript'],
 '/brand/character.png':['brand/character.png','image/png'],
 '/brand/logo.png':['brand/logo.png','image/png'],
};
const assetPath = name=>new URL(name,import.meta.url);
const safeUrl = value=>{
 try { const url=new URL(value); return ['http:','https:'].includes(url.protocol)?url.href:''; }
 catch { return ''; }
};
class RequestError extends Error {
 constructor(status,message){super(message);this.status=status;}
}
const reject = (status,message)=>{throw new RequestError(status,message);};
const required = (value,limit)=>typeof value==='string' && value.trim().length>0 && value.length<=limit;
async function readForm(req) {
 if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers['content-type']||'')) reject(415,'지원하지 않는 요청입니다.');
 const chunks=[];
 let length=0;
 for await(const chunk of req){length+=chunk.length;if(length>65536)reject(413,'입력 내용이 너무 깁니다.');chunks.push(chunk);}
 return Object.fromEntries(new URLSearchParams(Buffer.concat(chunks).toString()));
}

// Auth adapter: async resolveUserId(req) resolves a verified SSO identity to a provisioned users.id.
export function createCafe({database=process.env.DATABASE_PATH||'./cafe.sqlite', env=process.env.NODE_ENV, adapter, origin=process.env.APP_ORIGIN, universe=process.env.UNIVERSE_URL, counseling=process.env.COUNSELING_URL, basePath=''}={}) {
 const demo=env!=='production' && ['development','test'].includes(env);
 const db=openDb(database,demo);
 if(env==='production' && db.prepare("SELECT 1 FROM metadata WHERE key='seed'").get()){
  db.close();
  throw new Error('Use a separate production database.');
 }
 const rate=new Map();
 const questionSelect='SELECT q.*,a.content AS answer,a.id AS answerId FROM questions q LEFT JOIN answers a ON a.questionId=q.id';
 const filtered=(sql,conditions,args,order='')=>db.prepare(sql+(conditions.length?' WHERE '+conditions.join(' AND '):'')+order).all(...args);
 const search=(conditions,args,columns,params)=>{
  const term=params.get('q')?.trim().slice(0,100);
  if(term){conditions.push('('+columns.map(column=>'instr(lower('+column+'),lower(?))>0').join(' OR ')+')');args.push(...columns.map(()=>term));}
  const category=params.get('category');
  if(owns(menus,category)){conditions.push('category=?');args.push(category);}
 };
 const mine=user=>user?filtered(questionSelect,['q.authorId=?'],[user.id],' ORDER BY q.createdAt DESC,q.rowid DESC'):[];
 const publicFaq=(params, limit=200)=>{
  const conditions=['published=1'],args=[];
  search(conditions,args,['question','answer'],params);
  if(params.get('popular')==='1')conditions.push('popular=1');
  return filtered('SELECT * FROM faq',conditions,args,' ORDER BY popular DESC,createdAt DESC,rowid DESC LIMIT '+limit);
 };
 function session(res,userId=null,previous='') {
  const token=fresh();
  transaction(db,()=>{
   db.prepare('DELETE FROM sessions WHERE expires<? OR id=?').run(Date.now(),digest(previous));
   db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(token),userId,Date.now()+28800000);
  });
  res.setHeader('Set-Cookie',`benson=${token}; HttpOnly; SameSite=Lax; Path=${basePath || '/'}; Max-Age=28800${env==='production'?'; Secure':''}`);
  return token;
 }
 const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(req.method==='GET' && owns(assets,path)){
   const [file,mime]=assets[path];
   if(!existsSync(assetPath(file))){res.writeHead(404).end();return;}
   res.writeHead(200,{'Content-Type':mime,'X-Content-Type-Options':'nosniff'}).end(readFileSync(assetPath(file)));return;
  }
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  const url=new URL(req.url,'http://localhost'), params=url.searchParams;
  const c={path,demo,logo:existsSync(assetPath('brand/logo.png')),character:existsSync(assetPath('brand/character.png')),universe:basePath && universe?.startsWith('/') && !universe.startsWith('//') ? universe : safeUrl(universe),counseling:safeUrl(counseling),notices:[]};
  const send=(title,body,status=200)=>{
   const html=v.layout(c,title,body);
   res.writeHead(status,{'Content-Type':'text/html; charset=utf-8'}).end(basePath
    ? html.replace(/(\s(?:href|src|action)=")(\/(?!\/)[^"]*)"/g, (match, attribute, path) =>
      path === universe ? match : attribute+basePath+path+'"')
    : html);
  };
  const redirect=location=>res.writeHead(303,{Location:basePath+location}).end();
  try {
   const now=Date.now(), ip=req.socket.remoteAddress;
   for(const [key,value] of rate) if(now-value.start>60000)rate.delete(key);
   const throttleKey=ip+':'+req.method;
   const bucket=rate.get(throttleKey)||{start:now,count:0};
   rate.set(throttleKey,bucket);
   if(++bucket.count>(req.method==='POST'?45:240))reject(429,'요청이 많아요. 잠시 후 다시 시도해 주세요.');
   let token=req.headers.cookie?.match(/(?:^|;\s*)benson=([a-f0-9]{64})(?:;|$)/)?.[1];
   const saved=token && db.prepare('SELECT userId FROM sessions WHERE id=? AND expires>?').get(digest(token),now);
   if(!saved && req.method==='GET')token=session(res,demo?'employee-a':null,token);
   const identity=demo?(saved?saved.userId:req.method==='GET'?'employee-a':null):await adapter?.resolveUserId(req);
   c.user=identity && db.prepare('SELECT id,displayName,role FROM users WHERE id=?').get(identity);
   c.token=`<input type="hidden" name="csrf" value="${token||''}">`;
   c.notices=c.user?db.prepare('SELECT * FROM notifications WHERE userId=? ORDER BY isRead,createdAt DESC,rowid DESC LIMIT 25').all(c.user.id):[];
   const auth=()=>{if(!c.user)reject(401,'질문을 담거나 내역을 보려면 로그인해 주세요.');};
   if(path==='/admin'||path.startsWith('/admin/')){
    auth(); if(c.user.role!=='HR_ADMIN')reject(403,'HR 관리자 권한이 필요해요.');
   }
   if(req.method==='POST'){
    if(!demo && path==='/session/demo') reject(404,'페이지를 찾을 수 없어요.');
    const expected=origin||`http://${req.headers.host}`;
    if(!saved || req.headers.origin!==expected) reject(403,'요청을 확인할 수 없어요. 페이지를 다시 열어 주세요.');
    const f=await readForm(req);
    if(f.csrf!==token)reject(403,'세션이 만료됐어요. 페이지를 다시 열어 주세요.');
    if(path==='/session/demo'){
     if(!demoUsers.includes(f.account))reject(400,'데모 계정을 선택해 주세요.');
     session(res,f.account,token);return redirect(f.account==='hr'?'/admin':'/');
    }
    auth();
    if(path==='/questions/new'){
     if(!owns(menus,f.category)||!required(f.title,100)||!required(f.content,2000)||!['PUBLIC','PRIVATE'].includes(f.visibility)||(f.category==='OTHER'&&f.visibility!=='PRIVATE')||!/^[a-f0-9-]{36}$/.test(f.requestId||'')||f.confirmed!=='yes')
      return send('질문 작성',v.compose(c,f,'필수 항목과 공개 범위를 확인해 주세요. 기타 문의는 비공개로 접수됩니다.'),422);
     let id=randomUUID();
     try {
      const changes=db.prepare("INSERT INTO questions(id,authorId,category,title,content,visibility,status,requestId) VALUES(?,?,?,?,?,?,'RECEIVED',?) ON CONFLICT(authorId,requestId) DO NOTHING").run(id,c.user.id,f.category,f.title.trim(),f.content.trim(),f.visibility,f.requestId).changes;
      if(!changes)id=db.prepare('SELECT id FROM questions WHERE authorId=? AND requestId=?').get(c.user.id,f.requestId).id;
     } catch(error){
      console.error(error); return send('질문 작성',v.compose(c,f,'질문을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.'),503);
     }
     return redirect('/questions/'+id+'?submitted=1');
    }
    if(path==='/notifications/read'){
     db.prepare('UPDATE notifications SET isRead=1 WHERE id=? AND userId=?').run(f.id||'',c.user.id);
     return redirect('/');
    }
    if(path==='/admin/questions'){
     if(!owns(states,f.status)||typeof f.answer!=='string'||f.answer.length>4000)reject(422,'상태와 답변을 확인해 주세요.');
     transaction(db,()=>{
      const q=db.prepare(questionSelect+' WHERE q.id=?').get(f.id||'');
      if(!q)reject(404,'질문을 찾을 수 없어요.');
      if(q.updatedAt!==f.updatedAt)reject(409,'질문이 갱신됐어요. 상세 화면에서 다시 확인해 주세요.');
      const answer=f.answer.trim(), stored=q.answerId && q.answerId!==q.id;
      const changed=answer && (!stored||answer!==q.answer);
      const status=changed?'ANSWERED':f.status;
      if(status==='ANSWERED' && !q.answer && !answer)reject(422,'답변 완료로 변경하려면 답변을 입력해 주세요.');
      if(changed)db.prepare("INSERT INTO answers(id,questionId,responderId,content) VALUES(?,?,?,?) ON CONFLICT(questionId) DO UPDATE SET id=CASE WHEN answers.id=answers.questionId THEN excluded.id ELSE answers.id END,responderId=excluded.responderId,content=excluded.content,updatedAt=CURRENT_TIMESTAMP").run(randomUUID(),q.id,c.user.id,answer);
      db.prepare('UPDATE questions SET status=?,candidate=?,updatedAt=? WHERE id=?').run(status,q.visibility==='PUBLIC'&&f.candidate==='1'?1:0,new Date(Math.max(Date.now(),Date.parse(q.updatedAt.replace(' ','T')+(q.updatedAt.endsWith('Z')?'':'Z'))+1)).toISOString(),q.id);
      if(changed)db.prepare('INSERT INTO notifications(id,userId,type,message,questionId) VALUES(?,?,?,?,?)').run(randomUUID(),q.authorId,'ANSWER',stored?'질문에 등록된 답변이 수정됐어.':'짜잔! 기다리던 답변이 도착했어.',q.id);
     });
     return redirect('/questions/'+encodeURIComponent(f.id));
    }
    if(path==='/admin/faq'){
     if(!owns(menus,f.category)||!required(f.question,100)||!required(f.answer,4000)||(f.published==='1'&&f.reviewed!=='1'))reject(422,'질문과 답변을 입력하고 공개 전 개인정보 검토를 확인해 주세요.');
     const existing=f.id?db.prepare('SELECT * FROM faq WHERE id=?').get(f.id):null;
     if(f.id&&!existing)reject(404,'FAQ를 찾을 수 없어요.');
     const source=existing?.sourceQuestionId||(!existing&&f.source)||null;
     if(source&&!existing&&!db.prepare("SELECT 1 FROM questions q JOIN answers a ON a.questionId=q.id WHERE q.id=? AND q.visibility='PUBLIC' AND q.candidate=1").get(source))reject(422,'답변이 등록된 공개 질문의 FAQ 전환 후보를 선택해 주세요.');
     if(source&&!existing&&db.prepare('SELECT 1 FROM faq WHERE sourceQuestionId=?').get(source))reject(409,'이미 이 질문에서 만든 FAQ가 있어요.');
     db.prepare("INSERT INTO faq(id,category,question,answer,published,sourceQuestionId,popular,demo) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET category=excluded.category,question=excluded.question,answer=excluded.answer,published=excluded.published,popular=excluded.popular,updatedAt=CURRENT_TIMESTAMP").run(f.id||randomUUID(),f.category,f.question.trim(),f.answer.trim(),f.published==='1'?1:0,source,f.popular==='1'?1:0,existing?.demo||0);
     return redirect('/admin/faq');
    }
    reject(404,'페이지를 찾을 수 없어요.');
   }
   if(req.method!=='GET')reject(405,'지원하지 않는 요청입니다.');
   if(path==='/') return send('카페 홈',v.home(c,c.user?filtered(questionSelect,["visibility='PUBLIC'","status='ANSWERED'"],[],' ORDER BY q.updatedAt DESC LIMIT 3'):[],c.user?publicFaq(new URLSearchParams(),3):[],mine(c.user).slice(0,3)));
   if(path==='/questions'||path.startsWith('/questions/')||path==='/faq'||(path==='/menu'&&params.has('category')))auth();
   if(path==='/menu'){
    const key=params.get('category');
    const p=new URLSearchParams({category:key||''});
    const m=owns(menus,key)?menus[key]:null;
    return send('커리어 메뉴판',v.heading('THE SCOOP MENU','벤슨의 커리어 메뉴판','관심 있는 주제를 아이스크림 맛처럼 골라보세요. 메뉴명은 커리어 카페용으로 만든 이름입니다.')+v.scoopCards()+(m?`<section id="selection" class="panel selected"><h2>${m[0]}</h2><p>${m[2]}</p><h3>대표 FAQ</h3>${v.faqList(publicFaq(p,3))||'<p>이 메뉴의 FAQ를 준비하고 있어요.</p>'}<h3>관련 공개 질문</h3>${v.questionCards(db.prepare(questionSelect+" WHERE visibility='PUBLIC' AND category=? ORDER BY q.updatedAt DESC LIMIT 3").all(key))||'<p>공개 질문이 없어요.</p>'}${v.button('/questions/new?category='+key,'이 메뉴로 질문하기 →')}</section>`:'')+v.button('/faq','FAQ 검색 →',true));
   }
   if(path==='/questions/new'){
    auth(); const key=params.get('category');
    return send('질문 작성',v.compose(c,{requestId:randomUUID(),category:owns(menus,key)?key:'GROWTH',visibility:key==='OTHER'?'PRIVATE':'PUBLIC'}));
   }
   if(path==='/questions'||path==='/admin/questions'){
    const admin=path.startsWith('/admin'),conditions=admin?[]:["visibility='PUBLIC'"],args=[];
    search(conditions,args,['title','q.content'],params);
    const state=params.get('status'), visibility=params.get('visibility');
    if(admin&&owns(states,state)){conditions.push('status=?');args.push(state);}
    if(admin&&['PUBLIC','PRIVATE'].includes(visibility)){conditions.push('visibility=?');args.push(visibility);}
    const rows=filtered(questionSelect,conditions,args,' ORDER BY q.createdAt DESC,q.rowid DESC');
    return send('질문 목록',v.heading(admin?'HR DESK':'COMMUNITY',admin?'질문 관리':'공개 질문 탐색')+v.filters(path,params,{statusFilter:admin,visibility:admin})+(v.questionCards(rows,admin)||v.empty('조건에 맞는 질문이 없어요.',c.character)));
   }
   if(path.startsWith('/questions/')){
    const q=db.prepare(questionSelect+" WHERE q.id=? AND (q.visibility='PUBLIC' OR q.authorId=? OR ?='HR_ADMIN')").get(path.slice(11),c.user?.id||'',c.user?.role||'');
    if(!q)reject(404,'질문을 찾을 수 없어요.');
    return send(q.title,v.questionDetail(c,q,c.user?.role==='HR_ADMIN',params.get('submitted')==='1'&&q.authorId===c.user?.id));
   }
   if(path==='/my-scoops'){
    auth();return send('내 주문내역',v.heading('MY SCOOP','내가 담은 질문들')+(v.questionCards(mine(c.user),true)||v.empty('아직 담은 질문이 없어요.',c.character)));
   }
   if(path==='/faq'){
    const rows=publicFaq(params);
    const key=params.get('category')||rows[0]?.category||'';
    const related=db.prepare(questionSelect+" WHERE visibility='PUBLIC' AND category=? ORDER BY q.updatedAt DESC LIMIT 3").all(key);
    return send('FAQ',v.heading('FREQUENTLY ASKED','벤슨의 커리어 메뉴판','자주 묻는 질문에서 궁금한 답을 찾아보세요.')+v.filters(path,params,{popular:true})+(v.faqList(rows)||v.empty('아직 이 맛의 답변이 없네! 직접 질문을 남겨볼래?',c.character))+(related.length?'<h2>관련 공개 질문</h2>'+v.questionCards(related):'')+v.button('/questions','공개 질문 더 찾아보기',true));
   }
   if(path==='/admin'){
    const stats=db.prepare('SELECT status,count(*) AS total FROM questions GROUP BY status').all();
    const total=state=>stats.find(s=>s.status===state)?.total||0;
    return send('HR 대시보드',v.heading('HR DESK','HR 관리자 대시보드')+`<div class="stats">${Object.entries(states).map(([k,s])=>`<a class="panel" href="/admin/questions?status=${k}"><strong>${total(k)}</strong><span>${s}</span></a>`).join('')}</div><div class="actions">${v.button('/admin/questions','질문 관리')}${v.button('/admin/faq','FAQ 관리',true)}</div>`);
   }
   if(path==='/admin/faq'){
    const candidates=db.prepare("SELECT q.id,q.title FROM questions q JOIN answers a ON a.questionId=q.id WHERE q.candidate=1 AND q.visibility='PUBLIC' AND NOT EXISTS(SELECT 1 FROM faq WHERE sourceQuestionId=q.id)").all();
    const source=candidates.find(item=>item.id===params.get('source'));
    const selected=params.has('edit')?db.prepare('SELECT * FROM faq WHERE id=?').get(params.get('edit')):null;
    const all=db.prepare('SELECT id,question,published,demo FROM faq ORDER BY createdAt DESC').all();
    return send('FAQ 관리',v.heading('HR DESK','FAQ 관리')+`<div class="columns"><div>${v.faqForm(c,selected||{sourceQuestionId:source?.id})}</div><div><h2>FAQ 전환 후보</h2><ul>${candidates.map(q=>`<li><a href="/admin/faq?source=${encodeURIComponent(q.id)}">${v.esc(q.title)}</a></li>`).join('')||'<li>대기 중인 FAQ 후보가 없어요.</li>'}</ul><h2>등록된 FAQ</h2><ul>${all.map(f=>`<li><a href="/admin/faq?edit=${encodeURIComponent(f.id)}">${v.esc(f.question)}</a> · ${f.published?'공개':'초안'}${f.demo?' · 데모 예시':''}</li>`).join('')}</ul></div></div>`);
   }
   reject(404,'페이지를 찾을 수 없어요.');
  }catch(error){
   if(!(error instanceof RequestError))console.error(error);
   if(!res.headersSent)send('카페 안내',v.heading('CAFÉ HELP','카페 안내')+v.character('guide',v.esc(error instanceof RequestError?error.message:'작업을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.'),c.character)+v.button('/','카페 홈으로'),error.status||500);
  }
 });
 server.on('close',()=>db.close());
 return server;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
 const env=process.env.NODE_ENV||'development';
 const port=Number(process.env.PORT||4174);
 if(env==='production' && !safeUrl(process.env.APP_ORIGIN)?.startsWith('https://'))throw new Error('Configure an HTTPS APP_ORIGIN for production.');
 createCafe({env}).listen(port,'127.0.0.1',()=>console.log(`BENSON CAREER CAFÉ · http://localhost:${port}`));
}
