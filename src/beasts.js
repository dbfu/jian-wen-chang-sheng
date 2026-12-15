import {pulse,ease,smashAge} from './motion.js'

// Attachment points and silhouette contours in the same 512-unit space as the base cast.
export const beastParts=[
  [ // snow leopard
    ['tail',369,182,'M255 0H512V179L431 206L369 171L368 116L260 105Z'],
    ['leg',365,217,'M337 182L395 169L490 223L512 421L391 407L373 318L337 273Z'],
    ['paw',253,290,'M217 285L267 250L330 282L356 392L202 512H52L71 429L187 357Z'],
    ['other',106,322,'M0 349L79 322L140 350L92 454H0Z'],
    ['head',161,269,'M0 198L118 147L181 195L223 186L230 270L165 354L100 403L0 338Z']
  ],
  [ // frost sorceress
    ['left',178,164,'M0 30H128L141 106L194 136L171 198L110 282L114 375L0 339Z'],
    ['right',345,225,'M300 238L341 208L370 186L389 146L415 146L448 166L458 219L512 212V512L376 394L334 330Z'],
    ['hair',251,109,'M225 77L365 3L512 32V212L476 212L462 193L440 151L406 140L339 199L273 159Z'],
    ['dress',253,255,'M0 334L130 306L240 231L318 266L414 400L405 512H0Z']
  ],
  [ // crystal butterfly
    ['l',243,241,'M0 0H178L187 113L243 223L239 256L8 289Z'],
    ['r',281,241,'M366 0H512V289L279 255L281 212L321 128L349 109Z'],
    ['ll',241,267,'M0 218L245 251L216 512H0Z'],
    ['rr',282,267,'M512 224L280 247L303 512H512Z']
  ],
  [ // armored bear
    ['left',117,205,'M0 170L67 138L144 210L133 268L127 285L102 319L77 343H0Z'],
    ['right',392,191,'M354 186L442 149L512 207V385L445 393L401 415L353 396L331 369L328 322L363 253Z'],
    ['foot',163,334,'M0 350L142 287L219 310L209 512H0Z'],
    ['heel',343,346,'M292 324L379 309L512 352V512H329Z'],
    ['head',232,169,'M141 106L200 54L290 52L300 144L255 222L174 229L123 183Z']
  ],
  [ // nine-tail fox
    ['paw',210,331,'M103 466L177 352L181 309L244 315L280 366L235 512H93Z'],
    ['other',93,360,'M0 381L91 324L132 375L76 484H0Z'],
    ['ear',128,295,'M0 185L144 175L189 211L182 263L148 318L106 324L64 378H0Z'],
    ['fan',240,254,'M12 213V0H512V142L466 211L373 167L255 279L173 198Z'],
    ['plume',271,261,'M251 233L364 141L480 109L512 45V303L424 302L363 284L275 278Z'],
    ['silk',304,280,'M289 259L410 241L512 247V427L408 399L350 334Z']
  ],
  [ // obsidian scorpion
    ['sting',345,192,'M175 0H512V195L398 213L340 173L350 145L299 139L222 151Z'],
    ['left',128,288,'M0 249L117 247L162 300L165 368L140 512H0Z'],
    ['right',348,326,'M213 402L291 348L347 288L407 313L411 495L281 512H205Z'],
    ['legs',392,247,'M376 237L440 188L512 203V426L414 409Z']
  ],
  [ // lantern
    ['left',150,127,'M0 0H145L119 203L169 249L115 366L0 481Z'],
    ['right',377,171,'M385 0H512V435L338 439L276 324L375 234Z'],
    ['tassel',211,302,'M52 381L138 298L185 274L223 291L314 410V512H41Z']
  ],
  [ // bat
    ['l',172,275,'M0 0H204L195 166L160 192L187 285L139 315L0 340Z'],
    ['r',293,271,'M247 0H512V403L307 361L270 306L288 213L253 168Z'],
    ['feet',224,347,'M94 317L201 326L294 347L280 478H72Z']
  ],
  [ // bull
    ['left',143,185,'M0 79L67 140L167 164L143 212L124 251L89 269L75 305L51 337H0Z'],
    ['right',391,185,'M333 167L448 35L512 57V358L415 351L368 324L351 269Z'],
    ['head',215,155,'M58 0H319L328 84L270 156L224 190L134 207L67 143Z'],
    ['foot',157,326,'M0 344L110 260L196 307L213 512H0Z'],
    ['heel',339,324,'M286 297L368 305L489 382L488 512H332Z']
  ],
  [ // phoenix
    ['head',250,176,'M176 0H350L330 109L286 128L302 179L233 176L188 151Z'],
    ['left',210,202,'M0 0H164L187 109L171 160L218 194L223 236L163 277L133 262L0 273Z'],
    ['right',302,197,'M313 0H512V243L406 245L374 263L338 286L295 238L316 144Z'],
    ['stream',215,310,'M0 246L174 278L217 297L215 358L338 512H0Z'],
    ['tail',242,343,'M213 313L293 335L403 230L512 224V512H225Z']
  ]
]
export const beastJoints=[
  'M86 198L360 161L417 204L366 287L318 247L254 335L146 295L77 327Z',
  'M128 143L221 112L258 104L335 142L292 200L355 226L314 306L225 277L195 173L156 188Z',
  'M211 195L300 209L297 288L215 286Z',
  'M52 161L147 114L279 87L374 128L417 205L382 256L335 330L378 409L287 388L157 399L134 351L174 211L102 249Z',
  'M82 265L117 184L170 144L244 159L289 186L369 125L417 157L455 232L401 264L452 337L385 330L310 300L208 368L169 308L122 353L75 313Z',
  'M91 281L160 270L327 163L394 199L365 373L317 363L314 318L124 322Z',
  'M125 121L186 79L391 150L313 211L226 314L181 273Z',
  'M124 245L279 230L319 299L248 364L158 313Z',
  'M85 158L225 113L380 125L422 218L325 209L381 344L291 360L207 327L158 374L117 312L179 237Z',
  'M155 172L245 136L348 147L340 228L271 237L271 334L342 329L281 390L196 368L167 312L194 236Z'
]

