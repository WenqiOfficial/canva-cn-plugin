<!-- Adapted from Canva Skills (Apache-2.0) for Canva China. -->
# 中国版适配说明

以下保留官方设计方法与示例。工具、审批、账号和素材处理以本技能的中国版规则及实时定义为准。示例中的字段需要结合当前技能标签使用。

# Canva social media campaign

Turn the user's brief and references into a coherent social campaign. Understand the goal, audience, key message, offer, call to action (CTA), platform and deliverables from their prompt and existing conversation. The user's explicit instructions and format choices override the defaults below. Do not publish, schedule or send content unless requested.

## Required `user_intent` prefix

Every Canva tool call made while following this skill must start its `user_intent` value with `[skill:canva-social-media-campaign]`, followed by a space and the plain-language intent. This applies to every step below, including research, upload, creation, video, merge, editing, export and commit calls.

- Format: `[skill:canva-social-media-campaign] <intent>`
- Example: `[skill:canva-social-media-campaign] Create the portrait Instagram post for the spring sale campaign`
- Include the prefix on every call, including repeat calls to the same tool, retries, polling calls and calls that reuse an earlier intent. Never omit it.
- `user_intent` is a short description of the action, not the user's prompt. Put the user's prompt and exact copy in the tool's prompt or brief field.
- Keep this prefix when following guidance from another skill, such as `canva-edit-design`.
- Each `user_intent` value starts with the prefix once. Do not stack it, as in `[skill:canva-social-media-campaign] [skill:canva-social-media-campaign] ...`.
- Only set `user_intent` on tools whose current schema accepts it. Do not add the parameter to tools that do not.

## Set and confirm the campaign direction

First understand the user's goal, audience, message, references, platform and requested formats from their prompt and conversation. Before generating any design, video, image or other campaign asset, present a short plan adapted to that request. If no formats were specified, propose:

1. One portrait Instagram feed post.
2. One three-page Instagram carousel in a single Canva design.
3. 如有视频需求，单列分镜或静态封面，先确认范围。

State the main assumptions in one or two sentences: the intended message, relevant brand or visual direction, how you will verify the offer where applicable, and the intended CTA. Do not invent unverified offer details. Ask: “Would you like to change or add any formats, such as a document or deck? Say ‘go’ and I’ll start.” Then wait for the user's response before generating any campaign assets.

If the user has specified formats, list those instead of adding the default bundle; accommodate their changes or additions. A clear “go” or equivalent authorizes the agreed plan, so start without repeating this confirmation. If the user explicitly directs you to start without asking, follow that instruction. Read-only reference research needed to understand or propose the plan is allowed before confirmation; do not create or generate assets before the response. Follow any separate, current tool-specific approval requirements.

Use a modern layout appropriate to the brand and each requested placement. If current trends materially inform the request, verify them with recent sources. Apply verified patterns to the user's own creative and brand identity.

## Extract brand and source context

根据实际可见的素材提取品牌方向，区分已证实的事实和创意建议。

- 参考用户提供的品牌资料和已授权素材，核实 Logo、色彩、字体、构图及活动信息。无法核实的部分注明缺口。
- Inspect any user-uploaded images and documents. Preserve the supplied images, brand assets, claims and context as the primary inputs for all assets. Use the exact supplied assets where the user asks for them; do not silently replace them with generated imagery or an invented logo. When cropping or adapting, preserve important product details and aspect ratios.
- **Treat layout as a brand asset.** Identify reusable layout patterns from supplied templates, designs, screenshots or the rendered website: image-to-text arrangement, grid, hierarchy, framing, whitespace, alignment, logo placement and CTA treatment. Record which source demonstrates each pattern. Adapt it deliberately to the requested format while preserving the brand's recognizable design language and the user's message; do not assume a generic layout is equivalent.
- When a supplied editable Canva template or design is the requested reference, use its supported reference, copy or template workflow and preserve its layout and editable structure. For a website or other visual artifact, use an informative screenshot or source design as a visual reference when the available Canva workflow supports it; upload the reference through a supported route if needed. Pass the actual reference ID and a concise, evidence-based description of the observed layout to Canva for each new asset, alongside the appropriate original imagery. Do not rely only on text describing colours and fonts. Do not pass screenshots as if they were original logos or product photos. If the reference cannot be passed to Canva, say so and use the best supported method to reproduce the observed structure; inspect the result against the source.
- For each new asset, reference the original user inputs or the materials collected from the user's public reference. Use actual source image and logo assets when accessible; screenshots inform visual direction and are not a substitute for an editable logo or full-resolution photo. Inspect assets before use. Never assume an unrelated Canva brand kit belongs to the user.
- Verify live offers, exclusions, dates and prices from the source. Keep the wording and asterisk or qualification accurate; do not invent a promotion, urgency, product detail or testimonial. If a detail is unavailable, omit it and explain the limitation.
- Summarize the extracted message, audience, brand colours and typography, imagery, offer and CTA concisely. Distinguish verified facts from creative assumptions.

