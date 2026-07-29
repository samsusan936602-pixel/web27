# SoapCraft Studio — 项目交接文档

> **2026-07-29 更新：** 本文主体记录的是 2026-07-24 的初始交付基线，其中“商品仍为 SVG 占位图”等描述已经过时。当前网站已导入 150 个真实商品、281 个变量和真实 WebP 商品图，并完成全站视觉升级。继续修复前请优先阅读：
>
> - `docs/HANDOFF-2026-07-29-AUDIT-REMEDIATION.md`（当前事实、审核问题、修改位置和验收标准）
> - `docs/PROMPT-2026-07-29-AUDIT-REMEDIATION.md`（可直接粘贴到全新对话的执行提示词）

> 交接日期：2026-07-24 · 状态：**前端完整交付，两轮设计复审通过**
> 本文档 + 文末「新对话启动提示词」即可在全新对话中无缝接续。

---

## 1. 项目一句话

独立站 #27：**SoapCraft Studio**（SoapCraftStudio.com 定位）—— 面向 25–65 岁女性 DIY 爱好者 / Etsy 卖家 / 小型天然护肤品牌创业者 / Homestead 用户的**手工皂制作用品**独立站。卖工具、模具、包装、创业耗材，**不卖**成品皂/精油/化学原料（支付审核安全）。

- 品牌方向：Natural Artisan（Natural Craft Workshop 风）
- Slogan：Tools For Handmade Soap Creators
- 公司主体：美国科罗拉多州 LLC（政策全部按科州+美国联邦最严标准）
- 形式：**纯静态前端**（无后端），但全部数据流经 API 抽象层，随时可接真实后端

## 2. 当前完成度

| 模块 | 状态 |
|---|---|
| 20 个页面（首页/商城全流程/内容/政策） | ✅ 全部 HTTP 200 |
| 150 SKU 商品数据（6 大类） | ✅ molds 30 / cutting·mixing·packaging·business 各 25 / kits 20 |
| 179 张 SVG 插画（工坊风，程序生成） | ✅ XML 校验 0 无效（**爬虫真实图待替换**） |
| 购物车/三步结账/登录注册/账户中心 | ✅ localStorage mock 全链路可用 |
| 支付图标 | ✅ 全部 SVG 图标（Visa/MC/Amex/PayPal/Apple Pay/Shop Pay），非文字 |
| 政策页 7 个 + Cookie 横幅 | ✅ CCPA+科州隐私法、科州管辖 Terms、**退换全站统一 7 天** |
| 爬虫管线 scraper/ | ✅ 就绪，**等用户提供目标站 URL** |
| 两轮设计复审（截图逐页） | ✅ 9 处问题已修复 |

### 已知占位（必须替换）
1. **公司真实地址/电话**：当前为占位 `2850 Iris Avenue, Suite F, Boulder, CO 80301` / `(303) 555-0142` / `hello@soapcraftstudio.com`（出现在 contact.html、terms/privacy/refunds/shipping/disclaimer 各政策页、footer 无地址）
2. **商品图为程序生成 SVG 插画**——爬虫抓真实高清图后由 `import_products.py` 自动替换合并
3. 优惠码当前硬编码：MAKER10(9折)/FIRSTBATCH(85折)/STUDIO5(95折)，在 api.js `SCS_CONFIG.PROMOS`

## 3. 目录结构

```
E:\web\web27\
├── index.html  shop.html  product.html  cart.html  checkout.html
├── login.html  register.html  account.html
├── learn.html  article.html  community.html  about.html  contact.html
├── privacy.html terms.html refunds.html shipping.html cookies.html
│   accessibility.html disclaimer.html          # 政策页（根目录，勿移入子目录——资源用相对路径）
├── assets/
│   ├── css/main.css          # 唯一样式表：设计 token + 组件 + 动效 + 响应式
│   ├── js/
│   │   ├── api.js            # ★ 数据总线：mock adapter + REST 契约（接后端只改这里）
│   │   ├── layout.js         # ★ 共享页头/页脚/购物车抽屉/搜索/Cookie横幅注入器
│   │   ├── home.js shop.js product.js cart.js checkout.js account.js
│   └── img/  products/<cat>/*.svg  scenes/*.svg   # 生成器产物，勿手改
├── data/
│   ├── products.js           # window.SCS_PRODUCTS（150 SKU，生成器/导入器维护）
│   ├── categories.js  makers.js  articles.js
├── tools/generate-data.js    # ★ 商品数据+全部 SVG 图生成器（seed 确定性）
├── scraper/
│   ├── scrape_products.py    # 抓取：分类页→详情→标题/价/SKU/变体/规格/高清无水印图
│   ├── import_products.py    # 清洗→去重→分类映射→图片入库→合并 products.js
│   ├── sites/example-site.json  # 目标站配置模板（selectors + 分类 URL，{page} 占位）
│   └── README.md
├── PLAN.md  overview.md  HANDOFF.md
└── .workbuddy/memory/        # 工作日志（2026-07-24.md 含两轮复审记录）
```

