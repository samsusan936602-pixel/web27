# SoapCraft Studio — 全站审核修复交接

> 交接日期：2026-07-29  
> 当前分支：`master`  
> 当前提交：`d669031 fix: normalize imported product title punctuation`  
> 本文是当前修复工作的事实来源；旧版根目录 `HANDOFF.md` 只作为初始架构历史参考。

## 1. 本轮目标

在不破坏现有商品、政策和购物流程的前提下，修复 2026-07-28 全站审核发现的以下问题：

1. 商品分类与实际商品不一致。
2. 首页存在没有证据支持的评分、销量和客户故事。
3. 部分商品描述仍保留上游供应商口吻、署名和不同处理时间。
4. 商品处理时间、购物车发货承诺和 Shipping Policy 互相矛盾。
5. 购物车、结账、Cookie、移动菜单和联系表单存在无障碍问题。
6. 移动端商品购买操作过晚出现。
7. Learn 部分文章图片与主题不匹配。
8. 150 个商品目前都只有一张图片，昂贵设备缺少细节图。

本轮优先解决 1–5；6–8 在不阻塞主要修复时继续完成。

## 2. 当前真实状态

- 20 个 HTML 页面完整，政策页仍位于根目录。
- 静态前端 + mock 后端，REST 契约保留在 `assets/js/api.js`。
- 150 个真实商品，281 个变量。
- 分类数量目前为：
  - `kits`: 20
  - `molds`: 30
  - `cutting`: 25
  - `mixing`: 25
  - `packaging`: 25
  - `business`: 25
- 所有商品都有 SKU 和材质。
- 所有商品图片均为真实 WebP 商品图片，不再是程序生成的 SKU SVG。
- 150/150 个商品的 `gallery` 目前只有一张图片。
- Learn 有 8 篇结构化文章，包含列表、检查清单和烧碱安全提示。
- 退换政策全站统一为 7 天；自动扫描未发现 `All sales are final`、`no returns` 等冲突。
- 现有配置品牌扫描未发现 Amazon、AliExpress、VEVOR、Bramble Berry、Makesy 等品牌词，但仍有供应商第一人称与个人署名。

## 3. 不可破坏的约束

1. 所有站内文件引用继续使用相对路径。
2. `privacy.html`、`terms.html`、`refunds.html`、`shipping.html`、`cookies.html`、`accessibility.html`、`disclaimer.html` 必须保留在根目录。
3. 页面数据流必须经过 `assets/js/api.js`；页面不得直接读写 `localStorage`。
4. 不改变 `assets/js/api.js` 已有 REST 契约，除非修复确实要求新增向后兼容字段。
5. 保留 150 个商品和 281 个变量，不丢失 SKU、材质、价格、来源链接或真实图片。
6. 允许重新分类商品或修改分类显示名称；不要为了维持旧配额而继续错误分类。
7. 商品生成数据和图片产物不得手工逐项修改：
   - 分类/清洗规则修改在 `scraper/`。
   - 既有目录文案迁移使用 `scraper/sanitize_existing_catalog.py`。
   - 全量替换使用 `scraper/import_products.py --replace`。
   - 新图片通过 scraper 导入；不得用 AI 图片冒充 SKU。
8. 不编造评分、评论、销量、客户故事、配送数字或认证。
9. 不删除或覆盖与本轮无关的用户文件和未跟踪审核证据。

## 4. 当前审核证据

审核产物目录：

```text
output/playwright/site-audit-20260728-current/
```

关键文件：

- `browser-audit-result.json`：61 组浏览器检查结果。
- `03a-desktop-home-cookie-reload.png`：桌面首页。
- `04-mobile-shop.png`：移动端商店。
- `07-mobile-product.png`：移动端商品首屏。
- `09-mobile-cart-drawer.png`：移动端购物车抽屉。
- `11-mobile-checkout.png`：移动端结账。
- `12-mobile-checkout-errors.png`：结账错误状态。
- `13-mobile-learn.png`：移动端 Learn。
- `14-mobile-article.png`：移动端文章。

审核时的自动结果：

- 20/20 页面 HTTP 200。
- 61 组 1440/768/390/360/320px 检查无横向溢出。
- 0 失效图片、0 缺失图片 `alt`、0 重复 ID。
- 0 控制台错误、0 `pageerror`、0 请求失败。
- 46 个 Python 测试通过。
- 11 个 JS 测试通过。
- 所有 JS 语法通过。
- 29 个 SVG XML 解析通过。

