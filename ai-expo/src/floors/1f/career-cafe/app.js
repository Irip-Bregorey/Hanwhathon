
const storage = {
 get(key){try{return sessionStorage.getItem(key);}catch{return null;}},
 set(key,value){try{sessionStorage.setItem(key,value);}catch{}},
 delete(key){try{sessionStorage.removeItem(key);}catch{}},
};

const intro=document.querySelector('#intro');
if(location.pathname===new URL(document.querySelector('.brand').href).pathname && !storage.get('benson:intro')){
 intro.showModal();
 intro.addEventListener('close',()=>storage.set('benson:intro','1'));
}

const success=document.querySelector('[data-clear-draft]');
if(success)storage.delete('benson:draft:'+success.dataset.clearDraft);

const form=document.querySelector('#question-form');
if(form){
 const fields=['category','title','content','visibility','requestId'];
 const key='benson:draft:'+form.dataset.user;
 let draft={};
 try{draft=JSON.parse(storage.get(key)||'{}');}catch{}
 if(!form.querySelector('[role=alert]')){
  for(const field of fields){
   if(draft[field]===undefined)continue;
   if(location.search.includes('category=')&&['category','visibility'].includes(field))continue;
   form.elements[field].value=draft[field];
  }
 }
 const count=document.querySelector('#count');
 const refresh=()=>{
  const secret=form.elements.category.value==='OTHER';
  const publicField=form.querySelector('[value=PUBLIC]');
  publicField.disabled=secret;
  if(secret)form.elements.visibility.value='PRIVATE';
  count.textContent=form.elements.content.value.length.toLocaleString('ko-KR')+' / 2,000자';
 };
 refresh();
 form.addEventListener('input',()=>{
  refresh();
  storage.set(key,JSON.stringify(Object.fromEntries(fields.map(field=>[field,form.elements[field].value]))));
 });
 const dialog=document.querySelector('#review-dialog');
 document.querySelector('#review').addEventListener('click',()=>{
  if(!form.reportValidity())return;
  const category=form.querySelector('[name=category]:checked').closest('label').textContent.trim();
  document.querySelector('#review-text').textContent=[category+' · '+(form.elements.visibility.value==='PRIVATE'?'비공개':'공개'),form.elements.title.value,form.elements.content.value].join('\n\n');
  dialog.showModal();
 });
 document.querySelector('#revise').addEventListener('click',()=>dialog.close());
 let submitting=false;
 form.addEventListener('submit',event=>{
  if(submitting||event.submitter?.value!=='yes'){event.preventDefault();return;}
  submitting=true;
  form.setAttribute('aria-busy','true');
  event.submitter.setAttribute('aria-disabled','true');
 });
 window.addEventListener('pageshow',()=>{
  submitting=false;
  form.removeAttribute('aria-busy');
  form.querySelector('[type=submit]').removeAttribute('aria-disabled');
 });
}
