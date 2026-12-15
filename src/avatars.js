import {pulse,ease} from './motion.js'

const {sin,cos}=Math
// The three new textures are registered to the same 512-unit cell as the
// sword cultivator. Each outline and joint follows its own painted silhouette.
export const playerParts={
  frost:{
    parts:[
      ['tassel',74,279,'M5 338L43 296L63 283L74 277L89 276L76 306L60 351H8Z'],
      ['hair',290,108,'M279 49L400 0H512V165L426 160L401 152L378 133L346 135L328 145L316 116L300 146L269 132Z'],
      ['arm',202,183,'M0 137L151 121L184 146Q235 156 224 202L199 248L145 276L98 263L85 279L60 340H0Z'],
      ['sleeve',324,181,'M296 155L306 112L320 112L334 143L372 126L407 172L512 152V270L449 244L429 249L415 246L395 249L369 248L353 234L349 222L310 202L318 178Z'],
      ['sash',300,247,'M292 224L332 222L371 241L397 251L468 225L512 249V328L451 309L418 294L374 288L337 302L307 272Z'],
      ['boot',167,403,'M82 468L136 402L173 387L188 401L166 455L124 512H62Z'],
      ['robe',276,246,'M0 298L189 255L237 249L280 232L325 222L410 241L512 230V512H0Z']
    ],
    overlap:'M291 225L325 230L363 274L327 286L290 264Z M169 167L218 153L259 191L328 145L354 170L339 206L312 209L309 234L336 265L303 306L239 301L214 270L255 224L217 186L190 212Z M280 94H313V134H280Z'
  },
  body:{
    parts:[
      ['head',222,102,'M164 40L185 20H254L252 62L242 74L233 88L218 110L196 124L166 85Z'],
      ['shin',114,315,'M77 318Q102 330 127 306L141 300L151 326L169 339L190 360L186 430H126L70 336Z'],
      ['arm',160,131,'M0 59L150 83Q201 94 181 149L155 166L112 183L63 201H0Z'],
      ['sleeve',321,93,'M309 21L381 0H512V94L408 92L385 145L342 136L328 112L341 77Z'],
      ['hair',311,204,'M300 200L354 176L410 127L512 101V209L383 252L318 221L292 224Z'],
      ['train',297,271,'M281 260L346 232L376 252L512 185V334L402 297L321 293Z'],
      ['boot',334,403,'M306 417L337 407L353 389L376 408L447 512H330L296 429Z'],
      ['robe',200,268,'M168 193L188 213L222 228L221 281L189 334L150 328L130 338L0 352V206Z']
    ],
    overlap:'M184 86L226 73L245 84L217 119L198 118Z M77 295L133 282L143 316L119 324L82 324Z M119 112L170 95L209 117L181 150L131 155Z M307 58L324 50L339 78L329 116L293 123Z M145 220L202 226L242 245L325 246L305 288L249 269L188 311L161 288Z M300 392L330 381L356 386L349 414L313 422Z'
  },
  phoenix:{
    parts:[
      ['hair',255,87,'M229 83L258 19L369 0H512V128L444 130L409 154L368 155L339 155L335 102L310 118L303 103L282 128L264 135L251 114Z'],
      ['arm',182,182,'M0 77L144 74L143 135L185 143L217 177L217 209L175 232L142 269L100 287L93 304L49 304L32 349L0 337Z'],
      ['sash',349,177,'M339 168L373 156L414 157L458 132L512 123V222L431 197L376 191L350 180Z'],
      ['train',332,280,'M317 251L354 227L512 233V434L451 395L405 355L361 313L324 302Z'],
      ['sleeve',319,189,'M313 144L362 154L475 124L512 125V247L391 245L350 224L313 230L303 185Z'],
      ['boot',142,407,'M0 482L123 399L153 404L173 421L124 512H0Z'],
      ['robe',270,244,'M29 298L195 232L243 242L294 229L390 242L512 231V512H0Z']
    ],
    overlap:'M144 168L190 146L209 157L217 193L187 214L147 194Z M219 71H350L347 142L310 143L283 133H225Z M302 161L333 164L354 197L334 212L299 201Z M214 246L260 215L297 228L318 273L271 289L224 282Z'
  }
}

