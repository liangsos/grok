# 桌面机器人第一版 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 做一个浏览器里的宠物页：一句话拼出外形，点它说一句符合性格的台词，数据写在本机 SQLite 文件里。

**Architecture:** Vite 页面只调用本机 HTTP 服务。服务用 Node 内置的 `node:sqlite` 读写 `data/pet.sqlite`。外形解析、台词和校验都是纯函数，HTTP 层只做搬运。`speak(personality)` 是以后替换模型的唯一入口。

**Tech Stack:** Node.js 22、TypeScript、Vite、Vitest、`node:sqlite`

## Global Constraints

- 页面开发端口 5173，`/api` 转发到服务；服务端口 3001
- `npm run dev` 同时启动页面和服务；`npm run build` 后 `npm start` 在 3001 同时提供页面和 API
- 数据库文件是 `data/pet.sqlite`，不提交；测试用临时文件
- 只有一个角色，表名 `pet`，再次保存是更新
- 性格只有：活泼、安静、毒舌
- 失败 HTTP 400，正文 `{ "error": "原因" }`，原因用设计文档里写定的中文句子
- 名字去掉空白后不能为空，最长 20 个 Unicode 字符；描述最长 200 个 Unicode 字符，可以为空
- 坐标 `x`、`y` 必须是 0 到 100 的数字，含 0 和 100
- 外形规则、听懂的词、默认外形以 `docs/superpowers/specs/2026-12-11-desktop-pet-design.md` 为准
- 不接对话模型
- 自动测试用 Vitest，不写浏览器自动测试

任务是串行的：后面的接口和页面依赖前面的解析与存储。在本会话里直接实现，不拆给互相看不到对方代码的并行任务。

---

### Task 1: 外形解析

**Files:**
- Create: `src/types.ts`
- Create: `src/appearance.ts`
- Test: `tests/appearance.test.ts`

**Interfaces:**
- Consumes: 无
- Produces: `parseAppearance(description: string): Appearance`，`DEFAULT_APPEARANCE`

- [x] 写失败测试，覆盖设计文档里的每条解析例子
- [x] 运行 `npx vitest run tests/appearance.test.ts`，确认因模块不存在而失败
- [x] 实现从左到右扫描：关键词优先于单字颜色，`圆眼镜` 先于 `眼镜`，颜色后可吞掉一个「色」
- [x] 再跑同一命令，确认通过
- [x] 提交

### Task 2: 台词、校验、存储和接口

**Files:**
- Create: `src/lines.ts`
- Create: `src/validate.ts`
- Create: `src/db.ts`
- Create: `src/server.ts`
- Test: `tests/api.test.ts`

**Interfaces:**
- Consumes: `parseAppearance`
- Produces: `speak(personality: Personality): string`，`createApp(store)`，`openStore(dbPath)`
- `GET /api/pet`，`PUT /api/pet`，`PATCH /api/pet/position`，`POST /api/pet/speak`

- [x] 写接口测试：保存后读回、拒绝非法输入且原记录不变、位置、未保存时说话不落库、连续两句不同、已保存时忽略请求里的性格
- [x] 运行 `npx vitest run tests/api.test.ts`，确认失败
- [x] 实现台词表（每种至少四句）、校验、SQLite 单行、HTTP 服务
- [x] 再跑 `npx vitest run`，确认全部通过
- [x] 提交

### Task 3: 页面和启动命令

**Files:**
- Create: `web/index.html`
- Create: `web/style.css`
- Create: `web/draw.ts`
- Create: `web/main.ts`
- Create: `vite.config.ts`
- Create: `scripts/dev.ts`
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.gitignore`
- Modify: `README.md`

**Interfaces:**
- Consumes: 四个 API，以及 `Appearance` 的字段名

- [x] 舞台在左，卡片在右。默认外形短发、黑发、无眼镜、无配饰、蓝衣服，位置 50, 50
- [x] 保存成功才重画；拖动松手后已保存的角色立刻 `PATCH`；未保存只留在页面上
- [x] 点角色要台词；拖动超过 4 像素不算点击
- [x] 听懂的词用顿号连接；一个都没有时显示「这次没有听懂外形词」
- [x] 请求失败时显示「连不上」或服务返回的 `error`，不改已经画出来的角色
- [x] `npm run dev`、`npm run build`、`npm start` 按约束工作
- [x] 打开页面亲手保存「小蓝 / 短发、圆眼镜、蓝色围巾 / 安静」，拖动，刷新，点它说话
- [x] 提交
