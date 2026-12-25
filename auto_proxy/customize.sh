#!/system/bin/sh
SKIPUNZIP=0

DATA_DIR="/data/adb/auto_proxy"
CONFIG_FILE="$DATA_DIR/config.conf"
APPS_FILE="$DATA_DIR/apps.list"

ui_print "- 正在安装 AutoProxy for KSU..."

# 创建持久化数据目录（覆盖升级保留用户配置）
mkdir -p "$DATA_DIR"
chmod 0755 "$DATA_DIR"

if [ ! -f "$CONFIG_FILE" ]; then
  cat <<'EOF' > "$CONFIG_FILE"
ENABLED=1
CLIENT_MODE=flclash
COOLDOWN_SEC=5
LOG_ENABLED=1
STRICT_VPN_CHECK=0
CUSTOM_CMD=
EOF
  chmod 0644 "$CONFIG_FILE"
  ui_print "- 已生成默认配置文件: $CONFIG_FILE"
else
  ui_print "- 已保留现有配置文件: $CONFIG_FILE"
fi

if [ ! -f "$APPS_FILE" ]; then
  cat <<'EOF' > "$APPS_FILE"
# AutoProxy 白名单（每行一个包名）
# 可在 KernelSU 管理器中打开本模块 WebUI 进行可视化勾选
EOF
  chmod 0644 "$APPS_FILE"
  ui_print "- 已生成默认白名单文件: $APPS_FILE"
else
  ui_print "- 已保留现有白名单文件: $APPS_FILE"
fi

# 设置模块权限
set_perm_recursive "$MODPATH" 0 0 0755 0644
set_perm "$MODPATH/service.sh" 0 0 0755
set_perm "$MODPATH/uninstall.sh" 0 0 0755
set_perm "$MODPATH/bin/watcher.sh" 0 0 0755
set_perm "$MODPATH/bin/control.sh" 0 0 0755

ui_print " "
ui_print "********************************************"
ui_print " AutoProxy for KSU 安装完成"
ui_print " 1. 重启后请在 KernelSU 管理器打开模块 WebUI"
ui_print " 2. 首次使用需手动在 FlClash / CMFA 中开启一次"
ui_print "    代理，以完成系统 VpnService 授权"
ui_print " 3. 如遇拉起较慢或代理被杀后台断流，可将代理客户端电池优化设为无限制"
ui_print "********************************************"
