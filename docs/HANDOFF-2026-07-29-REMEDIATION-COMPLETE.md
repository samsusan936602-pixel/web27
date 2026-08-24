# SoapCraft Studio — 修复完成交接

> 交接日期：2026-07-29
> 当前分支：`master`
> 当前提交：`001a6bb fix: reclassify multi-piece sets as kits, production equipment as business`
> 前一提交：`03bb7c3 fix: remediate audit findings — classification, trust claims, a11y, processing time`
> 本文是当前事实来源；旧版 `docs/HANDOFF-2026-07-29-AUDIT-REMEDIATION.md` 记录修复前审核问题。

## 1. 本轮已完成

### P1 全部完成

1. **商品分类修复**
   - 移除固定配额（旧 20/30/25/25/25/25），按真实用途分类
   - 最终分布：molds 68, cutting 25, kits 6, mixing 22, business 4, packaging 25
   - 150 商品、281 变量不变
   - 分类规则在 `scraper/catalog.py`，子分类在 `scraper/import_products.py`
   - 迁移脚本：`scraper/reclassify_catalog.py`、`scraper/move_reclassified_images.py`、`scraper/fix_subcategories.py`

2. **首页无证据信息清除**
   - 删除 4.9/12000/49 states/具名客户故事
   - `data/makers.js` 清空为 `[]`
   - 替换为可验证事实：150 产品、281 变量、$75 免邮、7 天退换

3. **供应商口吻清除**
   - `scraper/content_policy.py` 扩展 7 条精确替换规则
   - sanitizer 清洗全部 150 商品，0 残留
   - 保留真实规格、材料、产地、处理时间

4. **处理时间统一**
   - 13 个 made-to-order 商品保留真实处理时间（5–7 天 / 3 周 / 通用 lead time）
   - 137 个现货商品 1–2 天
   - `cart.js`/`checkout.js` 每行显示 `processingTime`
   - `shipping.html` 区分现货 vs made-to-order vs 承运商运输

5. **购物车/结账准确性**
   - State 下拉初始为空，不默认 CO
   - 地址未知时显示 "Tax calculated after checkout"
   - 结账首屏显示 demo 通知
   - 无 256-bit SSL 承诺
   - `checkout.html` 唯一 `<h1>`
   - 表单错误：`aria-invalid`、`aria-describedby`、`focusFirstError()`

6. **无障碍修复**
   - `layout.js`：`hidden` + `inert` + `aria-hidden` + 焦点管理
   - Cookie 同意后完全隐藏
   - Cart Remove 改为 `<button type="button">`
   - `contact.html`：4 个 label 通过 `for` 关联
   - 移动端 `.icon-btn` 44×44px

### P2 完成

7. **移动端商品首屏**：粘性购买栏 `.mobile-buy-bar`
8. **Learn 图片语义**：`content-media.js` 按文章主题匹配相关商品图
9. **商品多图**：73/150 商品有多图（从 0 提升），总 295 张真实 WebP

## 2. 当前真实状态

- 20 个 HTML 页面完整，政策页在根目录
- 静态前端 + mock 后端，REST 契约在 `assets/js/api.js`
- 150 个真实商品，281 个变量
- 所有商品有 SKU、材质、来源链接、真实 WebP 图片
- 分类分布：molds 68, cutting 25, kits 6, mixing 22, business 4, packaging 25
- kits 6 个：10-Piece Decorating Kit、Kaleidoscope Set (5)、Kaleidoscope Set (4)、2-in-1 Beveling Set、Cutting Strings 5-pack、Mini Measuring Cups 3-pack
- business 4 个：80 Quart Pot Tipper、164 Quart Pot Tipper、Mighty Mixer、4 Inch Stacking Tray
- Learn 8 篇结构化文章
- 退换政策全站统一 7 天
- 供应商口吻/退货冲突/无证据数字扫描均为 0
- 处理时间与发货承诺不矛盾

## 3. 仍受真实素材限制

1. **77/150 商品仍为单图** — 来源站未提供多角度图片
2. **公司地址/电话为占位** — `2850 Iris Avenue, Suite F, Boulder, CO 80301` / `(303) 555-0142`
3. **税率为 CO 占位 2.9%** — mock 环境
4. **优惠码硬编码** — MAKER10/FIRSTBATCH/STUDIO5 在 `api.js` `SCS_CONFIG.PROMOS`

