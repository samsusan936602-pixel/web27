# SoapCraft Studio — 独立站 #27 实施计划

> **品牌定位**: Professional Soap Making Supplies For Creative Makers & Small Batch Brands
> **方向**: Natural Artisan（手工工坊风，非化妆品商城、非护肤品牌）
> **公司主体**: 美国科罗拉多州（Colorado, USA）
> **总时限**: ≤ 3 小时（建站 + 抓取 + 导入）
> **交付物**: 无后端纯静态前端，但登录 / 注册 / 购物车 / 结账 / 分类 / 搜索等功能完整，预留后端 API 接口层

---

## 一、品牌与视觉方向（待确认）

### 品牌
- **名称**: SoapCraft Studio
- **Slogan**: Tools For Handmade Soap Creators
- **风格参考**: Etsy 高端卖家 × Farmhouse Handmade Studio
- **情绪关键词**: 温暖、手作、天然、专业、可信赖、创业赋能

### 配色方案（Cream + Olive Green + Natural Wood + Soft Beige）
| 角色 | 色名 | HEX | 用途 |
|---|---|---|---|
| 主背景 | Cream | `#FAF6EF` | 页面底色 |
| 次背景 | Soft Beige | `#EFE7D9` | 卡片 / 分区底色 |
| 主品牌色 | Olive Green | `#6B7F4E` | CTA、链接、强调 |
| 深色文字 | Deep Bark | `#2E2A24` | 标题、正文 |
| 木质点缀 | Natural Wood | `#B08968` | 价格、标签、分隔线 |
| 柔和辅助 | Sage Mist | `#A8B89A` | hover 态、图标底色 |
| 高光 | Warm Honey | `#D9A441` | 评分星、徽章（少量） |

### 字体
- **Display 标题**: Fraunces（衬线，手作感 + 高级感）
- **正文 / UI**: Nunito Sans（圆润人文无衬线，亲和易读）
- **点缀手写体**: Caveat（社区故事签名、手写标签）

### 动效基调
- 滚动渐显（IntersectionObserver + stagger）
- 磁性按钮 / 卡片 3D 倾斜 hover
- Hero 视差 + 慢速 Ken Burns
- 制作流程 Section 滚动驱动进度线（Design→Mix→Pour→Cut→Package→Sell）
- 全站 60fps，transform/opacity only

---

## 二、技术架构（静态前端 × 后端接口就绪）

```
web27/
├── index.html                  # 首页
├── shop/                       # 分类列表页（6大分类+子分类）
├── product/                    # 商品详情页（模板，按 SKU 渲染）
├── cart/                       # 购物车
├── checkout/                   # 结账（地址/配送/支付，支付图标为 SVG 图标）
├── account/                    # 登录 / 注册 / 账户中心（前端模拟 + API 占位）
├── learn/                      # 教程 / 指南 / 创业文章
├── community/                  # Maker Stories
├── about/                      # 关于我们
├── policies/                   # 全部政策法规页（见第七节）
├── assets/
│   ├── css/  js/  img/  fonts/  icons/(支付SVG)
├── data/
│   ├── products.json           # 爬取导入的商品库（80+ SKU）
│   ├── categories.json
│   └── makers.json             # 社区故事
└── js/api/
    ├── api-client.js           # fetch 封装，BASE_URL 一键切换真实后端
    ├── auth.api.js  products.api.js  cart.api.js  order.api.js
    └── mock-adapter.js         # 无后端时落地 localStorage 模拟
```

**接口就绪策略**: 所有数据读写只走 `js/api/*` 一层；当前由 mock-adapter 用 localStorage 实现（登录会话、购物车持久化、订单创建），接入真实后端时只需改 `BASE_URL` 与适配器，页面零改动。

---

## 三、页面与功能清单

### 首页（六屏结构）
1. Hero — 工作台大图视差，"Tools For Handmade Soap Creators / From First Batch To Small Business" + START CRAFTING CTA
2. 四大入口卡片 — Starter Kits / Soap Molds / Cutting Tools / Business Supplies
3. Best Sellers — 5 个爆款轮播（Starter Kit、Adjustable Cutter、Mold Collection、Packaging Pack、Studio Organizer）
4. 制作流程 — Design→Mix→Pour→Cut→Package→Sell 滚动进度动画
5. 社区 — Maker Stories 照片墙 + 引言
6. Newsletter + Footer（支付图标、政策链接）

