#!/system/bin/sh
MODDIR="${0%/*}"
DATA_DIR="/data/adb/auto_proxy"
PID_FILE="$DATA_DIR/watcher.pid"

# 优雅停止守护进程及其子进程 logcat
if [ -f "$PID_FILE" ]; then
  pid="$(cat "$PID_FILE" 2>/dev/null)"
  case "$pid" in
    ''|*[!0-9]*) ;;
    *)
      if [ -r "/proc/$pid/cmdline" ]; then
        cmd="$(tr '\0' ' ' < "/proc/$pid/cmdline" 2>/dev/null)"
        case "$cmd" in
          *auto_proxy/bin/watcher.sh*)
            kill -TERM "$pid" 2>/dev/null
            sleep 1
            kill -KILL "$pid" 2>/dev/null
            ;;
        esac
      fi
      ;;
  esac
fi

# 兜底清理可能残留的 watcher 进程
if command -v pkill >/dev/null 2>&1; then
  pkill -f "/auto_proxy/bin/watcher.sh" 2>/dev/null
fi

# 清理运行时临时文件（默认保留 config.conf 与 apps.list 以便重装不丢配置）
# 如需彻底删除用户配置，可取消下面注释：
# rm -f "$DATA_DIR/config.conf" "$DATA_DIR/apps.list"
# rmdir "$DATA_DIR" 2>/dev/null
rm -f "$PID_FILE" \
      "$DATA_DIR/.events.fifo" \
      "/data/local/tmp/.auto_proxy_events.fifo" \
      "$DATA_DIR/.loaded.stamp" \
      "$DATA_DIR/.watcher.lock" \
      "$DATA_DIR/runtime.log" \
      "$DATA_DIR"/*.tmp.* 2>/dev/null
rm -rf "$DATA_DIR/icon_cache" "$DATA_DIR/.watcher.lockdir" 2>/dev/null
