import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, lstatSync, readlinkSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { capture, bytes, checkReleaseVersion, review, diffFiles, requireCompatible, ReviewRequired } from './upstream.mjs';
import { compileSkills, config, hash, json, names, schemas, skillRoot } from './skills.mjs';
import { packages, hosts } from './packages.mjs';
import { sameOutput } from './selection.mjs';
import { updateReadme } from './status.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const file = path => resolve(root, path);
const read = path => readFileSync(file(path), 'utf8').replace(/\r\n/g,'\n');
const upstream = 'canva-sdks/canva-skills';
const lockPath = 'upstream.lock.json';
const snapshotPath = 'upstream/snapshot.json';
const prev = JSON.parse(read(lockPath));
const previous = JSON.parse(read(snapshotPath));
assert.equal(prev.upstream,upstream);
assert.equal(previous.revision,prev.revision);
assert.equal(hash(json(previous)),prev.snapshot.sha256,'Upstream snapshot does not match the lock');
const fallbackPath = 'upstream/fallback.json';
const stable = JSON.parse(read(fallbackPath));
{
  assert.equal(hash(json(stable)),prev.fallbackSha256,'Held skill sources do not match the lock');
  const held = Object.keys(prev.pending).filter(n => prev.pending[n].status === 'held');
  assert.deepEqual(Object.keys(stable).sort(),held.sort(),'Incomplete fallback inventory');
  for (const name of held) {
    assert.equal(stable[name].revision,prev.pending[name].sourceRevision);
    assert.equal(stable[name].version,prev.pending[name].sourceVersion);
  }
}
const flags = process.argv.slice(2);
const check = flags.includes('--check');
const candidate = flags.includes('--candidate');
const args = flags.filter(v => !['--check','--candidate','--keep-version'].includes(v));
assert(args.length <= 2 && !args.some(x => x.startsWith('--')), 'Expected [release.json [upstream-repo]]');
assert(!candidate || (args.length && !check), 'Candidate mode requires a release and a writable checkout');

function fetchRelease() {
  const release = JSON.parse(readFileSync(args[0], 'utf8').replace(/^\uFEFF/,''));
  const {id, tag_name:tag, published_at:publishedAt, target_commitish:target} = release;
  assert(release.draft === false && release.prerelease === false && Number.isSafeInteger(id) && id > 0);
  assert(/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(tag) && release.html_url === 'https://github.com/'+upstream+'/releases/tag/'+tag);
  assert(Date.parse(publishedAt) >= Date.parse(prev.publishedAt),'Stale or invalid release');
  const source = args[1] ? resolve(args[1]) : file('.cache/upstream.git');
  const git = (...cmd) => execFileSync('git',['-C',source,...cmd],{encoding:'utf8'}).trim();
  const ref = 'refs/tags/'+tag;
  if (!args[1]) {
    mkdirSync(source,{recursive:true});
    git('init','--quiet','--bare');
    git('fetch','--quiet','--no-tags','--depth=1','https://github.com/'+upstream+'.git',ref);
  }
  const revision = git('rev-parse','--verify',(args[1] ? ref : 'FETCH_HEAD')+'^{commit}');
  assert(/^[0-9a-f]{40}$/.test(revision));
  if (/^[0-9a-f]{40}$/i.test(target)) assert.equal(revision,target,'Release tag moved during sync');
  return {releaseId:id,tag,publishedAt,revision,snapshot:capture(source,revision)};
}

// No arguments means rebuild from the locked snapshot, without credentials or network access.
const {releaseId,tag,publishedAt,revision,snapshot} = args.length ? fetchRelease() : {...prev,snapshot:previous};
const changed = diffFiles(previous,snapshot);
const same = prev.releaseId === releaseId && prev.revision === revision;
const version = same || flags.includes('--keep-version') ? prev.version :
  prev.version.replace(/\d+$/, n => String(Number(n)+1));
assert(/^\d+\.\d+\.\d+$/.test(version));
const original = path => bytes(snapshot,path).toString('utf8').replace(/\r\n/g,'\n');