### 商城功能（全部前端可用）
- 分类页：筛选（价格/评分/库存）+ 排序 + 分页，URL 参数驱动
- 商品详情：多图画廊、变体选择（颜色/规格）、数量、加购、相关推荐、评价区
- 购物车：抽屉式 mini-cart + 独立页，增删改、优惠码位、小计
- 结账：三步（信息→配送→支付），表单校验，支付方式仅图标（Visa/Mastercard/Amex/PayPal/Apple Pay/Shop Pay SVG）
- 账户：登录/注册/找回密码/订单列表/地址簿（mock 持久化）
- 搜索：全站 SKU 即时搜索（前端索引）

### 商品体系（6 大类）
| 分类 | SKU 占比 | 抓取目标 |
|---|---|---|
| Silicone Soap Molds | 35% | ≥ 28 |
| Cutting & Mixing Tools | 30% | ≥ 24 |
| Packaging Supplies | 20% | ≥ 16 |
| Starter Kits + Business Supplies | 15% | ≥ 12 |
| **合计** | | **≥ 80，每个大类 ≥ 20（6 类时）** |

---

## 四、爬虫与数据导入（第二阶段，建站完成后）

1. Python 爬虫（requests + BeautifulSoup，必要时 playwright）：目标站抓商品图（高清原图、无水印）、标题、价格、SKU、规格、变体
2. 清洗 → 统一 `products.json` schema：`{id, sku, title, category, price, compareAt, rating, stock, images[], variants[], specs{}, description, seo{}}`
3. 图片下载到 `assets/img/products/{category}/`，压缩为 WebP + 回退 JPG
4. 导入校验脚本：SKU 去重、图片可加载、价格区间校验
5. 前端无需改动，直接读取扩充后的 JSON

**合规边界（站内置入）**: 不卖成品皂、不卖大量精油、不卖化学原料、无疗效宣称；支付审核定位文案 = Craft Supplies / Soap Making Tools / DIY Hobby Products。

---

## 五、政策法规（美国最严标准，科州公司）

全部为独立静态页，页脚全站可达：
- **Privacy Policy** — CCPA/CPRA（加州）+ Colorado Privacy Act 双合规、Cookie 披露
- **Terms of Service** — 科州法律管辖、仲裁条款
- **Refund & Return Policy** — ⚠️ 全部写 **7 天**（非 30 天），未使用/原包装条件
- **Shipping Policy** — 美国境内时效、国际运费、处理时间
- **Cookie Policy + Cookie 同意横幅**（可关闭、记忆选择）
- **Accessibility Statement** — WCAG 2.1 AA
- **Disclaimer** — 产品为手工工具/用品，非化妆品、无医疗功效宣称
- **Contact** — 科州注册地址（占位）、客服邮箱、电话

---

## 六、执行排期（≤ 180 分钟）

| 阶段 | 内容 | 预算 |
|---|---|---|
| P0 确认 | 配色 + 设计方向确认（当前步骤） | 等待确认 |
| P1 骨架 | 目录、设计系统 CSS（token/字体/动效库）、布局组件（Header/Footer/卡片） | 30 min |
| P2 首页 | 六屏 + 全部动效 | 30 min |
| P3 商城 | 分类/详情/购物车/结账/账户/搜索（mock 数据 12 SKU 先跑通） | 45 min |
| P4 政策 | 8 个政策页 + Cookie 横幅 | 15 min |
| P5 爬虫 | 抓取 ≥80 SKU + 高清图 + 清洗导入 | 40 min |
| P6 验收 | 校验脚本、性能检查、总验收 | 20 min |

---

## 七、验收标准
- [ ] 配色/字体/动效与确认稿一致
- [ ] 商品 ≥ 80 SKU，每大类 ≥ 20，图片高清无水印
- [ ] 登录/注册/购物车/结账/分类/搜索全部前端可用
- [ ] 政策页齐全，退换货统一 7 天
- [ ] 支付方式为 SVG 图标非文字
- [ ] 首屏 < 1.5s，动画 60fps，移动端完美响应式
- [ ] 无化妆品/疗效/精油/化学原料表述
