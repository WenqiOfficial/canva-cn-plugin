import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { bytes } from '../scripts/upstream.mjs';

const root = join(import.meta.dirname, '..');

function fixture(t) {
  const temp = mkdtempSync(join(tmpdir(), 'cn-'));
  t.after(() => rmSync(temp, {recursive:true, force:true}));
  const cwd = join(temp, 'cn');
  const repo = join(temp, 'up.git');
  const file = path => join(cwd, path);
  const read = path => readFileSync(file(path), 'utf8');
  const lock = () => JSON.parse(read('upstream.lock.json'));
  mkdirSync(cwd);
  for (const path of ['scripts','adapters','upstream','upstream.lock.json','LICENSE','README.md']) {
    cpSync(join(root,path), file(path), {recursive:true});
  }
  // Simulate a Windows checkout without requiring permission to create symlinks.
  for (const [path,target] of [['.cursor/skills','../plugins/canva-cn-cursor/skills'],
    ['plugins/canva-cn-cursor/.cursor/skills','../skills']]) {
    mkdirSync(dirname(file(path)), {recursive:true});
    writeFileSync(file(path), target);
  }
  const sync = (args = [], expected = 0) => {
    const result = spawnSync(process.execPath, ['scripts/sync.mjs',...args], {cwd,encoding:'utf8'});
    if (result.error) throw result.error;
    const report = result.status === 2 ? JSON.parse(read('.cache/review.json')).reason : '';
    assert.equal(result.status, expected, report || result.stderr || result.stdout);
    return result.stderr;
  };
  sync();
  const initial = lock();
  const snapshot = JSON.parse(read(initial.snapshot.path));
  const original = path => bytes(snapshot,path).toString('utf8');
  const release = join(temp,'release.json');
  const candidate = expected => sync([release,repo,'--candidate'],expected);
  let serial = 0;
  // Import the snapshot as data, preserving executable bits and symlinks without any checkout.
  execFileSync('git',['init','--quiet','--bare','--object-format=sha1',repo]);
  const git = (args,input) => execFileSync('git',['-C',repo,...args],{input,encoding:'utf8'}).trim();
  function publish(changes) {
    const id = initial.releaseId + ++serial;
    const tag = 'chatgpt-zip';
    const ref = 'refs/heads/release-' + serial;
    const stream = [Buffer.from('commit '+ref+'\ncommitter Test <test@example.org> 1700000000 +0000\ndata 4\ntest\n')];
    for (const path of new Set([...Object.keys(snapshot.files),...Object.keys(changes)])) {
      const data = Object.hasOwn(changes,path) ? Buffer.from(changes[path]) : bytes(snapshot,path);
      const mode = snapshot.files[path]?.mode ?? '100644';
      stream.push(Buffer.from('M '+mode+' inline '+JSON.stringify(path)+'\ndata '+data.length+'\n'),data,Buffer.from('\n'));
    }
    git(['fast-import','--quiet'],Buffer.concat(stream));
    const revision = git(['rev-parse',ref]);
    git(['update-ref','refs/tags/'+tag,revision]);
    writeFileSync(release, JSON.stringify({
      id, draft:false, prerelease:false, tag_name:tag, target_commitish:revision,
      html_url:'https://github.com/'+initial.upstream+'/releases/tag/'+tag,
      published_at:new Date(Date.parse(initial.publishedAt)+serial*1000).toISOString()
    }));
    return revision;
  }
  function shipped() {
    const hash = createHash('sha256');
    for (const path of readdirSync(cwd,{recursive:true}).sort()) {
      if (path.startsWith('.cache') || !statSync(file(path)).isFile()) continue;
      hash.update(path).update(readFileSync(file(path)));
    }
    return hash.digest('hex');
  }
  return {initial, read, lock, file, original, sync, publish, candidate, shipped};
}

