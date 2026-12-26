// Reconcile one draft with the published lock or a blocked upstream snapshot.
// Only validated identifiers reach Markdown. Diagnostics and candidate data stay in JSON.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const bot = 'github-actions[bot]';
const branch = 'review/canva-skills';
const ref = 'refs/heads/' + branch;
const sha = /^[a-f0-9]{40}$/;
const pendingPath = 'upstream/pending.json';

function markedBody(title, body) {
  const digest = createHash('sha256').update(title + '\n' + body).digest('hex');
  return body + '\n\n<!-- canva-sync-' + digest + ' -->';
}

function owned(pr, repo) {
  const body = (pr.body ?? '').replace(/\r\n/g, '\n');
  const text = body.split('\n\n<!-- canva-sync-')[0];
  return pr.draft && pr.user.login === bot && pr.head.repo?.full_name === repo &&
    pr.head.ref === branch && pr.base.ref === 'main' && markedBody(pr.title, text) === body;
}

function draft(report) {
  const {revision, baseline, pending, blocked} = report;
  assert(sha.test(revision) && sha.test(baseline), 'Invalid upstream revision');
  const title = (blocked ? '全局待审' : '技能待适配') + ' · Canva Skills ' + revision.slice(0,12);
  const lines = [
    blocked ? '本次上游更新需要整体审查，已保留候选快照。' : '兼容部分已发布，下列技能仍待适配。',
    '', '请核对 `upstream/pending.json`，从 main 另开修复分支。请勿合并此草稿。', ''
  ];
  if (blocked && Object.keys(pending).length) lines.push('已发布版本仍待适配的技能', '');
  for (const name of Object.keys(pending).sort()) {
    const label = /^[a-z0-9][a-z0-9_-]{0,63}$/.test(name) ? name : '未识别的技能名';
    lines.push('- ' + label + (pending[name].status === 'held' ? '（沿用稳定版）' : '（新候选，未安装）'));
  }
  lines.push('', '[官方提交](https://github.com/canva-sdks/canva-skills/tree/' + revision + ')');
  if (baseline !== revision) lines.push('[官方差异](https://github.com/canva-sdks/canva-skills/compare/' + baseline + '...' + revision + ')');
  return {title, body: markedBody(title, lines.join('\n'))};
}

export function reconcile(state, {repo, event, read, api, git}) {
  assert(['review', 'ready'].includes(state));
  const lock = JSON.parse(read('upstream.lock.json'));
  const blocked = state === 'review';
  const pending = lock.pending;
  const needed = blocked || Object.keys(pending).length > 0;
  const head = encodeURIComponent(repo.split('/')[0] + ':' + branch);
  const pulls = api('pulls?base=main&state=open&head=' + head);
  assert(pulls.length <= 1, 'Multiple review PRs found');
  const [pr] = pulls;
  if (!needed && !pr) return '';
  if (pr && !owned(pr,repo)) return '审查草稿已由维护者接手，保留其内容。';
  // A release PR uses a pinned lock and did not check the latest upstream candidate.
  if (pr && event === 'push' && pr.title.startsWith('全局待审')) return '保留全局草稿，等待下一次上游同步复核。';

  const main = git(['rev-parse','HEAD']);
  const remote = git(['ls-remote','--heads','origin','refs/heads/main',ref]);
  const refs = new Map(remote.split('\n').map(line => line.split(/\s+/).reverse()));
  if (refs.get('refs/heads/main') !== main) return '主分支已有新提交，保留草稿，等待下次同步。';
  const previous = refs.get(ref);
  const parents = ['-p',main];
  if (previous) {
    assert(sha.test(previous) && (!pr || pr.head.sha === previous), 'Review branch moved');
    git(['fetch','--no-tags','--depth=1','origin',ref]);
    assert.equal(git(['rev-parse','FETCH_HEAD']),previous,'Review branch moved during fetch');
    const [author,committer,subject] = git(['show','-s','--format=%ae%n%ce%n%s',previous]).split('\n');
    if (author !== '41898282+github-actions[bot]@users.noreply.github.com' || committer !== author ||
        !/^Review Canva Skills [a-f0-9]{40}$/.test(subject)) return '审查分支有人工提交，保留其内容。';
    parents.push('-p',previous);
  } else assert(!pr, 'Review branch no longer exists');

  if (!needed) {
    const current = api('pulls/' + pr.number);
    if (!owned(current,repo) || current.head.sha !== previous || current.comments || current.review_comments ||
        current.requested_reviewers?.length || current.requested_teams?.length || current.assignees?.length ||
        current.labels?.length || current.milestone || api('pulls/' + pr.number + '/reviews').length) {
      return '待审问题已解决，有人参与的草稿保留给维护者处理。';
    }
    api('pulls/' + pr.number, {state:'closed'}, 'PATCH');
    return '待审问题已解决，已关闭机器人草稿 #' + pr.number + '。';
  }

  const details = blocked ? JSON.parse(read('.cache/review.json')) :
    {revision:lock.revision, baseline:lock.changes.from, version:lock.version};
  const report = {...details, blocked, pending};
  const {title,body} = draft(report);
  // Use a private index. Never stage generated packages or candidate files on main.
  git(['read-tree',main]);
  const add = (path,content) => {
    const oid = git(['hash-object','-w','--stdin'],content);
    git(['update-index','--add','--cacheinfo','100644,' + oid + ',' + path]);
  };
  add(pendingPath,JSON.stringify(report,null,2) + '\n');
  if (blocked) {
    const snapshot = read('.cache/candidate.json');
    assert.equal(JSON.parse(snapshot).revision,report.revision,'Unexpected candidate revision');
    add('upstream/snapshot.json',snapshot);
  }
  const tree = git(['write-tree']);
  if (!previous || tree !== git(['rev-parse',previous + '^{tree}'])) {
    const commit = git(['commit-tree',tree,...parents,'-m','Review Canva Skills ' + report.revision]);
    git(['push','origin',commit + ':' + ref]);
  }

  if (!pr) {
    const created = api('pulls',{head:branch,base:'main',draft:true,title,body},'POST');
    return '已创建适配草稿 #' + created.number + '。';
  }
  if (pr.title !== title || pr.body.replace(/\r\n/g, '\n') !== body) {
    api('pulls/' + pr.number,{title,body},'PATCH');
  }
  return '继续跟进适配草稿 #' + pr.number + '。';
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const repo = process.env.GITHUB_REPOSITORY;
  const run = (cmd,args,input) => execFileSync(cmd,args,{input,encoding:'utf8',maxBuffer:8*1024*1024}).trim();
  const message = reconcile(process.argv[2],{
    repo, event: process.env.GITHUB_EVENT_NAME,
    read: path => readFileSync(path,'utf8'),
    git: (args,input) => run('git',args,input),
    api: (path,data,method = 'GET') => JSON.parse(run('gh',
      ['api','repos/'+repo+'/'+path,'--method',method,...(data ? ['--input','-'] : [])],
      data && JSON.stringify(data)))
  });
  if (message) {
    console.log('::notice::' + message);
    const linked = message.replace(/#(\d+)/,'[#$1]('+process.env.GITHUB_SERVER_URL+'/'+repo+'/pull/$1)');
    appendFileSync(process.env.GITHUB_STEP_SUMMARY,linked + '\n');
  }
}
