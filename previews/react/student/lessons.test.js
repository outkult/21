import assert from 'node:assert/strict'
import test from 'node:test'
import {lessonCopy,lessonEntries,lessonOf,recallMode,anatomySuggestions} from './lessons.js'
import {matchQuestions} from '../../shared/matching.js'

test('a course number wins over prompts containing the same digits',()=>{
  const rows=['3.5','5.3'].map(id=>({id:'anatomy-year2-2026/'+id,q:'Topic '+id,a:id,terms:[id]}))
  assert.equal(matchQuestions(rows,'5.3').answer,'5.3')
  assert.equal(matchQuestions(rows,'3.5').answer,'3.5')
})

test('illustrations belong only to their subject and reopen in every student language',()=>{
  assert.deepEqual(lessonEntries({bank:'other',lang:'ru'}),[])
  for(const lang of ['en','ru','fr','ar']){
    const rows=lessonEntries({bank:'anatomy-year2-2026',lang})
    for(const row of rows){
      const key=lessonOf({cardId:row.id})
      assert.equal(row.q,lessonCopy(lang)[key])
      assert.equal(matchQuestions(rows,row.q).cardId,row.id)
    }
    assert.equal(lessonOf(matchQuestions(rows,'Проверь меня')),'recall')
    assert.equal(lessonOf(matchQuestions(rows,'предплечье')),'arm')
    assert.equal(lessonOf(matchQuestions(rows,'локоть')),'elbow')
    assert.equal(lessonOf(matchQuestions(rows,'зрачок')),'pupil')
    assert.equal(anatomySuggestions({cardId:'anatomy-year2-2026/2.23'},lang)[0],lessonCopy(lang).elbow)
    assert.equal(anatomySuggestions({cardId:'6.27'},lang)[0],lessonCopy(lang).pupil)
    const histology=lessonEntries({bank:'histology',lang})
    assert.equal(lessonOf(matchQuestions(histology,lessonCopy(lang).cells)),'cells')
    assert.equal(matchQuestions(histology,lessonCopy(lang).arm).cardId,undefined)
  }
})

test('recall reveals in place or as a reply to a typed attempt, never both',()=>{
  const challenge={id:4,cardId:'illustration/recall'}
  const answer={id:5,cardId:'illustration/diaphragm'}
  assert.equal(recallMode(challenge,null,4),'question')
  assert.equal(recallMode(challenge,null,null),'revealed')
  assert.equal(recallMode(challenge,{...answer,pending:true},null),'submitted')
  assert.equal(recallMode(challenge,{pending:true},null),'revealed')
  assert.equal(recallMode(challenge,answer,null),'submitted')
  assert.equal(recallMode(challenge,{cardId:'2.4'},null),'revealed')
})
