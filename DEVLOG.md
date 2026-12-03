# AirPulse 多 AI 协作日志 · Build Devlog

## Stage 0 · 需求拆解与设计定型

- 将 MVP 划分为机票比价、定时蹲守和移动交互三条主线。报价排序和告警采用同一含税总价，后端保留其他交通方式的 Provider 接口。
- 以 30 分钟共享缓存减少重复查询与配额消耗。价格判断交由 0 Token 规则引擎，模型调用集中在自然语言解析和购票建议两个入口。后端通过显式的 Mock／Live 配置选择数据源。
- 交互围绕 RADAR、BOARDING、SETTINGS 三页组织。选航司、拉动雷达、扫过票价和管理监控分别借用胶囊、雷达、翻牌和登机牌的反馈，并配套纸白和驾驶舱暗黑主题。

## Stage 1 [Codex] · FastAPI 后端

| 模块 | 实现 |
| --- | --- |
| `models.py`、`providers/` | 统一 `TripOffer`，实现 Mock 和两个聚合适配器。注册层并发检索、航司过滤、航班去重并按含税总价排列。 |
| `cache.py`、`store.py` | SQLite 保存 30 分钟共享报价、监控、设备 Token 与价格快照。并发查询复用同一报价，采集时间相同的快照去重。 |
| `scheduler.py`、`analyzer.py`、`push.py` | APScheduler 每 30 分钟扫描活跃监控。计算历史最低价、近 30 天低位分位和环比跌幅，按目标价和低位规则调用 Expo Push。 |
| `agent.py`、`main.py` | 以 OpenAI 兼容接口解析监控意图和生成建议，提供搜索、监控 CRUD、手动扫描、历史和推送注册接口。 |

验证记录包括 **13 个 pytest 全部通过**，覆盖并发缓存、含税总价排序、Mock 与 Live 请求映射、调度、推送重试、设备隔离和 Agent。Uvicorn 本地 HTTP 冒烟测试通过，上海浦东到东京成田的演示查询返回 5 条报价，手动扫描写入 1 条快照。第三方请求使用 `httpx.MockTransport` 验证，真实上游和真机送达留在后续阶段。

## Stage 2 [Antigravity] · Expo 客户端与接口联调

| 页面 | 核心交互与组件 |
| --- | --- |
| RADAR | `RouteStripCard` 路线编辑、`AirlineCapsules` 航司磁吸筛选、`RadarScanner` 下拉扫描、`OfferCard` 与 `RollingPrice` 含税价格翻牌、`AgentCapsule` 自然语言入口。 |
| BOARDING | `BoardingPassCard` 右滑重扫、左滑暂停或撕票，`PriceHeartbeatChart` 滑动查看价格点和刻度触感。 |
| SETTINGS | 后端地址与测速、纸白／暗黑主题、航司偏好、通知权限与 Expo Token、BYOK 密钥设置。 |

联调统一了报价、监控和快照字段，客户端将 API 的十进制金额字符串转换为显示值。初次启动生成并持久化设备 UUIDv4，通过 `X-Device-Id` 传给后端。Agent 密钥保存在设备 SecureStore，随解析和建议请求通过 `X-LLM-API-Key` 发送。前端根据 `/health` 的连接结果切换 `LIVE`／`DEMO` 状态。

发布前的干净安装复核发现 `react-dom` 与 React 的 peer dependency 冲突，按 Expo SDK 58 将两者对齐到 `19.3.0`。随后在干净目录内通过 `npm ci` 和 `npx tsc --noEmit`，并用 `npx expo export --platform ios` 由 Metro 打包 1,911 个模块并导出 iOS Hermes bundle。Metro 记录覆盖 JavaScript 与资源打包，原生签名和推送送达留在后续阶段。

## Stage 3 [Antigravity] · ESLint 清零、Flighty × Apple 视觉重构与 Web 手机画框预览

- **工程与代码质量清零**：配置 `mobile/eslint.config.js`（`eslint-config-expo`），修复全部 7 个 ESLint 错误与 5 个警告，包括 `useEffect` 异步竞态清理、Reanimated v4 `SharedValue.get()` / `.set()` 不可变规则合规、`expo-notifications` 命名导入及 `T[]` 数组类型规范。
- **Flighty × Apple 极简纸白视觉重构**：
  - 默认主题切换为**极简纸白**（`#F5F5F3` 陶瓷纸白底色 + 纯白轻阴影卡片），右上角增加太阳/月亮一键切换深空暗黑。
  - `RouteStripCard` 升级为大圆航线弧线 Hero 仪表卡，集成了超大 `tabular-nums` 翻牌最低含税价与一键蹲守。
  - `OfferCard` 改为去噪后的 Apple 分组报价列表，`app/(tabs)/_layout.tsx` 升级为底部居中悬浮半透明药丸 Dock。
