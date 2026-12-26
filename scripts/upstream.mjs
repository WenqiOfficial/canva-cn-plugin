import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { crc32, inflateSync } from 'node:zlib';
import { localTerms, protectedBlocks } from '../adapters/compatibility.mjs';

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

const logoPath = 'plugins/canva-codex/chatgpt-upload/assets/logo.png';

// Accept only bounded square RGB/RGBA PNGs with complete, checksum-valid chunks.
// Reject malformed, animated and unrecognised layouts for review.
function validLogo(image) {
  if (image.length > 5 * 1024 * 1024 || image.subarray(0,8).toString('hex') !== '89504e470d0a1a0a') return false;
  let row, size;
  const data = [];
  for (let offset = 8; offset + 12 <= image.length;) {
    const length = image.readUInt32BE(offset);
    const start = offset + 8, end = start + length;
    if (end + 4 > image.length || image.readUInt32BE(end) !== crc32(image.subarray(start-4,end))) return false;
    const type = image.toString('latin1',start-4,start);
    if (offset === 8) {
      if (type !== 'IHDR' || length !== 13) return false;
      size = image.readUInt32BE(start);
      if (size < 48 || size > 4096 || size !== image.readUInt32BE(start+4)) return false;
      if (!['0806000000','0802000000'].includes(image.subarray(start+8,end).toString('hex'))) return false;
      row = size * (image[start+9] === 6 ? 4 : 3) + 1;
    } else if (type === 'IDAT') {
      data.push(image.subarray(start,end));
    } else if (type === 'IEND') {
      if (length || end+4 !== image.length || !data.length) return false;
      try {
        const pixels = inflateSync(Buffer.concat(data),{maxOutputLength:row*size});
        if (pixels.length !== row*size) return false;
        for (let i = 0; i < pixels.length; i += row) if (pixels[i] > 4) return false;
        return true;
      } catch {
        return false;
      }
    } else if (!['sRGB','pHYs','cHRM','gAMA','eXIf'].includes(type)) return false;
    offset = end + 4;
  }
  return false;
}

function manifest(snapshot,path) {
  try {
    const parsed = JSON.parse(bytes(snapshot,path).toString('utf8'));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
  throw new ReviewRequired('上游清单格式异常',[path]);
}

// Generated manifests never inherit upstream copy or prompts. Compare only registry
// semantics on the entrypoints we read. Other clients' manifests are archive data.
function registration(snapshot,path) {
  const parsed = manifest(snapshot,path);
  const omit = (obj,fields) => Object.fromEntries(Object.entries(obj).filter(([field]) => !fields.includes(field)));
  if (path === '.agents/plugins/marketplace.json') {
    requireCompatible(Array.isArray(parsed.plugins),'官方市场缺少插件列表',[path]);
    parsed.plugins = parsed.plugins.filter(p => p?.name === 'canva').map(p => omit(p,['description','category']));
    return omit(parsed,['interface']);
  }
  if (path.endsWith('/plugin.json')) {
    // Unknown keys may introduce new registration mechanisms. Ignore only
    // known display-only fields and versioning, which is checked separately.
    const fields = ['version','description','author','homepage','repository','keywords',
      'interface','displayName','logo','suggestedPrompts'];
    const openai = parsed.extensions?.['com.openai'];
    if (openai && typeof openai === 'object' && !Array.isArray(openai)) {
      parsed.extensions['com.openai'] = omit(openai,fields);
    }
    return omit(parsed,fields);
  }
  return parsed;
}

export function review(before,after,paths,approved) {
  const blocked = [];
  for (const path of paths) {
    if (path === logoPath) {
      requireCompatible(after.files[path]?.mode === '100644' && validLogo(bytes(after,path)),
        '官方图标不是可验证的静态 PNG',[path]);
      continue;
    }
    if (!before || approved.includes(after.revision)) continue;
    if (path === 'LICENSE') {
      blocked.push(path);
    } else if (/(?:^|\/)(?:\.?mcp|mcp_config)\.json$/.test(path) ||
      ['.agents/plugins/marketplace.json','plugins/canva-codex/.codex-plugin/plugin.json',
        'plugins/canva-codex/chatgpt-upload/plugin.json'].includes(path)) {
      if (before.files[path]?.mode !== '100644' || after.files[path]?.mode !== '100644' ||
          !isDeepStrictEqual(registration(before,path),registration(after,path))) blocked.push(path);
    }
  }
  requireCompatible(!blocked.length,'上游许可、插件入口或 MCP 连接有变化',blocked);
}

// Compare against the last accepted source for THIS skill, not the previous
// archived release. Repeated pending changes must not silently become trusted.
export function reviewSkill(before,after,approved,skillRoot,name) {
  // A scoped review authorizes just this exact skill and revision. No scoped
  // record is ever treated as permission to change global registration.
  if (approved.includes(after.revision) || approved.some(entry =>
    entry?.revision === after.revision && Array.isArray(entry.skills) && entry.skills.includes(name))) return;
  const prefix = skillRoot + name + '/';
  requireCompatible(before?.files?.[prefix+'SKILL.md'],'尚无已验证的技能来源',[prefix+'SKILL.md']);
  const blocked = [];
  for (const path of diffFiles(before,after)) {
    if (!path.startsWith(prefix)) continue;
    if (before.files[path]?.mode !== '100644' || after.files[path]?.mode !== '100644') {
      blocked.push(path);
      continue;
    }
    // This entire reference is replaced by the local delivery guide.
    if (path === prefix+'references/publish-links.md') continue;
    const oldText = before.blobs[before.files[path].oid]?.lines;
    const newText = after.blobs[after.files[path].oid]?.lines;
    if (!oldText || !newText ||
        !isDeepStrictEqual(protectedBlocks(oldText.join('\n')),protectedBlocks(newText.join('\n')))) {
      blocked.push(path);
    }
  }
  requireCompatible(!blocked.length,'请核对技能中的工具、权限或对外操作',blocked);
}

// Match whole blocks, tolerating reflow and equivalent Markdown list markers.
// Keep exactly one match even when differently formatted copies coexist.
export function adapt(text, changes, label) {
  let value = localTerms(text);
  for (const {from,to} of changes) {
    const words = localTerms(from).trim().split(/\s+/).map(word =>
      word.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&'));
    if (['-','\\*','\\+'].includes(words[0])) words[0] = '[-*+]';
    const pattern = new RegExp('^[ \\t]*'+words.join('\\s+')+'[ \\t]*$', 'gm');
    const hits = [...value.matchAll(pattern)];
    requireCompatible(hits.length === 1, '需要核对替换规则 '+label+' · '+from.trim().slice(0,64), [label]);
    const {index,0:match} = hits[0];
    value = value.slice(0,index)+to+value.slice(index+match.length);
  }
  return value.trim().replace(/[ \t]+$/gm,'');
}
