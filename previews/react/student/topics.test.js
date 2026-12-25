import {coverPose,zoomFrames,studyGestures,locateCover} from './studyMotion.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {topicRows,ratedCard,silhouette} from './topics.js'

const banks={
  'anatomy-year2-2026':[8,54,43,3,32,47],
  'dentistry-anatomy-2026-sem2':[4,20,25,20,26,79],
  'histology-year2-2026':[14,30,26],
  'dentistry-biochemistry-2025-sem4':[83],
  'medicine-biochemistry-2025-sem4':[79],
  'dentistry-pharmacology-2024-sem5':[78],
  'medicine-pharmacology-2024-sem6':[80],
  'medicine-biology-2026-sem2':[47],
  'pharmacy-clinical-pharmacology-2023-sem8':[63],
}
for(const [bank,counts] of Object.entries(banks)){
  test(bank+' has a localized topic and exactly one place for each card',()=>{
    const cards=counts.flatMap((count,i)=>{
      const section=bank.startsWith('dentistry-anatomy')?['I','II','III','IV','V','VI'][i]:i+1
      return Array.from({length:count},(_,j)=>({id:bank+'/'+(counts.length>1?section+'.':'')+(j+1),q:'test '+j}))
    })
    for(const lang of ['ru','en','fr','ar','fa']){
      const rows=topicRows(cards,bank,lang,'fallback')
      assert.deepEqual(rows.flatMap(r=>r.cards.map(c=>c.id)),cards.map(c=>c.id))
      for(const [i,row] of rows.entries()){
        assert.ok(row.name&&row.key!=='other')
        assert.notEqual(row.color,rows[i-1]?.color)
        assert.ok(row.cards.length<=15)
      }
    }
  })
}

test('unmapped questions remain available without a second truncated copy',()=>{
  const cards=[{id:'one',q:'First clause. A'},{id:'two',q:'First clause. B'},{id:'three',q:'Different lead. Longer prompt'}]
  const [row]=topicRows(cards,'new','en','New')
  assert.equal(row.name,'New')
  assert.deepEqual(row.cards.map(c=>c.q),cards.map(c=>c.q))
  assert.ok(row.cards.every(c=>!('preview' in c)))
})

test('miniatures keep the proportions of the prompt without rendering its words',()=>{
  const short=silhouette('Кость как орган.')
  const long=silhouette('Кость как орган. Развитие и рост костей. Классификация костей.')
  assert.ok(short.height<long.height)
  for(const {d,height} of [short,long,silhouette('نص طويل '.repeat(60))]){
    assert.match(d,/^[M0-9 h]+$/)
    assert.ok(height<=34)
  }
})

test('rating moves in order and returns after two other cards without losing the next position',()=>{
  const cards=['a','b','c','d','e'].map(id=>({id}))
  let turn={index:0}
  const indices=[]
  for(const again of [true,true,false,false,false,false,false]){
    turn=ratedCard(cards,turn.index,again,turn.queue,turn.resumeId)
    indices.push(turn.index)
  }
  assert.deepEqual(indices,[1,2,0,1,3,4,0])
})

test('zoom fits the whole card inside both short and tall silhouettes',()=>{
  const page={left:10,top:15,width:350,height:600}
  for(const height of [110,220,340]){
    const target={left:180,top:254,width:150,height}
    const {x,y,scale}=coverPose(target,page)
    assert.ok(page.width*scale<=target.width+.001)
    assert.ok(page.height*scale<=height+.001)
    assert.ok(Math.abs(page.width*scale-target.width)<.001||Math.abs(page.height*scale-height)<.001)
    assert.equal(page.left+page.width/2+x,target.left+target.width/2)
    assert.equal(page.top+page.height/2+y,target.top+target.height/2)
  }
})

test('the row and expanded card stay centered on each other throughout the zoom',()=>{
  for(const left of [18,311])for(const top of [12,620]){
    const cover={left,top,width:51,height:83}
    const page={left:11,top:14,width:368,height:725}
    const frames=zoomFrames(cover,page)
    for(const {row,card} of frames){
      for(const [a,b] of [['left','width'],['top','height']]){
        const axis=a==='left'?'x':'y'
        const from=cover[a]+cover[b]/2+row[axis]
        const to=page[a]+page[b]/2+card[axis]
        assert.ok(Math.abs(from-to)<.001)
      }
      assert.ok(Math.abs(card.scale/row.scale-coverPose(cover,page).scale)<.001)
    }
    assert.equal(frames[0].row.scale,1)
    assert.equal(frames[0].row.opacity,1)
    assert.equal(frames.at(-1).card.scale,1)
    assert.equal(frames.at(-1).card.opacity,1)
  }
})

