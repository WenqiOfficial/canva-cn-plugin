# 中国版工具参数

工具快照日期为 2026-12-11。每次调用额外传入 `user_intent`。表格只列顶层字段，条件必填、互斥参数、嵌套结构和权限以实时定义为准。

| 工具 | 必填字段 | 可选或按条件填写 |
| --- | --- | --- |
| `export-design` | `design_id`、`format` | — |
| `get-export-formats` | `design_id` | — |
| `read-design` | `design_id` | `open_transaction`、`transaction_id`、`filter` |
| `resize-design` | `design_id`、`design_type` | — |
| `resolve-shortlink` | `shortlink_id` | — |
| `search-designs` | — | `query`、`ownership`、`sort_by`、`design_types`、`limit`、`continuation` |
