// Times are in seconds. The pose is sampled directly so that hiding the menu
// or skipping a frame never produces a large integration step.
const tau = Math.PI*2
const {sin,cos} = Math
const smooth = k => {
  const s = Math.max(0,Math.min(1,k))
  return s*s*(3-2*s)
}

const liftAt=age=>smooth(age/.88)*(1-smooth((age-1.06)/1.68))
const gleamAt=age=>smooth((age-.28)/.57)*(1-smooth((age-.9)/1.24))

export function summitPose(t,calledAt=-Infinity,auto=true){
  const phase=t*tau/8
  const breath=sin(phase*2-.5)
  const tilt=sin(phase+.2)
  const automatic=auto?(t+.15)%8:-1
  const since=t-calledAt
  // A touch can arrive mid-swing. Blend from the current pose and never
  // reset the head, wrist or hanging ornaments to their resting positions.
  const reach=liftAt(since),spark=gleamAt(since)
  const lift=liftAt(automatic)*(1-reach)+1.42*reach
  const flash=gleamAt(automatic)*(1-spark)+spark
  const rise=liftAt(automatic)*(1-reach)+reach
  return {
    breath,phase,flash,lift,
    lean:.012*tilt-.016*lift,
    heave:-3.15*breath-2.1*lift,
    nod:.026*sin(phase*2-.9)-.039*lift,
    shoulder:.018*sin(phase*2-.1)+.098*lift,
    elbow:.015*sin(phase*2-.52)+.057*lift,
    wrist:.024*sin(phase*2-1.2)+.122*lift,
    wind:1+.27*sin(phase*2-1.3)+.47*rise
  }
}

// Integrate the tangent of a suspended strip in 3D, from its fixed seam
// outwards. Each joint inherits the same gust a little later than its parent.
// Rotating a link out of the page shortens its projection without stretching it.
export function drape(length,count,pose,bend,delay,offset){
  const {phase,wind}=pose
  const links=[{x:0,y:0,z:0}],step=length/count
  let x=0,y=0,z=0
  for(let j=0;j<count;j++){
    const u=(j+.5)/count
    const wave=3*phase-u*delay+offset
    const gust=.61*sin(wave)+.26*sin(5*phase-u*delay*1.73+offset)+.46*sin(phase*2-u*2.7)
    const amount=bend*wind*(.18+.82*smooth(2*u))
    const pitch=amount*gust
    const yaw=amount*.7*cos(wave+.65)
    x+=step*cos(pitch)*cos(yaw)
    y+=step*sin(pitch)*cos(yaw)
    z+=step*sin(yaw)
    links.push({x,y,z})
  }
  return links
}