## 4. 架构关键点（改代码前必读）

1. **数据流**：页面 JS → `SCS.*`（api.js）→ mock(localStorage) 或 fetch(`SCS_CONFIG.BASE_URL`)。接后端=设 BASE_URL+实现契约接口（api.js 顶部注释有完整 REST 契约：/auth /products /cart /orders）。**页面代码零改动**。
2. **页面骨架**：每页仅含区块 HTML + `<div id="chrome-header/footer">`，页头/页脚/抽屉/弹层由 layout.js 注入。新增页面照抄任意现有页的 script 引入顺序：`data/*.js → api.js → layout.js → 页面.js`。
3. **资源路径一律相对路径**（`assets/...`），政策页因此必须留在根目录。
4. **商品图替换流程**：跑爬虫 → `import_products.py` 把真实图拷入 `assets/img/products/<cat>/` 并合并进 products.js（SKU 去重，内置 ≥80 校验）。
5. **再生成图片**：改 `tools/generate-data.js` 后运行 `node tools/generate-data.js`（seed 固定，产物确定）。SVG 文本必须经 txt() 转义（`&` 曾导致 hero 空白）。
6. **设计 token**（main.css :root）：cream `#FAF6EF` / beige `#EFE7D9` / olive `#6B7F4E` / bark `#2E2A24` / wood `#B08968` / sage `#A8B89A` / honey `#D9A441`；字体 Fraunces(标题)+Nunito Sans(正文)+Caveat(手写)；动效 `.reveal` 滚动渐显 + `.btn-magnetic` 磁性按钮，全站 `prefers-reduced-motion` 已适配。

## 5. 后续工作清单（按优先级）

1. **爬虫抓真实商品**（需用户给目标站 URL）→ 配 `scraper/sites/target.json` selectors → `scrape_products.py --max-per-cat 25` → `import_products.py`
2. **替换公司真实信息**（地址/电话/邮箱域名，全局 6 处文件）
3. 接后端：实现 REST 契约 → 设 `SCS_CONFIG.BASE_URL`
4. 部署：静态托管（Cloudflare Pages/Netlify/S3），绑定 SoapCraftStudio.com
5. 可选增强：Three.js hero、真实评价导入、SEO sitemap/OG 图、GA4+Meta Pixel

## 6. 本地预览

```bash
cd E:/web/web27 && python -m http.server 8827 --bind 127.0.0.1
# 打开 http://127.0.0.1:8827
```

---
---

## 7. 新对话启动提示词（直接复制粘贴）

```
继续开发 E:\web\web27 的 SoapCraft Studio 独立站（第27个站，手工皂制作用品，科州公司）。
先读 E:\web\web27\HANDOFF.md 了解完整架构、文件结构、设计 token 和注意事项，再读
.workbuddy\memory\2026-07-24.md 了解两轮设计复审修复记录。

当前状态：20 页前端完整（静态+mock 后端，api.js 预留 REST 契约），150 SKU 程序生成数据与
SVG 插画，政策页按美国最严标准（退换 7 天、支付 SVG 图标），爬虫管线 scraper/ 已就绪。

本轮请完成：
1. [在此填写：例如"我给目标站 URL，配置并运行爬虫导入真实商品" / "替换公司真实地址电话为 XXX" /
   "新增 XXX 功能" / "部署上线"]
要求：
- 所有文件引用用相对路径，政策页保持在根目录
- 数据流必须走 assets/js/api.js 抽象层，不在页面里直接操作 localStorage
- 新增商品图用 tools/generate-data.js 生成或 scraper 导入，勿手改 assets/img 产物
- 完成后用 headless Chrome 截图自审（上一轮发现过 SVG 未转义 & 导致空白的问题），
  20 页全部 HTTP 200、JS 语法全过后才算完成
```

> 使用时把「本轮请完成」下的 [在此填写] 替换为当次目标即可；多条任务可编号列全。