注意：审核目录为未跟踪文件，只用于证据，不是生产代码。

## 5. P1：分类体系错误

### 证据

- `kits` 共 20 个商品，只有 1 个标题实际包含 `Kit`。
- 其余主要是单独的 slab mold、wood mold 和 cutting station。
- `business` 共 25 个商品，其中 21 个标题是 mold。
- Goliath Slab Mold 在页面中显示为：

```text
Soap Making Starter Kits · Studio Kits
```

### 相关文件

- `scraper/catalog.py`
  - `CATEGORY_QUOTAS`
  - `category_from_source()`
  - `is_catalog_relevant()`
  - 分类选择逻辑
- `scraper/import_products.py`
  - `SUBCATEGORIES`
  - `_subcategory()`
- `scraper/sites/*.json`
  - `categoryOverrides`
- `data/categories.js`
- `data/products.js`（生成产物，不要手工逐商品修改）
- `tests/js/*`
- `scraper/tests/test_catalog.py`

### 推荐处理

1. 先修分类规则和测试。
2. 不要继续强制 20/30/25 固定配额来牺牲准确性。
3. 优先按商品真实用途重新分类：
   - 单独模具归 `molds`。
   - 切皂台/切刀归 `cutting`。
   - 只有包含完整组合工具的商品才归 `kits`。
4. 如果现有 150 个商品无法支持“Business Supplies”，可将该类重新命名为与大型生产设备相符的名称，例如 Commercial Production；不要继续把大型模具称为商业耗材。
5. 保留商品总数 150 和变量总数 281，并同步更新分类计数、首页入口、导航、筛选和测试。

## 6. P1：首页信任信息没有数据支撑

### 证据

商品数据中：

```text
withReviews = 0
totalReviews = 0
withRating = 0
```

但首页显示：

- `4.9 from 12,000+ makers`
- `Loved by 12,000+ makers`
- `12 thousand makers supplied`
- `49 states shipped weekly`
- 4 个有姓名、公司和城市的客户故事

### 相关文件

- `index.html`
  - 第 21、29、71、107、109 行附近
- `assets/js/home.js`
  - Maker Stories 渲染
- `data/makers.js`
- `community.html`

### 推荐处理

- 删除无法证明的评分、客户数量、州数量和具名故事。
- 不得用新的虚构数字或虚构评论替换。
- 可使用现有可验证事实：150 个商品、281 个变量、$75 免邮门槛、7 天退换。
- Maker Stories 区块若没有真实授权内容，应移除、改成 Learn 内容入口或明确标为示例；不要让示例看起来像真实客户评价。

## 7. P1：商品描述仍有供应商口吻

### 证据

至少 8 个商品仍包含以下类型内容：

- `handcrafted by the two of us`
- `Thanks, Alex&Alex`
- `our store`
- `our shop`
- `our small two-person business`
- `contact us`
- `we'll personally set...`

样例 slug：

- `vega-slab-soap-mold-with-silicone-liner-3`
- `jupiter-slab-soap-mold-with-silicone-liner-4`
- `caterpillar-soap-cutting-station-5`
- `hercules-soap-cutting-station-6`
- `argo-soap-mold-with-silicone-liner-7`
- `arium-mold-with-silicone-liner-multiple-sizes-9`
- `olympus-slab-soap-cutter-51`
- `boreas-multi-wire-cutter-55`

### 相关文件

- `scraper/content_policy.py`
- `scraper/sanitize_existing_catalog.py`
- `scraper/import_products.py`
- `scraper/tests/test_content_policy.py`
- `tests/js/catalog-copy-policy.test.js`

### 推荐处理

1. 先在 `scraper/content_policy.py` 增加规则和测试。
2. 只删除供应商身份、联系、签名、商店口吻和供应商政策。
3. 保留原始规格、尺寸、材料、产地和真实处理时间。
4. 先 dry-run：

```powershell
python scraper/sanitize_existing_catalog.py
```

5. 检查报告后再应用：

```powershell
python scraper/sanitize_existing_catalog.py --apply
```

6. 验证迁移只改变允许修改的文案字段，不影响 SKU、变量、价格、图片、材料和来源。

## 8. P1：处理时间与发货承诺冲突

### 证据

