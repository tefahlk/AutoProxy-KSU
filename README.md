<p align="center">
  <img src="assets/icon.png" width="96" height="96" alt="AutoProxy for KSU" />
</p>

<h1 align="center">AutoProxy for KSU</h1>

面向 **Android 17（API 37）+ KernelSU** 的按需自动开启代理模块，内置 **MIUIX（HyperOS）风格 WebUI**，支持 **FlClash / Clash Meta for Android (CMFA) / 自定义命令** 无缝切换。

## 核心特性

- **打开指定应用自动开代理**：勾选需要走代理的应用后，切到这些应用时会自动开启代理；如果代理已经开启，则会直接跳过，不会重复启动或断流。
- **只负责自动开启，不自动关闭**：切回普通应用时不会自动断开代理，需要关闭时从系统控制中心或通知栏手动关闭即可，避免来回切换导致断连。
- **省电、低占用**：监听系统的应用切换事件，无需后台定时轮询，也不需要无障碍服务；平时未切到目标应用时几乎不占 CPU，不影响息屏休眠。
- **支持多种代理客户端**：内置 **FlClash（默认）** 和 **Clash Meta for Android (CMFA)**，也支持填写任意单行 Root 启动命令以适配其他代理软件。
- **自带管理页面，修改立即生效**：在 KernelSU 管理器中打开模块 WebUI 即可管理应用列表、切换代理软件、设置防重复触发间隔以及开启多 VPN 兼容模式，修改后立即生效，无需重启手机。
- **升级保留配置**：配置和白名单存放在 `/data/adb/auto_proxy/`，覆盖更新模块时不会丢失原有设置。
- **支持日志查看与导出**：可记录最近 200 条触发和跳过记录，支持一键导出诊断日志到手机 `Download` 目录或直接复制，方便排查问题和反馈 Bug。

## 界面预览

<p align="center">
  <img src="assets/preview-control.jpg" width="300" alt="AutoProxy WebUI 控制面板预览" />
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="assets/preview-apps.jpg" width="300" alt="AutoProxy WebUI 应用白名单预览" />
</p>

## 打包与刷入

1. 直接前往 GitHub **Releases** 下载最新的 `auto_proxy-v*.zip`（之后可在 KernelSU 管理器内直接检查并在线更新），或在 Windows PowerShell 中自行打包：
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\build.ps1
   ```
   本地构建产物输出至 `dist/auto_proxy-v1.0.0.zip`（已确保 LF 换行、POSIX `/` 路径与 `0755`/`0644` Unix 权限）。
2. 将 `.zip` 传至手机，在 **KernelSU 管理器 → 模块 → 安装** 中刷入并重启。
3. 重启后在模块列表中点击 **AutoProxy for KSU → 打开 WebUI** 进行配置。

## 首次使用前置条件

1. 先手动打开 **FlClash** 或 **CMFA** 开启一次代理，完成系统 **VpnService** 首次授权弹窗。
2. 如遇拉起较慢或代理被杀后台断流，可将代理客户端电池优化设为 **无限制**。
3. 如果手机同时使用 Tailscale 等其他 VPN，可在 WebUI 中打开 **多 VPN 兼容模式**。

## 真机验收清单

1. **开机自启**：刷入重启后打开 WebUI，确认顶部显示 `监听中 · PID xxx` 且只有 1 个守护进程实例。
2. **空载零功耗**：停留在桌面或微信，`top` 查看守护进程 CPU 为 `0%`，不产生新日志。
3. **正常触发**：代理关闭时打开 YouTube，约 0.5 ~ 1.5 秒状态栏出现 VPN 图标，无明显界面跳转打断。
4. **防重复触发**：代理已开启时反复切换 YouTube / Google 或页内跳转，不重复拉起、不断流。
5. **手动关闭回归**：下拉控制中心点 FlClash 磁贴关闭代理，打开微信/抖音不会触发，再打开 YouTube 自动恢复开启。
6. **配置热更新**：在 WebUI 新勾选一个应用，不重启手机直接打开该应用立即生效。

## 桌面预览 WebUI

可以直接用浏览器打开 `auto_proxy/webroot/index.html`，未检测到 `window.ksu` 时会自动进入预览模式（使用内置模拟数据），方便查看 MIUIX 视觉与交互效果。

## 开源协议

本项目基于 [GPL-3.0](LICENSE) 协议开源。