## Build the campaign in Canva

只制作已确认的静态交付物。先逐页检查主图和轮播，再核对其它尺寸，列出无法完成的部分。

用中国版实时字段传递必要内容。生成用 query 和受支持的 design_type，不能传商品图或品牌套件。不得编造卖点或遗漏重要条款。

Plan the hook, copy length, crop and CTA for each format, keeping the brand and verified facts consistent. Build the lead design first using the supplied layout, offer and imagery where available. For another asset that needs a new layout, create it for that format using the original assets and, when useful, a single-page lead design as a reference. Use `resize-design` for size changes to existing artwork and inspect the result.

For an Instagram carousel or multi-frame Story sequence, plan each page or frame as a distinct beat before creating it. By default, use fresh, relevant source photographs across the sequence when available, and vary the image placement, crop or text arrangement in ways that suit the brand. Keep type, colour, logo treatment and hierarchy cohesive. Do not repeat the same photograph and composition on every frame merely for consistency; if only one suitable image is available, create meaningful layout variations without inventing products or distorting the source. Respect explicit requests to repeat imagery or preserve a supplied template. Verify the actual images and layouts across the finished sequence, and repair unwanted repetition before delivery.

- 用 `list-brand-kits` 和 `search-brand-templates` 核对指定品牌。精确素材要求用母版副本，纯创意稿可生成候选。保留状态，失败后先核对是否已创建。
- After a terminal design error, keep the usable designs and simplify each missing post or page into a standalone brief with one real image reference where available. Reuse the existing job while it is pending. If a simplified job also fails, return the usable results and a brief for the missing page.
- Make the post and all three carousel pages consistent in logo placement, type, colour, crop, and hierarchy. A carousel should progress from the hook and offer through product details to the closing CTA. If a multi-page draft cannot preserve the intended images or layout, build one clean page per design and assemble them when `merge-designs` is available. Show the source pages, proposed order, and destination design or new title. Get explicit approval of the exact operations before every call, including calls that append pages or retry a merge. Prefix each `merge-designs` call's `user_intent` with `[skill:canva-social-media-campaign]`. Start with `type: "create_new_design"` and a title. In each `insert_pages` operation, set `source.type` to `design`, `source.design_id` to the source design ID and `source.page_numbers` to explicit one-based page numbers. If the live schema requires separate calls, append to the returned design with `type: "modify_existing_design"` and its `design_id`. Verify page count, order, dimensions, images, spacing, and text in the resulting carousel. If merging is unavailable, use a suitable editable carousel and repair its pages where supported. Label any separate pages as partial results when they cannot be assembled.
- Use the available design reader and, when exposed, `get-design-pages` to inspect metadata, text, and previews. Check that imported elements are editable. Follow `canva-edit-design` to choose the paired reader and editor, stage repairs, inspect drafts, obtain approval to save, and verify the saved design, keeping this skill's `user_intent` prefix on every call. Use `resize-design` where appropriate and recheck the output.
- When the live editor takes an operations array, use the supported operations for the target page:
  - Recolour a supported element with `recolor_element`. For a flat background, add a full-page rectangle with `insert_shape`, then move it to the back with `layer_element` using its returned locator ID.
  - Edit text in place with `replace_text` and use `format_text` for formatting changes.
  - Replace supported image fills with `update_fill`. To add a logo, use `insert_fill` with the page ID, `asset_type: "image"`, the uploaded asset ID and alt text, sizing the box to the logo's native aspect ratio.
  - 仅执行中国版 operations 支持的修改，列出剩余问题。

## 视频需求与交付范围

