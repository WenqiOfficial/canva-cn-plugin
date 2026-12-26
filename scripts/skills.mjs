import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { inventory, selectSkills } from './selection.mjs';
import { inspectTerms } from '../adapters/compatibility.mjs';
import { adapt, bytes, requireCompatible } from './upstream.mjs';
import { extensions } from '../adapters/extensions.mjs';
import { skills } from '../adapters/skills.mjs';
import { instructions } from '../adapters/workflows.mjs';

const read = path => readFileSync(new URL('../'+path, import.meta.url), 'utf8');
export const hash = value => createHash('sha256').update(value).digest('hex');
export const json = data => JSON.stringify(data, null, 2) + '\n';
// The full, unabridged distribution is independent of Codex's changing trial selection.
export const skillRoot = 'plugins/canva-cursor/skills/';
export const config = JSON.parse(read('adapters/cn-tools.json'));
export const schemas = JSON.parse(read('adapters/cn-schemas.json'));
const overrides = JSON.parse(read('adapters/overrides.json'));
assert.deepEqual(Object.keys(schemas).sort(),Object.keys(config.tools).sort());
for (const [name,schema] of Object.entries(schemas)) {
  assert.deepEqual(Object.keys(schema.properties).sort(),[...config.tools[name].allowed].sort(),name);
  assert.deepEqual([...(schema.required ?? [])].filter(k => k !== 'user_intent').sort(),[...config.tools[name].required].sort(),name);
}
assert.deepEqual(schemas['generate-design'].properties.design_type.enum,config.generation);
assert.deepEqual(schemas['edit-design'].properties.operations.items.anyOf.map(item => item.properties.type.const),config.operations);

const recipes = {...skills,...extensions};
export const names = Object.keys(recipes).map(key => 'canva-'+key).sort();

const tracked = Object.keys(skills).map(key => 'canva-'+key).sort();