- 10 个商品描述包含 5–7 个工作日或 3 周的制作/处理时间。
- `assets/js/cart.js` 统一显示 `Ships in 1–2 days`。
- `shipping.html` 只承诺“现货商品”1–2 个工作日发货。
- 商品页没有将现货与 made-to-order 明确区分。

### 相关文件

- `assets/js/cart.js`
- `assets/js/checkout.js`
- `assets/js/product.js`
- `shipping.html`
- `data/products.js`
- `scraper/catalog.py` / `scraper/import_products.py`

### 推荐处理

- 不要对所有商品统一承诺 1–2 天。
- 最小安全修复是把购物车的固定承诺改为不与商品事实冲突的提示，并让用户查看商品处理时间。
- 更完整的方案是在导入管线中规范化向后兼容的 `processingTime` 字段，并在商品页、购物车和结账摘要中显示。
- Shipping Policy 必须区分：
  - 现货处理时间。
  - made-to-order 商品处理时间。
  - 承运商运输时间。
- 所有页面不得比商品真实处理时间承诺得更快。

## 9. P1：购物车与结账准确性

### 问题

- 用户尚未填写地址时，结账 State 默认选择 CO。
- 购物车和结账在地址未知时直接显示 `Est. tax (CO)`。
- `256-bit SSL secure` 和支付品牌图标在第一步出现，但 mock 结账说明直到 Payment 步骤才出现。
- 表单验证失败后焦点停留在提交按钮，没有移动到第一处错误。
- 结账页没有 `h1`。

### 相关文件

- `assets/js/api.js`
  - 税率与 totals 逻辑；不要改变 REST 契约
- `assets/js/cart.js`
- `assets/js/checkout.js`
- `checkout.html`

### 推荐处理

- 地址未知时显示 `Tax calculated at checkout`，不要预先展示 CO 税。
- State 初始值应为空并要求用户选择，或根据真实地址决定。
- mock/demo 说明必须在进入结账首屏时清楚显示。
- 不要在本地 mock 中作无法验证的加密强度承诺。
- 表单错误需：
  - 设置 `aria-invalid="true"`。
  - 使用 `aria-describedby` 关联错误文字。
  - 将焦点移动到第一处错误。
  - 必要时增加可读的错误摘要。
- 给结账页面增加唯一 `h1`，视觉上可保持现有层级。

## 10. P1：隐藏组件与键盘访问

### 问题

以下组件关闭后只是通过 CSS 移到屏幕外，仍保留在可访问性树和潜在 Tab 顺序中：

- `#mobileNav`
- `#cartDrawer`
- `#cookieBanner`

Cookie 已同意后也没有从辅助技术中隐藏。

购物车的 Remove 目前是无 `href`、无 `role`、无键盘焦点的 `<a>`。

### 相关文件

- `assets/js/layout.js`
  - `mobileNav`
  - `cartDrawer`
  - `cookieBanner`
- `assets/js/cart.js`
- `assets/css/main.css`

### 推荐处理

- 关闭状态同步使用 `hidden`、`aria-hidden="true"` 或 `inert`。
- 打开后移除 `inert`，设置合适的 `role="dialog"` / `aria-modal="true"`。
- 打开时把焦点移入组件，关闭后返回触发按钮。
- 对菜单、购物车和搜索实现合理的焦点范围与 Escape 关闭。
- Cookie 保存后从 DOM 移除或完全隐藏。
- 将 Remove 改为 `<button type="button">`。
- 购物车数量按钮增加明确的商品级可访问名称。
- 移动端主要图标按钮触控尺寸从 36×36px 提高到至少 44×44px。

## 11. P1：联系表单标签

### 问题

`contact.html` 的四个可见标签没有通过 `for` 与控件关联：

- `cName`
- `cEmail`
- `cTopic`
- `cMsg`

### 修复要求

- 为每个 `<label>` 添加与控件 ID 对应的 `for`。
- 验证错误使用 `aria-invalid` 和 `aria-describedby`。
- 提交失败后聚焦第一处错误。

## 12. P2：移动端商品购买首屏

### 证据

在 390×844px 下，首屏只显示：

- 页头。
- 面包屑。
- 商品图片。
- 标题上半部分。

价格、变量和 Add to Cart 均在首屏以下。

### 相关文件

- `assets/css/main.css`
- `assets/js/product.js`
- `product.html`

### 推荐处理