test('returning to a visible card preserves both scroll offsets, even near the viewport edge',()=>{
  const row={scrollLeft:122,getBoundingClientRect:()=>({left:12,right:378,width:366})}
  const box={left:77,right:130,width:53,top:7,bottom:73,height:66}
  const cover={parentElement:row,getBoundingClientRect:()=>box}
  const map={scrollTop:1519,querySelector:()=>cover,getBoundingClientRect:()=>({top:0,bottom:844,height:844})}
  for(const left of [122,-122]){
    row.scrollLeft=left
    locateCover(map,0)
    assert.deepEqual([map.scrollTop,row.scrollLeft],[1519,left])
  }
  Object.assign(box,{left:441,right:494})
  locateCover(map,1)
  assert.ok(row.scrollLeft>0)
  assert.equal(map.scrollTop,1519)
})

test('Study handles pinch without taking over vertical or horizontal scrolling',()=>{
  const node=new EventTarget()
  let closed=0
  const stop=studyGestures(node,()=>closed++)
  function blocked(type,properties){
    const e=Object.assign(new Event(type,{cancelable:true}),properties)
    node.dispatchEvent(e)
    return e.defaultPrevented
  }
  for(const deltaY of [18,-18]){
    assert.equal(blocked('wheel',{deltaY,ctrlKey:false}),false)
    assert.equal(blocked('wheel',{deltaY,ctrlKey:true}),true)
  }
  assert.equal(closed,1)
  const fingers=x=>({touches:[{clientX:0,clientY:0},{clientX:x,clientY:0}]})
  assert.equal(blocked('touchmove',{touches:[{}]}),false)
  blocked('touchstart',fingers(100))
  assert.equal(blocked('touchmove',fingers(125)),true)
  assert.equal(closed,1)
  assert.equal(blocked('touchmove',fingers(74)),true)
  assert.equal(closed,2)
  assert.equal(blocked('gesturestart',{}),true)
  stop()
  assert.equal(blocked('wheel',{deltaY:-18,ctrlKey:true}),false)
})

test('demo highlights stay on the selected Anatomy cards in every language',()=>{
  const keys=['2.22','2.23','2.24','2.25','2.26','2.38','3.29','3.30']
  for(const lang of ['ru','en','fr','ar','fa']){
    for(const bank of ['anatomy-year2-2026','histology-year2-2026']){
      const cards=keys.map(key=>({id:bank+'/'+key,q:lang}))
      const highlighted=topicRows(cards,bank,lang,'').flatMap(row=>row.cards)
        .filter(card=>card.highlighted).map(card=>card.id.split('/').pop())
      assert.deepEqual(highlighted,bank.startsWith('anatomy')?['2.23','2.24','2.25','2.38','3.29']:[])
    }
  }
})

test('Russian exams group by the delivered list even when read in another language',()=>{
  const lists=[
    ['anatomy-year2-2026',[7,47,41,4,29,40],{'4.4':'4.4','5.27':'5.29','5.29':'5.29','6.33':'6.40','6.40':'6.40'}],
    ['histology-year2-2026',[14,30,26],{'3.4':'3.4','3.5':'3.12','3.13':'3.19','3.20':'3.26'}],
  ]
  for(const [bank,counts,targets] of lists){
    const cards=counts.flatMap((count,i)=>Array.from({length:count},(_,j)=>({id:bank+'/ru/'+(i+1)+'.'+(j+1)})))
    for(const lang of ['ru','en','fr','ar','fa']){
      const rows=topicRows(cards,bank,lang,'')
      assert.deepEqual(rows.flatMap(r=>r.cards.map(c=>c.id)),cards.map(c=>c.id))
      for(const row of rows){
        assert.ok(row.name&&row.key!=='other'&&row.cards.length>=2)
        for(const card of row.cards){
          const expected=targets[card.id.split('/').pop()]
          if(expected)assert.equal(row.key,expected)
        }
      }
    }
  }
  const bank='anatomy-year2-2026'
  assert.equal(topicRows([{id:bank+'/6.40'}],bank,'ru','')[0].key,'6.47')
})
