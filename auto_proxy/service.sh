#!/system/bin/sh
MODDIR="${0%/*}"
DATA_DIR="/data/adb/auto_proxy"

# 等待系统开机完成
while [ "$(getprop sys.boot_completed)" != "1" ]; do
  sleep 2
done

# 确保数据目录就绪且可写
while [ ! -d "$DATA_DIR" ]; do
  mkdir -p "$DATA_DIR" 2>/dev/null
  sleep 1
done

# 等待 logd 与 WindowManager 就绪，避免冷启动阶段丢失或误判事件
sleep 2

if [ -x "$MODDIR/bin/control.sh" ]; then
  "$MODDIR/bin/control.sh" start-daemon >/dev/null 2>&1
else
  sh "$MODDIR/bin/control.sh" start-daemon >/dev/null 2>&1
fi