- 移动端降低图片区高度和无效留白。
- 让价格尽量在首屏出现。
- 可增加移动端底部粘性购买栏，但不得遮挡 Cookie、表单或浏览器安全区。
- 保留完整变量、SKU、材料和商品描述。

## 13. P2：商品多图

### 当前状态

150/150 个商品只有一张真实图片。

### 约束

- 只能从商品真实来源抓取与该 SKU 对应的高清无水印图片。
- 不得使用 AI 生成替代产品细节图。
- 不得重复同一张图片充当不同角度。
- 图片必须通过 scraper 管线写入，并保留 `imageMeta` 来源与尺寸。

该项可能需要重新访问来源站；如果来源没有合规图片，应保留单图并明确记录，不要伪造。

## 14. P2：Learn 图片语义

### 当前不匹配示例

- Pricing Handmade Soap 使用温度计。
- Farmers Market Checklist 使用纸丝填充物。
- From Hobby Kitchen to Small Batch Brand 使用大型蓝色模具。
- Beginner Guide 使用单独量杯产品图。

### 相关文件

- `data/articles.js`
- `assets/js/content-media.js`
- `assets/js/home.js`
- `assets/img/scenes/`

### 修复要求

- 优先复用真实商品或真实工作台摄影。
- 图片必须与文章主题直接相关。
- 不得生成 AI 图片冒充商品或真实客户场景。
- 若没有合适素材，宁可使用简洁排版，不要放语义错误的图片。

## 15. 回归与验收

### 数据

- 商品数仍为 150。
- 变量总数仍为 281。
- SKU、材质、价格、来源链接、图片路径无意外变化。
- 商品退货冲突为 0。
- 供应商签名/商店口吻扫描为 0。
- 未经证实的评分、销量和客户故事不再以真实事实展示。
- 处理时间和全站发货承诺不再矛盾。

### 技术

```powershell
python -m unittest discover -s scraper\tests -v

rg --files tests\js | ForEach-Object {
  node --test $_
}

Get-ChildItem -File assets\js\*.js,data\*.js | ForEach-Object {
  node --check $_.FullName
}
```

HTTP 与 SVG：

- 20 个 HTML 页面全部 HTTP 200。
- 所有 SVG 通过 XML 解析。
- 所有 CSS、JS、图片和字体资源无 404。
- 浏览器控制台无错误。

### 浏览器

使用 headless Chrome 在以下宽度重新截图：

```text
1440 / 768 / 390 / 360 / 320
```

至少覆盖：

- 首页。
- 商店及分类展开状态。
- 商品详情和变量选择。
- 加入购物车后的抽屉。
- 购物车。
- 结账正常状态和错误状态。
- Learn。
- 一篇完整文章。
- Cookie 首次出现、接受和拒绝后的状态。

验收要求：

- 无横向滚动、裁切、变形和资源空白。
- 移动端商品信息对齐。
- 搜索、分类、筛选、排序、分页正常。
- 变量价格和 SKU 正常。
- 加入、增减、删除购物车商品可鼠标和键盘操作。
- Cookie 同意后不再出现在视觉或可访问性树中。
- 隐藏菜单和抽屉不在 Tab 顺序中。
- 结账错误聚焦第一处错误。

## 16. Git 与工作区注意事项

审核完成时工作区为：

```text
master
d669031 fix: normalize imported product title punctuation

?? .superpowers/
?? output/playwright/audit-20260728/
?? output/playwright/catalog-mobile-learn-20260728/
?? output/playwright/site-audit-20260728-current/
```

这些未跟踪目录包含已有工具状态和审核证据：

- 不要删除。
- 不要误加入生产提交。
- 修改前先运行 `git status --short`。
- 不要使用 `git reset --hard` 或覆盖用户改动。

## 17. 推荐执行顺序

1. 读取本文、根目录 `HANDOFF.md` 和 `.workbuddy/memory/2026-07-24.md`。
2. 建立本轮计划和数据不变量。
3. 分类规则 + 分类迁移 + 测试。
4. 首页不实信任信息。
5. 商品文案 sanitizer + dry-run + apply。
6. 处理时间、税费和 demo 结账信息。
7. Cookie、抽屉、键盘、表单标签和焦点。
8. 移动端商品首屏。
9. Learn 图片匹配。
10. 如来源允许，再补真实商品多图。
11. 完整自动测试与 headless Chrome 截图。
12. 审查 diff，确认无意外数据变化后再提交。
