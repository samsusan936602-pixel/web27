# 新对话执行提示词

复制以下内容到全新对话：

```text
继续修复 E:\web\web27 的 SoapCraft Studio 独立站（第 27 个站，科罗拉多州手工皂制作用品公司）。

请先完整阅读以下文件，并以新版交接文档为当前事实来源：

1. E:\web\web27\docs\HANDOFF-2026-07-29-AUDIT-REMEDIATION.md
2. E:\web\web27\HANDOFF.md
3. E:\web\web27\.workbuddy\memory\2026-07-24.md

再检查：

- 当前 master 分支和 git status
- output/playwright/site-audit-20260728-current/browser-audit-result.json
- 同目录关键审核截图

当前状态：

- master HEAD 为 d669031
- 20 个页面完整
- 150 个真实商品、281 个变量
- 真实 WebP 商品图已经导入
- assets/js/api.js 保留 mock adapter 和 REST 契约
- Learn 已有 8 篇结构化文章
- 退换政策统一为 7 天
- 上轮审核未修改生产文件

本轮请先给出简洁计划，然后直接实施修复，不要只做审计或给建议。

必须按优先级解决：

P1

1. 修复商品分类：
   - 20 个 Starter Kits 中只有 1 个是真正 Kit
   - 25 个 Business Supplies 中 21 个是 Mold
   - 不要为了旧的固定配额继续错误分类
   - 保留 150 个商品和 281 个变量
   - 分类修复必须落在 scraper/catalog.py、scraper/import_products.py 或迁移工具中，不要手改每个 data/products.js 商品

2. 删除或中性化没有证据支持的首页信息：
   - 4.9 from 12,000+ makers
   - Loved by 12,000+ makers
   - 12 thousand makers supplied
   - 49 states shipped weekly
   - 未经证实的具名客户故事
   不得编造替代评分、销量或评论。

3. 清理剩余供应商口吻和签名：
   - handcrafted by the two of us
   - Thanks, Alex&Alex
   - our store / our shop / our small two-person business
   - contact us / we'll personally...
   先扩展 scraper/content_policy.py 和测试，再使用
   scraper/sanitize_existing_catalog.py dry-run，确认后 --apply。
   保留真实规格、材料、产地和处理时间。

4. 统一处理时间和发货承诺：
   - 至少 10 个商品写有 5–7 个工作日或 3 周处理时间
   - cart.js 却统一显示 Ships in 1–2 days
   - Shipping Policy 只对现货承诺 1–2 天
   不得比商品真实处理时间承诺更快。

5. 修复购物车和结账准确性：
   - 地址未知时不要直接计算 Est. tax (CO)
   - State 不应默认 CO 后直接计税
   - mock/demo 说明放到结账首屏
   - 不要在 mock 环境作无法验证的 256-bit SSL 承诺
   - 结账页增加唯一 h1
   - 表单错误添加 aria-invalid、aria-describedby，并聚焦第一处错误

6. 修复全站无障碍交互：
   - mobileNav、cartDrawer、cookieBanner 关闭时不得留在可访问性树或 Tab 顺序
   - 打开抽屉/菜单时管理焦点，关闭时归还焦点
   - Cookie 保存后从视觉和辅助技术中彻底隐藏
   - 将购物车 Remove 改为真正 button
   - 联系表单 label 正确关联 cName/cEmail/cTopic/cMsg
   - 移动端主要图标触控尺寸至少 44×44px

P2

7. 优化 390×844 商品页首屏，让价格和购买入口更早出现；可使用不遮挡内容的移动端粘性购买栏。

8. 修正 Learn 图片语义：
   - Pricing 不要使用温度计图
   - Farmers Market 不要使用纸丝填充物图
   - Small Batch Brand 不要使用无关大型模具图
   只能使用真实、相关素材，不得生成 AI 图冒充商品或客户。

9. 检查 150 个商品的真实多图来源：
   - 目前 150/150 都只有一张图
   - 只通过 scraper 导入同一 SKU 的真实高清无水印图
   - 没有合规来源时保持单图，不得伪造或重复图片

硬性约束：

- 所有站内引用使用相对路径
- 政策页继续保留在根目录
- 页面数据流只能经过 assets/js/api.js
- 页面不得直接操作 localStorage
- 不改变 api.js 现有 REST 契约
- 不丢失 150 商品、281 变量、SKU、材质、价格、来源链接和真实图片
- data/products.js 和 assets/img 商品产物不得逐项手改
- 不删除 .superpowers/ 或 output/playwright/ 现有审核证据
- 保留用户已有和未跟踪文件

完成前必须验证：

- 46 个 scraper Python 测试通过
- 11 个 JS 测试通过，并为本轮问题补充测试
- 全部 JS 通过 node --check
- 全部 SVG/XML 通过
- 20 个 HTML 页面全部 HTTP 200
- 商品数 150、变量数 281
- 退货冲突、外部品牌词、供应商签名/商店口吻扫描均为 0
- 首页不再把无证据数字和故事当真实事实
- 处理时间与发货承诺不再冲突
- headless Chrome 在 1440、768、390、360、320px 截图自审
- 无横向滚动、裁切、图片变形、资源 404 或控制台错误
- 搜索、分类、筛选、排序、变量、购物车增减删除、Cookie、结账验证全部回归
- 键盘可以操作菜单、抽屉、Remove 和结账错误状态

完成后请：

1. 汇报实际修改、仍受真实素材或外部信息限制的项目。
2. 列出全部验证结果。
3. 提供关键截图路径。
4. 审查 git diff，确保没有意外数据变化。
5. 将确认后的修复提交到 master；不要推送远端，除非我明确要求。
```
