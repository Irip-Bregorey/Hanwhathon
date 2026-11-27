import { DatabaseSync } from 'node:sqlite';

export const menus = {
  GROWTH: ['성장 바닐라','커리어 성장','나의 성장 가능성을 알아보는 기본 한 스쿱','#f1e6b2','성장'],
  POLICY: ['제도 초콜릿','인사제도','알아두면 든든한 인사제도 한 스쿱','#d8ab95','인사제도'],
  CULTURE: ['협업 스트로베리','조직문화','동료들과 더 잘 일하는 방법','#edb8c6','조직문화'],
  ROLE: ['도전 민트','직무 및 도전','새로운 가능성을 탐색하는 특별한 한 스쿱','#acd6c5','직무'],
  OTHER: ['시크릿 스쿱','비공개 문의','조금 더 개인적인 고민을 안전하게 전달하는 공간','#b6c9ed','기타'],
};
export const states = { RECEIVED:'접수 완료', PREPARING:'답변 준비 중', ANSWERED:'답변 완료', FOLLOW_UP:'추가 확인 필요' };
export const demoUsers = ['employee-a','employee-b','hr'];
const examples = [
 ['신입사원이 가장 먼저 키워야 할 역량은 무엇인가요?','직무 전문성을 높이려면 어떻게 해야 하나요?','첫 업무 피드백은 어떻게 준비하면 좋을까요?'],
 ['업무에 필요한 교육은 어디서 확인할 수 있나요?','복리후생 정보는 어디서 확인하나요?','사내 교육 프로그램은 어떻게 신청하나요?'],
 ['다른 계열사와 협업할 기회가 있나요?','조직 내 소통에서 중요한 태도는 무엇인가요?','동료에게 도움을 요청할 때 무엇을 준비하면 좋을까요?'],
 ['새로운 직무에 관심이 생기면 어떤 경로로 알아볼 수 있나요?','신입사원도 개선 아이디어를 제안할 수 있나요?','관심 있는 프로젝트의 업무 내용을 어떻게 알아볼까요?'],
];
export function openDb(path, demo) {
 const db = new DatabaseSync(path);
 db.exec(`
  PRAGMA foreign_keys=ON;
  PRAGMA journal_mode=WAL;
  PRAGMA busy_timeout=5000;
  CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, displayName TEXT NOT NULL,email TEXT UNIQUE NOT NULL,role TEXT NOT NULL CHECK(role IN ('EMPLOYEE','HR_ADMIN')),createdAt TEXT DEFAULT CURRENT_TIMESTAMP);
  CREATE TABLE IF NOT EXISTS questions(id TEXT PRIMARY KEY,authorId TEXT NOT NULL REFERENCES users(id),category TEXT NOT NULL CHECK(category IN ('GROWTH','POLICY','CULTURE','ROLE','OTHER')),title TEXT NOT NULL,content TEXT NOT NULL,visibility TEXT NOT NULL CHECK(visibility IN ('PUBLIC','PRIVATE')),status TEXT NOT NULL CHECK(status IN ('RECEIVED','PREPARING','ANSWERED','FOLLOW_UP')),createdAt TEXT DEFAULT CURRENT_TIMESTAMP,updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,candidate INTEGER NOT NULL DEFAULT 0,demo INTEGER NOT NULL DEFAULT 0,requestId TEXT,UNIQUE(authorId,requestId));
  CREATE TABLE IF NOT EXISTS answers(questionId TEXT PRIMARY KEY REFERENCES questions(id),id TEXT UNIQUE NOT NULL,responderId TEXT NOT NULL REFERENCES users(id),content TEXT NOT NULL,createdAt TEXT DEFAULT CURRENT_TIMESTAMP,updatedAt TEXT DEFAULT CURRENT_TIMESTAMP);
  CREATE TABLE IF NOT EXISTS faq(id TEXT PRIMARY KEY,category TEXT NOT NULL CHECK(category IN ('GROWTH','POLICY','CULTURE','ROLE','OTHER')),question TEXT NOT NULL,answer TEXT NOT NULL,published INTEGER NOT NULL,sourceQuestionId TEXT UNIQUE REFERENCES questions(id),createdAt TEXT DEFAULT CURRENT_TIMESTAMP,updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,demo INTEGER NOT NULL DEFAULT 0,popular INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS notifications(id TEXT PRIMARY KEY,userId TEXT NOT NULL REFERENCES users(id),type TEXT NOT NULL,message TEXT NOT NULL,questionId TEXT REFERENCES questions(id),isRead INTEGER DEFAULT 0,createdAt TEXT DEFAULT CURRENT_TIMESTAMP);
  CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,userId TEXT REFERENCES users(id),expires INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS questions_author ON questions(authorId,createdAt);
  CREATE INDEX IF NOT EXISTS notifications_user ON notifications(userId,isRead);
  CREATE TABLE IF NOT EXISTS metadata(key TEXT PRIMARY KEY);
 `);
 if (demo) transaction(db, () => {
  if(db.prepare("SELECT 1 FROM metadata WHERE key='seed'").get()) return;
  ['신입사원 A','신입사원 B','HR 관리자'].forEach((name,i) => db.prepare('INSERT INTO users(id,displayName,email,role) VALUES(?,?,?,?)').run(demoUsers[i],name,`${demoUsers[i]}@example.invalid`,i===2?'HR_ADMIN':'EMPLOYEE'));
  const placeholder = '실제 사내 안내가 등록되면 해당 내용과 공식 링크를 확인할 수 있습니다. 소속 회사의 공식 안내를 확인해 주세요.';
  Object.keys(menus).slice(0,4).forEach((category,i) => examples[i].forEach((title,j) => {
   const id = `demo-${i}-${j}`;
   db.prepare("INSERT INTO questions(id,authorId,category,title,content,visibility,status,demo) VALUES(?,?,?,?,?,'PUBLIC',?,1)").run(id,demoUsers[i%2],category,title,'신입사원이라 정보를 어디에서 확인할지 궁금합니다.',j===0?'ANSWERED':j===1?'PREPARING':'RECEIVED');
   if(j===0) db.prepare('INSERT INTO answers(id,questionId,responderId,content) VALUES(?,?,?,?)').run(id,id,'hr',placeholder);
   if(i*3+j<10) db.prepare('INSERT INTO faq(id,category,question,answer,published,demo,popular) VALUES(?,?,?,?,1,1,?)').run(id,category,title,placeholder,j===0?1:0);
  }));
  db.prepare("INSERT INTO questions(id,authorId,category,title,content,visibility,status,demo) VALUES('demo-private','employee-a','OTHER','공식 상담 채널이 궁금해요','개인 상담을 위한 연락처를 확인하고 싶어요.','PRIVATE','FOLLOW_UP',1)").run();
  db.prepare("INSERT INTO notifications(id,userId,type,message,questionId) VALUES('demo-notice','employee-a','ANSWER','[데모 예시] 기다리던 답변이 도착했어.','demo-0-0')").run();
  db.prepare("INSERT INTO metadata VALUES('seed')").run();
 });
 return db;
}
export function transaction(db, work) {
 db.exec('BEGIN IMMEDIATE');
 try {const result=work(); db.exec('COMMIT'); return result;}
 catch(error) {db.exec('ROLLBACK'); throw error;}
}
