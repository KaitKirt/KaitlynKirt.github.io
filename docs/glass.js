// Coordinates follow the 600 × 500 study. A radial lookup constrains the
// outer silhouette, while each hemisphere has its own medial wall and crown.
(async()=>{
const host=document.querySelector('.orb'),surface=document.createElement('canvas')
if(typeof cortex==='undefined'||typeof ResizeObserver==='undefined')return
surface.setAttribute('aria-hidden','true')
const yieldThread=()=>globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0))
const gl=surface.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true})
if(!gl)return fallbackBrain()
await yieldThread()
const small=matchMedia('(max-width:700px), (pointer:coarse)').matches
const {sin,cos,PI,sqrt,hypot,exp,pow,max,min}=Math
let state=179
const random=()=> (state=state*16807%2147483647)/2147483647
function program(vertex,fragment){
 const p=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const s=gl.createShader(type)
  gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+src)
  gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(p,s)
 }
 gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 return p
}
const common=`
layout(location=0)in vec3 pos;
layout(location=1)in vec3 attr;
uniform vec4 motion;
uniform vec3 frame;
mat3 rotation(){
 vec2 c=cos(motion.xy),s=sin(motion.xy);
 return mat3(c.x,0.,-s.x,0.,1.,0.,s.x,0.,c.x)*mat3(1.,0.,0.,0.,c.y,s.y,0.,-s.y,c.y);
}
vec4 project(vec3 p){
 float scale=1450./(1450.-p.z);
 return vec4(p.xy*scale/vec2(300.,250.)+vec2(0.,.115+motion.z),-p.z/450.,1.);
}`
// Capture the farthest interface in view space at half resolution.
// RGB encodes its normal and alpha encodes distance along the view axis.
const rear=program(common+`
out vec3 N;
void main(){
 mat3 R=rotation();
 N=R*normalize(attr);
 gl_Position=project(R*pos);
}`,`
in vec3 N;
out vec4 color;
void main(){
 vec3 n=normalize(N);
 if(n.z>0.)n=-n;
 color=vec4(.5+.5*n,gl_FragCoord.z);
}`)
const target=gl.createFramebuffer(),back=gl.createTexture(),depthBuffer=gl.createRenderbuffer()
function resizeBack(){
 const w=surface.width>>1,h=surface.height>>1
 gl.bindFramebuffer(gl.FRAMEBUFFER,target)
 gl.bindTexture(gl.TEXTURE_2D,back)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,back,0)
 gl.bindRenderbuffer(gl.RENDERBUFFER,depthBuffer)
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depthBuffer)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
}
const glass=program(common+`
out vec3 normal,point;
out float cavity;
void main(){
 mat3 R=rotation();
 normal=R*normalize(attr);
 cavity=length(attr)-1.;
 point=R*pos;
 gl_Position=project(point);
}`,`
in vec3 normal,point;
in float cavity;
uniform sampler2D rearSurface;
uniform vec4 motion;
out vec4 color;
float saturate(float v){return clamp(v,0.,1.);}
float panel(vec3 r,vec3 direction,vec2 size){
 vec3 d=normalize(direction);
 vec3 x=normalize(cross(d,vec3(0,1,0)));
 vec2 uv=vec2(dot(r,x),dot(r,cross(x,d)))/size;
 return smoothstep(0.,.25,dot(r,d))*(1.-smoothstep(.75,1.12,max(abs(uv.x),abs(uv.y))));
}
// GGX distribution with Smith masking and Schlick Fresnel.
float light(vec3 n,vec3 v,vec3 l,float rough){
 vec3 h=normalize(v+l);
 float nv=max(.001,dot(n,v)),nl=saturate(dot(n,l)),nh=saturate(dot(n,h));
 float a=rough*rough,k=a*.5;
 float D=a*a/(3.14159*pow(nh*nh*(a*a-1.)+1.,2.));
 float F=.04+.96*pow(1.-saturate(dot(v,h)),5.);
 return D*F*nl/(4.*mix(nv,1.,k)*mix(nl,1.,k));
}
void main(){
 vec3 v=normalize(vec3(0,0,1450)-point),n=normalize(normal);
 if(dot(n,v)<0.)n=-n;
 float edge=1.-saturate(dot(n,v));
 vec3 r=reflect(-v,n),t=refract(-v,n,1./1.48);
 float f=.037+.963*pow(edge,5.);
 vec2 uv=gl_FragCoord.xy/(2.*vec2(textureSize(rearSurface,0)));
 vec4 rear=texture(rearSurface,uv);
 float thickness=clamp((rear.a-gl_FragCoord.z)*3.9,.03,1.25);
 vec4 hit=texture(rearSurface,uv+t.xy*thickness*vec2(.27,.32));
 vec3 exitNormal=normalize(hit.rgb*2.-1.);
 vec3 transmitted=refract(t,-exitNormal,1.48);
 float internal=1.-smoothstep(.61,.78,dot(t,exitNormal));
 vec3 exitPoint=point+t*thickness*185.;
 float caustic=sin(exitPoint.x*.052+sin(exitPoint.y*.073)*2.)*sin(exitPoint.y*.054+exitPoint.z*.031);
 vec3 trans=exp(-vec3(.012,.49,.415)*thickness*(1.+.38*caustic));
 trans*=.95+.16*n.y+.18*t.y+.18*cos(exitPoint.y*.035);
 trans*=1.-.60*saturate(cavity);
 vec3 env=mix(vec3(.23,.115,.09),vec3(1.,.92,.85),smoothstep(-.3,.8,r.y));
 // A second softbox seen through the curved glass.
 trans+=vec3(.29,.28,.24)*smoothstep(.62,.91,caustic);
 if(hit.a>.2){

  vec3 reflection=reflect(t,exitNormal);
  vec3 backLight=vec3(1.,.81,.66)*(.48*panel(reflection,vec3(.6,.4,.8),vec2(.45,.23)));
  trans+=backLight*.57+.16*panel(transmitted,vec3(-.5,.6,-.8),vec2(.5,.23));
  trans*=1.-internal*.10;
  trans+=vec3(.06,.05,.04)*transmitted.y*(1.-internal);
 }
 vec3 col=mix(trans,env,f);
 col+=vec3(1.,.94,.9)*(light(n,v,normalize(vec3(-.6,.85,.5)),.32)*1.35+
 .64*panel(r,vec3(-.65,.8,.25),vec2(.44,.135))+
 .32*panel(r,vec3(.9,.25,-.4),vec2(.07,.62)));
 col+=vec3(1.,.72,.39)*(.43*panel(r,vec3(-.6,-.75,-.4),vec2(.65,.055))+
 light(n,v,normalize(vec3(.8,.3,-.2)),.36));
 col+=vec3(.19,.13,.12)*pow(1.-abs(r.y-.38),8.);
 float d=motion.w;
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
 if(grain<d*d)discard;
 float alpha=(1.-d)*.93;
 color=vec4(sqrt(clamp(col,0.,1.))*alpha,alpha);
}`)
const dust=program(common+`
out float opacity,glint;
void main(){
 float t=frame.x,d=motion.w;
 vec3 p=rotation()*pos;
 float a=attr.x*6.283+t*.12;
 float travel=d*(50.+attr.y*210.);
 p.xy+=travel*vec2(cos(a),sin(a)*.7+.42);
 gl_Position=project(p);
 float pulse=pow(max(0.,cos(t*1.65-attr.x*33.)),26.);
 glint=pulse;
 opacity=attr.z<0.?(.25+.7*pulse)*(1.-d):smoothstep(0.,.22,d)*(1.-smoothstep(.57,1.,d))*(.38+.62*attr.x);
 gl_PointSize=frame.y*(attr.z<0.?3.+pulse*4.:1.+attr.y*2.1);
}`,`
in float opacity,glint;
out vec4 color;
void main(){
 float a=opacity*(1.-smoothstep(.12,.5,length(gl_PointCoord-.5)));
 color=vec4(mix(vec3(.72,.44,.28),vec3(1.,.96,.78),glint)*a,a);
}`)

