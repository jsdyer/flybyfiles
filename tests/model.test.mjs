import assert from 'node:assert/strict';
import test from 'node:test';
import {relativeDay,km} from '../web/model.mjs';
test('labels compare dates without inventing same-day ordering',()=>{
  assert.deepEqual(relativeDay('2020-11-14','2020-11-13T17:21'),{kind:'After',days:1});
  assert.equal(relativeDay('2020-08-16','2020-08-16T04:09').kind,'Same day');
  assert.equal(km(1),149597870.7);
});

import {readFileSync} from 'node:fs';
import {key,selectRows,examples} from '../web/model.mjs';
import {accounts} from '../web/accounts.mjs';
const edition=JSON.parse(readFileSync(new URL('../web/data/edition.json',import.meta.url)));
test('published encounters are distinct and every reviewed account matches a specific pass',()=>{
  const keys=new Set(edition.rows.map(key));
  assert.equal(keys.size,edition.count);
  assert.equal(edition.surveyCount,edition.rows.filter(r=>r.distance<=edition.limitAU).length);
  for(const id of Object.keys(accounts)) assert.ok(keys.has(id),id);
});
test('two passes by the same object stay selectable and sort independently',()=>{
  const hits=selectRows(edition.rows,{query:'2020cd3',kind:'All',order:'near',reviewed:true},accounts);
  assert.deepEqual(hits.map(key),['2020 CD3@2019-04-04','2020 CD3@2018-05-09']);
  assert.equal(selectRows(hits,{query:'2018-05',kind:'Same day',order:'new'},accounts).length,1);
});

test('question links follow the edition and only claim discovery timing with evidence',()=>{
  const closer={...edition.rows[0],name:'Synthetic',distance:Math.min(...edition.rows.map(row=>row.distance))/2};
  const rows=[...edition.rows,closer];
  const picks=examples(rows,accounts).map(([,row])=>row);
  assert.equal(picks[0],closer);
  assert.equal(accounts[key(picks[1])].timing,'Before');
  assert.equal(key(picks[2]),'2020 QG@2020-08-16');
  assert.equal(accounts[key(picks[3])].timing,'After');
  assert.ok(relativeDay(picks[3].first,picks[3].passTime).days<0);
  assert.equal(examples(rows,{}).length,1);
  assert.deepEqual(examples([],accounts),[]);
});
