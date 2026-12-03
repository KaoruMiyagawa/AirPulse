# AirPulse Mobile

Expo (React Native) + TypeScript 移动端客户端，采用 **Flighty × Apple 极简纸白 / 深空暗黑** 双主题与 100% UI 线程弹簧物理交互。

## 技术栈

- **框架与路由**：Expo SDK 58 + `expo-router`
- **动画与手势**：`react-native-reanimated` v4 + `react-native-gesture-handler`
- **图表与触感**：`react-native-svg` + `expo-haptics`
- **通知与安全存储**：`expo-notifications` + `expo-secure-store` + `@react-native-async-storage/async-storage`

## 目录结构

```text
mobile/
├── app/
│   ├── _layout.tsx           # 根容器（Web 宽屏自动套 398×856 手机画框）
│   └── (tabs)/
│       ├── _layout.tsx       # 悬浮药丸底部导航（雷达 / 登机牌 / 设置）
│       ├── index.tsx         # 雷达比价页（Hero 航线弧 + 分组报价 + Agent 胶囊）
│       ├── boarding.tsx      # 监控登机牌页（右滑重扫 / 左滑撕票 / 30 天心跳曲线）
│       └── settings.tsx      # 仪表盘设置（主题 / 偏好航司 / 推送 / BYOK / 后端测速）
└── src/
    ├── api/                  # 后端契约类型、HTTP Client（X-Device-Id / X-LLM-API-Key）、离线演示回退
    ├── components/           # RouteStripCard、RollingPrice、RadarScanner、BoardingPassCard、PriceHeartbeatChart 等
    ├── constants/            # 航司与机场元数据、日期格式化
    ├── services/             # Expo Push Token 注册与 Web 降级
    ├── store/                # 全局状态与持久化
    └── theme/                # 极简纸白 & 深空暗黑 Design Tokens
```

## 本地运行

```bash
cd mobile
npm ci
```

- **手机 Expo Go（推荐，体验完整触感）**：
  ```bash
  npx expo start
  ```
- **电脑浏览器预览（自动居中手机画框）**：
  ```bash
  npx expo start --web --port 8081
  ```

## 质量检查

```bash
npx tsc --noEmit
npx expo lint
npx expo export --platform ios
```