await yieldThread()
const field=document.createElement('canvas')
field.width=1200;field.height=1000
const ctx=field.getContext('2d',{willReadFrequently:true})
ctx.scale(2,2)
ctx.lineCap=ctx.lineJoin='round'
const outline=new Path2D(cortex)
ctx.fill(outline)
const mask=ctx.getImageData(0,0,1200,1000).data
const index=(x,y)=>4*(Math.round(y*2)*1200+Math.round(x*2))
function radius(a){
 let lo=0,hi=260
 for(let j=0;j<10;j++){
  const r=(lo+hi)/2
  if(mask[index(296+r*cos(a),217-r*sin(a))+3])lo=r
  else hi=r
 }
 return lo
}
ctx.clearRect(0,0,600,500)
const grooves=new Path2D(folds.join(' ')+' M154 159 Q190 169 184 190 M209 245 Q232 212 264 201 M286 139 Q276 168 267 161 M365 230 Q349 247 351 263 M415 165 Q398 183 416 196 M349 290 Q318 288 329 310 M450 300 Q436 312 413 311 M181 236 Q171 243 176 250 M231 275 Q256 256 267 265 M381 145 Q353 139 352 154 M113 210 Q102 226 111 235')
for(let j=40;j>=1;j--){
 ctx.lineWidth=j
 const v=Math.floor(255*pow(1-j/42,1.45))
 ctx.strokeStyle='rgb('+v+','+v+','+v+')'
 ctx.stroke(grooves)
}
await yieldThread()
const depth=ctx.getImageData(0,0,1200,1000).data
function sample(x,y){
 const u=x*2%1,v=y*2%1,i=index(Math.floor(x*2)/2,Math.floor(y*2)/2)
 return ((depth[i]*(1-u)+depth[i+4]*u)*(1-v)+(depth[i+4800]*(1-u)+depth[i+4804]*u)*v)/255
}
const vertices=[],indices=[],particles=[]
// Smooth normals via central differences, including the seam.

