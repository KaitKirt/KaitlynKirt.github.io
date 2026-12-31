for(const tour of document.querySelectorAll('.tour')){
 const get=s=>tour.querySelector(s)
 const frames=[...tour.querySelectorAll('.frames a')]
 const img=get('.device img'),spot=get('.spot'),grid=get('.frames'),overview=get('.overview')
 let index=0,start
 function show(n){
  index=Math.min(frames.length-1,Math.max(0,n))
  const item=frames[index],source=item.querySelector('img')
  const title=item.querySelector('span').textContent.split('. ')[1]
  img.src=source.src
  img.alt=source.alt
  get('.player small').textContent='Screen '+(index+1)+' / '+frames.length
  get('h3').textContent=title
  get('.player p').textContent=img.alt
  get('.track i').style.transform='scaleX('+((index+1)/frames.length)+')'
  frames.forEach(a=>a.setAttribute('aria-current',String(a===item)))
  for(const b of tour.querySelectorAll('[data-move]')){
   b.setAttribute('aria-disabled',String(!frames[index+Number(b.dataset.move)]))
  }
  const {x,y}=item.dataset
  spot.hidden=x==='0'
  const ratio=Number(source.getAttribute('height'))/Number(source.getAttribute('width'))
  const frame=get('.device')
  const fit=ratio*frame.clientWidth/frame.clientHeight
  spot.style.left=(50+(x-50)*Math.min(1,1/fit))+'%'
  spot.style.top=(50+(y-50)*Math.min(1,fit))+'%'
  if(spot.hidden&&document.activeElement===spot)get('.expand').focus({preventScroll:true})
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.documentElement.classList.contains('still'))
   img.animate([{opacity:.35},{opacity:1}],{duration:300})
 }
 function enlarge(){
  const dialog=document.querySelector('dialog'),copy=new Image()
  copy.src=img.src
  copy.alt=img.alt
  copy.className='portrait-screen'
  dialog.querySelector('.image-stage,div:not(.image-controls)').replaceChildren(copy)
  dialog.showModal()
 }
 for(const b of tour.querySelectorAll('[data-move]'))b.onclick=()=>{
  if(b.getAttribute('aria-disabled')==='false')show(index+Number(b.dataset.move))
 }
 get('.restart').onclick=()=>show(0)
 get('.expand').onclick=enlarge
 spot.onclick=()=>show(index+1)
 tour.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowRight','ArrowLeft'].includes(e.key))return
  e.preventDefault()
  show(index+(e.key==='ArrowRight'?1:-1))
 }
 const device=get('.device')
 device.onpointerdown=e=>{
  start=e.clientX
  if(e.target!==spot)device.setPointerCapture(e.pointerId)
 }
 device.onpointercancel=()=>{start=null}
 device.onpointerup=e=>{
  if(start!=null&&Math.abs(e.clientX-start)>40)show(index+Math.sign(start-e.clientX))
  start=null
 }
 overview.onclick=()=>{
  grid.hidden=!grid.hidden
  overview.setAttribute('aria-expanded',String(!grid.hidden))
  overview.textContent=grid.hidden?'All screens':'Hide screens'
  if(!grid.hidden)grid.scrollIntoView({block:'nearest'})
 }
 frames.forEach((a,i)=>a.onclick=e=>{
  if(e.metaKey||e.ctrlKey)return
  e.preventDefault()
  a.focus({preventScroll:true})
  show(i)
  enlarge()
 })
 grid.hidden=true
 get('.presenter').hidden=get('.player').hidden=false
 show(0)
}
