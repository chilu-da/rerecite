import {test} from 'node:test';import assert from 'node:assert/strict';import {fresh,reducer as r} from '../src/practice.js';
const prepared=()=>r(fresh('あ。い。う。'),{type:'prepare',sentences:['あ。','い。','う。']});
test('段階ごとに1文進み、全3文を終えたときだけ完了',()=>{let s=prepared();for(let i=0;i<3;i++){assert.equal(s.stage,i);s=r(s,{type:'check',attempt:i+1});s=r(s,{type:'passed',attempt:i+1})}assert.equal(s.view,'done');assert.equal(s.percent,100)});
test('ミス・無音は当該範囲の先頭に、古い通知は無効',()=>{for(const reason of ['mismatch','silence']){let s=r(prepared(),{type:'check',attempt:2});s=r(s,{type:'progress',attempt:2,percent:41});s=r(s,{type:'fail',reason,attempt:2});assert.equal(s.percent,0);assert.equal(s.active,'failed');assert.equal(r(s,{type:'passed',attempt:2}),s);s=r(s,{type:'check',attempt:3});assert.equal(r(s,{type:'passed',attempt:2}),s);assert.equal(s.stage,0)}});
test('サービス異常は誤答と区別される',()=>{let s=r(prepared(),{type:'check',attempt:4});s=r(s,{type:'problem',attempt:4,message:'接続できませんでした。'});assert.equal(s.active,'error');assert.equal(s.message,'接続できませんでした。')});

test('transcript belongs to one attempt; a stopped attempt cannot update the preview',()=>{
 const s=r(prepared(),{type:'check',attempt:10});
 const live=r(s,{type:'transcript',text:'聞き取り中…',attempt:10});
 assert.equal(live.transcript,'聞き取り中…');
 for(const ev of [{type:'problem',message:'中断'},{type:'fail',reason:'mismatch'}]){
  const ended=r(live,{...ev,attempt:10}); assert.equal(ended.transcript,'聞き取り中…');
  assert.equal(r(ended,{type:'transcript',text:'遅延した結果',attempt:10}),ended);
  const retry=r(ended,{type:'check',attempt:11}); assert.equal(retry.transcript,'');
  assert.equal(r(retry,{type:'transcript',text:'遅延した結果',attempt:10}),retry);
 }
});
test('final words survive automatic stage transition but not explicit navigation or a new attempt',()=>{
 for(const sentences of [['春。'],['春。','夏。']]){
  let s=r(fresh('春。'),{type:'prepare',sentences}); s=r(s,{type:'check',attempt:2});
  s=r(s,{type:'transcript',text:'春',attempt:2}); s=r(s,{type:'passed',attempt:2});
  assert.equal(s.view,sentences.length===1?'done':'learn'); assert.equal(s.transcript,'春');
  for(const ev of [{type:'review'},{type:'edit'},{type:'prepare',sentences},{type:'check',attempt:3}])
   assert.equal(r(s,ev).transcript,'');
 }
});
