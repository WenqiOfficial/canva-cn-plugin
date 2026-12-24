<!-- Adapted from Canva Skills (Apache-2.0) for Canva China. -->
# 中国版适配说明

以下保留官方设计方法与示例。工具、审批、账号和素材处理以本技能的中国版规则及实时定义为准。示例中的字段需要结合当前技能标签使用。

# Canva Thumbnail Maker

Build an editable Canva thumbnail that follows the patterns of what is performing best now in the video's category, using real frames from the user's own video (no stock or invented imagery).

Prefix every supported Canva `user_intent` with `[skill:canva-thumbnail-maker]` and a space.

Discover the available tools and check their live schemas before starting.

确认素材和用途，先检查能否读取原始画面。

## 1. Understand
取得主题、平台、标题和已获授权的截图或关键帧。只有视频链接时请用户提供可用画面，未查看的视频不能猜测内容。

## 2. Research (last 30 days)
有用户提供的参考样本时比较近 30 天内可核实的公开数据。没有数据就省略排名，不能编造表现。
- 有样本时记录标题、浏览量、发布日期和缩略图。仅使用已提供且可核实的内容。
- Record per thumbnail: composition, face/expression, exact text (words, style, colour, position), palette/contrast, graphic devices, clear bottom-right corner.
- Keep the 3-5 patterns that repeat, with counts (e.g. "6 of 9 use one oversized white word"). Show the user the summary with views and dates.

## 3. Choose frames
- **视频文件**　若用户已提供可用关键帧，结合时间点选择代表性画面。
- **Provided stills:** compare the images directly and use the best frame for the brief.
- **链接来源**　只用用户有权使用的原始帧和已确认的时间点。

Pick the best 2-3 frames: one clear subject at phone size, strong colour and contrast, sharp, expressive face if winners use faces, space for text, bottom-right clear, honest to the video. Give one line of reasoning each.

需要抠图时，请用户提供透明背景的主体。

## 4. Build in Canva
1. 总结构图和文字层级，保留真实的主体与关键帧。
2. 在母版副本中放入经核实的素材。纯概念图可先出 poster 候选。
3. 在可编辑稿上核对尺寸和比例，再按目标调整。
4. 用 `read-design` 核对画面。检查 16:9 比例、真实主体、标题和右下角留白。修复后展示预览，批准保存后复核。预览不足时列出无法检查的部分。

## Final reply
Short: Canva link, the 3-5 patterns used (with date range and sample size), frames and timestamps when known, and limits (low-res frames, small sample or unavailable research). "Best performing" means high-view videos from a one-month sample, not a CTR guarantee.

仅在用户要求时制作其它版本，发布由用户完成。

## References

- `references/delivery.md` 说明中国版交付方式。
