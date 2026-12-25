<p align="center">
  <img src="assets/icon.png" width="96" height="96" alt="AutoProxy for KSU" />
</p>

<h1 align="center">AutoProxy for KSU</h1>

面向 **Android 17（API 37）+ KernelSU** 的按需自动开启代理模块，内置 **MIUIX（HyperOS）风格 WebUI**，支持 **FlClash / Clash Meta for Android (CMFA) / 自定义命令** 无缝切换。

## 核心特性

- **纯事件驱动，零轮询**：通过 `logcat -b events` 阻塞监听 `wm_set_resumed_activity`，静止与息屏时内核态休眠、`0%` CPU、不持 WakeLock、不使用无障碍服务。
- **零子进程风暴**：守护进程主循环使用纯 POSIX Shell 内置字符串截断与 `case` 匹配，仅在真正命中白名单应用时才检查 `tun*` 与执行拉起。
- **只负责自动开启，不自动关闭**：切到白名单外网应用时静默拉起代理；断开时通过控制中心快捷磁贴或通知栏手动关闭。
- **多客户端兼容**：
  - **FlClash（默认）**：`am start --user 0 -p com.follow.clash -a com.follow.clash.action.START`（兼容新版 `QuickActionActivity` 与旧版 `TempActivity`）
  - **CMFA**：`am start --user 0 -n com.github.metacubex.clash.meta/com.github.kr328.clash.ExternalControlActivity -a com.github.metacubex.clash.meta.action.START_CLASH`
  - **自定义命令**：支持填写任意单行 Root 启动命令
- **配置与程序分离**：持久化数据位于 `/data/adb/auto_proxy/`，覆盖升级模块不丢失白名单与设置。
- **热更新免重启**：WebUI 修改任何配置均采用原子写入并向守护进程发送 `USR1` 信号，立即生效。
- **MIUIX 风格 WebUI**：原生 HTML/CSS/JS（零构建依赖），支持浅色/深色/跟随系统主题、贴底与悬浮胶囊底栏切换、顶部/底部安全区适配、应用图标渲染（`ksu://icon/<pkg>`）、常用外网 App 快捷预置、实时运行日志及一键导出/复制诊断日志。

## 目录结构

```text
auto_proxy/
├── module.prop                       # 模块元信息
├── customize.sh                      # 安装脚本（创建数据目录、保留旧配置、设置权限）
├── service.sh                        # 开机完成后启动守护进程
├── uninstall.sh                      # 卸载脚本（停止守护进程、清理临时文件）
├── META-INF/com/google/android/      # 标准 KSU / Magisk 刷入存根
├── bin/
│   ├── watcher.sh                    # 纯事件驱动守护进程
│   └── control.sh                    # 状态查询、热重载、原子写入、日志与测试拉起 CLI
└── webroot/                          # KernelSU WebUI（MIUIX 风格）
    ├── icon.svg
    ├── index.html
    ├── style.css
    └── app.js
```

持久化数据目录（手机端）：

```text
/data/adb/auto_proxy/
├── config.conf                       # 基础配置（总开关、客户端模式、防重复触发间隔、日志开关、多 VPN 兼容模式、自定义命令）
├── apps.list                         # 白名单包名（每行一个）
└── runtime.log                       # 运行日志（仅保留最近 200 条，超出自动覆盖旧日志）
```

## 打包与刷入

1. 在 Windows PowerShell 中重新打包：
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\build.ps1
   ```
   产物输出至 `dist/auto_proxy-v1.0.0.zip`（已确保 LF 换行、POSIX `/` 路径与 `0755`/`0644` Unix 权限）。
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
