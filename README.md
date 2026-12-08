# 星际小屋 · Little Orbit

「星际小屋」是一款用 ArkTS 和 ArkUI 开发的 HarmonyOS 太空生活舱仿真应用，对应《移动应用开发基础》课程主题三「智能场景规则编排与交互仿真系统」。你可以和宇航员小航一起在曙光号里散步，透过舷窗观赏不同的天体，也可以管理生活舱设备，编写规则让设备在环境变化时自动响应。

## 运行截图

| HarmonyOS 模拟器 · 生活舱首页 | 浏览器预览 · 火星观景 |
| :---: | :---: |
| <img src="docs/screenshots/native-home.jpeg" width="280" alt="HarmonyOS 模拟器中的星际小屋原生首页，显示地球、生活舱和环境监测卡片"> | <img src="docs/screenshots/preview-home-mars.jpg" width="280" alt="浏览器交互预览中的火星生活舱，显示火星舷窗和环境状态"> |

## 你可以在小屋里做什么

- **和小航互动。** 点按小航可以挥手聊天。选择舷窗、工作台、休息区或植物旁，小航会沿过道走过去。也可以开启自动散步。
- **探索四个观景目的地。** 在地球、月球、火星和土星之间切换，观察星空与舷窗景观的变化，查看小航的地点对话和科普卡片。
- **管理生活舱。** 从首页查看氧气、温度和电量，切换生活模式，控制循环供氧、温控、照明、植物养护、辐射护盾和太阳能翼。
- **编排设备联动。** 自定义监测项、比较条件、阈值和设备动作。例如，设定氧气低于 19.5% 时启动循环供氧，然后在「太空小实验」注入缺氧事件，到日志里查看规则触发与设备变化。
- **继续上一次探索。** 应用通过 HarmonyOS Preferences 本地保存设备状态、规则、日志和探索进度。环境数据由应用内的简化模型模拟。

## 运行 HarmonyOS 版本

1. 安装 DevEco Studio 5.1 或更新版本，并在 SDK Manager 中安装 HarmonyOS 5.1.0（API 18）SDK。
2. 在 DevEco Studio 打开仓库根目录，等待依赖同步。
3. 启动兼容的 HarmonyOS 模拟器，或连接已启用调试的设备。工程最低兼容 API 17。
4. 选择 `entry` 模块，点击 **Run**。使用真机时，请在 DevEco Studio 按设备要求配置本地调试签名。

## 运行浏览器预览

安装 Python 3 后，在仓库根目录启动静态服务。

```powershell
python -m http.server 5198 --bind 127.0.0.1
```

在浏览器打开 [星际小屋本地预览](http://127.0.0.1:5198/preview/)。浏览器预览使用同源的仿真与规则引擎，进度保存在浏览器的 `localStorage` 中。

## 源码与验证

| 路径 | 内容 |
| --- | --- |
| `entry/src/main/ets/pages/` | 小屋、设备、规则和日志页面，以及太空小实验 |
| `entry/src/main/ets/components/` | 小航漫游、动效和观景界面 |
| `entry/src/main/ets/model/` | 环境仿真、规则执行、探索路线和对话 |
| `entry/src/main/ets/service/` | Preferences 本地存档 |
| `design/` | 生活舱和宇航员场景的 SVG 源文件 |
| `preview/` | 浏览器交互预览 |

工程已在 API 18 下完成编译和 HAP 打包，并在 API 17 模拟器上验证了应用启动和漫游页面。50 项本地测试覆盖仿真、规则、存档模拟、探索和启动回归。详细记录见 [软件需求说明书](docs/软件需求说明书.md)、[界面检查记录](docs/界面检查记录.md) 和 [测试记录](docs/测试记录.md)。

本地测试使用 Node.js 和 TypeScript。可在仓库根目录执行 `npm install --no-save --no-package-lock typescript`，或将环境变量 `STELLAR_TYPESCRIPT` 指向现有 TypeScript 模块目录。

```powershell
node scripts/test-engine.cjs
node scripts/test-exploration.cjs
node scripts/test-startup.cjs
```

## 开源许可

本项目采用 MIT 许可证。详见 [LICENSE](LICENSE)。
