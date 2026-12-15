// Short envelopes keep overlapping sword strikes and the plucked melody distinct.
export class Sound {
  constructor(settings){this.settings=settings;this.cool={};this.beat=0}
  start(){
    if(!this.ctx){
      const AC=window.AudioContext||window.webkitAudioContext
      if(!AC)return
      this.ctx=new AC()
      const c=this.ctx
      this.music=c.createGain();this.fx=c.createGain()
      const comp=c.createDynamicsCompressor()
      this.music.connect(comp);this.fx.connect(comp);comp.connect(c.destination)
      this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate)
      const data=this.noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
      this.update()
      this.song()
      setInterval(()=>this.song(),460)
    }
    if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
  }
  update(){
    if(!this.ctx)return
    const s=this.settings
    this.music.gain.setTargetAtTime(s.music&&!s.mute?.48:0,this.ctx.currentTime,.06)
    this.fx.gain.setTargetAtTime(s.sfx&&!s.mute?.52:0,this.ctx.currentTime,.05)
  }
  playTone(pitch,to,length,volume,delay=0,shape='sine',out=this.fx,attack=.008){
    const c=this.ctx,t=c.currentTime+delay,env=c.createGain()
    const source=shape==='noise'?c.createBufferSource():c.createOscillator()
    if(shape==='noise'){
      const filter=c.createBiquadFilter()
      source.buffer=this.noise;source.loop=true
      filter.type='bandpass';filter.Q.value=.75
      filter.frequency.setValueAtTime(pitch,t)
      filter.frequency.exponentialRampToValueAtTime(to,t+length*.85)
      source.connect(filter);filter.connect(env)
    }else{
      source.type=shape
      source.frequency.setValueAtTime(pitch,t)
      source.frequency.exponentialRampToValueAtTime(to,t+length*.7)
      source.connect(env)
    }
    env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(volume,t+attack)
    env.gain.exponentialRampToValueAtTime(.0001,t+length)
    env.connect(out);source.start(t);source.stop(t+length+.03)
  }
  song(){
    if(this.trial||!this.ctx || this.ctx.state!=='running'||this.settings.mute||!this.settings.music)return
    const seq=[1,0,0,3,5,6,0,0,5,0,3,0,2,0,0,0,3,0,5,0,6,0,9,8,6,5,0,3,2,0,0,0,
      1,3,0,5,0,6,8,0,9,0,6,0,5,0,0,0,3,2,1,0,3,0,5,0,2,0,1,0,0,0,0,0]
    const n=seq[this.beat%seq.length]
    if(this.beat%8===0){
      const bass=[146.83,110,98,110][Math.floor(this.beat/8)%4]
      this.playTone(bass,bass,4,.096,0,'sine',this.music,.29)
      this.playTone(bass*1.5,bass*1.501,4.5,.06,0,'sine',this.music,.65)
    }
    if(n){
      const f=293.665*Math.pow(2,([0,0,2,4,0,7,9,0,12,14][n])/12)
      this.playTone(f*1.011,f,2.13,.105,0,'triangle',this.music)
      this.playTone(f*2,f*2.003,1.14,.037,0,'sine',this.music)
      this.playTone(f,f,1.83,.027,.32,'sine',this.music)
    }
    this.beat++
  }
  event(id,stage){
    const c=this.ctx
    if(!c||this.settings.mute||!this.settings.sfx||this.cool[id]>c.currentTime)return
    this.cool[id]=c.currentTime+.08
    const tone=(...args)=>this.playTone(...args)
    const whoosh=(a,b,t,v)=>tone(a,b,t,v,0,'noise',this.fx,.025)
    const melody=notes=>notes.forEach((n,i)=>tone(n,n*1.001,1.09,.158,.098*i))
    switch(id){
      case 'tap':tone(810,1120,.19,.066);break
      case 'mirror':tone(980,1540,.3,.09);break
      case 'return':whoosh(3400,480,.29,.23);tone(1240,1175,.37,.077,.16);tone(2350,2349,.26,.028,.17);break
      case 'resonate':melody([880,1175]);break
      case 'xp':tone(1110,1200,.18,.032);break
      case 'countdown':
        whoosh(1250,280,.36,.13)
        tone(298,294,.96,.12,0,'triangle')
        tone(440,1760,1,.115,0,'noise',this.fx,.83)
        break
      case 'start':
        whoosh(2200,240,.33,.18)
        tone(884,880,.68,.13);tone(1178,1175,.51,.065,.025)
        break
      case 'claw':whoosh(1830,130,.23,.11);tone(364,136,.16,.044);break
      case 'river':whoosh(313,1630,.32,.17);tone(184,70,.42,.09);break
      case 'phantom':tone(270,463,.38,.06);tone(549,218,.55,.036,.08);whoosh(840,120,.38,.12);break
      case 'bone':
        for(let j=0;j<5;j++){
          tone(2090-225*j,310,.081,.093,j*.052,'noise')
          tone(380-41*j,73,.14,.069,j*.052)
        }
        break
      case 'wheel':whoosh(437,2290,.32,.15);tone(740,719,.64,.062,.09);tone(1110,730,.53,.039,.16);break
      case 'lycoris':tone(294,587,.18,.072);tone(186,51,.49,.15,.17);tone(1970,90,.43,.16,.17,'noise');break
      case 'moth':tone(880,784,.46,.039);tone(1175,1109,.57,.042,.12);whoosh(1100,460,.78,.097);break
      case 'sacrifice':tone(103,220,.16,.13);tone(197,34,.77,.17,.16);tone(1630,85,.45,.21,.16,'noise');break
      case 'impactFist':whoosh(900,170,.14,.12);break
      case 'knuckle':case 'heavyFist':{
        const heavy=id==='heavyFist'
        tone(180,heavy?39:64,heavy?.32:.16,heavy?.21:.13,0,'sine',this.fx,.003)
        tone(2100,195,.11,.17,0,'noise',this.fx,.002)
        if(heavy)whoosh(350,65,.4,.19)
        break
      }
      case 'kickSweep':whoosh(1530,330,.2,.14);tone(171,92,.11,.062);break
      case 'palm':whoosh(330,1750,.17,.11);tone(246,82,.25,.074);break
      case 'brass':tone(1080,990,.34,.047);tone(544,520,.56,.06);whoosh(2500,120,.18,.11);break
      case 'rock':whoosh(420,63,.51,.21);tone(117,44,.32,.15);tone(1140,93,.24,.1,.04,'noise');break
      case 'bell':{
        for(const [i,f] of [146.83,294,439,725,1020].entries())tone(f*1.02,f,2.08-i*.23,.122/(1+i*.65))
        whoosh(1060,190,.23,.09)
        break
      }
      case 'lion':case 'tiger':
        whoosh(720,81,.54,.21)
        tone(163,47,.43,.059,0,'triangle')
        tone(123,59,.46,.052,.06,'triangle')
        break
      case 'sword':whoosh(3900,470,.32,.12);tone(1810,930,.17,.019);break
      case 'dash':whoosh(580,4200,.39,.34);break
      case 'ice':whoosh(2500,740,.55,.18);tone(1240,2040,.32,.048);break
      case 'chime':melody([990,1320]);break
      case 'shatter':whoosh(5600,760,.54,.32);tone(1750,600,.36,.053);break
      case 'frostcall':melody([740,990,1320,1480]);whoosh(660,2350,.58,.15);break
      case 'screech':tone(420,1180,.72,.072,0,'triangle');whoosh(740,3400,.74,.16);break
      case 'rumble':tone(74,139,.94,.25);whoosh(280,90,.9,.23);break
      case 'gatherThunder':
        tone(92,173,1.24,.23,0,'sine',this.fx,.72)
        tone(320,2500,1.25,.15,0,'noise',this.fx,1.04)
        tone(784,783,.73,.124)
        break
      case 'echoThunder':
        whoosh(3800,110,.28,.29)
        tone(143,54,.26,.18)
        tone(880,881,.35,.072,.04)
        break
      case 'skyfall':
        whoosh(6100,98,.76,.5);tone(139,38,1.22,.32)
        tone(660,62,1.3,.27,.18,'noise')
        break
      case 'arc':whoosh(4100,920,.3,.19);tone(614,160,.28,.051);break
      case 'bolt':whoosh(5500,88,.51,.39);tone(128,45,.44,.21);break
      case 'fire':case 'blast':whoosh(820,69,.8,.46);tone(80,44,.57,.18);break
      case 'whirl':whoosh(130,1200,1.28,.2);break
      case 'hurt':tone(174,41,.28,.24,0,'triangle');whoosh(545,95,.3,.17);break
      case 'level':melody([587,740,880,1175]);break
      case 'learn':melody([740,1175]);break
      case 'swords':melody([294,440,587,880,1175,1480]);whoosh(110,2700,1.33,.32);break
      case 'body':melody([147,220,294,440]);whoosh(900,90,.88,.36);tone(132,45,1.1,.14,.06,'triangle');break
      case 'frost':
        melody([1480,1175,988,740,1760])
        whoosh(3700,480,1.52,.26)
        tone(82,55,1.65,.17)
        tone(440,1760,.6,.09,1.11,'triangle')
        tone(630,5200,.54,.14,1.19,'noise')
        break
      case 'lunar':whoosh(5600,719,.34,.18);tone(1046,523,.42,.079);break
      case 'comet':whoosh(830,88,.49,.23);tone(214,46,.4,.18);tone(2600,448,.18,.11,.04,'noise');break
      case 'glide':whoosh(180,2340,.43,.15);tone(988,1480,.44,.057);break
      case 'sigil':melody([740,1109,1480]);tone(185,183,1.11,.094);break
      case 'refract':tone(988,1976,.21,.076);tone(1760,880,.39,.051,.13);tone(4900,1360,.23,.14,.13,'noise');break
      case 'resonance':tone(587,293,.34,.09);tone(1480,1472,.48,.056);whoosh(1670,81,.28,.15);break
      case 'sleet':
        for(let j=0;j<5;j++){
          tone(2048+j*160,1320,.16,.034,.18+j*.062)
          tone(4370,1230,.13,.077,.18+j*.062,'noise')
        }
        break
      case 'phoenix':
        melody([147,220,294,330,440])
        whoosh(110,980,1.42,.36);tone(87,54,1.65,.17)
        tone(196,784,1.09,.083,.39,'triangle');tone(1840,77,.76,.21,1.43,'noise')
        break
      case 'rain':whoosh(4200,210,.25,.18);tone(780,200,.19,.048);break
      case 'impact':whoosh(3200,55,1.52,.63);tone(154,30,1.4,.4);break
      case 'phase':tone(196,98,2,.25);whoosh(150,620,.85,.19);break
      case 'win':
        if(!stage||stage===1)melody([294,370,440,587,740,880,1175,1480])
        else{
          tone(147,294,1.2,.15,0,'sine',this.fx,.25)
          if(stage===8)whoosh(145,65,1.5,.35)
          else tone(180,stage===5?74:1660,1.13,.23,0,'noise',this.fx,.65)
        }
        break
      case 'ascend':this.ascend(stage);break
      case 'lose':melody([370,294,220,147]);break
    }
  }
  ascend(stage){
    const tone=(...args)=>this.playTone(...args)
    const sweep=(a,b,d,v,t=0)=>tone(a,b,d,v,t,'noise',this.fx,.025)
    const chimes=(notes,interval=.09)=>notes.forEach((f,i)=>{
      tone(f*1.012,f,2.15,.16/(1+i*.18),interval*i)
      tone(f*2.01,f*2,1.45,.04,interval*i+.09)
    })
    switch(stage){
      case 1: // Nine swords
        tone(147,49,1.4,.32);sweep(2300,100,1.1,.36)
        chimes([294,440,587,880,1175,1760],.045)
        break
      case 2: // Ringing gold
        tone(882,880,2.5,.14);tone(1765,1761,1.84,.085)
        chimes([440,659,880,1319],.135)
        break
      case 3: // Shell opening, then two answering bells
        sweep(5400,1000,.28,.24);chimes([1175,1480,1760])
        tone(880,880,1.6,.11,.51);tone(1760,1760,1.3,.064,.7,'sine',this.fx,.15)
        break
      case 4:
        sweep(1000,78,.9,.43);sweep(580,1900,1.14,.28,.34)
        tone(220,880,1.22,.14,0,'triangle');chimes([330,494,659])
        break
      case 5:
        tone(620,66,.7,.21);sweep(1800,90,.48,.34)
        tone(98,587,1.48,.18,.37);sweep(100,2260,.77,.24,.43)
        break
      case 6:
        tone(330,440,1.62,.15);tone(587,440,1.62,.15)
        chimes([147,294,440,587,880],.13)
        break
      case 10:case 7:
        tone(73,72,2.7,.24);sweep(70,840,1.6,.19)
        chimes([220,330,440,659,880,1320],.13)
        break
      case 8:
        sweep(5800,91,.55,.53);tone(174,44,1.36,.31)
        sweep(770,50,1.4,.45,.31);sweep(3900,126,.64,.26,.7)
        tone(1175,1175,1.43,.091,.75)
        break
    }
  }
}
