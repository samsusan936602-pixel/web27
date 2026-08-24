继续开发 E:\web\web27 的 SoapCraft Studio 独立站（第 27 个站，科罗拉多州手工皂制作用品公司）。请先完整阅读以下文件，以新版交接文档为当前事实来源：
E:\web\web27\docs\HANDOFF-2026-07-29-REMEDIATION-COMPLETE.md
E:\web\web27\HANDOFF.md
再检查：
当前 master 分支和 git status
当前状态：
master HEAD 为 001a6bb
20 个页面完整
150 个真实商品、281 个变量
分类分布：molds 68, cutting 25, kits 6, mixing 22, business 4, packaging 25
真实 WebP 商品图已经导入，73/150 商品有多图
assets/js/api.js 保留 mock adapter 和 REST 契约
Learn 已有 8 篇结构化文章
退换政策统一为 7 天
上轮审核修复已全部完成并提交
全部审核问题（P1+P2）已修复：
- 商品分类按真实用途（不再用固定配额）
- 首页无证据数字/故事已删除
- 供应商口吻/签名已清除
- 处理时间与发货承诺已统一
- 购物车/结账准确性（税、demo、无障碍）已修复
- 全站无障碍（inert、焦点管理、44px 触控、label 关联）已修复
- 移动端商品首屏（粘性购买栏）已优化
- Learn 图片语义已修正
- 商品多图从 0 提升到 73/150
53 个 Python 测试通过
12 个 JS 测试通过
20 页 HTTP 200
45 张 headless Chrome 截图 0 issues
16/17 功能回归通过

本轮请根据你的需求进行后续开发。常见后续工作：
1. 替换公司真实地址/电话/邮箱域名（当前为占位）
2. 接后端：实现 REST 契约 → 设 SCS_CONFIG.BASE_URL
3. 部署上线
4. 补充剩余 77 个商品的多图（如来源站有）
5. 新增功能或页面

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
- 不编造评分、评论、销量、客户故事
