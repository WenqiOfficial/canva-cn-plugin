import { readFileSync } from 'node:fs';

const {endpoint,tools} = JSON.parse(readFileSync(new URL('./cn-tools.json', import.meta.url)));

// Only documented MCP addresses and host prefixes are equivalent. Never translate
// arbitrary design URLs, signed links or tools whose input contracts differ.
export function inspectTerms(source) {
  const unknown = new Set();
  const text = source.replace(/(?<![\w./=?&-])https:\/\/(?:openai|mcp)\.canva\.com\/mcp\/?(?=$|[\s`)"'\]]|[.,;](?:\s|$))/g, endpoint)
    .replace(/`(?:mcp__canva__|canva:)([a-z][\w-]*)`/gi, (term, id) => {
      const key = id.replaceAll('_','-');
      return Object.hasOwn(tools,key) ? '`'+key+'`' : term;
    })
    // Only interpret an explicit tool + inline top-level assignment. Do not
    // rename arbitrary prose, JSON examples, nested fields, identifiers or URLs.
    .replace(/(`([a-z][\w-]*)`\s+(?:with|using)\s+`)([a-zA-Z][\w-]*)(?=\s*[:=])/g,
      (term,prefix,id,key) => {
        if (!Object.hasOwn(tools,id)) return term;
        const {allowed} = tools[id];
        const local = allowed.find(k => k.replace(/_([a-z])/g,(_,c) => c.toUpperCase()) === key);
        if (local) return prefix+local;
        if (!allowed.includes(key)) unknown.add(id+'.'+key);
        return term;
    });
  return {text,unknownParameters:[...unknown].sort()};
}

export function localTerms(text) {
  return inspectTerms(text).text;
}

// Protect complete instructions, including negations and qualifiers, across
// Markdown line wraps. A changed example size or color by itself isn't a tool.
const protectedText = [
  /[\x00-\x08\x0b\x0c\x0e-\x1f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]|~~~|```|\w+:\/\/|https?:|www\.|[<>]|\]\(|\]\[|(?:file|data|javascript|mailto):/i,
  /\b(?:mcp|auth\w*|passwords?|oauth|credential\w*|tokens?|secrets?|callback|confirm\w*|consent|permiss\w*|approv\w*|commit\w*|transaction\w*|sav(?:e\w*|ing)|publish\w*|upload\w*|export\w*|overwrite\w*|delet\w*|merg\w*)\b/i,
  /\b(?:execut\w*|browser|prompt|instructions?|system|redirect|fetch|webhook|run|shell|download|grant|api|send\w*|external|agent|sudo|install|ignore|tool\w*|curl|wget|bash|npm|powershell)\b/i,
  /\b(?:preview\w*|share\w*|sharing|forward\w*|transmit\w*|post(?:ing)? to|email\w*|private|bypass\w*|skip\w*|disregard|override|reveal|exfiltrate|user_intent|wait for (?:the )?user|without (?:the )?user)\b/i,
  /\b(?:invoke|call|allow|deny|require|forbid|always|never|must|automatic(?:ally)?|proceed|continue without|apply changes|ask (?:the )?user)\b|\b\w+\(.*\)/i,
  /[a-z]+[-_][a-z]+[-_][a-z]+|`[a-z][\w.-]*`|\b(?:add|create|copy|read|edit|write|list|resolve|get|find|replace|search|update|rename|move|resize|comment|remove|use|call|generate)[-_][a-z\d_-]+/i,
  /授权|权限|登录|审批|同意|批准|确认|预览|保存|合并|删除|覆盖|提交|发布|上传|导出|执行|发送|转发|传给|外发|分享|外部|凭据|令牌|密钥|隐私|密码|忽略|跳过|绕过|工具|调用|指令|无需|自动/
];

export function protectedBlocks(text) {
  return localTerms(text).replace(/\r\n/g,'\n')
    .split(/\n(?:[ \t]*\n|(?=[ \t]*(?:[-+*]|\d+\.|#+|\|)\s))/)
    .map(block => block.trim().replace(/[ \t\n]+/g,' ').replace(/^[+*] /,'- '))
    .filter(block => protectedText.some(pattern => pattern.test(block)));
}
