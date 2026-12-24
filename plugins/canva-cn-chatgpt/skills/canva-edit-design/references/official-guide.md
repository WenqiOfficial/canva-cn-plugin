<!-- Adapted from Canva Skills (Apache-2.0) for Canva China. -->
# 中国版适配说明

以下保留官方设计方法与示例。工具、审批、账号和素材处理以本技能的中国版规则及实时定义为准。示例中的字段需要结合当前技能标签使用。

# Canva Design Editing

Edit a Canva design using a single transaction. Discover the connected host's tools first. The same tool name can have different schemas depending on the connector.

## Workflow

1. 用设计 ID、完整编辑链接或支持的 khsj.cn 短链确认目标。
2. 通过 `read-design` 开启事务，保留页面和元素的最新标识。
3. 用 `edit-design` 按页暂存操作，保持事务开启。
4. **Preview.** Inspect the returned draft state and thumbnails. With the operations-based reader, pass the transaction ID to `read-design` to re-read an unsaved draft if needed. Show the user the changed pages and summarise the edits. For responsive pages, use the draft document when a thumbnail is unavailable.
5. **Save or discard.** After explicit approval of the preview, call the same editing tool with the transaction ID and `finalize: "commit"`. To discard the draft, call it with `finalize: "cancel"`. Send either action in a separate call with no operations or code. Share the Canva edit link after a successful save.

## Choose supported operations

Check the live schema and the targeted page before staging. The operations-based editor supports `replace_text`, `find_and_replace_text`, `format_text`, media and layout changes, and `update_title`. Use returned locator IDs to target existing elements and returned page IDs for page-level operations. For responsive pages, follow the live restrictions and set `is_responsive`, `is_empty` and `is_editable` as documented. Use `find_and_replace_text` for populated responsive text and reserve `replace_text` for the empty cases described by the schema.

Flag changes the available editor cannot make so the user can finish them in Canva. If staging or saving fails, check the transaction state before retrying. Report whether the changes were saved, discarded, or remain pending.
