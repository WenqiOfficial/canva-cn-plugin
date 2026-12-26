import assert from 'node:assert/strict';
import test from 'node:test';
import { inspectTerms } from '../adapters/compatibility.mjs';
import { inventory, selectSkills } from '../scripts/selection.mjs';
import { config, hash, skillRoot } from '../scripts/skills.mjs';
import { status, updateReadme } from '../scripts/status.mjs';
import { ReviewRequired } from '../scripts/upstream.mjs';

test('hold changed handoffs transitively but keep an independent update and unchanged handoffs', () => {
  const tracked = ['a','b','c','d','e'];
  const previous = {revision:'a'.repeat(40),files:{},blobs:{}};
  const snapshot = {...previous,revision:'b'.repeat(40)};
  const prev = {upstreamVersion:'1.0.0',sources:{}};
  const lock = {pending:{}};
  const compile = (name,source) => {
    const newer = source.revision === snapshot.revision;
    if (name === 'c' && newer) throw new ReviewRequired('Unknown tool');
    const links = {
      a:[['b',newer ? 'new steps' : 'old steps']],
      b:newer ? [['c','new target']] : [],
      c:[['a','cycle']],
      d:[],
      e:[['c','unchanged']]
    };
    return {record:{skillSha256:name+source.revision},handoffs:new Map(links[name])};
  };
  for (const name of tracked) prev.sources[name] = compile(name,previous).record;
  const input = {snapshot,previous,prev,approved:[snapshot.revision],stable:{},lock,tracked,
    skillRoot:'skills/',compile,candidate:() => ({})};
  const {selected,fallback} = selectSkills(input);
  assert.deepEqual(Object.keys(fallback),['a','b','c']);
  for (const name of ['a','b','c']) assert.deepEqual(selected.get(name).record,prev.sources[name]);
  for (const name of ['d','e']) assert.deepEqual(selected.get(name).record,compile(name,snapshot).record);
  assert.match(lock.pending.a.reason,/依赖待适配技能 b/);
  assert.match(lock.pending.b.reason,/依赖待适配技能 c/);
  prev.sources.c.skillSha256 = 'corrupted';
  assert.throws(() => selectSkills(input),/无法按原样复现/);
});

test('normalize unambiguous top-level aliases and report unsupported fields only for their own tool', () => {
  const raw = '`mcp__canva__get_design_pages` with `designId: 42`';
  assert.deepEqual(inspectTerms(raw),{text:'`get-design-pages` with `design_id: 42`',unknownParameters:[]});
  assert.deepEqual(inspectTerms('`get-design-pages` with `transaction_id: 42`').unknownParameters,
    ['get-design-pages.transaction_id']);
  for (const item of ['https://example.org/?designId=42', '`designId: 42`','{"designId":42}']) {
    assert.equal(inspectTerms(item).text,item);
  }
});

test('a new skill gets a scoped compatibility inventory without changing the active list', () => {
  const name = 'canva-future';
  const path = skillRoot+name+'/SKILL.md';
  const lock = {};
  const snapshot = {revision:'a'.repeat(40),files:{[path]:{oid:'blob'}},
    blobs:{blob:{lines:['`mcp__canva__get_design_pages` with `designId: 42` and `Canva:future`']}}};
  inventory(snapshot,lock,[],config,hash);
  const candidate = lock.pending[name].candidate;
  assert.equal(lock.pending[name].status,'new');
  assert.deepEqual(candidate.parameters,{'get-design-pages':config.tools['get-design-pages']});
  assert.deepEqual(candidate.unresolved,['Canva:future']);
  assert.deepEqual(candidate.unknownParameters,[]);
  assert.deepEqual(candidate.hosts,['canva-cursor']);
  assert.equal(candidate.path,path);
});

test('render identical stats for both distributions and never render upstream diagnostics as Markdown', () => {
  const lock = {version:'2.0.1',upstreamVersion:'18.0.1',revision:'c'.repeat(40),
    sources:{first:{},second:{}},extensions:{local:{}},pending:{
      first:{status:'held',sourceVersion:'18.0.0',sourceRevision:'a'.repeat(40),reason:'@someone'},
      third:{status:'new',reason:'[untrusted](https://example.org)'}
    }};
  const report = status(lock);
  assert.match(report,/1\/2 \| 1 \| 1 \| 2/);
  assert.match(report,/沿用 \[18\.0\.0 · aaaaaaaa/);
  assert.match(report,/新增候选/);
  assert.doesNotMatch(report,/@someone|example.org/);
  const source = 'before\n<!-- sync-status:start -->\n<!-- sync-status:end -->\nafter';
  const readme = updateReadme(source,lock);
  assert.ok(readme.includes(report));
  assert.equal(updateReadme(readme,lock),readme);
  assert.throws(() => updateReadme(source+source,lock));
  lock.pending.first.sourceRevision='bad)';
  assert.throws(() => status(lock));
});