function pivot(c,x,y,a){
  c.translate(x,y);c.rotate(a);c.translate(-x,-y)
}
export function drawAvatar(actor,m,t,gait,ghost){
  if(m.school==='frost')return drawMage(actor,m,t,gait,ghost)
  if(m.school==='body')return drawMonk(actor,m,t,gait,ghost)
  drawDemon(actor,m,t,gait,ghost)
}

function drawDemon(actor,m,t,gait,ghost){
  const c=actor.c,age=t-(m.moveAt??-9),ult=t-m.ultAt,run=m.speed
  const rise=ease(ult/.33)*(1-ease((ult-1.39)/.32))
  const release=pulse(ult-1.47,.22,.64),dash=pulse(t-m.dashAt,.046,.32)
  const ready=ease((t-m.readyAt+.18)/.18)*(1-dash)
  const claw=m.move==='claw'?pulse(age,.064,.29):0
  const gather=['flame','prison','curse','sacrifice'].includes(m.move)?pulse(age,.114,.46):0
  const spread=['venom','wheel','embers'].includes(m.move)?pulse(age,.129,.52):0
  const cast=['bones','river','specter'].includes(m.move)?pulse(age,.087,.39):0
  const thrust=cast+.83*claw+release
  const wind=sin(t*4.7+gait*.21),breath=sin(t*3.61)
  const drift=.105*wind-.15*run+.13*m.vertical-.26*dash
  c.translate(18*ready-25*dash-32*thrust,10*breath-45*rise+21*release-15*spread-11*run)
  pivot(c,252,256,-.11*run-.21*dash+.072*ready-.12*thrust+.1*gather)
  actor.part('hair',drift*.52-.11*rise+.038*thrust)
  actor.part('sash',drift-.14*gather+.07*sin(t*6))
  actor.part('train',drift*.71-.08*spread+.08*cos(t*4)-.16*rise)
  c.save()
  pivot(c,270,244,.032*wind+.068*run+.061*dash+.054*thrust)
  actor.part('boot',-.032*breath+.085*run*sin(gait)-.065*dash)
  actor.part('robe')
  c.restore()
  actor.part('sleeve',.042*breath-.16*spread+.086*run-.13*thrust-.24*rise+.13*release)
  actor.part('body')
  const lift=.22*ready+.33*gather+.38*rise+.12*spread
  const swing=.033*breath+lift-.21*claw-.15*release-.27*sin(m.aim||0)*cast+.09*dash
  const dx=ready*5-7*thrust
  actor.part('arm',swing,dx,0)
  if(ghost)return
  c.translate(dx,0);pivot(c,actor.rig.arm.px,actor.rig.arm.py,swing)
  const glow=Math.min(1,lift*2+thrust)
  actor.glow(88,155,35+81*glow,'#ff183e',.41+.44*glow)
  actor.glow(88,155,18+18*glow,'#ffbf72',.82)
}

