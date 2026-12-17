import test from 'node:test';
import assert from 'node:assert/strict';
import {generateClaims,filterClaims,summarize,reasons,byPayer,csv} from './analytics.mjs';

const rows = generateClaims();

test('generation is deterministic, unique and internally consistent',()=>{
  assert.equal(rows.length,981);
  assert.deepEqual(rows,generateClaims());
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
  assert.ok(rows.every(r => (r.status === 'Denied') === Boolean(r.reason)));
  assert.ok(rows.every(r => Number.isInteger(r.billedCents) && r.billedCents > 0));
});

test('pending claims are excluded from the initial denial rate',()=>{
  const sample = [
    {status:'Paid',billedCents:100},
    {status:'Pending',billedCents:200},
    {status:'Denied',billedCents:300}
  ];
  assert.deepEqual(summarize(sample),{submitted:3,adjudicated:2,denied:1,rate:.5,billedCents:300});
  assert.equal(summarize([sample[1]]).rate,null);
  assert.equal(summarize([]).rate,null);
});

test('cohort filters combine; reasons and payer totals reconcile',()=>{
  const selected = filterClaims(rows,{month:'2026-03',payer:'Commercial A',service:'Imaging'});
  assert.ok(selected.length && selected.length < rows.length);
  assert.ok(selected.every(r=>r.date.startsWith('2026-03') && r.payer==='Commercial A' && r.service==='Imaging'));
  assert.equal(reasons(rows).reduce((a,b)=>a+b.count,0),summarize(rows).denied);
  assert.equal(byPayer(rows).reduce((a,b)=>a+b.adjudicated,0),summarize(rows).adjudicated);
});

test('CSV exports all and only supplied rows, with exact cents',()=>{
  const selected = rows.slice(0,2);
  const output = csv(selected);
  assert.equal(output.trimEnd().split('\r\n').length,3);
  assert.ok(output.includes('"'+(selected[0].billedCents/100).toFixed(2)+'"'));
  assert.ok(!output.includes(rows[2].id));
});
