# 表情包工厂 · 抖音 AI 兴趣卡 + 落地页

> 在抖音信息流里点一下，就能把「此刻的心情」现场加工成一张能直接发出去的表情包。

一句话简介（43 字）：选心情一键出炉专属表情包，自拍可做同款，热门梗图配文直接复制，作品还能存入抖音表情库。

本仓库是「表情包工厂」的完整工程与交付物：**OpenCard 兴趣卡 + Taro 落地页 + NestJS 后端 + 设计与提交材料 + 宣传片**。

---

## 1. 这是什么

| 层 | 说明 |
| --- | --- |
| 兴趣卡（卡片端） | 抖音信息流自定义卡片（OpenCard / Taro + Lynx CSS）。卡内完成「选情绪 → 出炉 → 换配文 / 换一款」，数据走 `/api/dy_card/data` 与卡片视图同源 |
| 落地页（H5 / 小程序端） | Taro 4 + React + Tailwind。承接全量设计稿库、AI 灵感工坊、自拍表情工坊、热门表情包、斗图军师、盲盒扭蛋、工厂电台、AI 宠物噜噜 |
| 后端 | NestJS 11 + MySQL（mysql2）。`/api/meme/*` 提供情绪、设计稿、灵感生成、斗图、宠物对话、热门/动图数据；文本能力接 AI 平台文本模型 |
| 交付物 | 50 秒竖屏宣传片、投稿提交材料、复审证据、品牌图标（见 `deliverables/`） |

### 核心玩法（卡上完成）

1. 卡面选情绪：崩溃 / 摆烂 / 委屈 / 没钱 / 暴富 / 开心，6 选 1；
2. 点「出炉」随机得到一款设计稿：贴纸插画 + 主配文 + 使用场景 + 喜剧机制标签；
3. 「换配文」「换一款」原地循环，直到调出最想发的那句；
4. 每日一款「今日限定」：卡上与落地页共用同一套日期种子算法（`pickDailyDesign`），保证**卡上所见 = 落地页所得**。

### 落地页四大车间 + 1 个 AI 客服

- **表情包设计稿库** — 80 款，按 12 个聊天场景 / 情绪分类，可复制配文、复制文生图提示词、收藏、二次创作。
- **AI 灵感工坊** — 一句情绪或场景（如「周一上班」）现场生成 2 款新设计稿，支持收藏与再生成。
- **自拍表情工坊** — 拍照 / 选图 → 选比例 → 8 种风格（贴纸描边、复古胶片、黑白漫画、奶油柔和、水彩晕染、霓虹夜色、熔岩烈焰、蜜桃汽水）→ 5 种特效 → 12 款装饰贴纸拖拽缩放旋转 → 写配文 → 合成保存 → 存入抖音表情。
- **热门表情包专区** — 8 大形象 44 款（水豚噜噜 / 拉布布 / 奶龙 / lulu猪 / 美团袋鼠 / 大肥鱼 / 搞怪猫猫 / 狗狗），一键存表情、复制配文；另有 16 支动态表情。
- **斗图军师 / 盲盒扭蛋机 / 工厂电台** — AI 按对方话术排「斗图三连」、随机缝合扭蛋、可开关的背景音。
- **AI 宠物「噜噜」** — 水豚噜噜悬浮球，按页面感知开场白，能回答玩法、给风格 / 装饰 / 特效配方，也能闲聊接梗。

---

## 2. 目录结构

