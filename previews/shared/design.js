import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {parseSync} from 'vite'
import postcss from 'postcss'

// These controls have a dedicated interaction (wheel, toolbar, slider, etc.).
// Any ordinary action belongs to CardActions, even inside a failure branch.
const buttonGroups=new Set(['status-detail','subject-years','scale','settings-title','month',
  'diagram-tools','revision-switch','revision-actions','iteration-list'])
const buttonStyles=new Set([
  'status-icon','review-chat','review-back','review-row','review-save','subject-program-step',
  'subject-exam','subject-picker','iteration-back','group-name','diaphragm','related-lesson',
  'ticket-question','group-cancel','schedule-settings','settings-row','back','date-line',
  'date-toggle','slide','fd-gtab-tab'
])
const fieldGroups=new Set(['composer','review-editor','revision-actions','scale','diagram-tools'])
const owned=/^--(?:paper|ink|muted|surface|wash|line|leaf|on-leaf|pencil|ui|ui-body|book|reader-.+|card-radius|card-shadow|card-resize|answer-action|corner-.+|pill|tap|press-ease|action-height|action-type|action-gap|pad|rail-inset|danger|destructive|scrim|(?:approval|revision)-(?:ink|fill)|verdict-contrast)$/

function checkSeparators(file,source){
  if(/[\u00b7\u2022]|&(?:middot|bull|#183|#8226|#xb7|#x2022);/iu.test(source))
    throw Error(file+': use spacing or natural wording instead of dot separators')
}

export function checkDesign(file,source){
  checkSeparators(file,source)
  function reject(message){throw Error(file+': '+message)}
  if(file.endsWith('.css')){
    postcss.parse(source).walkDecls(({prop,value,parent})=>{
      if(parent.selectors?.some(s=>/\.(?:study-(?:focus|stack|layer|content|body|heading)|question-band|card-answer|card-side|topic-(?:prompt|back|heading))(?:\s+(?:h[12]|bdi))?$/.test(s))){
        if(/^overflow(?:-[xy])?$/.test(prop)&&/\b(hidden|clip|auto|scroll)\b/.test(value))
          reject('scroll the whole card on .pages and keep the swipe path clear')
        if(prop.endsWith('line-clamp')||prop==='text-overflow'&&value==='ellipsis')
          reject('wrap card text instead of truncating it')
      }
      if(owned.test(prop))reject('move '+prop+' to shared/layout.css')
      if(/^(color|background(-color)?|border-color)$/.test(prop) && /^(#|rgb|oklch|light-dark\(#|white$|black$)/i.test(value))
        reject('use a shared color for '+prop+' '+value)
      if(/^font(-family)?$/.test(prop) && /system-ui|serif|Helvetica|Georgia/.test(value))
        reject('use a shared type token')
    })
    return
  }
  const {program,errors}=parseSync(file,source)
  if(errors.length)reject(errors[0].message)
  const deck=file==='expert/Review.jsx'||file==='student/StudyCard.jsx'
  const imports=deck&&program.body.find(node=>node.source?.value==='../CardStack')?.specifiers
  const stack=imports&&imports.find(spec=>spec.type==='ImportDefaultSpecifier')?.local.name
  const frame=imports&&imports.find(spec=>spec.imported?.name==='CardDeck')?.local.name
  let usesStack=false
  function inspect(node,group=false,field=false,inDeck=false){
    if(!node || typeof node!=='object')return
    if(node.type==='JSXElement'){
      const {name,attributes}=node.openingElement
      const tag=name.name
      if(frame&&tag===frame)inDeck=true
      if(stack&&tag===stack&&inDeck)usesStack=true
      const cls=attributes.find(a=>a.name?.name==='className')?.value
      const classes=String(cls?.value??'').split(' ')
      if(tag==='main')reject('use ReaderScreen')
      if(tag==='article' && !classes.includes('turn'))reject('use ReaderCard')
      if(tag==='progress')reject('use the shared loading state')
      if(tag==='button' && !group && file!=='Globe.jsx' && !classes.some(c=>buttonStyles.has(c)))
        reject('use CardActions or a styled control')
      if(['input','select','textarea'].includes(tag) && !field && !classes.includes('reader-field'))
        reject('use a shared reader field')
      if(tag==='SmoothButton' && !cls && !attributes.some(a=>a.name?.name==='variant'))
        reject('use a shared action instead of an unstyled button')
      if(classes.includes('reader-card') || classes.includes('action') || classes.includes('review-verdict'))reject('use the shared component')
      group=group||classes.some(c=>buttonGroups.has(c))
      field=field||classes.some(c=>fieldGroups.has(c))
    }
    for(const child of Object.values(node))inspect(child,group,field,inDeck)
  }
  inspect(program)
  if(deck&&!usesStack)reject('use the shared CardStack inside CardDeck for both Expert and Study')
}

export function checkReader(){
  const root=new URL('../react/',import.meta.url)
  for(const dir of [root,new URL('../shared/',root),new URL('../../assets/',root)]){
    if(!existsSync(dir))continue
    for(const file of readdirSync(dir,{recursive:true})){
      if(!/\.(?:jsx?|tsx?|html|css)$/.test(file)||file.endsWith('.test.js'))continue
      checkSeparators(file,readFileSync(new URL(file,dir),'utf8'))
    }
  }
  for(const file of readdirSync(root,{recursive:true})){
    if(!/\.(jsx|tsx|css)$/.test(file))continue
    if(file!=='paper/Arm.jsx' && /^(paper|smoothui)\//.test(file))continue
    if(['ReaderCard.jsx','CardActions.jsx'].includes(file))continue
    checkDesign(file,readFileSync(new URL(file,root),'utf8'))
  }
}
