# Twin Jewels database

Run in this order: 01_schema, 02_tables, 03_rules, 04_queries_views, 05_logic, 06_seed (folder `/database/`).

| Requirement | File | Database object | App page / button |
|---|---|---|---|
| Schema, extension, ENUM | 01 | `audit`, `pgcrypto`, `order_status` | Status log when an order changes |
| PK, FK, NOT NULL, DEFAULT | 02 | all tables | Whole app |
| CHECK, UNIQUE | 03 | `chk_*`, `uq_*` | Whole app |
| INNER JOIN, LEFT JOIN, COALESCE | 04 | `v_order_report` | reports.html: Order report |
| SELF JOIN | 04 | `v_category_parents` | reports.html: Category parents |
| GROUP BY, HAVING | 04 | `v_category_stock` | reports.html: Stock by category |
| FULL OUTER JOIN | 04 | `v_product_sales` | reports.html: Product sales |
| Correlated NOT EXISTS | 04 | `v_unsold_products` | reports.html: Unsold products |
| CTE | 04 | `v_monthly_sales` | reports.html: Monthly sales |
| Recursive CTE | 04 | `v_category_tree` | reports.html: Category tree |
| Scalar function | 05 | `stock_status()` | reports.html: Unsold products |
| Table function | 05 | `top_products()` | reports.html: Top products |
| Multi-step RPC | 05 | `place_order()` | Cart checkout: Place order |