export function beast(unit,t,gait,ghost,skin=unit.skin){
  const c=this.c,m=unit.motion
  const wave=unit.seed+4.1*t,drift=Math.sin(wave),fold=Math.sin(wave-.9)
  const step=Math.sin(gait)*m.speed,air=Math.cos(gait)*m.speed
  const age=t-m.castAt,leap=pulse(t-m.leapAt,.16,.46)
  const charge=ease(1-unit.timer/(.54*(unit.warningScale??1)))+1-ease(age/.16)
  const strike=pulse(age,.13,.48)
  const swing=smashAge(m,t)
  const lift=ease(swing/.82)*(1-ease((swing-1.15)/.19)),smash=pulse(swing-1.15,.19,.59)
  switch(skin){
    case 6:
      c.translate(-26*leap,-30*leap+air*16)
      this.part('tail',.19*fold+.12*step)
      this.part('leg',-.52*step-.29*leap)
      this.part('other',-.49*step+.42*leap)
      this.part('body')
      this.part('head',.065*air,-12*leap)
      this.part('paw',.47*step+.51*leap)
      break
    case 7:
      c.translate(-22*strike,drift*24-charge*19)
      this.part('hair',.13*fold-.14*m.speed)
      this.part('dress',.14*drift-.18*m.speed)
      this.part('right',.13*fold-.25*charge+.23*strike)
      this.part('body')
      this.part('left',-.09*drift+.49*charge-.24*strike)
      if(!ghost)this.glow(67,135-charge*56,52+43*charge,'#7bdcff',.45+.54*charge)
      break
    case 8: {
      c.translate(0,drift*24-30*leap)
      const flap=Math.sin(t*14+unit.seed)*.29
      this.part('ll',-flap*.69);this.part('rr',flap*.69)
      this.part('l',flap);this.part('r',-flap)
      this.part('body')
      break
    }
    case 9:
      c.translate(-23*smash,18*Math.abs(air)-24*lift+33*smash)
      this.part('foot',.31*step,0,-Math.max(0,step)*30)
      this.part('heel',-.27*step,0,Math.min(0,step)*30)
      this.part('left',.32*step+1.12*lift-.36*smash)
      this.part('body')
      this.part('right',-.33*step-.6*lift+.48*smash)
      this.part('head',.06*drift+.12*lift-.16*smash)
      if(!ghost)this.glow(215,221,100,'#5fcfff',lift*.84)
      break
    case 10: {
      // Hold the tails up while the ice is forming. Both shades strike
      // on the same release frame as the real fox.
      const release=t-(m.releaseAt??m.castAt)
      const gather=Math.max(charge,ease(age/.15)*(1-ease((release+.13)/.13)))
      const swipe=pulse(release+.1,.12,.43)
      c.translate(-27*swipe,13*drift-gather*18)
      this.part('fan',.071*fold+.12*gather)
      this.part('plume',.065*drift-.11*gather)
      this.part('silk',.08*Math.sin(wave+.8)+.09*gather)
      this.part('other',.22*step-.28*swipe)
      this.part('body')
      this.part('paw',-.23*step+.37*swipe-.19*gather)
      this.part('ear',.048*drift+.10*gather-.075*swipe,-12*swipe)
      if(!ghost)this.glow(94,314,76,'#87cdff',.26+.68*gather)
      break
    }
    case 11:
      c.translate(-21*leap,9*air)
      this.part('legs',step*.15)
      this.part('sting',.17*drift-.38*charge+.25*strike)
      this.part('body')
      this.part('left',step*.22+.37*leap)
      this.part('right',-.26*step+.37*leap)
      break
    case 12:
      c.translate(0,22*drift-15*charge)
      c.translate(248,224);c.rotate(.13*fold-.2*strike);c.translate(-248,-224)
      this.part('left',-.22*drift);this.part('right',-.24*fold)
      this.part('tassel',.42*fold)
      this.part('body')
      if(!ghost)this.glow(238,199,163,'#ff7d0b',.16+.64*charge)
      break
    case 13: {
      const flap=Math.sin(t*16+unit.seed)*.43
      c.translate(-24*leap,34*flap-24*leap)
      this.part('l',flap)
      this.part('r',-flap)
      this.part('feet',.24*drift+.31*leap)
      this.part('body')
      break
    }
    case 14:
      c.translate(-21*smash,16*Math.abs(air)-18*lift+31*smash)
      this.part('heel',-.34*step,0,Math.min(0,step)*29)
      this.part('foot',.37*step,0,-Math.max(0,step)*29)
      this.part('left',.32*step+.54*lift)
      this.part('body')
      this.part('head',.052*drift+.23*lift-.14*smash)
      this.part('right',-.38*step-.98*lift+.42*smash)
      break
    case 15: {
      const dive=unit.charge?1:0
      const flap=.25*Math.sin(5.5*t+unit.seed)+charge*.24-.25*strike-.26*dive
      c.translate(-16*dive,19*drift-24*charge)
      this.part('tail',.15*fold-.2*dive)
      this.part('stream',.18*Math.sin(wave-1.8))
      this.part('left',flap)
      this.part('right',-flap)
      this.part('body')
      this.part('head',.065*drift+.14*charge-.21*strike)
      if(!ghost)this.glow(264,231,82,'#ff8b1f',.24+.7*charge)
    }
  }
}
