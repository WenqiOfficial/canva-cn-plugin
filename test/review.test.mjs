import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { reconcile } from '../scripts/review.mjs';

// The fake tracks the bot branch and GitHub draft. Never execute Git or gh in these tests.
function fixture() {
  const b = 'b'.repeat(40), c = 'c'.repeat(40);
  const lock = {revision:b,changes:{from:'a'.repeat(40)},version:'2.0.0',pending:{}};
  const report = {revision:c,baseline:b,reason:'@someone [do not render](https://example.test)'};
  const files = {'upstream.lock.json':lock,'.cache/review.json':report,'.cache/candidate.json':{revision:c}};
  const digest = value => createHash('sha1').update(value).digest('hex');
  const bot = '41898282+github-actions[bot]@users.noreply.github.com';
  const state = {repo:'test/repo',event:'schedule', lock,report,mutations:[], author:bot, tree:'', tip:''};
  state.read = path => JSON.stringify(files[path]);
  state.git = ([command,...args],input) => {
    switch (command) {
      case 'ls-remote':
        return (state.remoteMain ?? b) + '\trefs/heads/main' +
          (state.tip ? '\n' + state.tip + '\trefs/heads/review/canva-skills' : '');
      case 'rev-parse': return args[0]==='HEAD' ? b : args[0]==='FETCH_HEAD' ? state.tip : state.tree;
      case 'fetch': break;
      case 'show': return [state.author,bot,'Review Canva Skills '+c].join('\n');
      case 'read-tree': state.index = {}; break;
      case 'hash-object': state.content = input; return digest(input);
      case 'update-index': state.index[args.at(-1).split(',').pop()] = JSON.parse(state.content); break;
      case 'write-tree': return digest(JSON.stringify(state.index));
      case 'commit-tree': state.tree = args[0]; return digest(state.tree);
      case 'push':
        assert.match(args[1],/^[a-f0-9]{40}:refs\/heads\/review\/canva-skills$/);
        state.tip = args[1].split(':')[0];
        if (state.pr) state.pr.head.sha = state.tip;
        state.mutations.push('push');
        break;
      default: assert.fail('Unexpected Git operation ' + command);
    }
  };
  state.api = (path,data,method) => {
    if (path.startsWith('pulls?')) return state.pr ? [state.pr] : [];
    if (path.endsWith('/reviews')) return [];
    if (method === 'POST') {
      state.mutations.push('create');
      state.pr = {...data,number:4,user:{login:'github-actions[bot]'},base:{ref:data.base},
        head:{ref:data.head,repo:{full_name:state.repo},sha:state.tip},
        requested_reviewers:[],requested_teams:[],assignees:[],labels:[]};
    } else if (method === 'PATCH') {
      state.mutations.push(data.state ?? 'edit');
      Object.assign(state.pr,data);
    }
    return state.pr;
  };
  return state;
}

test('retain global candidate, retry identically, then follow held and new skills in the same draft', () => {
  const io = fixture();
  reconcile('review',io);
  assert.equal(io.index['upstream/snapshot.json'].revision,io.report.revision);
  assert.ok(io.pr.draft);
  assert.doesNotMatch(io.pr.body,/@someone/);
  reconcile('review',io);
  assert.deepEqual(io.mutations,['push','create']);
  io.event='push';
  reconcile('ready',io);
  assert.deepEqual(io.mutations,['push','create']); // Pinned release did not recheck upstream.
  io.event='schedule';
  io.lock.pending = {'canva-edit-design':{status:'held'}, 'canva-new':{status:'new',candidate:{tools:[]}},
    'canva-bad\n@someone':{status:'new'}};
  reconcile('ready',io);
  assert.deepEqual(Object.keys(io.index),['upstream/pending.json']);
  assert.deepEqual(io.index['upstream/pending.json'].pending,io.lock.pending);
  assert.match(io.pr.body,/canva-edit-design（沿用稳定版）/);
  assert.match(io.pr.body,/canva-new（新候选，未安装）/);
  assert.doesNotMatch(io.pr.body,/@someone/);
  reconcile('ready',io);
  assert.deepEqual(io.mutations,['push','create','push','edit']);
  io.lock.pending = {};
  reconcile('ready',io);
  assert.equal(io.pr.state,'closed');
});

test('do not alter human work on review branches or close drafts with participants', () => {
  for (const modify of [
    io => { io.author='maintainer'; },
    io => { io.pr.body += '\nhuman note'; },
    io => { io.pr.title = 'new title'; },
    io => { io.pr.draft=false; },
    io => { io.pr.comments=1; },
    io => { io.pr.milestone={}; },
    io => { io.remoteMain = 'd'.repeat(40); },
  ]) {
    const io=fixture();
    reconcile('review',io);
    modify(io);
    reconcile('ready',io);
    assert.deepEqual(io.mutations,['push','create']);
  }
});

test('no draft on a normal release or invalid candidate', () => {
  const io=fixture();
  reconcile('ready',io);
  io.report.revision='bad\n@user';
  assert.throws(() => reconcile('review',io),/Invalid upstream revision/);
  assert.deepEqual(io.mutations,[]);
});