// The monk transfers weight from the rear leg to the leading fist. The knee
// and shin share a transform so the boot stays attached during a roundhouse.
function drawMonk(actor,m,t,gait,ghost){
  const c=actor.c,age=t-m.moveAt,move=m.move,run=m.speed
  const charge=t-m.ultAt,dash=pulse(t-m.dashAt,.046,.26)
  const raise=ease(charge/.27)*(1-ease((charge-1.49)/.23))
  const slam=pulse(charge-1.52,.21,.56)
  const breath=sin(t*3.9),step=sin(gait)
  const active=age>=0&&age<.62
  const kick=active&&move==='kick'?
    pulse(age,.086,.185)+pulse(age-.18,.08,.186)+(m.thirdKick?pulse(age-.36,.08,.21):0):0
  const stomp=active&&move==='quake'?pulse(age,.07,.148):0
  const land=active&&move==='quake'?pulse(age-.1,.06,.29):0
  const guard=active&&['post','bell','iron','roar'].includes(move)?pulse(age,.086,.4):0
  const cast=active&&['palm','fist','tiger','hammer','pull'].includes(move)
  const swing=cast?pulse(age,.075,.31)*(m.heavy?1.25:1):0
  const ready=ease((t-m.readyAt+.18)/.18)*(1-raise)*(1-dash)
  const drift=.086*sin(5.5*t+gait*.25)-.19*run+.13*m.vertical-.27*dash
  // Draw in local coordinates facing left. Draw rear limbs before the trunk.
  c.translate(31*ready-41*swing-37*dash-17*kick,6*breath-16*run*step**2-58*stomp
    +29*land-23*raise+34*slam-27*kick+9*guard)
  pivot(c,256,273,.139*ready-.169*swing-.105*run-.29*dash+.16*kick+.1*raise-.19*slam)
  actor.part('hair',drift-.19*raise+.12*swing)
  actor.part('train',drift+.06*cos(t*6)-.14*raise+.09*kick)
  actor.part('boot',.134*run*step-.19*dash-.18*stomp+.2*land-.08*swing)
  actor.part('sleeve',.045*breath-.22*guard-.13*swing-.21*raise+.16*slam-.17*kick)
  c.save()
  pivot(c,200,268,.12*run*cos(gait)-.058*swing+.18*stomp-.14*land+.24*kick)
  actor.part('shin',.1*run*step+1.18*kick-.18*stomp+.28*land-.21*dash)
  actor.part('robe')
  c.restore()
  actor.part('body')
  actor.part('head',.023*breath+.074*swing-.086*ready-.088*raise+.09*slam)
  const angle=.026*breath+.23*swing-.14*ready+.22*guard+.22*raise-.28*slam+.12*dash
  const dx=29*ready+18*guard-13*swing
  actor.part('arm',angle,dx)
  if(ghost)return
  c.translate(dx,0);pivot(c,160,131,angle)
  actor.glow(44,160,38+68*ready+75*swing+38*raise,'#ffa222',.13+.39*ready+.48*swing+.23*raise)
  if(swing>.01)actor.glow(44,160,51,'#ffef9c',.68*swing)
}

const colors={thunder:'#ce84ff',meteor:'#ff9941',lotus:'#ff5638',vortex:'#a171ff',circle:'#ffcd57',prism:'#72ffe1'}
function drawMage(actor,m,t,gait,ghost){
  const c=actor.c,run=m.speed,age=t-(m.spellAt??-9),spell=m.spell
  const dash=pulse(t-m.dashAt,.058,.35),ult=t-m.ultAt
  const float=ease(ult/.38)*(1-ease((ult-1.4)/.44))
  const release=pulse(ult-1.49,.22,.63)
  const lift=pulse(age,.12,.43),cast=pulse(age,.07,.31)
  const overhead=['thunder','meteor','rain'].includes(spell)
  const wide=['snow','circle','lotus','trail','vortex'].includes(spell)
  const ready=ease((t-m.readyAt+.16)/.16)*(1-dash)
  const breath=sin(t*3.12),wind=sin(t*4.4+gait*.15)
  // The rear hand holds the seal. A raised staff calls down a strike, an
  // outward sweep lays a field, and the crystal thrust follows the shot.
  const thrust=overhead||wide?0:cast
  const tilt=.42-.42*sin(m.aim||0)
  const angle=.044*wind+.13*dash+.69*float-.33*release+.2*ready+
    (overhead?.98*lift:wide?.58*lift-.24*pulse(age-.12,.11,.31):tilt*cast)
  const drift=.047*wind-.146*run+.067*m.vertical-.21*dash-.1*float
  c.translate(15*ready-28*thrust-19*dash,9*breath-15*run-44*float+18*release-12*lift)
  pivot(c,263,258,-.122*run-.24*dash+.09*ready+.092*float-.093*thrust)
  actor.part('hair',drift+.075*lift)
  c.save()
  pivot(c,276,246,.053*wind+.11*run+.12*dash+.052*float)
  actor.part('boot',-.088*breath+.14*run*sin(gait)-.056*dash)
  actor.part('robe')
  actor.part('sash',.066*cos(t*4.4)-.09*run-.12*float)
  c.restore()
  actor.part('sleeve',.036*breath-.16*lift-.29*float+.17*release+.1*run)
  actor.part('body')
  const dx=13*ready-9*thrust
  actor.part('arm',angle,dx)
  c.translate(dx,0);pivot(c,202,183,angle)
  actor.part('tassel',-angle*.77+.15*wind+.21*run-.21*dash)
  if(ghost)return
  const color=age<.45&&colors[spell]||'#52dfff'
  actor.glow(34,265,46+59*ready+63*lift+78*float,color,.53+.28*lift+.18*float)
  if(lift||ready)actor.glow(34,265,43,'#e8ffff',lift+.64*ready)
}
