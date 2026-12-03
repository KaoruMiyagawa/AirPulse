# AirPulse

零广告、含税总价优先、带航空仪表盘触感交互的实时机票比价与 Agent 蹲守应用，架构预留火车等交通方式扩展。

![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-000020?style=flat-square&logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)

## 核心特性 · Why AirPulse

- **零广告，只看含税总价。** 以供应商报价中的 `total_price` 排序、去重和触发提醒，优先呈现含基建、燃油及适用税费的机票总价。MVP 查询单程、直飞、单成人经济舱，报价以供应商搜索时展示的金额为准。
- **航司偏好白名单与混合数据源。** Mock 模式覆盖东航、南航、国航、春秋和全日空。Live 模式可并行接入 Amadeus Test 与 SerpApi Google Flights，保留同一航班的最低含税报价。国内航司定向插件和火车 Provider 可沿现有注册接口扩展。
- **防止重复请求，控制数据和模型成本。** 搜索和定时蹲守共享 30 分钟 SQLite 缓存。规则引擎用 0 Token 计算历史最低价、30 天价格分位和环比跌幅，再判定低价告警。轻量 Agent 将自然语言转成监控规则，结合价格统计给出一句购票时机建议，并支持通过 `X-LLM-API-Key` 自带密钥（BYOK）。
- **Flighty × Apple 极简仪表盘 × 物理触感。** 默认**极简纸白**主题（右上角一键切换深空暗黑），顶部大圆航线弧线 Hero 仪表卡、去噪分组报价列表、悬浮药丸底栏、航司磁吸胶囊、下拉雷达扫描、等宽翻牌价格、登机牌滑动撕票，以及带机械表冠刻度感的 30 天价格心跳曲线。

## 仓库结构与多 AI 协作 · Repository & Collaboration

```text
AirPulse/
├── backend/                  # Codex · FastAPI、比价、蹲守、Agent
│   ├── providers/            # Mock、Amadeus Test、SerpApi 适配器
│   └── tests/                # pytest
├── mobile/                   # Antigravity · Expo / React Native 客户端
│   ├── app/(tabs)/           # RADAR、BOARDING、SETTINGS
│   └── src/                  # 触感组件、状态、API 客户端与主题
├── README.md
└── DEVLOG.md
```

实现过程、职责与验证见 [协作日志](DEVLOG.md)。接口及数据行为见 [后端文档](backend/README.md)，移动端说明见 [移动端文档](mobile/README.md)。

## 5 分钟本地快速启动 · Quick Start

### 1. 启动后端 · FastAPI

从项目根目录运行，需 Python 3.11+。示例使用 PowerShell。

```powershell
python -m pip install -r backend/requirements-dev.txt
Copy-Item backend/.env.example backend/.env
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

模板默认设置 `PROVIDER_MODE=mock`，可直接查询演示航班。在同一台电脑打开 [OpenAPI 文档](http://127.0.0.1:8000/docs)。**真机通过局域网联调时，将上述启动参数改为 `--host 0.0.0.0`。**

在另一个终端验证后端。

```powershell
python -m pytest backend/tests -q
```

### 2. 配置环境变量 · Environment

复制 [无密钥配置模板](backend/.env.example) 后在本地 `backend/.env` 填写所需配置。

| 环境变量或请求头 | 用途 |
| --- | --- |
| `PROVIDER_MODE` | `mock` 使用演示报价，`live` 启用已配置的聚合接口。 |
| `AMADEUS_CLIENT_ID` / `AMADEUS_CLIENT_SECRET` | 成对设置，启用 Amadeus Test，数据范围由测试环境决定。 |
| `SERPAPI_API_KEY` | 启用 SerpApi Google Flights。Live 模式至少配置一组机票源凭据。 |
| `LLM_PROVIDER` / `LLM_MODEL` | 选择 `openai`、`deepseek` 或 `gemini`，并填入供应商支持的模型名。 |
| `LLM_API_KEY` / `X-LLM-API-Key` | 配置服务器密钥，或在 Settings 填写自己的密钥。Agent 请求头优先。 |
| `LLM_BASE_URL` | 可选，覆盖 OpenAI 兼容接口根地址，填写到 `/chat/completions` 的上一级。 |
| `EXPO_ACCESS_TOKEN` | Expo 项目开启增强推送安全时使用。 |
| `DATABASE_PATH` / `SCHEDULER_ENABLED` / `CORS_ORIGINS` | 可选，分别控制 SQLite 路径、自动扫描和 Web 联调来源。 |

### 3. 连接移动端 · Expo

另开终端，从根目录运行以下命令。Expo SDK 58 可使用 Node.js 22 LTS（22.13 或更新的 22.x）。

```sh
cd mobile
npm ci
npx expo start
```

1. **真机 Expo Go（推荐，完整体验触感）**：让手机和电脑连接同一 Wi‑Fi，用兼容的 Expo Go 扫描终端二维码。[Expo 扫码启动](https://docs.expo.dev/get-started/start-developing/)
2. **电脑浏览器直接预览**：运行 `npx expo start --web --port 8081` 后打开 `http://localhost:8081`，宽屏桌面端会自动以 `398 × 856` 居中手机画框渲染。
3. 在 **设置 → 后端服务地址** 输入 `http://<电脑局域网 IP>:8000`，点 **应用并测速**。连接成功后，顶部指示灯变为绿色 `LIVE`。
4. 离线时自动回退至移动端演示数据，监控记录不足两条时曲线也会填入演示样本。配置 LLM 后即可使用底部 Agent 指令胶囊解析和购票建议。

## 路线图 · Roadmap

- [x] MVP 后端，包含比价、缓存、蹲守、Agent 和 Expo 推送请求。
- [x] 移动端三页与触感 UI（Flighty × Apple 极简纸白 + 深空暗黑双主题）。
- [x] 前后端契约对齐，包含设备 UUID、BYOK 和监控历史。
- [x] ESLint 零告警规范化与 Web 手机画框预览适配。
- [x] 前后 ±3 天最低价日历条与含托运行李真实总价排序。
- [x] 同城多机场（SHA/PVG、HND/NRT）与往返组合比价。
- [x] 登机牌自定义目标价滑块与直达购票深链。
- [x] 扩展火车 / 高铁 Provider 与移动端 `✈️ 机票 | 🚄 火车` 双模式（支持席别切换与 12306 直达）。
- [ ] 使用真实凭据实测聚合源与报价覆盖。
- [ ] 完成真机推送配置、打包与送达验证。
- [ ] 增加国内航司定向 Provider 与真实 12306 实时余票源。
