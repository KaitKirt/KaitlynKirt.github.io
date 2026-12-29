;(()=>{
 const root=document.documentElement
 const bar=document.createElement('div')
 bar.className='reading'
 bar.setAttribute('aria-hidden','true')
 document.body.append(bar)
 const links=[...document.querySelectorAll('#sections a[href^="#"]')]
 const chapters=links.map(a=>document.querySelector(a.hash))
 let frame=0,current
 function update(){
  frame=0
  const height=root.scrollHeight-innerHeight
  bar.style.transform='scaleX('+Math.min(1,Math.max(0,scrollY/Math.max(height,1)))+')'
  const active=scrollY>=height-2?links.length-1:chapters.findLastIndex(section=>section.getBoundingClientRect().top<innerHeight*.42)
  if(current!==active){
   links.forEach((a,i)=>i===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
   current=active
  }
 }
 const queue=()=>{if(!frame)frame=requestAnimationFrame(update)}
 addEventListener('scroll',queue,{passive:true})
 new ResizeObserver(queue).observe(document.body)
 update()

 const email=document.querySelector('#contact [href^="mailto:"]')
 if(email){
  const copy=document.createElement('button'),status=document.createElement('span')
  copy.className='copy-email'
  copy.textContent='Copy email'
  status.setAttribute('role','status')
  status.className='copy-status'
  email.after(copy,status)
  let timer
  copy.onclick=async()=>{
   clearTimeout(timer)
   try{
    await navigator.clipboard.writeText(email.textContent.trim().split(' ')[0])
    status.textContent='Email copied'
   }catch{
    const range=document.createRange()
    range.setStart(email.firstChild,0)
    range.setEnd(email.firstChild,email.textContent.indexOf(' '))
    getSelection().removeAllRanges()
    getSelection().addRange(range)
    status.textContent='Email selected · Use Copy'
   }
   timer=setTimeout(()=>status.textContent='',2800)
  }
 }
 // Store only a local anchor, active filter and viewport offset for this tab.
 const storageKey='work-position:'+new URL('.',location.href).href
 const work=document.getElementById('entries')
 if(work){
  work.addEventListener('click',event=>{
   const row=event.target.closest('.preview')
   if(!row)return
   const value={slug:row.getAttribute('href'),key:document.querySelector('#filters [aria-pressed=true]').dataset.filter,expanded:document.getElementById('more').hidden,offset:row.getBoundingClientRect().top}
   try{sessionStorage.setItem(storageKey,JSON.stringify(value))}catch{}
  })
  if(location.hash==='#return-work'){
   const restore=()=>{
    let state
    try{state=JSON.parse(sessionStorage.getItem(storageKey))}catch{}
    const row=[...work.querySelectorAll('.preview')].find(a=>a.getAttribute('href')===state?.slug)
    if(row&&state.expanded){
     const button=[...document.querySelectorAll('#filters button')].find(b=>b.dataset.filter===state.key)
     if(button)button.click()
    }
    if(!row||row.hidden){document.getElementById('work').scrollIntoView();return}
    row.focus({preventScroll:true})
    scrollTo({top:scrollY+row.getBoundingClientRect().top-state.offset,behavior:'instant'})
   }
   addEventListener('load',()=>document.fonts.ready.then(()=>requestAnimationFrame(restore)),{once:true})
  }
 }else if(document.querySelector('.pager')){
  try{
   if(sessionStorage.getItem(storageKey)){
    document.querySelectorAll('main a[href="index.html#work"],main a[href="index.html?show=all#work"],#sections a[href="index.html#work"]').forEach(a=>{
     a.href='index.html#return-work'
     if(a.textContent.includes('All projects'))a.textContent='← Return to projects'
    })
   }
  }catch{}
 }
 const modal=document.querySelector('dialog')
 if(!modal)return
 const panel=modal.querySelector('div')
 const controls=document.createElement('div')
 controls.className='image-controls'
 controls.append(modal.querySelector('button'))
 const actions=[['−','Zoom out'],['Fit','Fit image'],['+','Zoom in']]
 const meters=document.createElement('output')
 let zoom=1
 function scale(next){
  zoom=Math.min(6,Math.max(1,next))
  panel.style.setProperty('--zoom',zoom)
  meters.textContent=Math.round(zoom*100)+'%'
  if(zoom===1)panel.scrollTo(0,0)
 }
 actions.forEach(([text,label],i)=>{
  const b=document.createElement('button')
  b.textContent=text;b.setAttribute('aria-label',label)
  b.onclick=()=>scale(i===1?1:zoom+(i===0?-.5:.5))
  controls.append(b)
 })
 controls.append(meters)
 modal.prepend(controls)
 panel.className='image-stage';panel.tabIndex=0
 panel.setAttribute('role','region')
 panel.setAttribute('aria-label','Enlarged figure. Use arrow keys to pan.')
 modal.addEventListener('keydown',e=>{
  if(['+','=','-','0'].includes(e.key)){
   e.preventDefault()
   scale(e.key==='0'?1:zoom+(e.key==='-'?-.5:.5))
  }
 })
 modal.addEventListener('close',()=>scale(1))
 scale(1)
})()