## 4. 验证结果

| 检查项 | 结果 |
|---|---|
| Python 测试 | 53 passed |
| JS 测试 | 12 passed |
| `node --check` 全量 | All passed |
| 20 页 HTTP 200 | All 200 |
| SVG XML 解析 | All valid |
| 商品数 | 150 |
| 变量数 | 281 |
| 供应商口吻扫描 | 0 |
| 退货政策冲突 | 0 |
| 无证据数字扫描 | 0 |
| 处理时间冲突 | 0 |
| Headless Chrome 45 截图 | 0 issues |
| 功能回归 16 项 | 16 pass, 1 partial（cart-remove empty-state 时序，Remove 本身正常） |

## 5. 关键文件

### 本轮修改
- `scraper/catalog.py` — 分类规则、处理时间提取
- `scraper/content_policy.py` — 供应商口吻/签名/联系/退货政策规则
- `scraper/import_products.py` — 子分类、展示名
- `scraper/scrape_products.py` — override 优先级
- `scraper/reclassify_catalog.py` — 迁移脚本（可复用）
- `scraper/move_reclassified_images.py` — 图片迁移脚本
- `scraper/fix_subcategories.py` — 子分类修正 + categories.js 重建
- `data/products.js` — 150 商品（分类、子分类、图片路径、描述清洗）
- `data/categories.js` — 自动重建
- `data/makers.js` — 清空
- `assets/js/home.js` — 四门分类、featured categories
- `assets/js/layout.js` — 导航、无障碍、焦点管理
- `assets/js/cart.js` — per-item processing time
- `assets/js/checkout.js` — tax、demo notice、错误焦点
- `assets/js/product.js` — 移动端购买栏、processing time
- `assets/js/content-media.js` — 文章图片映射
- `assets/css/main.css` — 44px 触控尺寸
- `index.html` — 无证据信息移除
- `checkout.html` — h1、demo notice
- `contact.html` — label for 关联
- `shipping.html` — 处理时间区分
- `tests/js/*.test.js` — 12 个测试
- `tests/js/checkout-accessibility.test.js` — 新增

### 审核证据（未跟踪，不提交）
- `output/playwright/site-audit-20260728-current/` — 修复前审核
- `output/playwright/site-audit-20260729-remediation/` — 修复后截图和功能回归
- `.superpowers/` — 工具状态

## 6. 不可破坏的约束

1. 所有站内引用使用相对路径
2. `privacy.html` 等政策页保留在根目录
3. 页面数据流经过 `assets/js/api.js`；页面不直接操作 localStorage
4. 不改变 `api.js` 已有 REST 契约
5. 保留 150 商品、281 变量、SKU、材质、价格、来源链接、真实图片
6. 商品数据和图片通过 scraper 管线维护，不手改 `data/products.js` 或 `assets/img/products/`
7. 不编造评分、评论、销量、客户故事
8. 不删除 `.superpowers/` 或 `output/playwright/` 审核证据

## 7. 后续工作建议

1. 替换公司真实地址/电话/邮箱域名（全局 6 处文件）
2. 接后端：实现 REST 契约 → 设 `SCS_CONFIG.BASE_URL`
3. 部署：静态托管（Cloudflare Pages/Netlify/S3）
4. 如来源站有更多图片，通过 scraper 补充剩余 77 个商品的多图
5. 可选：SEO sitemap/OG 图、GA4+Meta Pixel
6. 可选：Three.js hero（当前用真实工作台照片）

## 8. 本地预览

```bash
cd E:/web/web27 && python -m http.server 8827 --bind 127.0.0.1
# 打开 http://127.0.0.1:8827
```

## 9. 验证命令

```powershell
# Python 测试
python -m pytest scraper/tests/ -q --tb=short

# JS 测试
Get-ChildItem tests/js/*.test.js | ForEach-Object { node --test $_.FullName }

# JS 语法
Get-ChildItem assets/js/*.js,data/*.js | ForEach-Object { node --check $_.FullName }

# HTTP 200
# 启动 server 后访问 20 个 HTML 页面

# 截图自审
node output/playwright/site-audit-20260729-remediation/screenshot-audit.js
node output/playwright/site-audit-20260729-remediation/functional-regression.js
```
