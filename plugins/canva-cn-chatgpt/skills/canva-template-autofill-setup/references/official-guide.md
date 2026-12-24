<!-- Adapted from Canva Skills (Apache-2.0) for Canva China. -->
# 中国版适配说明

以下保留官方设计方法与示例。工具、审批、账号和素材处理以本技能的中国版规则及实时定义为准。示例中的字段需要结合当前技能标签使用。

# Canva Template Autofill Setup

将普通副本设置为可重复填入数据的设计。先确认字段，再标注、预览、保存并核实，发布由用户处理。

## When to use

The user has a Canva design or brand template and wants to reuse it with changing content. They rarely say "autofill" or "tag". Typical phrasings:

- "I want to reuse this deck every time with new content."
- "Make this template fillable from my emails / CRM / sheet."
- "Set this up so I can generate one per client / week / customer."
- "Prep this template so you can fill it for me."

先取得设计或模板链接，缺少母版时请用户提供，或转 `canva-cn-template-manager`。

## Workflow

1. **Clarify intent (one short question at most).** Confirm the data source they plan to fill from (Gmail, CRM, sheet, etc.) and how often they'll reuse it. This shapes how detailed the fields should be. If they already said, skip. If there is no existing design and the user wants a new one created, first confirm what the template is for (e.g. pitch deck, client report, weekly update) and create a design that fits that purpose. Never tag a blank or generic design.

2. 用 `copy-design` 或 `create-design-from-brand-template` 准备可编辑副本，保留原设计 ID 供核对。

3. 用 `read-design` 开启事务并阅读全部页面，记录文字、图片、定位 ID 和现有 `get-design-dataset` 映射。

4. **Propose the field schema. Do not tag yet.** Present one table with:
   - Field name in `snake_case` (e.g. `deck_title`, `problem_1_title`, `statistics_chart_1`)
   - Where it appears (pages / elements)
   - Current placeholder text
   - 字段类型只选可标注的文字和图片。其它字段按已有数据集保留。

   Rules for good fields:
   - Fields repeated across pages (nav logo text, cover and closing company name, contact details) share one field, filled once.
   - Name by meaning, not position, so the schema survives layout changes.
   - Split title and body for repeating blocks (`problem_1_title`, `problem_1_body`).
   - 新图表字段转为人工处理，不改动现有图表。
   - If a text box mixes a label and a value (e.g. "Presented By : Lars Peeters"), tag the whole box and note that the fill value must include the label.

5. **Ask what stays fixed.** List elements you propose to leave untagged (section headings, table of contents, framework labels like Vision / Mission / TAM / SAM / SOM, brand photos, logos, nav, page numbers) and let the user confirm or change. Fixed elements are what keep the template on-brand at scale.

6. **Wait for approval.** This is the quality checkpoint. Do not apply tags until the user approves or edits the schema.

7. 在一个固定页先用 `edit-design` 的 `update_autofill_field` 标注，核对后再处理其余页面。只改标签，不移动或修改样式。

8. **Quality check, then save.**
   - Compare each page's thumbnail with the original's. Nothing should have shifted, overlapped or changed.
   - 逐条对照原有重叠和新增警告，记录有意叠放并修复新增遮挡。
   - 展示草稿，取得用户对当前预览的明确批准后单独保存。用 `get-design-dataset` 复核字段数量、类型和名称，包括原有图表。

9. 交付设计链接、字段分组和固定项清单。需要作为品牌模板发布时，说明需由用户自行操作。

10. **Offer the next step.** Ask if they'd like you to fill a copy now from their data source (`autofill-design` with the tagged design's ID, creating a new design each time), and ask about any fill preferences (for example, which company details to show on the cover).

## When the user then fills the design

If the user asks to fill the tagged design (from Gmail, a web search, dummy data, etc.), run this check on the result before handing it back:

- Fill into a new copy (`autofill-design` with `design_id`, not in place) so the tagged design stays reusable.
- View every page's thumbnail and compare with the original layout.
- Keep each value close to the placeholder's length. Large display text (cover title, "Thank You") must stay on one line. Short fixed-width boxes (contact details, phone numbers) wrap easily, so shorten the value.
- For chart fields, leave the first header cell empty or a plain label and check the legend for a stray extra series.
- If text wraps, spills into another element or overlaps a photo, shorten the value and refill with `update_in_place` on the filled copy, then re-check.

## Guardrails

- Never modify the original design or template; always work on the copy.
- Never apply tags before the user approves the schema.
- 品牌模板发布由用户自行完成。
- If a tagging call fails or an element can't be tagged, report it plainly and leave it fixed rather than guessing.
- Don't invent data. Placeholders stay as placeholders until a fill step supplies real content.
- Keep the user's brand intact: don't change colors, fonts, layout or copy while tagging.

## Output

A tagged Canva design the user can reuse, with a verified autofill dataset and a layout that matches the original, plus a short summary: link, field count by type, and the list of fixed elements.
