#!/system/bin/sh
# AutoProxy for KSU - 纯事件驱动、零轮询前台应用监听守护进程

DATA_DIR="/data/adb/auto_proxy"
CONFIG_FILE="$DATA_DIR/config.conf"
APPS_FILE="$DATA_DIR/apps.list"
LOG_FILE="$DATA_DIR/runtime.log"
PID_FILE="$DATA_DIR/watcher.pid"
LOAD_STAMP="$DATA_DIR/.loaded.stamp"
LOCK_DIR="$DATA_DIR/.watcher.lockdir"
LEGACY_LOCK_FILE="$DATA_DIR/.watcher.lock"
MAX_LOG_LINES=200

FLCLASH_PKG="com.follow.clash"
CMFA_PKG="com.github.metacubex.clash.meta"

mkdir -p "$DATA_DIR" 2>/dev/null

is_watcher_pid_alive() {
  local pid="$1" cmd
  case "$pid" in
    ''|*[!0-9]*) return 1 ;;
  esac
  [ "$pid" = "$$" ] && return 1
  [ -r "/proc/$pid/cmdline" ] || return 1
  cmd="$(tr '\0' ' ' < "/proc/$pid/cmdline" 2>/dev/null)"
  case "$cmd" in
    *watcher.sh*) return 0 ;;
  esac
  return 1
}

# 单实例保护：检查现有 PID 文件
if [ -f "$PID_FILE" ]; then
  old_pid="$(cat "$PID_FILE" 2>/dev/null)"
  if is_watcher_pid_alive "$old_pid"; then
    exit 0
  fi
fi

# 单实例保护：使用原子 mkdir 锁目录（规避 Android mksh exec fd 带 O_CLOEXEC 导致外部 flock 报 EBADF）
if ! mkdir "$LOCK_DIR" 2>/dev/null; then
  if [ ! -f "$LOCK_DIR/pid" ]; then
    sleep 0.2 2>/dev/null || sleep 1
  fi
  lock_pid="$(cat "$LOCK_DIR/pid" 2>/dev/null)"
  old_pid="$(cat "$PID_FILE" 2>/dev/null)"
  if is_watcher_pid_alive "$lock_pid" || is_watcher_pid_alive "$old_pid"; then
    exit 0
  fi
  rm -rf "$LOCK_DIR" 2>/dev/null
  mkdir "$LOCK_DIR" 2>/dev/null || exit 0
fi

printf '%s\n' "$$" > "$LOCK_DIR/pid" 2>/dev/null
printf '%s\n' "$$" > "$PID_FILE"
rm -f "$LEGACY_LOCK_FILE" 2>/dev/null

# 选择 FIFO 路径（避免部分文件系统不支持 mkfifo）
FIFO="$DATA_DIR/.events.fifo"
rm -f "$FIFO" 2>/dev/null
if ! mkfifo "$FIFO" 2>/dev/null; then
  FIFO="/data/local/tmp/.auto_proxy_events.fifo"
  rm -f "$FIFO" 2>/dev/null
  mkfifo "$FIFO" 2>/dev/null || exit 1
fi
chmod 0600 "$FIFO" 2>/dev/null

LOGCAT_PID=""
RELOAD_NEEDED=1
ENABLED=1
CLIENT_MODE="flclash"
COOLDOWN_SEC=5
LOG_ENABLED=1
STRICT_VPN_CHECK=0
CUSTOM_CMD=""
APPS_SET="|"
LAST_PKG=""
LAST_TRIGGER_TS=0
CR_CHAR="$(printf '\r')"

strip_quotes() {
  local val="$1"
  case "$val" in
    \"*\")
      val="${val#\"}"
      val="${val%\"}"
      ;;
    \'*\')
      val="${val#\'}"
      val="${val%\'}"
      ;;
  esac
  printf '%s' "$val"
}

