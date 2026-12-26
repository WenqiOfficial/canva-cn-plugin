import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function status(lock) {
  const validVersion = v => /^\d+\.\d+\.\d+$/.test(v);
  const validCommit = sha => /^[0-9a-f]{40}$/.test(sha);
  assert(validVersion(lock.version) && validVersion(lock.upstreamVersion) && validCommit(lock.revision));
  const total = Object.keys(lock.sources).length;
  const extra = Object.keys(lock.extensions).length;
  const items = Object.entries(lock.pending);
  const held = items.filter(([,item]) => item.status === 'held').length;
  const rows = [
    '| 官方版本 | 中国版 | 已跟进 / 已收录 | 沿用稳定版 | 中国版增强 | 待适配 |',
    '| --- | --- | --- | --- | --- | --- |',
    `| [${lock.upstreamVersion}](https://github.com/canva-sdks/canva-skills/tree/${lock.revision}) | v${lock.version} | ${total-held}/${total} | ${held} | ${extra} | ${items.length} |`
  ];
  if (items.length) {
    rows.push('', '待适配项（[审查记录](https://github.com/WenqiOfficial/canva-cn-plugin/pulls?q=is%3Apr+head%3Areview%2Fcanva-skills)）', '');
    for (const [name, item] of items) {
      assert(/^[a-z0-9][a-z0-9_-]{0,63}$/.test(name));
      assert(item.status === 'new' || (item.status === 'held' && validVersion(item.sourceVersion) &&
        validCommit(item.sourceRevision) && Object.hasOwn(lock.sources,name)));
      const state = item.status === 'held'
        ? `沿用 [${item.sourceVersion} · ${item.sourceRevision.slice(0,8)}](https://github.com/canva-sdks/canva-skills/tree/${item.sourceRevision})`
        : '新增候选，尚未安装';
      rows.push('- `'+name+'` · '+state);
    }
  }
  return rows.join('\n');
}

export function updateReadme(text, lock) {
  const start = '<!-- sync-status:start -->', end = '<!-- sync-status:end -->';
  const [before,rest,...extra] = text.split(start);
  assert(!extra.length && rest?.split(end).length === 2, 'Expected one README status section');
  return before + start + '\n\n' + status(lock) + '\n\n' + end + rest.split(end)[1];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(status(JSON.parse(readFileSync(new URL('../upstream.lock.json',import.meta.url),'utf8'))));
}
