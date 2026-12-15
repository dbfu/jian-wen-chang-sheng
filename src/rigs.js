import {playerParts} from './avatars.js'
import {beastJoints,beastParts} from './beasts.js'
import {releaseCanvas} from './brush.js'
// Joint pivots and silhouette contours, in the 512-unit coordinate space of
// each atlas cell. Foreground pieces are picked first; the remainder is the
// trunk. No per-frame clipping or pixel reads are needed once the rig is built.
const parts=[
  [ // sword immortal
    ['hair',280,55,'M231 63L248 51L240 0H426L433 59L418 85L415 118L374 117L312 118L299 77L278 69Z'],
    ['sword',220,193,'M0 310L99 230L136 201L123 166L183 159Q209 160 237 182L257 201L235 232L215 263L175 249L152 287L0 346Z'],
    ['scarf',315,182,'M273 172L298 169L322 176L344 163L353 150L378 119L402 116L416 86L444 32L512 42V165L402 177L390 168L361 198L344 202L306 197Z'],
    ['head',285,156,'M198 156L191 54L285 52L325 90L332 126L313 144L326 171L298 167L269 176L240 153Z'],
    ['palm',350,202,'M340 192L394 166L445 180L512 188V266L469 254L428 254L400 228L362 235L344 216Z'],
    ['train',354,284,'M344 275L377 277L426 220L512 244V398L477 396L414 349L375 328L351 304Z'],
    ['sash',351,307,'M344 299L369 305L393 314L432 339L410 426L361 451L336 452L369 378L377 347L352 320Z'],
    ['boot',210,419,'M123 492L190 409L212 423L245 431L183 512H125Z'],
    ['robe',294,275,'M60 274L162 300L211 310L269 290L308 263L324 310L356 317L385 361L367 402L312 437L168 451L84 392Z']
  ],
  [ // wolf
    ['tail',374,151,'M322 110L341 0H512V193L417 190L398 161L376 146L347 142Z'],
    ['paw',247,309,'M85 501L104 407L175 383L206 351L216 321L244 293L276 289L300 270L364 247L357 324L302 376L245 401L245 508Z'],
    ['arm',270,212,'M223 282L226 243L240 196L262 175L285 168L311 192L322 219L324 242L358 217L372 308L231 332Z'],
    ['back',365,174,'M333 159L356 142L392 150L440 179L511 226V347L402 311L408 261L362 238L339 210Z'],
    ['foot',147,295,'M12 346L111 315L134 319L154 328L147 412L31 433Z'],
    ['head',182,222,'M58 272L75 106L185 113L196 168L228 183L212 220L240 247L210 257L231 292L202 355L132 337L89 316Z']
  ],
  [ // talisman sorcerer
    ['left',147,231,'M0 106L95 102L98 160L115 201L153 201L191 232L143 344L37 445L0 415Z'],
    ['right',317,195,'M307 178L369 178L393 143L401 82L512 78V318L479 313L415 305L340 287L299 221Z'],
    ['stream',296,152,'M259 134L299 0H512V112L415 110L380 168L340 189L308 172Z'],
    ['head',200,187,'M90 133L125 2H364L349 78L266 128L278 159L207 199L139 180Z'],
    ['skirt',239,266,'M88 328L172 282L222 248L258 275L351 288L400 311L512 314V512H70Z']
  ],
  [ // masked spirit
    ['head',199,184,'M106 125L112 63L162 43L165 88L179 111L174 49L193 46L220 138L222 192L211 212L189 238L154 224Z'],
    ['flame',213,148,'M142 112L197 0H411L493 29L480 88L345 122L279 145L226 176L211 167Z'],
    ['left',153,193,'M0 142L95 145L154 184L176 212L120 302L0 303Z'],
    ['right',317,179,'M302 190L327 136L390 87L512 83V351L372 323L344 232Z'],
    ['tail',263,264,'M45 273L189 273L250 254L290 268L342 318L315 469L239 512H65Z']
  ],
  [ // stone guardian
    ['fist',78,299,'M0 269L43 275L103 290L138 316L174 337L170 400L152 447L82 475L0 426Z'],
    ['arm',102,180,'M0 166L62 103L125 156L154 196L141 276L168 328L0 345Z'],
    ['other',374,130,'M319 119L352 99L387 54L479 64L512 90V296L446 290L397 257L365 202L333 159Z'],
    ['head',170,158,'M51 77L113 5L228 0L256 72L266 110L234 156L234 185L194 228L148 211L126 170L112 141Z'],
    ['knee',220,292,'M137 344L175 296L227 280L260 294L283 342L275 438L177 422Z'],
    ['belt',279,272,'M271 247L306 243L324 200L383 200L413 289L504 287V378L382 301L314 298L302 318L341 386L370 449L286 441L274 317Z'],
    ['leg',340,295,'M279 267L357 273L426 303L512 404V512H360L333 436L296 359Z']
  ],
  [ // crimson dragon
    ['jaw',170,196,'M121 208L148 218L165 184L190 191L182 237L161 268L109 255Z'],
    ['head',284,121,'M0 119L71 33L237 0H417L410 40L343 70L306 132L277 173L206 215L136 218L112 228L0 235Z'],
    ['claw',449,250,'M404 250L430 222L487 202L512 225V391L381 354L381 297Z'],
    ['far',336,200,'M245 171L314 153L351 182L354 212L314 235L247 233Z'],
    ['tip',378,391,'M154 441L228 438L273 422L315 408L343 397L376 381L402 359L448 356L509 414V512H150Z'],
    ['tail',144,372,'M105 359L151 372L185 385L229 376L269 333L330 316L443 337L440 404L312 426L231 444L111 454Z'],
    ['fin',404,94,'M357 22L465 16L512 36V102L435 96L402 79L359 97Z']
  ]
]