load_config() {
  ENABLED=1
  CLIENT_MODE="flclash"
  COOLDOWN_SEC=5
  LOG_ENABLED=1
  STRICT_VPN_CHECK=0
  CUSTOM_CMD=""
  APPS_SET="|"

  if [ -f "$CONFIG_FILE" ]; then
    while IFS= read -r line || [ -n "$line" ]; do
      line="${line%"$CR_CHAR"}"
      case "$line" in
        ''|'#'*) continue ;;
        *=*) ;;
        *) continue ;;
      esac
      key="${line%%=*}"
      val="${line#*=}"
      case "$key" in
        ENABLED)
          val="$(strip_quotes "$val")"
          [ "$val" = "0" ] && ENABLED=0 || ENABLED=1
          ;;
        CLIENT_MODE)
          val="$(strip_quotes "$val")"
          case "$val" in
            flclash|cmfa|custom) CLIENT_MODE="$val" ;;
            *) CLIENT_MODE="flclash" ;;
          esac
          ;;
        COOLDOWN_SEC)
          val="$(strip_quotes "$val")"
          case "$val" in
            ''|*[!0-9]*) COOLDOWN_SEC=5 ;;
            *) COOLDOWN_SEC="$val" ;;
          esac
          ;;
        LOG_ENABLED)
          val="$(strip_quotes "$val")"
          [ "$val" = "0" ] && LOG_ENABLED=0 || LOG_ENABLED=1
          ;;
        STRICT_VPN_CHECK)
          val="$(strip_quotes "$val")"
          [ "$val" = "1" ] && STRICT_VPN_CHECK=1 || STRICT_VPN_CHECK=0
          ;;
        CUSTOM_CMD)
          CUSTOM_CMD="$(strip_quotes "$val")"
          ;;
      esac
    done < "$CONFIG_FILE"
  fi

  if [ -f "$APPS_FILE" ]; then
    local pkg
    while IFS= read -r line || [ -n "$line" ]; do
      line="${line%"$CR_CHAR"}"
      pkg="${line#"${line%%[![:space:]]*}"}"
      pkg="${pkg%"${pkg##*[![:space:]]}"}"
      case "$pkg" in
        ''|'#'*) continue ;;
        *.* ) ;;
        *) continue ;;
      esac
      case "$pkg" in
        *[!a-zA-Z0-9._]*) continue ;;
        *) APPS_SET="${APPS_SET}${pkg}|" ;;
      esac
    done < "$APPS_FILE"
  fi

  RELOAD_NEEDED=0
  : > "$LOAD_STAMP" 2>/dev/null
}

append_log() {
  [ "$LOG_ENABLED" = "1" ] || return 0
  local status="$1"
  local pkg="$2"
  local detail="$3"
  local ts tmp_file
  ts="$(date '+%Y-%m-%d %H:%M:%S' 2>/dev/null)"
  [ -z "$ts" ] && ts="unknown"
  tmp_file="$LOG_FILE.tmp.$$"

  if [ -f "$LOG_FILE" ]; then
    {
      cat "$LOG_FILE" 2>/dev/null
      printf '%s|%s|%s|%s\n' "$ts" "$status" "$pkg" "$detail"
    } | tail -n "$MAX_LOG_LINES" > "$tmp_file" 2>/dev/null
  else
    printf '%s|%s|%s|%s\n' "$ts" "$status" "$pkg" "$detail" > "$tmp_file" 2>/dev/null
  fi

  if [ -f "$tmp_file" ]; then
    chmod 0644 "$tmp_file" 2>/dev/null
    mv -f "$tmp_file" "$LOG_FILE" 2>/dev/null
  fi
}

# 快速检查 /sys/class/net/tun* 虚拟网卡是否处于 IFF_UP 状态
is_proxy_running() {
  local dev flags found=0
  for dev in /sys/class/net/tun[0-9]*; do
    [ -e "$dev" ] || continue
    [ -r "$dev/flags" ] || continue
    IFS= read -r flags < "$dev/flags" 2>/dev/null || continue
    case "$flags" in
      *[13579bdfBDF])
        found=1
        break
        ;;
    esac
  done
  [ "$found" = "1" ] || return 1

  # 可选精准归属检测：防止其他 VPN（如 Tailscale）误导判定
  if [ "$STRICT_VPN_CHECK" = "1" ]; then
    local target_pkg=""
    case "$CLIENT_MODE" in
      flclash) target_pkg="$FLCLASH_PKG" ;;
      cmfa) target_pkg="$CMFA_PKG" ;;
      custom) return 0 ;;
    esac
    if [ -n "$target_pkg" ]; then
      if dumpsys connectivity </dev/null 2>/dev/null | grep -q "$target_pkg"; then
        return 0
      fi
      if dumpsys activity services "$target_pkg" </dev/null 2>/dev/null | grep -qi "VpnService"; then
        return 0
      fi
      return 1
    fi
  fi
  return 0
}

trigger_proxy() {
  case "$CLIENT_MODE" in
    flclash)
      am start --user 0 -p "$FLCLASH_PKG" -a com.follow.clash.action.START </dev/null >/dev/null 2>&1
      return $?
      ;;
    cmfa)
      am start --user 0 -n "$CMFA_PKG/com.github.kr328.clash.ExternalControlActivity" -a com.github.metacubex.clash.meta.action.START_CLASH </dev/null >/dev/null 2>&1
      return $?
      ;;
    custom)
      if [ -z "$CUSTOM_CMD" ]; then
        return 200
      fi
      sh -c "$CUSTOM_CMD" </dev/null >/dev/null 2>&1
      return $?
      ;;
    *)
      return 1
      ;;
  esac
}

stop_logcat() {
  if [ -n "$LOGCAT_PID" ]; then
    if command -v pkill >/dev/null 2>&1; then
      pkill -P "$LOGCAT_PID" 2>/dev/null
    fi
    kill -TERM "$LOGCAT_PID" 2>/dev/null
    wait "$LOGCAT_PID" 2>/dev/null
    LOGCAT_PID=""
  fi
}

cleanup() {
  trap '' TERM INT USR1 HUP
  stop_logcat
  rm -f "$FIFO" "$PID_FILE" 2>/dev/null
  rm -rf "$LOCK_DIR" 2>/dev/null
}