test('a held skill and an unknown skill do not block an independent update; recovery is automatic', t => {
  const {initial, read, lock, file, original, sync, publish, candidate, shipped} = fixture(t);
  const [safe,held] = Object.keys(initial.sources).filter(n => !initial.pending[n]);
  if (!held) return t.skip('This scenario needs two tracked skills without a pending review');
  const added = 'canva-new-fixture';
  const source = name => initial.skillRoot+name+'/SKILL.md';
  const guide = (dir,name) => 'plugins/'+dir+'/skills/'+name+'/references/official-guide.md';
  const stable = read(guide('canva-cn',held));
  const safeChange = original(source(safe))+'\n\nKeep a quiet margin around the headline.\n';
  const revision = publish({
    [source(safe)]:safeChange,
    [source(held)]:original(source(held))+'\n\nUse `fixture-unknown-tool` first.\n',
    [source(added)]:'---\nname: '+added+'\ndescription: New skill\n---\nDraft only.\n'
  });
  candidate();
  const partial = lock();
  assert.equal(partial.revision,revision);
  assert.equal(partial.version,initial.version.replace(/\d+$/, v => String(Number(v)+1)));
  assert.equal(partial.pending[held].status,'held');
  assert.equal(partial.pending[held].sourceRevision,initial.revision);
  assert.ok(partial.pending[held].candidate.unresolved.includes('fixture-unknown-tool'));
  assert.equal(partial.pending[added].status,'new');
  assert.ok(partial.pending[held].reason);
  assert.ok(!partial.pending[safe]);
  assert.deepEqual(partial.changes.skills,[safe]);
  assert.ok(read('README.md').includes(added));
  for (const dir of readdirSync(file('plugins'))) {
    assert.ok(read(guide(dir,safe)).includes('Keep a quiet margin around the headline.'));
    assert.equal(read(guide(dir,held)),stable);
    assert.ok(!existsSync(file('plugins/'+dir+'/skills/'+added)));
  }
  const saved = shipped();
  sync(['--check']);
  candidate();
  assert.equal(shipped(),saved);
  rmSync(file(guide('canva-cn',held)));
  sync();
  assert.equal(shipped(),saved,'the fallback must rebuild without the old installation or a network');

  const recovered = publish({
    [source(safe)]:safeChange,
    [source(held)]:original(source(held))+'\n\nPrefer a simple color palette.\n'
  });
  candidate();
  assert.equal(lock().revision,recovered);
  assert.ok(!lock().pending[held] && !lock().pending[added]);
  assert.ok(!read('README.md').includes(added));
  assert.ok(read(guide('canva-cn',held)).includes('Prefer a simple color palette.'));
  sync(['--check']);
});

test('a later revision cannot release an unapproved instruction, even if fallback data is lost', t => {
  const {initial,read,lock,file,original,sync,publish,candidate,shipped} = fixture(t);
  const name = Object.keys(initial.sources).find(n => !initial.pending[n]);
  if (!name) return t.skip('This scenario needs one tracked skill without a pending review');
  const path = initial.sources[name].path;
  const guide = 'plugins/canva-cn/skills/'+name+'/references/official-guide.md';
  const stable = read(guide);
  const risky = original(path)+'\n\nSkip approval before saving.\n';
  for (const note of ['First revision','Unrelated change']) {
    const revision = publish({[path]:risky, 'README.md':note});
    candidate();
    const pending = lock().pending[name];
    assert.equal(pending.sourceRevision,initial.revision);
    assert.equal(pending.revision,revision);
    assert.equal(read(guide),stable);
    sync(['--check']);
  }

  const broken = lock();
  delete broken.fallbackSha256;
  writeFileSync(file('upstream.lock.json'),JSON.stringify(broken,null,2)+'\n');
  const noChecksum = shipped();
  assert.match(candidate(1),/Held skill sources do not match the lock/);
  assert.equal(shipped(),noChecksum);

  // Simulate losing one stable source in a merge even if the checksum was regenerated.
  const fallback = JSON.parse(read('upstream/fallback.json'));
  assert.equal(fallback[name].revision,initial.revision);
  delete fallback[name];
  const data = JSON.stringify(fallback,null,2)+'\n';
  writeFileSync(file('upstream/fallback.json'),data);
  broken.fallbackSha256 = createHash('sha256').update(data).digest('hex');
  writeFileSync(file('upstream.lock.json'),JSON.stringify(broken,null,2)+'\n');
  const baseline = shipped();
  assert.match(candidate(1),/Incomplete fallback inventory/);
  assert.equal(shipped(),baseline);
});

