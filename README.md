# 星际小屋 · Little Orbit

**如果小航在土星环旁睡着了，谁来照看生活舱的氧气？**

登上曙光号，你可以陪宇航员小航去舷窗看星星，也可以为他写下一条「呼吸守护」规则。试着模拟一次氧气泄漏，看看循环供氧会不会自己打开，再去航行日志里找出它启动的原因。

这是用 ArkTS 和 ArkUI 开发的 HarmonyOS 太空生活舱仿真应用，对应《移动应用开发基础》主题三「智能场景规则编排与交互仿真系统」。

## 虚拟手机全流程演示

**[下载完整演示视频 MP4](https://github.com/aaa-wen-wen/lele/raw/refs/heads/main/docs/demo/little-orbit.mp4)**　·　[查看仓库中的视频文件](docs/demo/little-orbit.mp4)　·　约 2 分 11 秒　·　中文画面讲解

[![从虚拟手机桌面打开星际小屋，和小航看星星，演练缺氧并重启恢复进度](docs/demo/walkthrough.webp)](https://github.com/aaa-wen-wen/lele/raw/refs/heads/main/docs/demo/little-orbit.mp4)

上方动图循环展示完整流程。右侧是 DevEco Studio 的 Huawei_Phone 模拟器实录，左侧是操作说明。视频按 1.25 倍速剪辑，下载后可暂停或拖动进度条。

| 时间 | 演示内容 |
| --- | --- |
| 00:00 | 从手机桌面启动应用，和小航打招呼，走到舷窗和植物旁 |
| 00:18 | 依次前往月球、火星和土星，观察舷窗和对话的变化 |
| 00:49 | 手动切换设备，查看总功率，打开「呼吸守护」的编辑页 |
| 01:10 | 暂停仿真，触发氧气泄漏，核对供氧开关和航行日志 |
| 01:37 | 关闭应用后重新启动，检查观景地点、暂停状态和氧气读数 |
| 01:49 | 继续仿真，在「晚安星河」与「温暖日常」之间切换 |

## 和小航一起看星星

从首页点「和小航去漫游」，再点一下小航，他会挥手回应。选「工作台」或「休息一下」，小航会沿过道走向对应的位置。想让他自己逛逛，就打开「自由漫步」。离开漫游页面时，自动漫步会暂停。

| 曙光号生活舱首页 | 点小航打招呼 | 选择观景地点，阅读小知识 |
| :---: | :---: | :---: |
| <img src="docs/demo/earth-home.jpg" width="268" alt="曙光号生活舱首页"> | <img src="docs/demo/hello.jpg" width="268" alt="点小航打招呼"> | <img src="docs/demo/saturncard.jpg" width="268" alt="选择观景地点，阅读小知识"> |

向上滑动可以找到四张目的地卡片。切换后，看看舷窗里那一小块风景，再看看舱外的天体。回到首页，刚选好的目的地也会跟着你回来。

| 地球 · 舷窗看星 | 月球 · 看看植物 | 火星 · 工作台 | 土星 · 休息一下 |
| :---: | :---: | :---: | :---: |
| <img src="docs/demo/earth.jpg" width="202" alt="地球 · 舷窗看星"> | <img src="docs/demo/moon.jpg" width="202" alt="月球 · 看看植物"> | <img src="docs/demo/mars.jpg" width="202" alt="火星 · 工作台"> | <img src="docs/demo/saturn.jpg" width="202" alt="土星 · 休息一下"> |

## 管理一天的舱内生活

首页显示氧气、温度和电量。「温暖日常」会打开照明和植物养护。「晚安星河」会熄灯，把轨道切到地影区。「安心离舱」还会暂停植物养护。切换模式后，已启用的自动规则仍会检查当前环境。

设备页可以分别控制循环供氧、舱内温控、氛围照明、植物养护、辐射护盾和太阳能翼。试着关掉一盏灯，再看顶部的总功率。仿真运行时，每 5 秒推进 1 分钟，设备状态会影响后续的环境和耗电。

| 温暖日常 | 晚安星河 | 设备开关和实时总功率 |
| :---: | :---: | :---: |
| <img src="docs/demo/daily.jpg" width="268" alt="温暖日常"> | <img src="docs/demo/sleep.jpg" width="268" alt="晚安星河"> | <img src="docs/demo/devices.jpg" width="268" alt="设备开关和实时总功率"> |

## 亲手验证一次自动供氧

1. 在「规则」里打开「呼吸守护」。它把氧气浓度作为监测项，条件为**低于 19.5%**，动作为**开启循环供氧**。也可以点「新规则」，自己选择监测项、比较方向、阈值和目标设备。
2. 回到「小屋」，点「调节环境」进入太空小实验。先暂停时间，再向上滑动，选择「氧气泄漏演练」。暂停后仍可操作设备和触发规则，便于对照读数。

| 确认呼吸守护已启用 | 查看阈值和设备动作 | 选择氧气泄漏演练 |
| :---: | :---: | :---: |
| <img src="docs/demo/rules.jpg" width="268" alt="确认呼吸守护已启用"> | <img src="docs/demo/ruleedit.jpg" width="268" alt="查看阈值和设备动作"> | <img src="docs/demo/cases.jpg" width="268" alt="选择氧气泄漏演练"> |

3. 演练把模拟氧气浓度降到 **17.5%**。回到设备页，确认「循环供氧」显示「运行中」。
4. 打开「日志」。同一仿真时刻会出现「环境事件已注入」和「呼吸守护」两条记录。最新记录排在上方，本机保留最近 100 条。

| 实验后氧气为 17.5% | 循环供氧已启动 | 航行日志记录触发原因 |
| :---: | :---: | :---: |
| <img src="docs/demo/oxygen.jpg" width="268" alt="实验后氧气为 17.5%"> | <img src="docs/demo/after.jpg" width="268" alt="循环供氧已启动"> | <img src="docs/demo/journal.jpg" width="268" alt="航行日志记录触发原因"> |

还可以试试恒星升温、漫长地影和太阳风暴。实验室支持调节氧气、温度、电量、湿度、辐射和轨道日照，也可以一次快进 10 分钟。传感器读数和轨道环境均由应用在本地模拟。

## 下次回来，还是那片星空

应用通过 HarmonyOS Preferences 保存设备状态、规则、日志和探索进度。演示中，关闭应用后重新从桌面打开，观景地点仍是土星，仿真时间停在 12:41，氧气读数仍为 17.5%。点击「继续」就能让时间重新流动。

<details>
<summary>查看重启后的模拟器截图</summary>

<img src="docs/demo/restored.jpg" width="300" alt="重启后首页保留土星观景、暂停状态和氧气读数">

</details>

以上画面来自 HarmonyOS 模拟器。另有[浏览器预览版的火星首页](docs/screenshots/preview-home-mars.jpg)，可在电脑上体验主要交互。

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

工程已在 API 18 下完成编译和 HAP 打包，在 API 17 模拟器上演示了应用启动、舱内漫游、切换观景、手动控制、缺氧联动、日志查询和重启恢复部分状态。50 项本地测试覆盖仿真、规则、存档模拟、探索和启动回归。详细记录见 [软件需求说明书](docs/软件需求说明书.md)、[界面检查记录](docs/界面检查记录.md) 和 [测试记录](docs/测试记录.md)。

本地测试使用 Node.js 和 TypeScript。可在仓库根目录执行 `npm install --no-save --no-package-lock typescript`，或将环境变量 `STELLAR_TYPESCRIPT` 指向现有 TypeScript 模块目录。

```powershell
node scripts/test-engine.cjs
node scripts/test-exploration.cjs
node scripts/test-startup.cjs
```

## 开源许可

本项目采用 MIT 许可证。详见 [LICENSE](LICENSE)。
