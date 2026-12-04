<div align="center">

# ✦ AirPulse

**零广告、含税总价优先的「✈️ 机票 × 🚄 高铁」实时比价与 AI Agent 自动蹲守应用**

*Zero-ad, tax-inclusive Flight & High-Speed Rail radar with AI price-watch boarding passes — built with Expo React Native & FastAPI.*

<p>
  <img src="https://img.shields.io/badge/Expo-SDK_58-000020?style=flat-square&logo=expo&logoColor=white" alt="Expo" />
  <img src="https://img.shields.io/badge/React_Native-Reanimated_4-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React Native" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/FastAPI-Python_3.11+-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/SQLite-30m_Cache-003B57?style=flat-square&logo=sqlite&logoColor=white" alt="SQLite" />
</p>

</div>

---

## 为什么做 AirPulse · Why AirPulse

传统 OTA 充斥着广告弹窗、捆绑搭售、裸价诱导（点进去才发现机建燃油 + 行李额贵出几百块）。**AirPulse** 把出行比价拉回最纯粹的本质：**只看含税到手总价、把 30 分钟后台蹲守做成实体登机牌、用一句话交给 AI Agent 盯着买点。**

| 核心模块 | 体验亮点 |
| :--- | :--- |
| **✈️ 机票 × 🚄 高铁双模式雷达** | 顶部一键切换机票与高铁。机票覆盖 **16 家**国内外航司分组筛选、同城多机场（`SHA`/`TYO`/`BJS`/`OSA`）、单程/往返、**含 20kg 托运真实总价重排**；高铁覆盖复兴号 `G`/动车 `D`/城际 `C`/直达 `Z`/普快 `K` 及 **二等座/一等座/商务座** 实时翻牌调价。 |
| **📅 5 日低价条 × 🔥 特价捡漏榜** | 雷达页内置 5 日等宽低价日历条，一眼锁定错峰最低出发日；独立 **捡漏** 页按近 30 天跌幅精选日韩亚太、国内错峰与周末往返好价。 |
| **🎫 实体登机牌 × 30 天价格心跳** | 每个后台蹲守任务都是一张带打孔撕票线的实体票卡：**右滑重扫、左滑暂停/撕毁**；点开查看 30 天 SVG 价格心跳曲线（手指滑动带机械表冠刻度触感）、**¥50 刻度心理目标价滑块**与 **12306 / 航司官网直达购票**。 |
| **✦ AI Agent × 0-Token 规则引擎** | 点击底部中央 `✦` 唤醒 Agent，一句自然语言（如 *“下周五上海坐高铁去北京，复兴号 600 内提醒”*）直接生成监控任务。后台用 **0 Token 规则引擎** 计算历史最低价、30 天分位与跌幅，仅在语义解析与购票建议时由服务端统一调用模型（内置限流、建议缓存与无模型兜底文案）。 |
| **🫧 Apple 液态玻璃 × 120fps 手感** | **Flighty × Apple** 极简纸白 / 深空暗黑双主题一键切换、iOS 26 同款液态玻璃滑动透镜 5 键底栏，动效严格遵循 `animate-expo` 规范并内置 `ReduceMotion` 无障碍降级。 |

---

## 系统架构 · Architecture

```mermaid
flowchart LR
  subgraph Mobile["Mobile · Expo React Native (TypeScript)"]
    UI["Radar / Deals / Boarding / Settings<br/>Liquid Glass Dock · Reanimated 4 · Haptics"]
    API["Typed API Client<br/>X-Device-Id"]
    UI --> API
  end

  subgraph Backend["Backend · FastAPI (Python 3.11+)"]
    Router["REST API /api/v1/*"]
    Cache["30m SQLite Shared Cache"]
    Scheduler["APScheduler 30m Watch Scanner<br/>+ 0-Token Price Analyzer"]
    Agent["Lightweight LLM Agent<br/>Parse Intent · Timing Advice"]
    Router --> Cache
    Router --> Agent
    Scheduler --> Cache
  end

  subgraph Providers["Pluggable Transport Providers"]
    Flight["Flight Providers<br/>Mock · Amadeus Test · SerpApi"]
    Train["Rail Providers<br/>MockTrain (G/D/C/Z/K)"]
    Push["Expo Push Service"]
  end

  API <--> Router
  Cache --> Flight
  Cache --> Train
  Scheduler --> Push
```

---

## 3 分钟本地启动 · Quick Start

### 方式一：仅预览移动端界面（无需配置后端，自带演示数据）

```powershell
cd mobile
npm ci
npx expo start --web --port 8081
```

