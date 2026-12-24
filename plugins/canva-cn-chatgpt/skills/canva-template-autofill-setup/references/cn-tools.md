# 中国版工具参数

工具快照日期为 2026-12-11。每次调用额外传入 `user_intent`。表格只列顶层字段，条件必填、互斥参数、嵌套结构和权限以实时定义为准。

| 工具 | 必填字段 | 可选或按条件填写 |
| --- | --- | --- |
| `autofill-design` | `data` | `brand_template_id`、`design_id`、`update_in_place`、`title` |
| `copy-design` | `design_id` | `page_numbers` |
| `create-design-from-brand-template` | `brand_template_id` | `page_numbers` |
| `edit-design` | `transaction_id` | `page_index`、`operations`、`finalize`、`is_responsive`、`is_empty`、`is_editable` |
| `export-design` | `design_id`、`format` | — |
| `get-design-dataset` | `design_id` | — |
| `get-export-formats` | `design_id` | — |
| `read-design` | `design_id` | `open_transaction`、`transaction_id`、`filter` |
| `resolve-shortlink` | `shortlink_id` | — |
| `search-designs` | — | `query`、`ownership`、`sort_by`、`design_types`、`limit`、`continuation` |
