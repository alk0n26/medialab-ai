import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PDFDocument } from 'pdf-lib';
import { createPDF } from '../src/lib/pdf';
import { exampleText, type Generation } from '../src/lib/tools';
test('real PDF builder embeds Cyrillic font and paginates long materials', async()=>{
  const item: Generation={id:'pdf-test',tool:'longread',text:exampleText,style:'Информационный',audience:'Студенты',result:('Русский текст: ёж, журналистика, университет. '+ 'Длинный абзац. '.repeat(30)+'\n\n').repeat(20)+'https://example.com/'+ 'long'.repeat(200),createdAt:'2026-11-21T12:00:00.000Z',demo:false};
  const bytes=await createPDF(item,await readFile('public/fonts/PTSerif-Regular.ttf'),await readFile('public/fonts/PTSerif-Bold.ttf'));
  const pdf=await PDFDocument.load(bytes);
  assert.ok(pdf.getPageCount()>2); assert.equal(pdf.getTitle(),'MediaLab AI — Лонгрид');
  for(const page of pdf.getPages()) {assert.equal(page.getWidth(),595.28);assert.ok(page.node.Resources()?.get(require('pdf-lib').PDFName.of('Font')));}
});