```text
.
├── src/                     # 落地页（Taro 4 + React）
│   ├── pages/               # index 首页 / designs 设计稿库 / inspire AI 工坊 / diy 自拍工坊
│   │                        # battle 斗图 / gacha 扭蛋 / dynamic 动态表情 / hot 热门
│   ├── components/          # pet-companion 宠物噜噜、custom-nav-space、manual-copy-sheet
│   ├── lib/                 # censor 内容安全、diy 合成、emoji-package、meme-store、privacy 等
│   └── app.config.ts        # 页面路由与导航配置
├── opencard/                # 兴趣卡工程（OpenCard + Lynx CSS）
│   ├── src/pages/index/     # 卡面：情绪网格 / 人气样品轮播 / 出炉结果态
│   ├── services/card-data.ts
│   └── project.card.json
├── server/                  # 落地页后端（NestJS）
│   └── src/
│       ├── meme/            # meme 控制器与服务、censor 内容安全、battle、inspire、pet
│       └── card-data/       # /api/dy_card/data 卡片数据服务
├── closed-domain-server/    # 封闭域只读服务（只读 MySQL 代理 / 预览沙箱）
├── feed/                    # 兴趣卡注册数据 feed-card.json、custom-card-schema.json
├── config/                  # card-routing.json（卡片数据路由）、index.ts
├── scripts/                 # dev_run / lint / pack / check-routes / validate-feed-card
├── patches/                 # pnpm patch（@weapp-tailwindcss/postcss）
├── test/e2e/                # E2E 运行时与用例（meme-factory.e2e.mjs）
├── types/                   # 抖音端能力类型声明
├── DESIGN.md                # 兴趣卡设计规格书（布局、状态机、动效、槽高预算）
├── deliverables/            # 交付材料
│   ├── promo/               # 50s 宣传片成片 + 制作说明 + 渲染脚本 + 素材来源
│   ├── submission/          # 投稿材料、项目介绍、复审证据、截图、视频素材
│   └── brand/               # 兴趣卡图标（圆角 / 无圆角）
├── package.json             # 工作区脚本与依赖（Taro 4 / React 18 / Tailwind 4）
├── pnpm-workspace.yaml      # 工作区：server、closed-domain-server
└── turbo.json
```

> 本地工具副本与沙箱产物（`.agents/`、`.claude/`、`.cursor/`、`.trae/`、`.dycard/`、`node_modules/`、`dist*/`、`promo/frames/`）不入库，见 `.gitignore`。

---

## 3. 后端接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/dy_card/data` | 兴趣卡数据（卡与落地页同源） |
| GET | `/api/meme/moods` | 6 个情绪 |
| GET | `/api/meme/designs` | 设计稿库（80 款，按场景 / 情绪分类） |
| GET | `/api/meme/featured` | 今日限定 / 今日主打 / 人气池 |
| GET | `/api/meme/diy-assets` | 自拍工坊风格、特效、装饰贴纸 |
| GET | `/api/meme/animated` | 16 支动态表情 |
| GET | `/api/meme/hot` | 热门表情包（8 形象 44 款） |
| POST | `/api/meme/inspire` | AI 灵感工坊：一句情绪 → 2 款新设计稿（含文生图提示词） |
| POST | `/api/meme/pet/chat` | AI 宠物「噜噜」对话（页面感知） |
| POST | `/api/meme/battle` | 斗图军师：按对方话术排三连 |
| POST | `/api/meme/censor/text` | 文本内容安全前置检测 |
| POST | `/api/meme/censor/image` | 图片内容安全前置检测 |

三个对话型接口（inspire / pet / battle）都带 8s / 20s 超时保护，不会把接口挂死。

---

## 4. 本地开发

```bash
# 依赖（pnpm 10）
pnpm install

# 后端（NestJS，默认 :3000）
pnpm dev:server

# 落地页 H5 调试
pnpm dev:h5

# 抖音小程序端构建
pnpm build:tt

# 静态校验（lint + 类型 + tsc + 构建 + 前后端路由一致性）
pnpm verify
```

环境变量（后端 `.env`，不入库）：

```bash
APP_ENV=DEV            # 非 DEV 走云调用链路，由平台注入鉴权
APP_ID=                # 应用 Client Key
APP_ID_SECRET=         # 应用 Client Secret（仅 DEV 本地换 client_token 用）
```

数据库初始化：`pnpm init-mysql-db`（见 `server/sql/001_create_database.sql`）。