// Keep small overlaps on the torso side of the hinges. These are entirely
// covered at rest and revealed when a sleeve, paw, or the mane swings away.
const overlaps=[
  'M184 162Q224 144 249 166L286 148L355 154L375 218L341 241L370 275L357 305L287 325L223 306L270 260L246 209L196 200Z',
  'M151 143L245 95L335 143L379 147L412 183L367 211L323 218L283 265L209 300L170 255Z',
  'M142 182L197 160L288 148L344 186L322 226L278 226L300 277L224 302L185 282L208 205L153 235Z',
  'M144 164L241 102L317 145L350 198L286 201L305 251L275 288L225 292L242 241L161 202Z',
  'M103 143L233 111L368 85L378 145L311 199L301 252L361 284L350 333L274 288L210 339L180 286L198 245L109 202Z',
  'M246 147L273 97L389 62L420 105L332 150L289 132Z M130 340L168 365L156 404L113 397Z'
]

function surface(width,height=width,willReadFrequently=false){
  const canvas=document.createElement('canvas')
  canvas.width=width; canvas.height=height
  return canvas.getContext('2d',{willReadFrequently})
}

function piece(c,px,py,resolution){
  let left=512,right=0,top=512,bottom=0
  const pixels=c.getImageData(0,0,512,512).data
  for(let j=3;j<pixels.length;j+=4){
    if(pixels[j]<5)continue
    const x=(j>>2)%512,y=j>>11
    left=Math.min(left,x);right=Math.max(right,x)
    top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
  const w=right-left+1,h=bottom-top+1
  const base=surface(Math.ceil(w*resolution)+2,Math.ceil(h*resolution)+2)
  base.imageSmoothingQuality='high'
  base.drawImage(c.canvas,left,top,w,h,1,1,w*resolution,h*resolution)
  return {base:base.canvas,px,py,
    x:left-px-1/resolution,y:top-py-1/resolution,
    width:base.canvas.width/resolution,height:base.canvas.height/resolution}
}

// The bird and whale use a pair of wing or fin pivots.
const fins={
  30:[[164,189,'M0 0H220V171L223 214Q161 188 106 193L72 179H0Z'],
      [265,243,'M220 0H512V253L451 254L428 270Q366 305 300 306L220 244Z']],
  40:[[210,277,'M164 247Q244 271 300 293Q359 317 391 353L406 378L427 399L465 438L492 460V512H280L267 395L237 365Q197 310 164 247Z'],
      [415,193,'M336 0H512V184L438 176L420 225L392 193L384 162L336 130Z']]
}
// Cover the long wing and fin roots through the full wind-up and release.
const finJoints={
  30:'M99 173Q147 146 207 183L251 150Q329 222 392 242L367 318H99Z',
  40:'M145 215H384L389 351Q311 348 251 361L145 330Z M380 156Q420 187 443 164V240H380Z'
}

// The high-resolution illustrations have a slightly different silhouette.
// Cut along the new feathers and fin edges while keeping the original pivots.
const portraitFins={
  30:[[164,189,'M0 0H213V162L231 176L228 190L209 202L174 195L156 190L108 199H0Z'],
      [265,243,'M216 0H512V257L434 257L392 291L349 309L306 310Q249 298 202 257L194 223L212 205L229 187L234 173L216 155Z']],
  40:[[210,277,'M165 244Q217 256 251 281Q276 297 300 302Q333 311 357 330L383 356L419 379L499 426V512H287L298 419L259 385L240 360Q213 340 208 317L188 282Z'],
      [415,193,'M330 0H512V216L449 217L427 219L398 196L375 178L346 155L331 138Z']]
}
const portraitJoints={
  30:'M95 176Q163 150 218 193L233 170Q290 230 340 263L306 310H99Z',
  40:'M148 226L248 248L348 319Q322 357 244 349H148Z M381 171L438 178V246H391Z'
}

export function buildRig(source,index,portrait=false){
  const model=playerParts[index]
  const limbs=(portrait?portraitFins:fins)[index]
  const rig={},scale=model||index===0?1:[.35,.36,.34,.52,1][(index-1)%5]
  const body=surface(512)
  body.imageSmoothingQuality='high'
  body.drawImage(source,0,0,512,512)
  const layer=surface(512,512,true)
  for(const [name,px,py,outline] of (limbs?limbs.map((l,i)=>['limb'+i,...l]):model?.parts??parts[index]??beastParts[index-6])){
    const shape=new Path2D(outline)
    layer.clearRect(0,0,512,512)
    layer.save()
    layer.clip(shape)
    layer.drawImage(body.canvas,0,0)
    layer.restore()
    rig[name]=piece(layer,px,py,scale)
    body.save()
    body.globalCompositeOperation='destination-out'
    body.fill(shape)
    body.restore()
  }
  body.save()
  body.clip(new Path2D((portrait?portraitJoints:finJoints)[index]??model?.overlap??overlaps[index]??beastJoints[index-6]))
  body.imageSmoothingQuality='high'
  body.drawImage(source,0,0,512,512)
  body.restore()
  rig.body=piece(body,256,256,scale)
  releaseCanvas(layer.canvas)
  releaseCanvas(body.canvas)
  if(limbs&&!portrait)rig.fromPortrait=image=>buildRig(image,index,true)
  return rig
}
