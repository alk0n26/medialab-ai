import test from 'node:test';
import assert from 'node:assert/strict';
import { formatLine } from '../src/lib/formatting';
test('Russian bold headings and mixed text keep content without Markdown markers',()=>{
  assert.deepEqual(formatLine('**Краткое резюме:**').runs,[{text:'Краткое резюме:',bold:true}]);
  assert.deepEqual(formatLine('До **важного слова** и __после__').runs,[{text:'До ',bold:false},{text:'важного слова',bold:true},{text:' и ',bold:false},{text:'после',bold:true}]);
});
test('headings and list markers have a consistent screen/PDF representation',()=>{
  assert.deepEqual(formatLine('## Главные события'),{heading:true,runs:[{text:'Главные события',bold:true}]});
  assert.deepEqual(formatLine('- **Дата:** 21 ноября').runs,[{text:'• ',bold:false},{text:'Дата:',bold:true},{text:' 21 ноября',bold:false}]);
});
test('unmatched stars and HTML-looking source are preserved as ordinary text',()=>{
  assert.deepEqual(formatLine('Значение 2 * 3 и **незакрытая').runs,[{text:'Значение 2 * 3 и **незакрытая',bold:false}]);
  assert.equal(formatLine('**<script>alert(1)</script>**').runs[0].text,'<script>alert(1)</script>');
});