兴趣卡工程单独构建：

```bash
cd opencard && pnpm install && pnpm build
```

---

## 5. 交付材料（deliverables/）

| 路径 | 内容 |
| --- | --- |
| `deliverables/promo/表情包工厂-宣传片-50s.mp4` | 成片：1080×1920 / 30fps / 50.0s / H.264 High@4.2，19.7 MB。分镜与重渲染方式见 `promo/制作说明.md`，渲染器为 `promo/render_promo.py`（Pillow 逐帧） |
| `deliverables/submission/项目介绍.md` `.docx` | 作品定位、卡上玩法、落地页四大车间、技术实现、质量打磨 |
| `deliverables/submission/提交材料.md` | 飞书投稿表单逐项可复制内容（作品名 / 一句话简介 / 截图顺序配文 / 视频要求） |
| `deliverables/submission/复审说明-自拍工坊图片检测.md` | 自拍工坊图片检测复审说明 |
| `deliverables/submission/整改说明-内容安全.md`、`内容安全抽查报告.md` | 内容安全整改与 18 项抽查结果 |
| `deliverables/submission/screenshots/` | 8 张投稿截图 |
| `deliverables/submission/复审证据/` | 14 张流程与检测证据图 |
| `deliverables/submission/video-assets/` | 演示视频分镜静帧、联系表、animatic 构建脚本 |
| `deliverables/brand/` | 兴趣卡图标（含无圆角版） |

> 宣传片的 1500 帧中间帧序列（约 361 MB）与 13 MB 的 animatic 毛片为可再生中间产物，未入库；用 `promo/render_promo.py` + `submission/video-assets/build-animatic.py` 重新生成。

---

## 6. 质量打磨记录

- **复制总是失败** → 隐私保护指引补齐「剪贴板 / 相册 / 相机」声明，接入 `onNeedPrivacyAuthorization` 授权弹层，用户同意后原操作自动继续。
- **保存总是失败** → 合成图不再依赖 `canvasToTempFilePath`，改为画布直读 base64 → 本地文件 → 写相册，失败原因按错误码区分成可执行指引。
- **发布态误报** → 只有真的存进相册，「在抖音上发布」按钮才切成已存入状态。
- **内容安全** → 新增 `server/src/meme/censor.service.ts` 与 `src/lib/censor.ts`：文本 / 图片双通道前置检测，命中风险不展示、给出提示并可重试；配文写入前同样过检测。
- **全链路静态校验** → `pnpm verify` 覆盖 lint / 类型 / tsc / 构建 / 前后端路由一致性。

---

## 7. 投稿信息备查

| 项 | 值 |
| --- | --- |
| 兴趣卡卡片 ID（CardAppID） | `tte6be900378c3a0ef22` |
| 落地页 AppID | `tt86b4f00918c9c0e701` |
| 创作者中心项目 | 表情包工厂项目规划 |
| 代码仓库 | https://github.com/Potato-WU/Tiktok_hacker |

---

## 8. 版本记录

**2026-11-28**
- 新增内容安全双通道检测：`server/src/meme/censor.service.ts`、`src/lib/censor.ts`，新增 `/api/meme/censor/text`、`/api/meme/censor/image`，配文与关键词同步加固。
- 自拍表情工坊大改：合成链路重做（画布直读 base64 → 本地文件 → 相册），风格 / 特效 / 装饰贴纸与配文流程整体重排（`src/pages/diy/index.tsx`）。
- 设计稿常量扩充与重排（`server/src/meme/meme.constants.ts`），灵感工坊与宠物、斗图服务同步调整。
- 卡片注册数据 `feed/feed-card.json`、`opencard` 依赖与锁文件更新。
- 新增 50 秒宣传片、投稿材料、复审证据与品牌图标到 `deliverables/`。

**2026-11-27**
- 首次导入「表情包工厂」工程（Taro 落地页 + NestJS 后端 + OpenCard 兴趣卡）。
