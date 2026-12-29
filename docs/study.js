// Original silhouette, sulci and neural positions shared by the glass mesh.
// The approved static canvas export is decoded only when rendering fails.
const cortex='M96 266 C68 254 69 217 88 198 Q83 166 118 150 Q122 118 166 116 Q183 87 225 96 Q249 69 291 86 Q326 71 355 95 Q396 91 414 119 Q452 118 462 153 Q494 161 492 192 Q528 213 513 247 Q529 282 499 297 Q494 321 451 316 Q427 335 394 320 Q350 350 314 342 Q272 368 247 340 Q218 335 222 298 Q196 313 168 296 Q135 311 119 285 Q97 288 96 266Z'
const folds=[
'M97 251 Q125 256 126 224 T157 188 Q182 181 172 152 T185 114',
'M92 201 Q111 176 146 178 M128 155 Q146 143 143 130',
'M124 277 Q148 268 151 243 T192 218 Q224 204 202 175 T214 130 Q236 120 228 99',
'M169 291 Q160 275 189 262 T219 231',
'M226 282 Q239 251 275 246 T321 208 Q330 184 362 199 T400 188',
'M242 110 Q277 121 256 148 T253 190 Q278 213 239 231',
'M294 96 Q308 111 286 141 T295 187 Q308 207 282 219',
'M324 99 Q347 119 322 143 Q312 158 334 169 T369 158 Q389 141 411 161',
'M361 104 Q349 133 380 122 T428 143 Q449 153 432 177 T449 217 Q469 229 479 200',
'M251 321 Q236 298 273 283 T319 263 Q337 228 367 230 T413 210',
'M277 331 Q304 327 319 300 T368 265 Q398 264 390 234',
'M337 321 Q372 296 404 300 T438 283 Q450 269 432 251 T410 264',
'M464 177 Q454 188 466 195 M492 218 Q504 247 468 248 T460 291 Q471 304 490 283'
]

const nodes=[]
let seed=14
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
for(let i=0;i<180;i++){
 const a=rand()*Math.PI*2,r=.65+rand()*.61
 nodes.push([300+Math.cos(a)*230*r,235+Math.sin(a)*164*r])
 rand();rand() // Retain the positions from the original seeded drawing.
}
function fallbackBrain(){
 const canvas=document.querySelector('.orb canvas')
 if(!canvas)return
 const img=new Image()
 img.onload=()=>canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
 img.src='original.png'
}