function build() {
  const approved = JSON.parse(read('adapters/reviewed-revisions.json'));
  const commit = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
  assert(Array.isArray(approved) && approved.every(entry => commit(entry) ||
    (commit(entry?.revision) && Array.isArray(entry.skills) && entry.skills.length &&
      entry.skills.every(name => names.includes(name)))), 'Invalid review record');
  review(previous,snapshot,changed,approved);
  requireCompatible(read('LICENSE') === original('LICENSE'),'请先检查上游许可变化',['LICENSE']);
  const fromJson = path => {
    try { return JSON.parse(original(path)); }
    catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      throw new ReviewRequired('官方清单无法解析',[path]);
    }
  };
  const codex = fromJson('plugins/canva-codex/.codex-plugin/plugin.json');
  const upload = fromJson('plugins/canva-codex/chatgpt-upload/plugin.json');
  const mcp = fromJson('plugins/canva-codex/.mcp.json').mcpServers?.canva;
  const market = fromJson('.agents/plugins/marketplace.json').plugins?.find(x => x.name === 'canva');
  requireCompatible(mcp?.url === 'https://mcp.canva.com/mcp' && mcp.type === 'http' &&
    market?.source?.path === './plugins/canva-codex' && codex.skills === './skills/' &&
    codex.mcpServers === './.mcp.json','官方插件入口或 MCP 注册方式有变化');
  requireCompatible(/^\d+\.\d+\.\d+$/.test(codex.version),'官方 Codex 版本格式有变化');
  checkReleaseVersion(prev.upstreamVersion,upload.version,tag);
  const logo = bytes(snapshot,'plugins/canva-codex/chatgpt-upload/assets/logo.png');
  requireCompatible(logo.subarray(0,8).toString('hex') === '89504e470d0a1a0a','官方图标格式有变化');
  const raw = json(snapshot);
  const lock = {upstream,releaseId,tag,publishedAt,revision,upstreamVersion:upload.version,
    codexVersion:codex.version,version,skillRoot,hosts:Object.keys(hosts),
    snapshot:{path:snapshotPath,tree:snapshot.tree,files:Object.keys(snapshot.files).length,sha256:hash(raw)},
    schemasSha256:hash(json(schemas)),sources:{},extensions:{}};
  const {output:skills,fallback} = compileSkills(snapshot,lock,{previous,prev,approved,stable});
  lock.fallbackSha256 = hash(json(fallback));
  const output = packages(version,skills,logo);
  const old = {...prev.sources,...prev.extensions};
  const current = {...lock.sources,...lock.extensions};
  const affected = Object.keys(current).filter(n => !sameOutput(current[n],old[n])).sort();
  const last = prev.changes;
  lock.changes = same && last?.version === version && !affected.length ? last : {
    version,from:prev.revision,files:changed,skills:affected
  };
  output.set(snapshotPath,raw);
  output.set(fallbackPath,json(fallback));
  output.set('README.md',updateReadme(read('README.md'),lock));
  output.set(lockPath,json(lock));
  return output;
}

function write(output) {
  const links = new Map([
    ['.cursor/skills','../plugins/canva-cn-cursor/skills'],
    ['plugins/canva-cn-cursor/.cursor/skills','../skills']
  ]);
  for (const [path,target] of links) {
    const full = file(path);
    const actual = lstatSync(full).isSymbolicLink() ? readlinkSync(full) : read(path);
    assert.equal(actual,target,'Unexpected Cursor workspace link: '+path);
    assert.equal(resolve(dirname(full),actual),file(hosts.cursor.dir+'/skills'));
  }
  // Node's recursive directory enumeration can follow workspace links on Linux.
  function inspect(path, base) {
    for (const entry of readdirSync(file(path),{withFileTypes:true})) {
      const child = path+'/'+entry.name;
      if (links.has(child) || child === base+'/README.md') continue;
      if (entry.isDirectory()) inspect(child,base);
      else assert(entry.isFile() && output.has(child),'Unexpected package entry: '+child);
    }
  }
  for (const base of ['plugins', ...Object.values(hosts).filter(h => h.catalog).map(h => dirname(h.catalog))]) {
    if (existsSync(file(base))) inspect(base,base);
  }
  for (const [path,text] of output) {
    if (existsSync(file(path))) {
      assert(lstatSync(file(path)).isFile(),'Unexpected symlink: '+path);
      if (Buffer.isBuffer(text) ? text.equals(readFileSync(file(path))) : read(path) === text) continue;
    }
    assert(!check,'Generated file is out of date: '+path);
    mkdirSync(dirname(file(path)),{recursive:true});
    writeFileSync(file(path),text);
  }
}

try {
  write(build());
  console.log('Canva CN v'+version+' | '+revision+' | '+Object.keys(snapshot.files).length+' files | '+
    Object.keys(hosts).length+' hosts | '+names.length+' skills | '+Object.keys(config.tools).length+' tools');
} catch (error) {
  if (!candidate || !(error instanceof ReviewRequired) || same) throw error;
  mkdirSync(file('.cache'),{recursive:true});
  const report = {revision,releaseId,tag,publishedAt,baseline:prev.revision,reason:error.message,
    review:error.paths,changed};
  writeFileSync(file('.cache/review.json'),json(report));
  writeFileSync(file('.cache/candidate.json'),json(snapshot));
  console.log('上游更新需要审查，已保留候选快照。');
  process.exitCode = 2;
}