await yieldThread()
async function mesh(cols,rows,fn){
 const offset=vertices.length/6
 let start=performance.now()
 for(let j=0;j<=rows;j++){
  if(performance.now()-start>9){await yieldThread();start=performance.now()}
  for(let i=0;i<=cols;i++){
  const u=i/cols,v=j/rows,e=.003,p=fn(u,v)
  const x=fn(u+e,v),y=fn(u-e,v),z=fn(u,v+e),w=fn(u,v-e)
  const a=x[0]-y[0],b=x[1]-y[1],c=x[2]-y[2],d=z[0]-w[0],f=z[1]-w[1],g=z[2]-w[2]
  const nx=b*g-c*f,ny=c*d-a*g,nz=a*f-b*d,k=(1+p[3])/(hypot(nx,ny,nz)||1)
  vertices.push(p[0],p[1],p[2],nx*k,ny*k,nz*k)
  if(random()<(small?.21:.18))particles.push(p[0],p[1],p[2],random(),random(),random()<.009?-1:1)
  if(i&&j){
   const h=offset+j*(cols+1)+i
   indices.push(h-cols-2,h-cols-1,h,h-cols-2,h,h-1)
  }
  }
 }
}
const cols=small?196:320,rows=small?80:126
const radial=Array.from({length:cols},(_,i)=>radius(i*2*PI/cols))
for(const side of [-1,1])await mesh(cols,rows,(u,v)=>{
 const a=u*2*PI,b=.003+v*(PI-.006),s=sin(b),q=cos(b)
 const angle=(u+1)*cols,h=Math.floor(angle)%cols,mix=angle%1
 let r=0
 for(let j=-3;j<=3;j++)r+=(radial[(h+j+cols)%cols]*(1-mix)+radial[(h+j+cols+1)%cols]*mix)*(4-Math.abs(j))/16
 const x=r*cos(a)*s,y=r*sin(a)*s
 const z=q>0?119*pow(q,.84)+8:8+q*6
 const groove=sample(296+x+2*sin(y*.09),217-y+2*sin(x*.082))
 const ridge=sin(x*.086+sin(y*.069)*1.4+z*.056)+.62*sin(y*.125+z*.085)
 const cut=exp(-ridge*ridge*12)*(.17+.67*pow(s,8))
 const fold=min(1,groove+cut)
 const g=1.9*sin(a*12+s*5)*s+2*sin(.11*x+.06*y)-16*fold
 return [x+g*s*cos(a)-4,y+g*s*sin(a),side*(z+g*max(q,0)),fold]
})
// Cerebellar folia and a tapered brainstem.
await mesh(112,54,(u,v)=>{
 const a=2*PI*u,b=PI*(v-.5),r=cos(b),x=62*cos(a)*r
 const t=sin(b),groove=pow(.5+.5*cos(34*t+.0009*x*x),3)
 return [110+x,-111+48*t+.12*x*x/65,67*sin(a)*r*(1-.085*groove),groove*.61]
})
await mesh(52,24,(u,v)=>{
 const a=u*PI*2,r=13+23*v*v
 return [50-25*v+cos(a)*r,-184+119*v+cos(a)*7,sin(a)*r*1.4,.09]
})
function upload(data,elements){
 const vao=gl.createVertexArray()
 gl.bindVertexArray(vao)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW)
 for(let i=0;i<2;i++){
  gl.enableVertexAttribArray(i)
  gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)
 }
 if(elements){
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(elements),gl.STATIC_DRAW)
 }
 return vao
}
const model=upload(vertices,indices),points=upload(particles)
const tris=indices.length,count=particles.length/6
vertices.length=particles.length=indices.length=0
field.width=1
const halo=document.createElement('canvas')
halo.width=1200;halo.height=1000
halo.setAttribute('aria-hidden','true')
const pen=halo.getContext('2d')
pen.scale(2,2)
for(const angle of [-.37,.24]){
 pen.beginPath();pen.ellipse(300,238,280,115,angle,0,7)
 pen.strokeStyle='#ad814bb0';pen.lineWidth=.55;pen.stroke()
}
for(const [x,y] of nodes){
 pen.beginPath();pen.arc(x,y,random()**4*2+.5,0,7)
 pen.fillStyle='#ad814ba0';pen.fill()
 for(const [u,v] of nodes.slice(0,34)){
  if(hypot(x-u,y-v)<70){
   pen.beginPath();pen.moveTo(x,y);pen.lineTo(u,v)
   pen.strokeStyle='#c4a77d60';pen.stroke()
  }
 }
}
const shade=pen.createRadialGradient(325,447,0,325,447,150)
shade.addColorStop(0,'#713c3926');shade.addColorStop(1,'#713c3900')
pen.translate(325,447);pen.scale(1,.12);pen.translate(-325,-447)
pen.fillStyle=shade;pen.fillRect(170,297,300,300)
let visible=true,raf=0,time=0,last=0,tx=0,ty=0,x=-.14,y=.1,dx=0,dy=0,lost=false,dirty=true
const still=()=>document.documentElement.classList.contains('still')
function aim(e){
 const rect=host.getBoundingClientRect()
 tx=((e.clientX-rect.left)/rect.width-.5)*.68
 ty=((e.clientY-rect.top)/rect.height-.5)*.54
}
host.addEventListener('pointermove',aim)
host.addEventListener('pointerdown',aim)
host.addEventListener('pointerleave',()=>{tx=ty=0})
host.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')tx=ty=0})
function draw(now){
 raf=0
 if(!visible||document.hidden||lost)return
 const freeze=still()
 if(!freeze&&last&&now-last<(small?31:15)){raf=requestAnimationFrame(draw);return}
 const dt=min(.05,max(0,(now-last)/1000))
 last=now
 if(!freeze)time+=dt
 const rect=host.getBoundingClientRect()
 if(dirty){
  surface.width=Math.round(min(small?760:1500,min(rect.width,rect.height*1.2)*min(devicePixelRatio,1.8)))
  surface.height=Math.round(surface.width/1.2)
  gl.viewport(0,0,surface.width,surface.height)
  resizeBack()
  dirty=false
 }
 const scroll=freeze?0:min(1,max(0,min(scrollY,-rect.top+rect.height*.17)/(rect.height*.81)))
 const fade=scroll*scroll*(3-2*scroll)
 dx+=(tx-.09+scroll*.34+sin(time*.51)*.045-x)*dt*36-dx*dt*10
 dy+=(ty+.15+cos(time*.49)*.04-y)*dt*36-dy*dt*10
 x+=dt*dx;y+=dt*dy
 const pose=[freeze?-.09:x,freeze?.15:y,freeze?0:sin(time*.85)*.022-scroll*.12,fade]
 gl.bindFramebuffer(gl.FRAMEBUFFER,target)
 gl.viewport(0,0,surface.width>>1,surface.height>>1)
 gl.disable(gl.BLEND)
 gl.enable(gl.DEPTH_TEST)
 gl.depthFunc(gl.GREATER);gl.clearDepth(0)
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.useProgram(rear);gl.uniform4fv(gl.getUniformLocation(rear,'motion'),pose)
 gl.bindVertexArray(model)
 if(fade<1)gl.drawElements(gl.TRIANGLES,tris,gl.UNSIGNED_INT,0)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 gl.viewport(0,0,surface.width,surface.height)
 gl.depthFunc(gl.LESS);gl.clearDepth(1)
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 for(const p of [glass,dust]){
  gl.useProgram(p)
  gl.uniform4fv(gl.getUniformLocation(p,'motion'),pose)
  if(p===glass){
   gl.enable(gl.DEPTH_TEST);gl.bindVertexArray(model)
   if(fade<1)gl.drawElements(gl.TRIANGLES,tris,gl.UNSIGNED_INT,0)
  }else{
   gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(points)
   gl.uniform3f(gl.getUniformLocation(p,'frame'),time,surface.width/600,0)
   if(fade<1)gl.drawArrays(gl.POINTS,0,count)
  }
 }
 halo.style.opacity=1-fade
 if(!freeze&&fade<1)raf=requestAnimationFrame(draw)
}
function schedule(){
 if(!raf&&visible&&!lost&&!document.hidden)raf=requestAnimationFrame(draw)
}
surface.addEventListener('webglcontextlost',()=>{
 lost=true;host.classList.remove('sculpture');surface.remove();halo.remove();fallbackBrain()
})
halo.className='halo';surface.className='glass'
draw(performance.now())
if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())return fallbackBrain()
host.append(halo,surface)
host.classList.add('sculpture')
new ResizeObserver(()=>{dirty=true;schedule()}).observe(host)
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(host)
new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['class']})
document.addEventListener('visibilitychange',schedule)
addEventListener('scroll',()=>{if(!still())schedule()},{passive:true})
schedule()
})().catch(fallbackBrain)
