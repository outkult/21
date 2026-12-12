import assert from 'node:assert/strict'
import {test} from 'node:test'
import {keepCountsTogether} from './counts.js'

test('keeps numeric, spelled-out and compound counts with the following word',()=>{
  assert.equal(keepCountsTogether('7 шейных, двенадцать грудных, двадцать четыре позвонка','ru'),
    '7\u00a0шейных, двенадцать\u00a0грудных, двадцать\u00a0четыре\u00a0позвонка')
})
test('preserves emphasis, connectors, identifiers, paragraph breaks and other languages',()=>{
  const text='**12** **грудных**, от пяти до семи позвонков. T12 расположен ниже.\n12\nгрудных'
  assert.equal(keepCountsTogether(text,'ru'),'**12**\u00a0**грудных**, от пяти до семи\u00a0позвонков. T12 расположен ниже.\n12\nгрудных')
  assert.equal(keepCountsTogether(text,'en'),text)
})
