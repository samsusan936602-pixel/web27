# SoapCraft Studio — 独立站 #27 交付概览

**本地预览**: http://127.0.0.1:8827 （服务器已在后台运行）

## 已交付

### 站点（20 个页面，全部 HTTP 200）
- **首页** — 六屏结构：Hero 视差 + Ken Burns、四大品类入口、Best Sellers 轮播、制作流程滚动进度线（Design→Mix→Pour→Cut→Package→Sell）、深色创业赋能区（数字滚动计数）、Maker Stories、CTA
- **商城** — shop.html（分类/子类/价格/评分/库存筛选 + 排序 + 分页 + URL 参数）、product.html（画廊/变体/数量/评价 Tab/相关推荐）、cart.html + 全局 mini-cart 抽屉（免费配送进度条、优惠码 MAKER10）、checkout.html（三步：信息→配送→支付，**支付方式全部 SVG 图标**：Visa/MC/Amex/PayPal/Apple Pay/Shop Pay）、登录/注册/账户中心（订单、地址、资料）
- **内容** — Learn 文章库（8 篇，标签筛选）、文章页、Community（8 个 Maker 故事）、About、Contact
- **政策（美国最严标准，科州主体）** — Privacy（CCPA/CPRA + Colorado Privacy Act）、Terms（科州管辖+仲裁）、**Refund 全站统一 7 天**、Shipping、Cookie + 同意横幅（可关闭并记忆）、Accessibility（WCAG 2.1 AA）、Disclaimer（明确 craft supplies 定位，无化妆品/疗效表述）

### 数据
- **150 SKU**（≥80 要求）：molds 30、cutting 25、mixing 25、packaging 25、kits 20、business 25
- 每商品独立 SVG 插画（手绘工坊风，179 张图 0 缺失），schema 含 SKU/变体/规格/SEO 关键词

### 后端接口就绪
- 全部数据流走 `assets/js/api.js` 一层；设 `SCS_CONFIG.BASE_URL` 即切换真实 REST API（内置接口契约注释），页面零改动
- 当前 mock adapter：注册/登录会话、购物车、优惠码、订单创建均 localStorage 持久化，全流程可用

### 爬虫管线（scraper/）
- `scrape_products.py`：分类页→详情页抓取标题/价格/SKU/变体/规格/高清无水印图（srcset 最大图优先，水印 URL 过滤），Playwright 备用
- `import_products.py`：清洗、SKU 去重、分类映射、图片入库、合并进 products.js，内置 ≥80 校验
- `sites/example-site.json` 目标站配置模板 — **提供目标站 URL 后即可跑**

## 验证结果
- 20/20 页面 200；8/8 JS 语法通过；150 商品图 0 缺失；全站 0 坏引用

## 待你提供
1. 爬虫目标站 URL → 我立即跑抓取替换插画为真实商品图
2. 科州注册地址/电话真实值（当前为 Boulder 占位）