打开 **http://127.0.0.1:8081**（桌面浏览器会自动居中渲染 `398×856` 手机画框；若开启了全局代理，请确保 `localhost`/`127.0.0.1` 走直连）。

> **真机体验原生触感**：运行 `npx expo start` 后，手机安装 **Expo Go**（iOS 在 App Store 搜索 `Expo Go`，Android 在 [expo.dev/go](https://expo.dev/go) 下载 APK），同一 Wi-Fi 下扫码即可运行。

### 方式二：完整联调 FastAPI 后端

在项目根目录运行（需 Python 3.11+）：

```powershell
python -m pip install -r backend/requirements-dev.txt
Copy-Item backend/.env.example backend/.env
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

- 后端默认 `PROVIDER_MODE=mock`，即刻支持机票与高铁查询，访问 **http://127.0.0.1:8000/docs** 查看 OpenAPI 文档。
- 在移动端 **设置 → 后端服务地址** 中填入 `http://<本机局域网IP>:8000` 并点击 **应用并测速**，顶部状态点变绿即切换为 `LIVE` 联调模式。

### 验证命令 · Verification

```powershell
# 后端单元测试（13 pytest）
python -m pytest backend/tests -q

# 移动端类型检查与 ESLint（0 error / 0 warning）
cd mobile
npx tsc --noEmit
npx expo lint
```

---

## 环境变量配置 · Environment

复制 [backend/.env.example](backend/.env.example) 为 `backend/.env` 按需配置：

| 变量 / 请求头 | 说明 |
| :--- | :--- |
| `PROVIDER_MODE` | `mock`（内置机票与高铁演示源）或 `live`（启用已配置的外部聚合源）。 |
| `AMADEUS_CLIENT_ID` / `AMADEUS_CLIENT_SECRET` | 成对配置，启用 Amadeus Test 机票源。 |
| `SERPAPI_API_KEY` | 启用 SerpApi Google Flights 机票源。 |
| `LLM_PROVIDER` / `LLM_MODEL` | 支持 `openai`、`deepseek`、`gemini` 及兼容接口模型名。 |
| `LLM_API_KEY` | 服务端统一托管的大模型 API 密钥（客户端无需也不接受透传密钥）。 |
| `AGENT_RATE_LIMIT_PER_MINUTE` / `AGENT_RATE_LIMIT_PER_DAY` | 可选，按设备/IP 限制 AI 接口调用频率（默认每分钟 10 次、每天 60 次）。 |
| `LLM_BASE_URL` | 可选，自定义 OpenAI 兼容网关根地址。 |
| `EXPO_ACCESS_TOKEN` | 可选，Expo Push 增强鉴权令牌。 |

---

## 仓库结构 · Repository Structure

```text
AirPulse/
├── backend/                  # FastAPI 后端（比价、缓存、定时巡检、规则分析、Agent）
│   ├── providers/            # MockFlight / MockTrain / Amadeus / SerpApi 适配器
│   ├── tests/                # pytest 单元测试
│   └── README.md             # 后端接口与数据契约说明
├── mobile/                   # Expo React Native 客户端
│   ├── app/(tabs)/           # 雷达 · 捡漏 · 登机牌 · 设置 + 液态玻璃 5 键底栏
│   ├── src/                  # 触感组件、动效规范、铁路/航司常量、API Client 与主题
│   └── README.md             # 移动端架构与运行说明
├── DEVLOG.md                 # 多 AI（Codex + Antigravity）完整迭代协作日志
└── README.md
```

---

## 路线图 · Roadmap

- [x] FastAPI 核心后端：含税排序、30 分钟 SQLite 共享缓存、APScheduler 巡检、0-Token 规则引擎与 Agent
- [x] 移动端 **Flighty × Apple** 极简纸白 / 深空暗黑双主题与 **iOS 26 液态玻璃** 5 键底栏
- [x] **16 家航司**分组筛选、同城多机场、单程/往返、5 日低价条与 **含 20kg 托运** 一键重排
- [x] **特价捡漏榜**、登机牌 **¥50 刻度目标价滑块**、30 天心跳曲线与航司官网 / 12306 直达购票
- [x] **火车 & 高铁** 全栈打通（`MockTrainProvider` + `G/D/C/Z/K` 车型 + 二等/一等/商务座实时调价）
- [ ] 接入真实 12306 余票数据源与国内航司直连 Provider
- [ ] 使用真实凭据完成 Amadeus / SerpApi 生产级实测与 EAS 真机推送打包验证
