<!-- Adapted from Canva Skills (Apache-2.0) for Canva China. -->
# 中国版适配说明

以下保留官方设计方法与示例。工具、审批、账号和素材处理以本技能的中国版规则及实时定义为准。示例中的字段需要结合当前技能标签使用。

# Apply Brand

Keep the user's original request and uploaded assets or link references in view throughout. Ask one question at a time. Never invent a logo, use stock photos, or generate brand imagery.

Prefix every supported Canva `user_intent` with `[skill:canva-apply-brand]` and a space.

## Part 1: 核实已有品牌资料

1. **Find the source.** Use the supplied website, PDF, logo or design. If you only have a business name, ask for the website. If the user names an existing kit, find it with `list-brand-kits` (follow `continuation` until found) and skip to Part 2.
2. **Capture the parts.** Record the real logo, up to 4 colours (hex), heading and body fonts, and real photos. Note where each came from and whether it was observed or estimated.
3. **Capture the vibe.** Write a short vibe card from what you see: type hierarchy (scale, weight, case), colour behaviour (how much white vs accent), layout pattern (alignment, whitespace, image treatment), imagery style, and voice. Also name the brand's **signature move**: the one visual device that makes it recognisable with the logo covered (for example a slanted red sale band, or a serif headline on white with a thin red rule).
4. 用 `list-brand-kits` 核对已有套件。记录经授权的真实 Logo、照片、色值和字体，向用户确认提取结果。无法读取的资料请用户补充。
5. 不自行创建文件夹、移动素材或写入品牌套件。不能取得准确字体时说明差异。

## Part 2: Create the design

1. 按用户指定的来源核实素材。仅复用确认过的模板或设计副本。
2. 保持 Logo 的长宽比。优先通过 `edit-design` 暂存文字、颜色和素材调整，复读预览；缺失资源或不支持的调整要明确列出。
3. Instagram 贴文可同时参考 `canva-instagram-post`。

## Part 3: Bespoke design and quality gate (mandatory, never skip)

在副本上开启事务。先用 `read-design` 检查图文位置，再用 `edit-design` 暂存调整。

**Order of work:** capture → design plan → build with exact assets → apply kit colours and fonts → 7-item gate. Before the gate, confirm the active kit in the Brand panel is the right one.

### A. Make it bespoke
Before editing, write a 3-line design plan for THIS brand, derived from its vibe card: (1) the signature move you will use, (2) the layout skeleton (where headline, image, CTA and logo go), (3) what to avoid because the brand never does it. Build a fresh layout for each brand and request. Never reuse another brand's layout or a generic template.

- **Imagery:** 使用确认过的品牌原图，保持画面风格和主体比例。
- **字体**　优先保留母版字体。可调整字号、字重和对齐。缺失的字体或不支持的字族调整需注明。
- **Colour:** use the accent as sparingly (or as loudly) as the brand does.
- **Logo:** 保持真实 Logo 的原始比例、边距和对比度，避免拉伸或替换为生成图。

### B. Quality gate (run after EVERY apply, before commit)
Look at the returned preview and score each item pass or fail. Fix every fail, re-apply and re-check. Allow at most two fix rounds, then stop and tell the user what remains.

1. **Brand feel:** with the logo covered, would someone recognise the brand? Does the signature move appear?
2. **Hierarchy:** one dominant headline and one clear call to action.
3. **No pasted-on look:** images and logos are never loose white or coloured boxes on a coloured background. Frame them (card, border, shadow), blend them, or place them on matching colour.
4. **Alignment:** text alignment is set deliberately (centre text in buttons and bands, never default left). Items in a row share a centre line. Margins are even. Nothing is off the page unless it is an intentional bleed.
5. **Readability:** contrast is strong and every text element is legible at phone-feed size.
6. **Exactness:** exact assets used, true aspect ratios, no clipped or stretched images, no duplicate layers.
7. **警告**　逐条区分实际遮挡和有意叠放，修复缺陷并向用户说明仍存在的警告。

### C. Deliver
通过检查后展示预览，等用户明确批准后单独保存。交付真实链接，列出缺失的素材、字体或仍需调整的页面。