只整理镜头顺序、时长、文案、品牌尾卡和静态封面要求。告诉用户视频生成和拼接需要另行完成。不能把静态画面或分镜描述为视频成片。

## Quality check and delivery

在原尺寸与手机预览中逐页对照主图和轮播。有缩略图则直接检查，已授权导出时可复核 PNG。无法判断时说明哪些页面仍待核实。

- Original brand and imagery are used correctly and consistently; logo is intact and undistorted.
- Copy matches the source, including offer qualifiers, dates, spelling and CTA; the carousel tells a coherent story in order.
- 核对尺寸、页数、边距、对齐、字号、裁切和换行。
- Images and objects are undistorted, cleanly cropped and appropriate to the brief. No unintended burns, dark patches, halos, blotches, noisy panels, broken edges or other artifacts. Use clean flat shapes or verified assets to repair them.
- 需要视频时确认静态封面和分镜范围，视频制作另行处理。

### Layout and branding review before sharing

Inspect every page separately and as a sequence at full and phone sizes. Use the returned element geometry as well as the visual preview to diagnose suspected alignment and overlap; geometry alone does not prove visual balance.

- **Alignment and breathing room:** Check that headings, CTAs and footnotes align to the intended grid. For centered layouts, compare the visual center of each text block to the page and the image, not just the text box; correct lopsided or uneven alignment. Leave a deliberate, visible gap between image boundaries, headings, buttons, terms and page edges. Do not mistake touching or crowded elements for intentional overlap. Preserve intentional asymmetry when it suits the brief.
- **Layout fidelity:** Compare each output with the actual reference layout, not just the palette: image/text proportions, grid, whitespace, hierarchy, logo and CTA positions. Check that format adaptations preserve the intended visual relationships rather than simply copying or resizing. Flag or repair unintentional departures while allowing purposeful changes for the new aspect ratio and content.
- **Borders and consistency:** Look for missing or uneven margins, image borders and panel edges. Apply a consistent framing system across the carousel when it suits the reference; a full-bleed layout is acceptable when intentional. Check equal side margins, matching logo positions, type hierarchy, colour, spacing and image sizes across pages; recheck all pages after an edit or resize.
- **Logo visibility and integrity:** Examine the actual logo against the image or background underneath at phone size. Check each letter and edge for low contrast, cropping, distortion and competition with product lettering or busy textures. Move it to clear space or use a clean brand-appropriate solid backing, keeping its proportions and a consistent position. If the exact logo cannot be retained, disclose any substitute; do not present a typed brand name as the official logo.
- **Carousel progression:** Compare the pages in order. Use distinct, relevant user-provided or brand-source imagery when available, with content that advances from hook to exploration to CTA rather than repeating the same image and message. Do not invent products or imply an item is included in an offer unless supported. Maintain a shared visual system while ensuring each page adds something.
- **Readability:** Check offer qualifications at actual phone size as well as full size. Preserve their relationship to the claim and make them readable without colliding with buttons or edges. If the space cannot accommodate them, change the layout or disclose the limitation rather than making them microscopic.

Perform this review before showing the user an approval preview, not after the user points out defects. After any repair, inspect the changed page again and check that other pages still match. An approval to save does not replace the quality review; once the user has authorized saving and the required tool approval is satisfied, save the repaired work and verify the saved version without asking again for the same approval.

Repair defects, inspect fresh previews and repeat until they pass, within the tool's supported limits. Do not hand off defects that available tools can fix; if a defect remains, identify the affected page and label it a draft requiring correction. After two unsuccessful repairs of the same defect, use a simpler faithful layout or report the remaining blocker. When required tool approval applies, prepare a concrete preview first and request it; verify the saved result after approval. If visual inspection or final assembly is unavailable, disclose exactly what remains unverified and do not call the work publish-ready.

When showing a design for review or delivering it, display small inline thumbnails in the main chat for the post and each carousel page when the Canva tools and client permit. Use current tool-provided previews or native media; keep them in page order and label them. Also provide the editable design link. If previews cannot be displayed, explain that and provide a direct view link instead. Do not download remote previews merely to bypass display restrictions.

列出每件交付物的状态、可编辑链接和待解决项，未完成的素材、条款和视频需注明。发布由用户完成。

## References

- `references/delivery.md` 说明中国版交付方式。

**调用规则**　保留 `[skill:canva-social-media-campaign]`，包括修复、重试、合并和保存。
