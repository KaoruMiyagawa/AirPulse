# AirPulse 后端

## 本地启动

从项目根目录运行以下 PowerShell 命令。Python 版本要求为 3.11+。

```powershell
python -m pip install -r backend/requirements-dev.txt
Copy-Item backend/.env.example backend/.env
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

配置样例显式启用 `PROVIDER_MODE=mock`。服务启动后，访问 [OpenAPI 文档](http://127.0.0.1:8000/docs) 或执行一次机票查询。

```powershell
$date = (Get-Date).AddDays(14).ToString('yyyy-MM-dd')
Invoke-RestMethod "http://127.0.0.1:8000/api/v1/search?origin=PVG&destination=NRT&date=$date&airlines=MU&airlines=NH"
```

默认用一个 Uvicorn worker 同时提供 API 和运行 SQLite 蹲守任务。`SCHEDULER_ENABLED=false` 可以在联调时关闭定时扫描，手动扫描仍可用。`DATABASE_PATH` 和 `CORS_ORIGINS` 可以通过环境变量设置，环境变量优先于 `backend/.env`。

## API

| 方法与路径 | 行为 |
| --- | --- |
| `GET /health` | 服务健康检查 |
| `GET /api/v1/search` | 接收 `origin`、`destination`、`date` 和可重复的 `airlines` 查询参数。移动端别名为 `/api/v1/trips/search`。 |
| `POST /api/v1/agent/parse` | 接收 `{"prompt":"…"}`，返回监控规则或待澄清的 `missing_fields`。保存规则使用独立的创建请求。 |
| `GET` / `POST /api/v1/watches` | 列出或创建当前设备的监控。创建请求包含 `query`、可空的 `target_price` 和默认启用的 `active`。 |
| `GET` / `PUT` / `PATCH` / `DELETE /api/v1/watches/{id}` | 读取、整体更新、局部更新或删除监控。`PATCH` 如包含 `query`，该字段使用完整搜索条件。 |
| `POST /api/v1/watches/scan` | 扫描当前设备的活跃监控。 |
| `POST /api/v1/watches/{id}/scan` | 扫描指定的活跃监控。 |
| `GET /api/v1/watches/{id}/history` | 读取当前搜索条件下的报价快照。 |
| `GET /api/v1/watches/{id}/advice` | 读取统计与一句购票建议。无快照时返回 `409`。 |
| `POST /api/v1/devices/push-token` | 接收 `{"token":"ExponentPushToken[…]"}` 并绑定到当前设备。 |

Live 模式的监控及推送注册请求需要 `X-Device-Id`。客户端应生成一个 UUIDv4，保存在本设备并在这些请求中复用。Mock 模式下，不带该请求头的调用共用一个本地演示设备。金额在 JSON 响应中使用十进制字符串。起降时间为各机场当地时间，采集时间为 UTC。出发日期的请求校验与监控到期按 `Asia/Shanghai` 业务日计算。

## 价格数据与告警

- MVP 查询单程、直飞、单成人经济舱，使用机场或城市 IATA 代码。`transport_type` 默认 `flight`，为 `train` 预留了 Provider 注册入口。未配置火车 Provider 时，火车请求返回 `422`。
- `PROVIDER_MODE=live` 通过 `AMADEUS_CLIENT_ID` 与 `AMADEUS_CLIENT_SECRET` 启用 Amadeus Test，通过 `SERPAPI_API_KEY` 启用 SerpApi。可同时启用两个源。至少需要一组凭据。任何已启用源失败时，比价请求返回 `502` 并记录错误。Amadeus Test 使用有限的测试数据。 [Amadeus 测试数据说明](https://amadeus4dev.github.io/developer-guides/test-data/)
- 价格统一为 CNY，按含税 `total_price` 升序排列。同一航班保留总价最低的报价。Amadeus 取 `grandTotal`，SerpApi 取 Google Flights 报价中的 `price`，未提供的价格拆分字段返回 `null`。报价为供应源搜索时展示的票价。 [Amadeus 报价字段](https://github.com/amadeus4dev/amadeus-open-api-specification/blob/main/spec/yaml/FlightOffersSearch_v2_swagger_specification.yaml) · [SerpApi 航班结果](https://serpapi.com/google-flights-api) · [Google Flights 价格范围](https://support.google.com/travel/answer/2475306)
- SQLite 按启用源、交通方式、出发地、目的地、日期和去重排序后的航司列表缓存查询 30 分钟。多个设备和定时任务共享报价，同一份报价对每条规则最多写入一条快照。
- APScheduler 每 30 分钟扫描启用且未过出发日的规则。统计历史最低价、与上一次观测相比的跌幅，以及此前 30 天样本的 P10 和当前分位。总价不高于目标价会触发告警。异常低位需要至少 5 个近 30 天历史样本、总价不高于 P10，且低于上次总价。扫描与告警判断使用纯 Python。
- 告警调用 Expo Push。若 Expo 项目启用了增强推送安全，设置 `EXPO_ACCESS_TOKEN`。`notifications_sent` 统计 Expo 已接受并返回 ticket 的请求，终端送达需通过 Expo 回执确认。 [Expo Push tickets 与 receipts](https://docs.expo.dev/push-notifications/sending-notifications/)

## Agent

设置 `LLM_PROVIDER=openai|deepseek|gemini`、供应商支持的 `LLM_MODEL` 与服务端 `LLM_API_KEY`（由后端统一托管，不接受客户端透传密钥）。兼容服务可以通过 `LLM_BASE_URL` 配置，填写到 `/chat/completions` 的上一级。可通过 `AGENT_RATE_LIMIT_PER_MINUTE` / `AGENT_RATE_LIMIT_PER_DAY` 配置按设备/IP 限流（超限返回 `429`）。LLM 配置缺失时，`/agent/parse` 返回 `503`；购票建议接口会按价格统计结果缓存，并在 LLM 未配置、限流或上游异常时自动降级为规则文案。生成建议时，发送给 LLM 的内容仅为价格统计。 [DeepSeek Chat Completions](https://api-docs.deepseek.com/api/create-chat-completion/) · [Gemini OpenAI 兼容接口](https://ai.google.dev/gemini-api/docs/openai)

## 测试

```powershell
python -m pytest backend/tests -q
```

测试通过 `httpx.MockTransport` 验证 Amadeus、SerpApi、Expo 与 LLM 的请求及响应处理，使用临时 SQLite 数据库运行。Mock 比价、CRUD 和本地定时扫描不消耗外部 API 配额。