trap 'RELOAD_NEEDED=1' USR1 HUP
trap 'cleanup; exit 0' TERM INT

# 初始化加载配置
load_config
append_log "SYSTEM" "auto_proxy" "守护进程已启动 (PID=$$)"

# 外层自愈循环：logd 重启或异常断开后 2 秒自动重连
while true; do
  # 优先尝试按当前精确时间戳跳过历史缓冲区
  NOW_TS="$(date '+%m-%d %H:%M:%S.999' 2>/dev/null)"
  USE_TS_MODE=0
  SKIP_FIRST=0
  CONNECT_EPOCH="$(date +%s 2>/dev/null)"
  [ -z "$CONNECT_EPOCH" ] && CONNECT_EPOCH=0

  if [ -n "$NOW_TS" ] && logcat -b events -T "$NOW_TS" -d -s wm_set_resumed_activity:I >/dev/null 2>&1; then
    USE_TS_MODE=1
  else
    SKIP_FIRST=1
  fi

  # 通过子进程写 FIFO 并保证异常退出时发送 EOF 哨兵，避免主进程死锁
  if [ "$USE_TS_MODE" = "1" ]; then
    (
      logcat -b events -T "$NOW_TS" -v brief -s wm_set_resumed_activity:I 2>/dev/null
      printf '%s\n' "__AP_LOGCAT_EOF__"
    ) > "$FIFO" &
  else
    (
      logcat -b events -T 1 -v brief -s wm_set_resumed_activity:I 2>/dev/null
      printf '%s\n' "__AP_LOGCAT_EOF__"
    ) > "$FIFO" &
  fi
  LOGCAT_PID=$!

  # 核心热循环：非命中事件零 fork，纯 shell 内置截断与 case 匹配
  while IFS= read -r line; do
    case "$line" in
      "__AP_LOGCAT_EOF__")
        break
        ;;
      *wm_set_resumed_activity*/*)
        ;;
      *)
        continue
        ;;
    esac

    # 回退 -T 1 模式下忽略连接瞬间读到的旧事件
    if [ "$SKIP_FIRST" = "1" ]; then
      SKIP_FIRST=0
      cur_epoch="$(date +%s 2>/dev/null)"
      if [ -n "$cur_epoch" ] && [ "$cur_epoch" -le $((CONNECT_EPOCH + 1)) ]; then
        continue
      fi
    fi

    # 解析包名：兼容 [0,pkg/act,reason]、[0, pkg/.Act, reason]、[0,taskId,pkg/.Act,reason]
    body="${line#*[}"
    left="${body%%/*}"
    pkg="${left##*,}"
    pkg="${pkg# }"
    case "$pkg" in
      ""|*[\[\]\(\)\ ]*|*/*) continue ;;
    esac

    # 检查 1：配置热更新（文件 mtime 或 USR1/HUP 信号）
    if [ "$RELOAD_NEEDED" = "1" ] || [ ! -f "$LOAD_STAMP" ] || [ "$CONFIG_FILE" -nt "$LOAD_STAMP" ] || [ "$APPS_FILE" -nt "$LOAD_STAMP" ]; then
      load_config
    fi

    # 检查 2：模块总开关
    if [ "$ENABLED" != "1" ]; then
      LAST_PKG="$pkg"
      continue
    fi

    # 检查 3：同 App 内页跳转去重
    if [ "$pkg" = "$LAST_PKG" ]; then
      continue
    fi
    LAST_PKG="$pkg"

    # 检查 4：白名单命中（纯内置字符串匹配）
    case "$APPS_SET" in
      *"|${pkg}|"*) ;;
      *) continue ;;
    esac

    # 仅在命中白名单后调用外部命令
    now="$(date +%s 2>/dev/null)"
    [ -z "$now" ] && now=0

    # 检查 5：冷却时间防连发
    if [ "$COOLDOWN_SEC" -gt 0 ] && [ "$LAST_TRIGGER_TS" -gt 0 ]; then
      diff=$((now - LAST_TRIGGER_TS))
      if [ "$diff" -ge 0 ] && [ "$diff" -lt "$COOLDOWN_SEC" ]; then
        append_log "COOLDOWN" "$pkg" "冷却期内跳过 (${diff}s < ${COOLDOWN_SEC}s)"
        continue
      fi
    fi

    # 检查 6：代理是否已运行
    if is_proxy_running; then
      append_log "RUNNING" "$pkg" "代理已在运行，跳过拉起"
      continue
    fi

    # 全部条件通过：静默拉起代理
    trigger_proxy
    rc=$?
    LAST_TRIGGER_TS="$now"
    if [ "$rc" -eq 0 ]; then
      append_log "TRIGGERED" "$pkg" "已拉起代理 ($CLIENT_MODE)"
    elif [ "$CLIENT_MODE" = "custom" ] && [ "$rc" -eq 200 ]; then
      append_log "FAILED" "$pkg" "自定义启动命令为空"
    else
      append_log "FAILED" "$pkg" "拉起失败 ($CLIENT_MODE, exit=$rc)"
    fi
  done < "$FIFO"

  stop_logcat
  sleep 2
done
