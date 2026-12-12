import {pupilRadius} from './models.js'

const circle=2*Math.PI

// Keep the iris markings registered as the opening changes. Only the inner
// ends of the fibers travel with the pupil. The limbus stays fixed.
export function iris(canvas){
  const ctx=canvas.getContext('2d')
  return {
    draw(light,dark){
      const size=Math.min(canvas.width,canvas.height)/224
      const r=pupilRadius(light), strength=light/100
      const ink=dark?'#eff4ff':'#183457', blue=dark?'#88c6ff':'#154f91'
      const gold=dark?'#ffc18d':'#aa4a1f'
      ctx.setTransform(1,0,0,1,0,0)
      ctx.clearRect(0,0,canvas.width,canvas.height)
      ctx.setTransform(size,0,0,size,canvas.width/2,canvas.height/2)
      const disc=(x,y,radius,fill)=>{
        ctx.beginPath()
        ctx.arc(x,y,radius,0,circle)
        ctx.fillStyle=fill
        ctx.fill()
      }
      const ring=(radius,color,width,opacity)=>{
        ctx.beginPath()
        ctx.arc(0,0,radius,0,circle)
        ctx.strokeStyle=color
        ctx.globalAlpha=opacity
        ctx.lineWidth=width
        ctx.stroke()
      }
      const wash=ctx.createRadialGradient(0,0,r,0,0,100)
      wash.addColorStop(0,dark?'#32291e':'#c4986d')
      wash.addColorStop(.24,dark?'#4c5856':'#dfd7af')
      wash.addColorStop(.6,dark?'#264862':'#b0cbd2')
      wash.addColorStop(.91,dark?'#20364a':'#83a2b3')
      wash.addColorStop(1,dark?'#131a21':'#273e58')
      ctx.globalAlpha=1
      disc(0,0,100,wash)
      let seed=873
      const random=()=>((seed=seed*16807%2147483647)/2147483647)
      ctx.save()
      for(let i=0;i<480;i++){
        ctx.rotate(circle/480)
        const start=r+random()*7
        const end=98-random()*13
        const bend=4*Math.sin(i*circle*23/480)+random()*3
        const middle=start+(end-start)*(.24+.08*Math.sin(i*circle*15/480))
        ctx.beginPath()
        ctx.moveTo(start,0)
        ctx.bezierCurveTo(middle,-bend,middle+3,bend,end,random()*2)
        ctx.lineWidth=.25+random()*1.25
        ctx.strokeStyle=i%3===0?'#fff9e6':i%3===1?ink:blue
        ctx.globalAlpha=.12+random()*.46
        ctx.stroke()
      }
      ctx.restore()
      // Emphasize radial fibers in dim light and the sphincter in bright light.
      ctx.save()
      for(let i=0;i<36;i++){
        ctx.rotate(circle/36)
        ctx.beginPath()
        ctx.moveTo(r+7,0)
        ctx.quadraticCurveTo((r+94)/2,2,94,0)
        ctx.lineWidth=1.6
        ctx.strokeStyle=blue
        ctx.globalAlpha=.87*(1-strength)
        ctx.stroke()
      }
      ctx.restore()
      ring(100,ink,1.3,.8)
      ring(r+4,gold,6,.18+.78*strength)
      ring(r+8,ink,.7,.5)
      ctx.globalAlpha=1
      disc(0,0,r,'#0a111c')
      const glint=3+strength*6
      ctx.globalAlpha=.7+strength*.24
      disc(-28,-33,glint,'white')
      disc(-17,-43,glint*.37,'white')
    }
  }
}
