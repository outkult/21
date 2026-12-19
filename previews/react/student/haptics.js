// One short pulse per committed action. No timers, sound or event interception.
const duration={tab:5,rating:8,ticket:12}
const lastPulse=new WeakMap()

export function haptic(action,nav=globalThis.navigator,doc=globalThis.document,now=performance.now()){
  if(!Object.hasOwn(duration,action) || doc?.hidden)return
  if(!nav || now-(lastPulse.get(nav)??-Infinity)<500)return
  try{
    if(typeof nav?.vibrate==='function'){
      if(nav.vibrate(duration[action])!==false)lastPulse.set(nav,now)
      return
    }
    // Some touch WebKit versions give a native switch tick during a user
    // gesture. Others ignore synthetic activation. Never cover a real control.
    if(!doc || !nav?.maxTouchPoints || nav.userActivation?.isActive===false)return
    const input=doc.createElement('input')
    if(!('switch' in input))return
    input.type='checkbox'
    input.switch=true
    input.tabIndex=-1
    const label=doc.createElement('label')
    label.hidden=true
    label.append(input)
    doc.body.append(label)
    try{label.click();lastPulse.set(nav,now)}finally{label.remove()}
  }catch{
    // Browser policy or device settings can deny feedback.
  }
}