- **桌面浏览器预览适配**：安装 `react-dom` 与 `react-native-web`，在 `notifications.ts` 做好 Web 平台降级保护，并在 `app/_layout.tsx` 为宽屏桌面浏览器自动包裹 `398 × 856` 居中圆角手机画框（真机保持全屏）。
- **验证记录**：`npx tsc --noEmit` 与 `npx expo lint` 均 0 error / 0 warning；`npx expo export --platform ios`（1,911 modules）与 `http://localhost:8081` 浏览器双页渲染验证通过。

## Stage 4 [Antigravity] · 16 家全航司分组筛选、5 大买票实用功能与底部居中 Agent 交互打磨

- **底部状态栏重构**：移除过长的底部常驻黑条，将紧凑的 `✦ Agent` 按钮集成至悬浮药丸底栏中央（`雷达 · ✦ Agent · 登机牌 · 设置`），点击弹出指令面板。
- **航司与机场扩容**：航司由 5 家扩展至 **16 家**（国内三大航、海航/厦航/吉祥/深航/川航/山航、全日空/日航/国泰/新航/大韩、春秋/乐桃），新增「全部 / 常用 / 全部 16 家分组弹窗」两级筛选；机场支持 `SHA / TYO / BJS / OSA` 同城多机场与新加坡 `SIN`、首尔 `ICN`。
- **5 项高频实用功能**：5 日等宽可翻页最低价日历条（带左右步进按钮、无横向裁剪）、`含20kg托运` 隐藏费用一键重排、单程 / 往返切换、登机牌展开区 `¥50` 刻度心理目标价滑块、航司官网 / 携程 / 飞猪 / Google Flights 直达购票面板。
- **仓库元信息补全**：通过 GitHub CLI 补全仓库 About 简介与 8 个主题标签（topics）。

## Stage 5 [Antigravity] · 苹果液态玻璃 5 键底栏、捡漏页与 `animate-expo` 动效精调

- **对称 5 键液态玻璃底栏 + 捡漏页**：新增 `app/(tabs)/deals.tsx`（特价捡漏榜），底栏升级为左右完全对称的 **Apple iOS 26 液态玻璃滑动透镜底栏**（`雷达 · 捡漏 · ✦ · 登机牌 · 设置`），`Tabs` 使用 `animation: 'none'` 杜绝多此一举的页面滑动。
- **`animate-expo` 动效体系落地**：抽离 `src/theme/motion.ts` 统一曲线（`EASE_OUT`、`EASE_SHEET` 与 Apple `duration + dampingRatio` 弹簧），所有动画内置 `ReduceMotion.System`，开启 iOS 120fps ProMotion（`CADisableMinimumFrameDurationOnPhone: true`）；`SpringSheet` 采用纯 GPU `transform/opacity` + 速度/距离双阈值拖拽关闭 + 顶部橡皮筋阻尼，`BoardingPassCard` 滑动接入 `velocityX` 速度交接，按压统一 `110–140ms` timing 反馈与 `pressRetentionOffset`。
- **验证记录**：`npx tsc --noEmit` 与 `npx expo lint` 均 0 error / 0 warning。

## Stage 6 [Antigravity] · 火车与高铁全栈打通（后端 Provider + 移动端双模式）

- **后端铁路 Provider**：新增 `backend/providers/mock_train.py`（覆盖京沪、沪杭、沪宁、广深、京津、成渝等国内高铁走廊及 `G / D / C / Z / K` 五大车型），在 `backend/providers/registry.py` 注册 `"train"` 通道并更新 `backend/tests/test_search.py`。
- **移动端双模式激活**：顶部 `✈️ 机票 | 🚄 火车` 正式激活；新增 `src/constants/rail.ts`（13 大国内高铁枢纽站、席别倍率与 12306/携程/飞猪购票链接）与 `TrainTypeCapsules.tsx`（车型筛选），支持 `二等座 / 一等座 / 商务座` 动态翻牌调价、火车监控票卡与 Agent 自然语言高铁解析。
- **验证记录**：后端 `pytest backend/tests -q` 13/13 全部通过；移动端 `npx tsc --noEmit` 与 `npx expo lint` 0 error / 0 warning。

## 后续提交规范 · Commit Convention

后续实现按 AI 分工拆成独立提交，在提交说明前加 `[Codex]` 或 `[Antigravity]`，例如 `feat(backend): [Codex] add a flight provider`。每次迭代同步追加到本日志，记录变更范围、实际验证结果和待验证事项。涉及接口变更时，分别提交服务端与客户端实现，并记录双方采用的字段、请求头及错误语义。
