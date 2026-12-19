import test from 'node:test'
import assert from 'node:assert/strict'
import {groupPreference,today,daysLeft,countdown} from './academicDates.js'

test('students start empty and pick once, admins can switch independently',async t=>{
  const data=new Map()
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)
  }})
  t.after(()=>{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous)
    else delete globalThis.localStorage
  })
  const groups={a:{},b:{}}
  const student=groupPreference(false,'one',groups)
  assert.equal(student.read(),'')
  assert.equal(student.choose('unknown'),'')
  assert.equal(student.choose('a'),'a')
  assert.equal(student.choose('b'),'a')
  const admin=groupPreference(true,'one',groups)
  assert.equal(admin.read(),'')
  assert.equal(admin.choose('a'),'a')
  assert.equal(admin.choose('b'),'b')
  const fresh=await import('./academicDates.js?reload')
  assert.equal(fresh.groupPreference(false,'one',groups).read(),'a')
  assert.equal(fresh.groupPreference(true,'one',groups).read(),'b')
  assert.equal(fresh.groupPreference(false,'two',groups).read(),'')
  assert.equal(fresh.groupPreference(false,'one',{b:{}}).read(),'')
})

test('exam countdown uses calendar days in Moscow and handles the new year',()=>{
  assert.equal(today(new Date('2026-12-14T20:59:59Z')),'2026-12-14')
  assert.equal(today(new Date('2026-12-14T21:00:00Z')),'2026-12-15')
  assert.equal(daysLeft('2027-01-13','2026-12-14'),30)
  assert.equal(countdown('2027-01-20','2026-12-14','ru'),'через 37 дней')
  assert.equal(countdown('2027-01-25','2026-12-14','ru'),'через 42 дня')
  assert.equal(daysLeft('2027-01-25','2026-12-14'),42)
  assert.equal(countdown('2027-01-13','2027-01-13','ru'),'сегодня')
  assert.equal(countdown('2027-01-13','2027-01-12','ru'),'завтра')
})

test('the university timetable uses ordered exams and keeps consultations out',async()=>{
  const {readFile}=await import('node:fs/promises')
  const groups=JSON.parse(await readFile(new URL('./winter.json',import.meta.url)))
  assert.deepEqual(groups['М-44-25АН'].exams,[
    ['2027-01-13','Анатомия',[['08:20','П-106']]],
    ['2027-01-20','Иностранный язык',[['08:20','I-533']]],
    ['2027-01-25','Гистология, эмбриология, цитология',[['08:20','М-317']]]
  ])
  for(const {exams} of Object.values(groups)){
    assert.ok(exams.length)
    let previous=''
    for(const [date,subject,times] of exams){
      assert.ok(date>=previous)
      previous=date
      assert.equal(new Date(date).toISOString().slice(0,10),date)
      assert.ok(subject&&times.length)
      for(const [start,room] of times){
        assert.match(start,/^\d\d:\d\d$/)
        assert.ok(room)
      }
      assert.doesNotMatch(subject,/конс\.|\(зач\)/)
    }
  }
})

test('typing a group narrows codes without picking a default',async()=>{
  const {matchingGroups}=await import('./academicDates.js')
  const groups={'М-44-25АН':{},'М-44-25':{},'М-02-25ин':{},'М-01-23 ин':{}}
  for(const query of ['','М-','99','44x'])assert.deepEqual(matchingGroups(query,groups),[])
  assert.deepEqual(matchingGroups('44',groups),['М-44-25АН','М-44-25'])
  assert.deepEqual(matchingGroups('44-25',groups),['М-44-25','М-44-25АН'])
  for(const query of ['M-44-25AH','м 44 25 ан','4425an','٤٤٢٥АН','۴۴۲۵АН']){
    assert.deepEqual(matchingGroups(query,groups),['М-44-25АН'])
  }
  assert.deepEqual(matchingGroups('2-25in',groups),['М-02-25ин'])
  assert.deepEqual(matchingGroups('01-23ин',groups),['М-01-23 ин'])
})
