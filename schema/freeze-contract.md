# 华氏巨球蛋白血症工作台（小华宝 WaldPal）数据层冻结契约

- 冻结版本：`v0.1.0`
- 冻结日期：`2026-11-24`
- `schema/0001_initial.sql` SHA-256：`1f0b9b23d93c4970b11cf32b34fbb426e7ed3daf4fdbc842b762b163426d51d4`

## 冻结红线

1. 迁移只增不改：`0001_initial.sql` 与 `0002_app_setting.sql` 一经冻结不再修改，新字段或新表以 `0003_*.sql` 追加。
2. 0 判读列：全库不设任何判读类、分期类、评分分级类、线序类、疗效类或入选资格类列；MYD88 L265P / CXCR4 与 IPSSWM 仅存病历原话照录。
3. 显式 `NULL` ≠ `0`：未知日期与缺失测量值一律存 `NULL`。
4. 私密三出口隔离：看板摘要、复诊导出、AI 对话上下文均通过 `lib/privacy.mjs` 的 `filterPublicRecords()` 强制过滤 `is_private = 1`。
