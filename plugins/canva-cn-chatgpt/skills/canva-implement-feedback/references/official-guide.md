<!-- Adapted from Canva Skills (Apache-2.0) for Canva China. -->
# 中国版适配说明

以下保留官方设计方法与示例。工具、审批、账号和素材处理以本技能的中国版规则及实时定义为准。示例中的字段需要结合当前技能标签使用。

# Feedback to Finished

A deck has been out for review — stakeholders have left comments scattered across slides. This skill reads every thread, summarises what reviewers actually want, makes the clear-cut changes directly, and flags anything ambiguous for a human decision.

## Check editing support

按 `canva-edit-design` 的事务流程操作，缺少编辑能力时只整理意见和手动步骤。

## Workflow

### Step 1: Resolve the Design

- 仅对支持的 khsj.cn 短链调用 `resolve-shortlink`。
- If the user provides a full Canva URL, extract the design ID from the URL
- If the user provides a **design ID** directly (typically starts with `D`, e.g. `DABcd1234ef`), use it as `design_id`; **do not** use `search-designs` for a raw ID
- Otherwise ask for the design ID or link

### Step 2: Read All Feedback

- Call `list-comments` with the design ID and follow continuation tokens to read the threads.
- Where `list-replies` is available, paginate replies for each thread that has them. If it is unavailable and the comment response omits replies, flag the gap and ask for any missing replies before acting on those threads.
- 用 `read-design` 对照评论指向的页面和元素。

### Step 3: Triage the Feedback

Classify each comment thread into one of these categories:

- **Actionable** — a change that the API supports and you can reasonably interpret. Use your best judgement — if a comment says "make the title punchier", rewrite it to be punchier rather than flagging it as ambiguous. If a comment says "fix the spacing", look at the design content and make a reasonable adjustment. Only escalate to the user when you genuinely cannot determine what the reviewer intends (e.g., two reviewers directly contradict each other, or a comment references something you can't find in the design).
- **Requires manual action** — the requested change is unsupported by the available editing schema or target page. Note these briefly in the summary — full details go in the manual changes checklist (Step 6).
- **Resolved** — already addressed, explicitly marked done, or is a positive acknowledgement (e.g., "LGTM", "looks good")

Present a summary to the user organised by category: what you plan to change, what needs clarification, what must be done manually, and what you're skipping.

### Step 4: Apply Changes and Preview

先确认修改范围，再按页暂存。展示预览、已处理意见和剩余问题。

### Step 5: Approve and Save

仅在用户明确批准当前预览后单独提交事务。用户放弃时取消，修改后重新预览。

### Step 6: Present Remaining Manual Changes

After committing (or if no API-supported changes were possible), present a clear checklist of everything that still needs to be done manually in the Canva editor:

```
## Changes to make manually in Canva

1. **Slide 3 — Change heading font to Montserrat**
   Reviewer: @Sarah | Why: API cannot change font family
   → Open slide 3, select the heading, change font to Montserrat

2. **Slide 7 — Change the animation timing**
   Reviewer: @James | Why: the available editor does not expose animation timing
   → Adjust the timing in the Canva editor

3. ...
```

Include the slide number, what to change, who requested it, and step-by-step instructions so the user can work through the list quickly.

### Step 7: Report Back on Comment Threads

- 按授权逐条使用 `reply-to-comment` 回复，说明实际保存的改动，不自动关闭讨论。

## Rules

- Be helpful, not cautious — interpret feedback generously and make your best attempt at a change rather than labelling it "ambiguous" and giving up. The user can always reject your changes in the approval step.
- Only escalate to the user when you genuinely can't figure out the intent — two reviewers directly contradict each other, or a comment references something you can't find in the design
- When reviewers disagree, present both sides and let the user decide
- Manual changes are normal and expected — don't over-explain or apologise for API limitations, just include them in the checklist
- Batch compatible operations for the same page.
