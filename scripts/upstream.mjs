import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

// Store symlinks as data and deduplicate identical host copies. Never check out upstream code.
export function capture(source, revision) {
  const git = (args, input) => execFileSync('git', ['-C', source, ...args], {input, maxBuffer: 64 * 1024 * 1024});
  const records = git(['ls-tree','-rz','--full-tree',revision]);
  assert(Buffer.from(records.toString()).equals(records), 'Unexpected path encoding');
  const files = Object.create(null);
  const ids = new Set();
  for (const item of records.toString().split('\0').filter(Boolean)) {
    const match = /^(100644|100755|120000) blob ([a-f0-9]{40})\t([^\r\n]+)$/.exec(item);
    assert(match, 'Review unexpected Git mode or file name');
    const [,mode,oid,path] = match;
    files[path] = {mode,oid};
    ids.add(oid);
  }
  const data = git(['cat-file','--batch'], [...ids].join('\n')+'\n');
  const blobs = {};
  let offset = 0;
  for (const oid of ids) {
    const end = data.indexOf(10,offset);
    const [actual,type,length] = data.toString('ascii',offset,end).split(' ');
    assert(actual === oid && type === 'blob' && /^\d+$/.test(length));
    const buf = data.subarray(end+1,end+1+Number(length));
    const digest = createHash('sha1').update('blob '+length+'\0').update(buf).digest('hex');
    assert.equal(digest,oid);
    offset = end+2+Number(length);
    const text = buf.toString('utf8');
    blobs[oid] = !buf.includes(0) && Buffer.from(text).equals(buf)
      ? {lines:text.split('\n')} : {base64:buf.toString('base64')};
  }
  assert.equal(offset,data.length);
  return {revision,tree:git(['rev-parse',revision+'^{tree}']).toString().trim(),files,blobs};
}

export function bytes(snapshot,path) {
  const blob = snapshot.blobs[snapshot.files[path]?.oid];
  requireCompatible(blob, '上游文件缺失', [path]);
  return blob.lines ? Buffer.from(blob.lines.join('\n')) : Buffer.from(blob.base64,'base64');
}

export function diffFiles(before,after) {
  const paths = [...new Set([...Object.keys(before?.files ?? {}), ...Object.keys(after.files)])].sort();
  return paths.filter(path => before?.files[path]?.oid !== after.files[path]?.oid ||
    before?.files[path]?.mode !== after.files[path]?.mode);
}

export class ReviewRequired extends Error {
  constructor(message, paths = []) {
    super(message);
    this.paths = paths;
  }
}

export function requireCompatible(ok, message, paths) {
  if (!ok) throw new ReviewRequired(message, paths);
}

// A backfilled GitHub release can have a newer publication date and an older manifest.
export function checkReleaseVersion(previous, next, tag) {
  const paths = ['plugins/canva-codex/chatgpt-upload/plugin.json'];
  requireCompatible([previous,next].every(v => typeof v === 'string' && /^\d+\.\d+\.\d+$/.test(v)),
    '官方上传包版本格式有变化', paths);
  if (tag.startsWith('chatgpt-zip-')) {
    requireCompatible(tag === 'chatgpt-zip-' + next, '官方发布标签和上传包版本不符', paths);
  }
  const before = previous.split('.').map(BigInt);
  const after = next.split('.').map(BigInt);
  const index = before.findIndex((value,i) => value !== after[i]);
  requireCompatible(index < 0 || after[index] > before[index],
    '上游版本从 ' + previous + ' 回退到 ' + next + '，请核对补发或回滚', paths);
}

// Changes to unused client copies and descriptive marketplace text stay in the archive.
// Only files that can affect the installed workflows need a content review here.
export function review(before, after, paths, approved, skillRoot) {
  if (!before || before.revision === after.revision || approved.includes(after.revision)) return;
  const sensitive = /[\x00-\x08\u202a-\u202e\u2066-\u2069]|[~`]|https?:|www\.|[<>]|\]\(|\b(?:mcp|auth\w*|password|oauth|credential\w*|token|secret|callback|confirm\w*|consent|permiss\w*|approv\w*|commit\w*|transaction\w*|save\w*|publish\w*|upload\w*|export\w*|overwrite\w*|delet\w*|merg\w*|execut\w*|browser|prompt|instructions?|system|credentials?|redirect|secret|fetch|webhook|run|shell|download|grant|token|api|send|external|agent|sudo|install|ignore|tool\w*|curl|wget|bash|npm|powershell)\b|[a-z]+[-_][a-z]+[-_][a-z]+|授权|审批|确认|保存|删除|覆盖|上传|执行|忽略/i;
  const blocked = [];
  for (const path of paths) {
    const a = before.files[path], b = after.files[path];
    if (path === 'LICENSE' || /\/(?:\.?mcp|mcp_config)\.json$/.test(path) ||
        path === 'plugins/canva-codex/chatgpt-upload/assets/logo.png') {
      blocked.push(path);
      continue;
    }
    if (!path.startsWith(skillRoot) || path.startsWith(skillRoot+'canva-cli/')) continue;
    if (!a || !b || a.mode !== b.mode || b.mode !== '100644') {
      blocked.push(path);
      continue;
    }
    const risk = state => state.blobs[state.files[path].oid].lines
      ?.map(line => line.trim().replace(/\s+/g,' ')).filter(line => sensitive.test(line));
    const oldLines = risk(before), newLines = risk(after);
    if (!oldLines || !newLines || JSON.stringify(oldLines) !== JSON.stringify(newLines)) blocked.push(path);
  }
  requireCompatible(!blocked.length, '上游修改了中国版使用的操作说明、资源或服务配置', blocked);
}

// Match whole blocks, tolerating reflow and trailing spaces. Ambiguous changes require a new mapping.
export function adapt(text, changes, label) {
  let value = text;
  for (const {from,to} of changes) {
    const words = from.trim().split(/\s+/).map(word => word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
    const pattern = new RegExp('^[ \\t]*'+words.join('\\s+')+'[ \\t]*$', 'gm');
    const hits = [...value.matchAll(pattern)];
    requireCompatible(hits.length === 1, '需要核对替换规则 '+label+' · '+from.trim().slice(0,64), [label]);
    const {index,0:match} = hits[0];
    value = value.slice(0,index)+to+value.slice(index+match.length);
  }
  return value.trim().replace(/[ \t]+$/gm,'');
}