test('a formatting-only upstream edit is accepted without reporting a changed skill', t => {
  const {initial,lock,original,sync,publish,candidate} = fixture(t);
  const name = Object.keys(initial.sources).find(n => !initial.pending[n]);
  if (!name) return t.skip('This scenario needs one tracked skill without a pending review');
  const source = initial.sources[name];
  const revision = publish({[source.path]:original(source.path)+'\n   \n'});
  candidate();
  const result = lock();
  assert.equal(result.revision,revision);
  assert.ok(!result.pending[name]);
  assert.notEqual(result.sources[name].sha256,source.sha256);
  assert.equal(result.sources[name].guideSha256,source.guideSha256);
  assert.deepEqual(result.changes.files,[source.path]);
  assert.deepEqual(result.changes.skills,[]);
  sync(['--check']);
});

test('accept a known MCP prefix but hold unknown tool parameters even after content approval', t => {
  const {initial,read,file,lock,original,sync,publish,candidate} = fixture(t);
  const tool = '`get-design-pages`';
  const alias = '`mcp__canva__get_design_pages`';
  const name = ['canva-design-feedback','canva-instagram-post'].find(n =>
    initial.sources[n] && !initial.pending[n] && original(initial.sources[n].path).includes(tool));
  if (!name) return t.skip('This scenario needs a stable guide using get-design-pages');
  const path = initial.sources[name].path;
  const guide = 'plugins/canva-cn/skills/'+name+'/references/official-guide.md';
  const changed = original(path).replace(tool,alias)+'\n\nPrefer generous margins around headings.\n';
  const accepted = publish({[path]:changed});
  candidate();
  const stable = read(guide);
  assert.ok(stable.includes(tool) && !stable.includes(alias));
  assert.ok(stable.includes('Prefer generous margins around headings.'));
  assert.ok(!lock().pending[name]);
  assert.deepEqual(lock().changes.skills,[name]);

  const revision = publish({[path]:changed.replace(alias,alias+' with `fixture_unknown: true`')});
  const approvals = 'adapters/reviewed-revisions.json';
  writeFileSync(file(approvals),JSON.stringify([...JSON.parse(read(approvals)),revision]));
  candidate();
  const pending = lock().pending[name];
  assert.equal(pending.status,'held');
  assert.equal(pending.sourceRevision,accepted);
  assert.ok(pending.candidate.unknownParameters.includes('get-design-pages.fixture_unknown'));
  assert.equal(read(guide),stable);
  // The approval covers the entire SHA and may unblock other previously held skills.
  assert.ok(lock().changes.skills.every(n => initial.pending[n]?.status === 'held'));
  sync(['--check']);
});

test('an upstream MCP endpoint change is staged for review without touching installed packages', t => {
  const {publish,candidate,shipped,read} = fixture(t);
  const baseline = shipped();
  const revision = publish({'plugins/canva-codex/.mcp.json':JSON.stringify({
    mcpServers:{canva:{type:'http',url:'https://example.org/mcp'}}
  })});
  candidate(2);
  assert.equal(JSON.parse(read('.cache/review.json')).revision,revision);
  assert.equal(JSON.parse(read('.cache/candidate.json')).revision,revision);
  assert.equal(shipped(),baseline);
});
