# SoapCraft Studio — 商品抓取与导入管线

## 流程

```bash
# 1. 配置目标站（复制 example-site.json，按目标站 DOM 调整 selectors 与分类 URL）
cp scraper/sites/example-site.json scraper/sites/target.json

# 2. 抓取（每个大分类 ≥20 个产品，自动下载高清无水印原图）
python scraper/scrape_products.py --config scraper/sites/target.json --max-per-cat 25

# 3. 清洗 + 去重 + 映射分类 + 拷贝图片 + 合并进 data/products.js
python scraper/import_products.py
```

前端零改动——`data/products.js` 更新后刷新页面即可看到新商品。

## 图片策略
- 优先取 `srcset` 中最大尺寸 / `og:image`，保证高清
- 自动跳过 URL 含水印特征（watermark / logo-overlay 等）的图
- 每产品最多 6 张，主图进入 `assets/img/products/<分类>/`

## 依赖
```
pip install requests beautifulsoup4
# JS 渲染站点可选：
pip install playwright && playwright install chromium
```

## 注意
- 目标站若分页是 `?page=N`，分类 URL 里用 `{page}` 占位
- 若站点为 JS 渲染，将配置中 `js_render` 置 true 并安装 playwright
- 导入脚本内置校验：总量 ≥80、SKU 去重、分类归一
