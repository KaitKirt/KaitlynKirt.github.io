const view="a"
const $ = s => document.querySelector(s)
if($("#roles")){
const projects=[...document.querySelectorAll('.preview')]
const filters=[...document.querySelectorAll('#filters button')]
const more=$('#more')
const featured=6
function showWork(key,expanded){
 try{history.replaceState({...history.state,filter:{key,expanded}},'')}catch{}
 let count=0
 projects.forEach((item,index)=>{
  item.hidden=key==='all' ? !expanded && index>=featured : !item.dataset.topics.split(' ').includes(key)
  if(!item.hidden)count++
 })
 filters.forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.filter===key))
 more.hidden=key!=='all'||expanded
 $('#count').textContent=count+' of '+projects.length+' projects'
}
$('#filters').hidden=false
const initial=history.state?.filter
showWork(initial?.key||'all',initial?.expanded||new URLSearchParams(location.search).get('show')==='all')
filters.forEach(btn=>btn.onclick=()=>showWork(btn.dataset.filter,true))
more.onclick=()=>{
 showWork('all',true)
 projects[featured].focus({preventScroll:true})
 projects[featured].scrollIntoView({block:'start'})
}

;[['AI',0,'How does emotional processing differ between AI-assisted conversation and independent journaling?'],['Perception',1,'How does the language we speak shape the way we read a face?'],['Trust',3,'How does the design of a voting system affect the people who use it?']].forEach(([topic,i,q],j)=>{
 const btn=document.createElement('button')
 btn.textContent=topic
 $('#topics').append(btn)
 btn.onclick=()=>{
 document.querySelectorAll('#topics button').forEach(b=>b.setAttribute('aria-pressed',b===btn))
 $('#question').textContent=q
 $('#related').textContent=projects[i].querySelector('strong').textContent+' →'
 $('#related').href=projects[i].href

 }
 if(!j)btn.click()
})
}
const preference=matchMedia('(prefers-reduced-motion: reduce)')
function motion(off){
 document.documentElement.classList.toggle('still',off)
 $('#motion').textContent=off?'Enable motion':'Pause motion'
}
try{motion(preference.matches || localStorage.getItem("still")==="true")}catch{motion(preference.matches)}
preference.onchange=()=>motion(preference.matches)
$('#motion').onclick=()=>{const off=!document.documentElement.classList.contains('still');motion(off);try{localStorage.setItem('still',String(off))}catch{}}
const observer=new IntersectionObserver(items=>items.forEach(x=>x.target.classList.toggle('seen',x.isIntersecting)))
document.querySelectorAll('details:not(.skill),.chapter h2,.preview,article figure').forEach(el=>observer.observe(el))
document.querySelectorAll('.options').forEach(group=>{
 const buttons=group.querySelectorAll('button')
 buttons.forEach((button,i)=>button.onclick=()=>{
  buttons.forEach((item,j)=>item.setAttribute('aria-pressed',i===j))
  group.nextElementSibling.querySelectorAll('.series').forEach((s,j)=>s.hidden=i!==j)
 })
})
const modal=$('dialog')
if(modal){
 modal.querySelector('button').onclick=()=>modal.close()
 document.querySelectorAll('.zoom').forEach(button=>button.onclick=()=>{
  button.focus({preventScroll:true})
  const source=button.querySelector('img')
  const img=new Image()
  img.alt=source.alt
  img.src=source.getAttribute('src')
  modal.querySelector('.image-stage, div:not(.image-controls)').replaceChildren(img,button.nextElementSibling.cloneNode(true))
  modal.showModal()
 })
}
document.getElementById('year').textContent=new Date().getFullYear()

// Keep the full navigation available without JavaScript.
const menu=$('#menu')
const sections=$('#sections')
const compact=matchMedia('(max-width: 900px)')
function setMenu(open){
 menu.hidden=!compact.matches
 sections.hidden=compact.matches && !open
 menu.setAttribute('aria-expanded',String(open))
 menu.textContent=open?'Close ×':'Menu'
}
setMenu(false)
compact.addEventListener('change',()=>setMenu(false))
menu.onclick=()=>setMenu(sections.hidden)
document.addEventListener('keydown',event=>{
 if(event.key==='Escape' && compact.matches && !sections.hidden){
  setMenu(false)
  menu.focus()
 }
})
document.addEventListener('click',event=>{
 if(event.target!==menu && !sections.hidden && compact.matches)setMenu(false)
})
document.addEventListener('focusin',event=>{
 if(!event.target.closest('header') && compact.matches && !sections.hidden)setMenu(false)
})
function showRole(hash){
 const row=document.getElementById(hash.slice(1))
 if(!row?.matches('#roles details'))return
 row.open=true
 row.querySelector('summary').focus({preventScroll:true})
 row.scrollIntoView({block:'start'})
}
document.querySelectorAll('#skills a[href^="#"]').forEach(a=>{
 a.addEventListener('click',()=>showRole(a.hash))
})
window.addEventListener('hashchange',()=>showRole(location.hash))
if(location.hash)showRole(location.hash)
