(()=>{
const orb=document.querySelector('.orb')
if(orb){
 const lazy=new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)return
  lazy.disconnect()
  const script=document.createElement('script')
  script.src='glass.js'
  script.onerror=fallbackBrain
  document.body.append(script)
 },{rootMargin:'180px'})
 lazy.observe(orb)
}
})()

;(()=>{
 const root=document.documentElement,button=document.getElementById('motion')
 const reduced=()=>root.classList.contains('still')
 const hero=document.querySelector('.art')
 if(hero){
  const pause=document.createElement('button')
  pause.id='orbit-control'
  pause.onclick=()=>button.click()
  hero.querySelector('.caption').append(pause)
  function sync(){
   pause.textContent=reduced()?'▷':'Ⅱ'
   pause.setAttribute('aria-label',button.textContent)
   pause.title=button.textContent
  }
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']})
  sync()
 }
 button.addEventListener('click',()=>root.classList.toggle('opt-in',!reduced()))
 const contact=document.getElementById('contact')
 if(contact){
  const mark=document.createElement('span')
  mark.className='mark signature'
  mark.setAttribute('aria-hidden','true')
  mark.innerHTML='K<i>K</i>'
  contact.prepend(mark)
 }
 const reveal=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){
   e.target.classList.add('in-view')
   reveal.unobserve(e.target)
  }
 })
 document.querySelectorAll('.bibliography li,#contact').forEach(el=>reveal.observe(el))
 for(const selector of ['#roles details','.preview','.skill a','.course-group a']){
  document.querySelectorAll(selector).forEach((el,i)=>el.style.setProperty('--lag',((i%4)*45)+'ms'))
 }
 const timeline=document.getElementById('roles')
 if(timeline){
  let ticking=false
  function progress(){
   ticking=false
   if(reduced())return
   const rect=timeline.getBoundingClientRect()
   timeline.style.setProperty('--read',Math.max(0,Math.min(1,(innerHeight*.83-rect.top)/rect.height)))
  }
  const queue=()=>{if(!ticking){ticking=true;requestAnimationFrame(progress)}}
  addEventListener('scroll',queue,{passive:true})
  new ResizeObserver(queue).observe(timeline)
  progress()
 }
 const entries=document.getElementById('entries')
 if(entries){
  function filter(){
   if(reduced()||!entries.animate)return
   entries.animate([{opacity:.48,translate:'0 6px'},{opacity:1,translate:'0'}],{duration:360,easing:'cubic-bezier(.21,.72,.24,1)'})
  }
  document.getElementById('filters').addEventListener('click',filter)
  document.getElementById('more').addEventListener('click',filter)
 }
})()