function validate(text, path) {
  const {unknownParameters} = inspectTerms(text);
  requireCompatible(!unknownParameters.length, '中国版未定义参数 '+unknownParameters.join(', '), [path]);
  requireCompatible(!/canva\.com|canva\.link|publish-links|generate-image|publish-brand-template|canva-cli|commit_despite_warnings|create-design(?!-from-brand-template)|edit-design-v2|read-design-v2|create-upload-url|remove-background|create-video|get-video-|create-brand-template-draft|mcp__|\u202e/i.test(text), 'Unsupported integration in ' + path);
  const local = new Set();
  requireCompatible(!/\b(?:curl|wget|powershell|sudo|npm exec)\b|\]\(https?:|\x00/i.test(text),'Review external instructions in '+path);
  for (const [,name] of text.matchAll(/`([a-z][a-z0-9]+(?:-[a-z0-9]+)+|help)`/g)) {
    if (name === 'canva-cn' || names.includes(name)) continue;
    requireCompatible(Object.hasOwn(config.tools,name), 'Unrecognized tool or handoff ' + name + ' in ' + path);
    local.add(name);
  }
  return [...local].sort();
}
function parameterGuide(tools) {
  const rows = tools.map(name => {
    const {required,allowed} = config.tools[name];
    assert(allowed.includes('user_intent') && required.every(field => allowed.includes(field)));
    const optional = allowed.filter(field => field !== 'user_intent' && !required.includes(field));
    const list = values => values.map(key => '`'+key+'`').join('、') || '—';
    return '| `'+name+'` | '+list(required)+' | '+list(optional)+' |';
  });
  return ['# 中国版工具参数', '', '工具快照日期为 '+config.captured+'。每次调用额外传入 `user_intent`。表格只列顶层字段，条件必填、互斥参数、嵌套结构和权限以实时定义为准。', '',
    '| 工具 | 必填字段 | 可选或按条件填写 |','| --- | --- | --- |', ...rows, ''].join('\n');
}
const attribution = '<!-- Adapted from Canva Skills (Apache-2.0) for Canva China. -->\n';
const delivery = '# 发布与交付\n\n使用工具返回的编辑或查看链接。用户要求下载时先确认可用格式和实际页码，导出后核实每个链接。说明每份文件的渠道和尺寸，提醒下载链接可能过期。中国版没有经过验证的社交平台发布接口，请用户在可画或目标平台完成发布。\n';
function compile(name,snapshot) {
  const output = new Map();
  const original = path => bytes(snapshot,path).toString('utf8').replace(/\r\n/g,'\n');
  const record = {};
  const key = name.slice(6);
  const recipe = recipes[key];
  const dest = 'skills/'+name+'/';
  const refs = [];
  const tools = new Set();
  function add(path,text) {
    for (const tool of validate(text,name+'/'+path)) tools.add(tool);
    output.set(dest+path,text);
  }
  if (Object.hasOwn(skills,key)) {
    const src = skillRoot+name+'/';
    const body = original(src+'SKILL.md');
    requireCompatible(body.startsWith('---\n') && body.match(/^name:\s*(\S+)/m)?.[1] === name, 'Unexpected skill identity: '+name);
    requireCompatible(snapshot.files[src+'SKILL.md'].mode === '100644','Unexpected skill file mode');
    const main = body.match(/^---\n[\s\S]*?\n---\n([\s\S]*)$/)?.[1];
    requireCompatible(main, 'Review metadata for '+name);
    const guide = attribution+'# 中国版适配说明\n\n以下保留官方设计方法与示例。工具、审批、账号和素材处理以本技能的中国版规则及实时定义为准。示例中的字段需要结合当前技能标签使用。\n\n'+
      adapt(main,overrides[key],name)+'\n';
    add('references/official-guide.md',guide);
    refs.push('执行前阅读[适配后的官方指南](references/official-guide.md)，按相应章节核对步骤、样例与质量要求。');
    Object.assign(record,{path:src+'SKILL.md',sha256:hash(body),guideSha256:hash(guide),overrides:overrides[key].length,references:{}});
    for (const path of Object.keys(snapshot.files).filter(p => p.startsWith(src) && p !== src+'SKILL.md')) {
      const relative = path.slice(src.length);
      requireCompatible(snapshot.files[path].mode === '100644', 'Unexpected reference mode');
      const rawText = original(path);
      const publish = relative === 'references/publish-links.md';
      requireCompatible(publish || relative === 'references/'+recipe.reference,'Review unknown skill reference '+path);
      const target = publish ? 'references/delivery.md' : relative;
      const adapted = attribution+(publish ? delivery : adapt(rawText,overrides[recipe.reference.replace('.md','')] ?? [],path)+'\n');
      add(target,adapted);
      if (publish) refs.push('交付前核对[发布与交付](references/delivery.md)。');
      record.references[relative] = {sha256:hash(rawText),target,adaptedSha256:hash(adapted)};
    }
  }
  requireCompatible(!recipe.reference || output.has(dest+'references/'+recipe.reference),'Missing format table for '+name);
  const skill = instructions(name,recipe.description,recipe.steps,recipe.blocks,refs);
  add('SKILL.md',skill);
  const parameters = parameterGuide([...tools].sort());
  assert(Buffer.byteLength(skill,'utf8') <= 24000 && skill.split('\n').length < 500, 'Skill too long for host: '+name);
  output.set(dest+'references/cn-tools.md',parameters);
  assert(skill.includes('[skill:'+name+']') && skill.includes('user_intent') && skill.includes('`canva-cn`'));
  record.skillSha256 = hash(skill);
  record.parametersSha256 = hash(parameters);
  const handoffs = new Map();
  for (const [path,text] of output) {
    for (const line of text.split('\n')) {
      for (const [target] of line.matchAll(/\bcanva-[a-z0-9-]+\b/g)) {
        if (target === name || target === 'canva-cn') continue;
        requireCompatible(names.includes(target), '不存在的转交目标 '+target,[path]);
        handoffs.set(target,(handoffs.get(target) ?? '') + line.trim()+'\n');
      }
    }
    for (const [,link] of text.matchAll(/\]\(([^)]+)\)/g)) {
      if (link.startsWith('#') || ['thumbnail.url','edit_url'].includes(link)) continue;
      const rel = path.slice(0,path.lastIndexOf('/')+1) + link.split('#')[0];
      requireCompatible(output.has(rel),'技能引用不存在 '+path,[path]);
    }
  }
  return {output,record,tools,handoffs};
}

export function compileSkills(snapshot,lock,context) {
  const candidate = inventory(snapshot,lock,tracked,config,hash);
  const {selected,fallback} = selectSkills({...context,snapshot,lock,tracked,skillRoot,compile,candidate});
  const output = new Map();
  const used = new Set();
  for (const name of names) {
    const item = selected.get(name) ?? compile(name,snapshot);
    const records = selected.has(name) ? lock.sources : lock.extensions;
    records[name] = item.record;
    for (const [path,text] of item.output) output.set(path,text);
    for (const tool of item.tools) used.add(tool);
  }
  for (const item of selected.values()) {
    for (const target of item.handoffs.keys()) {
      requireCompatible(output.has('skills/'+target+'/SKILL.md'),'缺少依赖技能 '+target,[target]);
    }
  }
  assert.deepEqual([...used].sort(),Object.keys(config.tools).sort(),'Tool coverage changed');
  const content = [...output.values()].join('\n');
  for (const type of config.generation) assert(content.includes(type));
  for (const type of ['insert_shape','add_text','layer_element','position_element','resize_element','update_autofill_field','update_fill','format_text','find_and_replace_text','replace_text','replace_speaker_notes','recolor_element','insert_fill']) {
    assert(config.operations.includes(type) && content.includes(type), 'Missing edit operation '+type);
  }
  return {output,fallback};
}
