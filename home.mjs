const $=id=>document.getElementById(id),savedKey='hcai-saved-courses-v1';
let catalog,onlySaved=false,requestText='';
function saved(){try{const value=JSON.parse(localStorage.getItem(savedKey));return Array.isArray(value)?value.filter(x=>typeof x==='string'):[];}catch{return [];}}
let favorites=new Set(saved());
function persist(){try{localStorage.setItem(savedKey,JSON.stringify([...favorites]));return true;}catch{$('catalogStatus').textContent='Your browser could not save favorites on this device.';return false;}}
function render(){
  const ready=catalog.courses.filter(c=>c.status==='ready');
  $('allCount').textContent=ready.length;$('savedCount').textContent=ready.filter(c=>favorites.has(c.id)).length;
  const q=$('courseSearch').value.trim().toLocaleLowerCase();
  const shown=ready.filter(c=>(!onlySaved||favorites.has(c.id))&&(!q||(c.name+' '+c.location).toLocaleLowerCase().includes(q)));
  $('courseGrid').replaceChildren();$('emptyCourses').hidden=shown.length>0;
  $('emptyTitle').textContent=onlySaved&&!q?'Your course list starts here.':'No matching courses yet.';
  $('emptyDescription').textContent=onlySaved&&!q?'Tap the bookmark on an available course to keep it close.':'Request the course you want to play next.';
  for(const course of shown){
    const article=document.createElement('article');article.className='course-card';
    const photo=document.createElement('div');photo.className='course-photo';
    const img=new Image();img.src=course.image;img.alt=course.name+' aerial preview';img.loading='lazy';photo.append(img);
    const body=document.createElement('div');body.className='course-card-body';
    const label=document.createElement('span');label.className='ready-label';label.textContent='● READY TO PLAY · '+course.holes+' HOLES';
    const title=document.createElement('h3');title.textContent=course.name;
    const location=document.createElement('p');location.className='course-location';location.textContent=course.location;
    const features=document.createElement('p');features.className='course-features';features.textContent='Heatmaps · Live weather\nShot strategy · Yardage book';
    const open=document.createElement('a');open.className='course-open';open.href=course.path;open.textContent='Open course ↗';
    const save=document.createElement('button');save.className='save-course';save.textContent=favorites.has(course.id)?'▣':'▢';save.setAttribute('aria-label',(favorites.has(course.id)?'Unsave ':'Save ')+course.name);save.setAttribute('aria-pressed',String(favorites.has(course.id)));
    save.onclick=()=>{favorites.has(course.id)?favorites.delete(course.id):favorites.add(course.id);persist();render();};
    body.append(label,title,location,features,open);article.append(photo,body,save);$('courseGrid').append(article);
  }
}
$('courseSearch').oninput=()=>catalog&&render();
for(const [id,flag] of [['allCourses',false],['savedCourses',true]])$(id).onclick=()=>{onlySaved=flag;for(const key of ['allCourses','savedCourses']){$(key).classList.toggle('active',key===id);$(key).setAttribute('aria-pressed',String(key===id));}catalog&&render();};
for(const button of document.querySelectorAll('.request-trigger'))button.onclick=()=>{$('requestReady').hidden=true;$('requestForm').hidden=false;$('requestStatus').textContent='';$('requestDialog').showModal();};
$('closeRequest').onclick=()=>$('requestDialog').close();
$('requestDialog').addEventListener('click',e=>{if(e.target===$('requestDialog'))$('requestDialog').close();});
$('requestForm').onsubmit=e=>{
  e.preventDefault();if(!catalog?.requestEmail){$('requestStatus').textContent='Contact is temporarily unavailable. Please retry shortly.';return;}
  const form=new FormData(e.target),course=String(form.get('course')).trim(),location=String(form.get('location')).trim();
  if(!course||!location)return;
  requestText='HomeCourseAI course request\n\nCourse: '+course+'\nLocation: '+location+'\n\n'+String(form.get('notes')||'').trim()+'\n\nPlease let me know about availability. Thank you!';
  const href='mailto:'+catalog.requestEmail+'?'+new URLSearchParams({subject:'HCAI course request: '+course,body:requestText}).toString().replaceAll('+','%20');
  $('emailRequest').href=href;$('requestContact').textContent='No email app? Copy the request and send it to '+catalog.requestEmail+'.';
  $('requestReady').hidden=false;$('requestForm').hidden=true;
  // Show the prepared draft without claiming delivery; the user chooses Send in their mail app.
  $('emailRequest').focus();
};
$('copyRequest').onclick=async()=>{try{await navigator.clipboard.writeText(requestText);$('requestStatus').textContent='Copied. Paste into an email and send to '+catalog.requestEmail+'.';}catch{$('requestStatus').textContent=requestText;}};
async function init(){
  // Preserve previously shared hole links; the root now opens the course picker.
  const hole=new URLSearchParams(location.search).get('hole');
  if(hole&&/^([1-9]|1[0-8])$/.test(hole)){location.replace('play.html?course=reunion-palmer&hole='+hole+location.hash);return;}
  try{const response=await fetch('catalog.json',{cache:'no-cache'});if(!response.ok)throw Error();catalog=await response.json();render();}
  catch{$('catalogStatus').textContent='Courses could not load. Check your connection and reload.';}
}
init();
