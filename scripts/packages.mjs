import assert from 'node:assert/strict';
import { config, json, names } from './skills.mjs';

export const hosts = {
  codex: {dir:'plugins/canva-cn', catalog:'.agents/plugins/marketplace.json', manifest:'.codex-plugin/plugin.json'},
  claude: {dir:'plugins/canva-cn-claude', catalog:'.claude-plugin/marketplace.json', manifest:'.claude-plugin/plugin.json'},
  antigravity: {dir:'plugins/canva-cn-antigravity', catalog:'.antigravity-plugin/marketplace.json', manifest:'plugin.json'},
  cursor: {dir:'plugins/canva-cn-cursor', catalog:'.cursor-plugin/marketplace.json', manifest:'.cursor-plugin/plugin.json'},
  chatgpt: {dir:'plugins/canva-cn-chatgpt', manifest:'plugin.json'}
};

const name = 'canva-cn';
const market = 'canva-cn-skills';
const displayName = '可画中国版';
const description = '用可画中国版制作海报、演示文稿、小红书笔记和简历，复用母版、绘制矢量插画、校对内容并批量填充模板。';
const owner = {name:'WenqiOfficial'};
const repository = 'https://github.com/WenqiOfficial/canva-cn-plugin';
const keywords = ['canva','可画','中国版','design','海报','小红书','PPT','模板'];
const prompts = ['把这份提纲做成可画演示文稿','用旧稿做一张新的可编辑海报','逐页核对活动日期和地点'];
const schema = 'https://agent-plugins.org/schemas/1.0.0/';
const logo = './assets/logo.png';
const url = config.endpoint;
assert.equal(url,'https://mcp.canva.cn/mcp');
const connection = server => ({mcpServers:{[name]:server}});
const skillPaths = names.map(n => './skills/'+n);

export function packages(version,skills,icon) {
  const output = new Map();
  const common = {name,version,description,author:owner};
  const links = {homepage:repository,repository,license:'Apache-2.0'};
  for (const [host,{dir,catalog,manifest}] of Object.entries(hosts)) {
    const codex = host === 'codex';
    const source = './'+dir;
    const entry = codex ? {name,source:{source:'local',path:source},description,
      policy:{installation:'AVAILABLE',authentication:'ON_INSTALL'},category:'Productivity'} :
      {name,source,description};
    const metadata = codex ? {interface:{displayName}} : {owner,metadata:{description,version}};
    if (catalog) output.set(catalog,json({name:market,...metadata,plugins:[entry]}));
    const add = (path,data) => output.set(dir+'/'+path,json(data));
    const discovery = {skills:'./skills/',mcpServers:'./.mcp.json'};
    if (host === 'chatgpt') {
      // A bundled mcp.json (even HTTPS) makes imported plugins desktop-only on ChatGPT.
      // Users connect the remote server separately under the name used by these skills.
      add(manifest,{$schema:schema+'plugin.schema.json',...common,...links,keywords,
        extensions:{'com.openai':{interface:{
          displayName,logo,composerIcon:logo,shortDescription:'可画设计技能，需另接中国版 MCP',
          longDescription:description+' 社区维护。需另行连接 canva-cn（https://mcp.canva.cn/mcp）并完成授权。仅安装技能无法访问设计，AI 生成可能消耗可画额度。',
          developerName:owner.name,category:'Creativity',capabilities:[],websiteURL:repository,
          supportURL:repository+'/issues',privacyPolicyURL:repository+'/blob/main/PRIVACY.md',
          defaultPrompt:prompts
        }}}});
      output.set(dir+'/assets/logo.png',icon);
    } else if (codex) {
      add(manifest,{...common,...links,keywords,...discovery,interface:{
        displayName,logo,composerIcon:logo,shortDescription:displayName+'的 '+names.length+' 个设计技能',
        longDescription:description+' 社区维护，使用可画中国版账号授权。',developerName:owner.name,
        capabilities:['Interactive','Read','Write'],websiteURL:repository,defaultPrompt:prompts
      }});
      // A plugin-specific loopback path selects DCR on Codex. Other clients negotiate their own OAuth callback.
      add('.mcp.json',connection({type:'http',url,oauth:{callbackUrl:'http://127.0.0.1/canva-cn/callback'}}));
      output.set(dir+'/assets/logo.png',icon);
    } else if (host === 'antigravity') {
      add(manifest,{$schema:schema+'plugin.schema.json',...common,...links,displayName,logo:'assets/logo.png',
        keywords,suggestedPrompts:prompts,skills:skillPaths});
      add('mcp.json',{$schema:schema+'mcp.schema.json',...connection({type:'streamable-http',url})});
      add('mcp_config.json',connection({serverUrl:url}));
      output.set(dir+'/assets/logo.png',icon);
    } else if (host === 'claude') {
      add(manifest,{...common,...links,keywords,skills:skillPaths,mcpServers:'./.mcp.json',
        privacyPolicyUrl:repository+'/blob/main/PRIVACY.md'});
      output.set(dir+'/.claude-plugin/icon.png',icon);
      add('.mcp.json',connection({type:'http',url}));
    } else {
      assert.equal(host,'cursor');
      add(manifest,{...common,displayName,...discovery});
      add('.mcp.json',connection({type:'http',url}));
      add('.cursor/mcp.json',connection({url}));
      output.set('.cursor/mcp.json',json(connection({url})));
    }
    for (const [path,content] of skills) output.set(dir+'/'+path,content);
    const plugin = JSON.parse(output.get(dir+'/'+manifest));
    assert.equal(plugin.version,version);
    assert.equal(plugin.name,entry.name);
    const registered = Array.isArray(plugin.skills) ? plugin.skills : skillPaths;
    assert.deepEqual(registered,skillPaths);
    for (const path of registered) {
      const body = output.get(dir+'/'+path.slice(2)+'/SKILL.md');
      assert(body?.startsWith('---\nname: '+path.slice(9)+'\n'), 'Invalid skill in '+host+': '+path);
    }
  }
  return output;
}
