import {test} from 'node:test'
import assert from 'node:assert/strict'
import {activeCatalog} from '../catalog.js'

test('both pickers hide only the archived intake while preserving saved bank IDs',()=>{
  const rows=[{intake:2022,id:'old'},{intake:2023,id:'course-2022'},{intake:'2022',id:'legacy'},{id:'untagged'}]
  assert.deepEqual(activeCatalog(rows).map(row=>row.id),['course-2022','untagged'])
  assert.equal(rows.length,4)
})
