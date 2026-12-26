import { bytes, requireCompatible, ReviewRequired, reviewSkill } from './upstream.mjs';
import { inspectTerms } from '../adapters/compatibility.mjs';

// Keep only the upstream blobs needed to rebuild a held skill. Never use generated
// files from a checkout or a previous release ZIP as trusted installation inputs.
function stableSource(snapshot, version, prefix) {
  const files = Object.fromEntries(Object.entries(snapshot.files).filter(([p]) => p.startsWith(prefix)));
  const blobs = Object.fromEntries(Object.values(files).map(({oid}) => [oid,snapshot.blobs[oid]]));
  return {revision:snapshot.revision,version,files,blobs};
}

// Compare what users install, excluding source-only hashes, paths and override counts.
export function sameOutput(a,b) {
  if (!a || !b) return false;
  const signatures = r => [r.skillSha256,r.parametersSha256,r.guideSha256,
    ...Object.values(r.references ?? {}).map(ref => ref.target+' '+ref.adaptedSha256).sort()];
  return JSON.stringify(signatures(a)) === JSON.stringify(signatures(b));
}

export function selectSkills({snapshot,previous,prev,approved,stable,lock,tracked,skillRoot,compile,candidate}) {
  const selected = new Map();
  const fallback = Object.create(null);
  const changed = new Set();

  function baseline(name) {
    return Object.hasOwn(stable,name) ? stable[name] : stableSource(previous,prev.upstreamVersion,skillRoot+name+'/');
  }

  function hold(name, source, reason) {
    requireCompatible(prev.sources[name] && source.revision !== snapshot.revision,
      '没有可用的稳定来源 '+name,[name]);
    const old = compile(name,source);
    requireCompatible(sameOutput(old.record,prev.sources[name]),
      '旧版技能无法按原样复现 '+name,[name]);
    selected.set(name,old);
    fallback[name] = source;
    lock.pending[name] = {status:'held',reason,revision:snapshot.revision,
      sourceRevision:source.revision,sourceVersion:source.version,candidate:candidate(name)};
  }

  for (const name of tracked) {
    const before = baseline(name);
    try {
      const current = compile(name,snapshot);
      if (!sameOutput(current.record,prev.sources[name])) {
        reviewSkill(before,snapshot,approved,skillRoot,name);
        changed.add(name);
      }
      selected.set(name,current);
    } catch (error) {
      if (!(error instanceof ReviewRequired)) throw error;
      hold(name,before,error.message);
    }
  }

  // If a changed guide now hands off to a held skill, keep its previous workflow
  // too. Unchanged contracts between stable copies remain valid, including cycles.
  let progress;
  do {
    progress = false;
    for (const name of changed) {
      if (fallback[name]) continue;
      const dependent = selected.get(name);
      const targets = [...dependent.handoffs.keys()].filter(n => fallback[n]);
      if (!targets.length) continue;
      const before = baseline(name);
      const old = compile(name,before);
      const target = targets.find(n => dependent.handoffs.get(n) !== old.handoffs.get(n));
      if (target) {
        hold(name,before,'转交步骤依赖待适配技能 '+target);
        progress = true;
      }
    }
  } while (progress);
  // Canonical order matters when an indirect dependency becomes a direct hold.
  return {selected,fallback:Object.fromEntries(Object.keys(fallback).sort().map(n => [n,fallback[n]]))};
}

export function inventory(snapshot,lock,tracked,config,hash) {
  const hosts = ['canva-codex','canva-cursor','canva','canva-antigravity'];
  const all = Object.keys(snapshot.files);
  lock.inventory = Object.fromEntries(hosts.map(host => {
    const prefix = 'plugins/'+host+'/skills/';
    const active = all.filter(p => p.startsWith(prefix) && p.endsWith('/SKILL.md'))
      .map(p => p.slice(prefix.length,-'/SKILL.md'.length)).sort();
    for (const name of active) requireCompatible(/^[a-z0-9][a-z0-9_-]{0,63}$/.test(name),
      '上游技能路径格式异常',[prefix]);
    return [host,active];
  }));
  lock.inactive = all.filter(p => p.includes('/inactive-skills/') && p.endsWith('/SKILL.md'));
  lock.archiveOnly = {'canva-cli':'Requires the separate Canva CLI and a different authentication flow.'};
  lock.pending = Object.create(null);

  // A draft inventories the upstream dependencies without installing unreviewed instructions.
  function candidate(name) {
    const available = hosts.filter(h => lock.inventory[h].includes(name));
    if (!available.length) return {hosts:[]};
    const host = available.includes('canva-cursor') ? 'canva-cursor' : available[0];
    const path = 'plugins/'+host+'/skills/'+name+'/SKILL.md';
    const raw = bytes(snapshot,path);
    const {text,unknownParameters} = inspectTerms(raw.toString());
    const ids = [...new Set([...text.matchAll(/\x60([a-z][a-z0-9_:-]{0,63})\x60/gi)]
      .map(m => m[1]).filter(id => id.includes('-') || id === 'help' || /^(?:mcp__|canva:)/i.test(id)))].sort();
    const tools = ids.filter(id => Object.hasOwn(config.tools,id));
    const unresolved = ids.filter(id => !tools.includes(id) && !tracked.includes(id));
    const parameters = Object.fromEntries(tools.map(id => [id,config.tools[id]]));
    return {path,sha256:hash(raw),hosts:available,tools,parameters,unknownParameters,unresolved};
  }
  for (const n of [...new Set(Object.values(lock.inventory).flat())].sort()) {
    if (tracked.includes(n) || Object.hasOwn(lock.archiveOnly,n)) continue;
    lock.pending[n] = {status:'new',revision:snapshot.revision,reason:'新增技能需要核对中国版能力',candidate:candidate(n)};
  }
  return candidate;
}
