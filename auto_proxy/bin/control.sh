#!/system/bin/sh
# AutoProxy for KSU - 后台控制与 WebUI 交互脚本

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
MODDIR="$(cd "$SCRIPT_DIR/.." && pwd)"
DATA_DIR="/data/adb/auto_proxy"
CONFIG_FILE="$DATA_DIR/config.conf"
APPS_FILE="$DATA_DIR/apps.list"
LOG_FILE="$DATA_DIR/runtime.log"
PID_FILE="$DATA_DIR/watcher.pid"
LOAD_STAMP="$DATA_DIR/.loaded.stamp"
LOCK_FILE="$DATA_DIR/.watcher.lock"
LOCK_DIR="$DATA_DIR/.watcher.lockdir"
ICON_CACHE_DIR="$DATA_DIR/icon_cache"
WATCHER_BIN="$MODDIR/bin/watcher.sh"
MAX_LOG_LINES=200

FLCLASH_PKG="com.follow.clash"
CMFA_PKG="com.github.metacubex.clash.meta"

ensure_data_dir() {
  if [ ! -d "$DATA_DIR" ]; then
    mkdir -p "$DATA_DIR" 2>/dev/null
    chmod 0755 "$DATA_DIR" 2>/dev/null
  fi
  if [ ! -f "$CONFIG_FILE" ]; then
    cat <<'EOF' > "$CONFIG_FILE"
ENABLED=1
CLIENT_MODE=flclash
COOLDOWN_SEC=5
LOG_ENABLED=1
STRICT_VPN_CHECK=0
CUSTOM_CMD=
EOF
    chmod 0644 "$CONFIG_FILE" 2>/dev/null
  fi
  if [ ! -f "$APPS_FILE" ]; then
    cat <<'EOF' > "$APPS_FILE"
# AutoProxy 白名单（每行一个包名）
EOF
    chmod 0644 "$APPS_FILE" 2>/dev/null
  fi
}

strip_cr() {
  case "$1" in
    *"$(printf '\r')"*) printf '%s' "$1" | tr -d '\r' ;;
    *) printf '%s' "$1" ;;
  esac
}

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

read_config() {
  ENABLED=1
  CLIENT_MODE="flclash"
  COOLDOWN_SEC=5
  LOG_ENABLED=1
  STRICT_VPN_CHECK=0
  CUSTOM_CMD=""

  [ -f "$CONFIG_FILE" ] || return 0

  local cr
  cr="$(printf '\r')"
  while IFS= read -r line || [ -n "$line" ]; do
    line="${line%"$cr"}"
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
}

# 检查 /sys/class/net/tun* 是否存在且 IFF_UP (flags 最低位为 1，避免 Android operstate=unknown 误判)
TUN_IFACE=""
check_tun_up() {
  TUN_IFACE=""
  local dev iface flags
  for dev in /sys/class/net/tun[0-9]*; do
    [ -e "$dev" ] || continue
    [ -r "$dev/flags" ] || continue
    IFS= read -r flags < "$dev/flags" 2>/dev/null || continue
    case "$flags" in
      *[13579bdfBDF])
        iface="${dev##*/}"
        TUN_IFACE="$iface"
        return 0
        ;;
    esac
  done
  return 1
}

is_proxy_running() {
  check_tun_up || return 1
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

append_log() {
  local status="$1"
  local pkg="$2"
  local detail="$3"
  local force="${4:-0}"

  if [ "$force" != "1" ] && [ "$LOG_ENABLED" != "1" ]; then
    return 0
  fi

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

get_daemon_pid() {
  [ -f "$PID_FILE" ] || return 1
  local pid cmd
  IFS= read -r pid < "$PID_FILE" 2>/dev/null || return 1
  case "$pid" in
    ''|*[!0-9]*) return 1 ;;
  esac
  if [ -r "/proc/$pid/cmdline" ]; then
    cmd="$(tr '\0' ' ' < "/proc/$pid/cmdline" 2>/dev/null)"
    case "$cmd" in
      *watcher.sh*)
        printf '%s' "$pid"
        return 0
        ;;
    esac
  fi
  return 1
}

is_pkg_installed() {
  local pkg="$1"
  local out
  out="$(pm path "$pkg" 2>/dev/null)"
  case "$out" in
    package:*) return 0 ;;
    *) return 1 ;;
  esac
}

cmd_status() {
  ensure_data_dir
  read_config

  local dpid="" drun=0 prun=0 fl_inst=0 cm_inst=0
  if dpid="$(get_daemon_pid)"; then
    drun=1
  fi
  if is_proxy_running; then
    prun=1
  fi
  is_pkg_installed "$FLCLASH_PKG" && fl_inst=1
  is_pkg_installed "$CMFA_PKG" && cm_inst=1

  printf 'DAEMON_RUNNING=%s\n' "$drun"
  printf 'DAEMON_PID=%s\n' "$dpid"
  printf 'PROXY_RUNNING=%s\n' "$prun"
  printf 'TUN_IFACE=%s\n' "$TUN_IFACE"
  printf 'FLCLASH_INSTALLED=%s\n' "$fl_inst"
  printf 'CMFA_INSTALLED=%s\n' "$cm_inst"
  printf 'ENABLED=%s\n' "$ENABLED"
  printf 'CLIENT_MODE=%s\n' "$CLIENT_MODE"
  printf 'COOLDOWN_SEC=%s\n' "$COOLDOWN_SEC"
  printf 'LOG_ENABLED=%s\n' "$LOG_ENABLED"
  printf 'STRICT_VPN_CHECK=%s\n' "$STRICT_VPN_CHECK"
  printf 'CUSTOM_CMD=%s\n' "$CUSTOM_CMD"
}

cmd_start_daemon() {
  ensure_data_dir
  read_config

  local pid
  if pid="$(get_daemon_pid)"; then
    printf 'ALREADY_RUNNING %s\n' "$pid"
    return 0
  fi

  chmod 0755 "$WATCHER_BIN" 2>/dev/null
  if command -v nohup >/dev/null 2>&1; then
    nohup "$WATCHER_BIN" </dev/null >/dev/null 2>&1 &
  else
    "$WATCHER_BIN" </dev/null >/dev/null 2>&1 &
  fi

  sleep 1
  if pid="$(get_daemon_pid)"; then
    printf 'STARTED %s\n' "$pid"
    return 0
  fi

  # 兜底重试：显式使用 sh 启动
  sh "$WATCHER_BIN" </dev/null >/dev/null 2>&1 &
  sleep 1
  if pid="$(get_daemon_pid)"; then
    printf 'STARTED %s\n' "$pid"
    return 0
  fi

  printf 'START_FAILED\n'
  return 1
}

cmd_stop_daemon() {
  local pid
  if pid="$(get_daemon_pid)"; then
    kill -TERM "$pid" 2>/dev/null
    local i=0
    while [ "$i" -lt 10 ]; do
      if [ ! -d "/proc/$pid" ]; then
        break
      fi
      sleep 0.2 2>/dev/null || sleep 1
      i=$((i + 1))
    done
    [ -d "/proc/$pid" ] && kill -KILL "$pid" 2>/dev/null
  fi
  if command -v pkill >/dev/null 2>&1; then
    pkill -f "/auto_proxy/bin/watcher.sh" 2>/dev/null
  fi
  rm -f "$PID_FILE" "$DATA_DIR/.events.fifo" "/data/local/tmp/.auto_proxy_events.fifo" "$LOCK_FILE" 2>/dev/null
  rm -rf "$LOCK_DIR" 2>/dev/null
  printf 'STOPPED\n'
}

cmd_reload() {
  rm -f "$LOAD_STAMP" 2>/dev/null
  local pid
  if pid="$(get_daemon_pid)"; then
    kill -USR1 "$pid" 2>/dev/null
    printf 'RELOADED %s\n' "$pid"
  else
    printf 'NOT_RUNNING\n'
  fi
}

cmd_test_trigger() {
  ensure_data_dir
  read_config

  local target_label="$CLIENT_MODE"
  case "$CLIENT_MODE" in
    flclash) target_label="$FLCLASH_PKG" ;;
    cmfa) target_label="$CMFA_PKG" ;;
    custom) target_label="custom" ;;
  esac

  trigger_proxy
  local rc=$?
  if [ "$rc" -eq 0 ]; then
    append_log "TEST" "$target_label" "手动测试拉起成功 ($CLIENT_MODE)" 1
    printf 'OK\n'
    return 0
  elif [ "$CLIENT_MODE" = "custom" ] && [ "$rc" -eq 200 ]; then
    append_log "FAILED" "$target_label" "自定义启动命令为空" 1
    printf 'EMPTY_CMD\n'
    return 2
  else
    append_log "FAILED" "$target_label" "手动测试拉起失败 ($CLIENT_MODE, exit=$rc)" 1
    printf 'FAILED %s\n' "$rc"
    return "$rc"
  fi
}

cmd_save_config() {
  ensure_data_dir
  local en=1 mode="flclash" cd_sec=5 log_en=1 strict=0 custom=""
  local cr tmp_file
  cr="$(printf '\r')"

  # 先继承现有配置
  read_config
  en="$ENABLED"
  mode="$CLIENT_MODE"
  cd_sec="$COOLDOWN_SEC"
  log_en="$LOG_ENABLED"
  strict="$STRICT_VPN_CHECK"
  custom="$CUSTOM_CMD"

  while IFS= read -r line || [ -n "$line" ]; do
    line="${line%"$cr"}"
    case "$line" in
      ''|'#'*) continue ;;
      *=*) ;;
      *) continue ;;
    esac
    key="${line%%=*}"
    val="${line#*=}"
    case "$key" in
      ENABLED)
        [ "$val" = "0" ] && en=0 || en=1
        ;;
      CLIENT_MODE)
        case "$val" in
          flclash|cmfa|custom) mode="$val" ;;
        esac
        ;;
      COOLDOWN_SEC)
        case "$val" in
          ''|*[!0-9]*) ;;
          *)
            if [ "$val" -gt 300 ]; then
              cd_sec=300
            else
              cd_sec="$val"
            fi
            ;;
        esac
        ;;
      LOG_ENABLED)
        [ "$val" = "0" ] && log_en=0 || log_en=1
        ;;
      STRICT_VPN_CHECK)
        [ "$val" = "1" ] && strict=1 || strict=0
        ;;
      CUSTOM_CMD)
        custom="$val"
        ;;
    esac
  done

  tmp_file="$CONFIG_FILE.tmp.$$"
  {
    printf 'ENABLED=%s\n' "$en"
    printf 'CLIENT_MODE=%s\n' "$mode"
    printf 'COOLDOWN_SEC=%s\n' "$cd_sec"
    printf 'LOG_ENABLED=%s\n' "$log_en"
    printf 'STRICT_VPN_CHECK=%s\n' "$strict"
    printf 'CUSTOM_CMD=%s\n' "$custom"
  } > "$tmp_file"

  chmod 0644 "$tmp_file" 2>/dev/null
  mv -f "$tmp_file" "$CONFIG_FILE"
  rm -f "$LOAD_STAMP" 2>/dev/null
  local pid
  if pid="$(get_daemon_pid)"; then
    kill -USR1 "$pid" 2>/dev/null
  fi
  printf 'SAVED\n'
}

cmd_save_apps() {
  ensure_data_dir
  local cr tmp_file seen="|" pkg
  cr="$(printf '\r')"
  tmp_file="$APPS_FILE.tmp.$$"

  {
    printf '# AutoProxy 白名单（每行一个包名）\n'
    while IFS= read -r line || [ -n "$line" ]; do
      line="${line%"$cr"}"
      # 去除首尾空格与制表符
      pkg="${line#"${line%%[![:space:]]*}"}"
      pkg="${pkg%"${pkg##*[![:space:]]}"}"
      case "$pkg" in
        ''|'#'*) continue ;;
        *.* ) ;;
        *) continue ;;
      esac
      case "$pkg" in
        *[!a-zA-Z0-9._]*) continue ;;
      esac
      case "$seen" in
        *"|${pkg}|"*) continue ;;
      esac
      seen="${seen}${pkg}|"
      printf '%s\n' "$pkg"
    done
  } > "$tmp_file"

  chmod 0644 "$tmp_file" 2>/dev/null
  mv -f "$tmp_file" "$APPS_FILE"
  rm -f "$LOAD_STAMP" 2>/dev/null
  local pid
  if pid="$(get_daemon_pid)"; then
    kill -USR1 "$pid" 2>/dev/null
  fi
  printf 'SAVED\n'
}

cmd_get_apps() {
  ensure_data_dir
  local cr pkg
  cr="$(printf '\r')"
  while IFS= read -r line || [ -n "$line" ]; do
    line="${line%"$cr"}"
    pkg="${line#"${line%%[![:space:]]*}"}"
    pkg="${pkg%"${pkg##*[![:space:]]}"}"
    case "$pkg" in
      ''|'#'*) continue ;;
      *) printf '%s\n' "$pkg" ;;
    esac
  done < "$APPS_FILE"
}

cmd_get_logs() {
  ensure_data_dir
  if [ -f "$LOG_FILE" ]; then
    cat "$LOG_FILE"
  fi
}

read_module_prop_val() {
  local key="$1" prop_file="$MODDIR/module.prop" cr line
  [ -f "$prop_file" ] || return 0
  cr="$(printf '\r')"
  while IFS= read -r line || [ -n "$line" ]; do
    line="${line%"$cr"}"
    case "$line" in
      "${key}="*)
        printf '%s' "${line#"${key}="}"
        return 0
        ;;
    esac
  done < "$prop_file"
}

build_diagnostic_report() {
  ensure_data_dir
  read_config

  local export_time mod_name mod_ver mod_code mfr model rel sdk kern ksu_ver
  export_time="$(date '+%Y-%m-%d %H:%M:%S' 2>/dev/null)"
  [ -z "$export_time" ] && export_time="unknown"
  mod_name="$(read_module_prop_val name)"
  mod_ver="$(read_module_prop_val version)"
  mod_code="$(read_module_prop_val versionCode)"
  [ -z "$mod_name" ] && mod_name="AutoProxy for KSU"
  [ -z "$mod_ver" ] && mod_ver="unknown"
  [ -z "$mod_code" ] && mod_code="unknown"

  mfr="$(getprop ro.product.manufacturer 2>/dev/null)"
  model="$(getprop ro.product.model 2>/dev/null)"
  rel="$(getprop ro.build.version.release 2>/dev/null)"
  sdk="$(getprop ro.build.version.sdk 2>/dev/null)"
  kern="$(uname -r 2>/dev/null)"
  [ -z "$mfr" ] && mfr="unknown"
  [ -z "$model" ] && model="unknown"
  [ -z "$rel" ] && rel="unknown"
  [ -z "$sdk" ] && sdk="unknown"
  [ -z "$kern" ] && kern="unknown"

  ksu_ver="unknown"
  if [ -x /data/adb/ksu/bin/ksud ]; then
    ksu_ver="$(/data/adb/ksu/bin/ksud -V </dev/null 2>/dev/null | tr '\r\n' ' ' | sed 's/[[:space:]]*$//')"
  elif command -v ksud >/dev/null 2>&1; then
    ksu_ver="$(ksud -V </dev/null 2>/dev/null | tr '\r\n' ' ' | sed 's/[[:space:]]*$//')"
  fi
  [ -z "$ksu_ver" ] && ksu_ver="unknown"

  local dpid="" drun=0 prun=0 fl_inst=0 cm_inst=0
  if dpid="$(get_daemon_pid)"; then
    drun=1
  fi
  if is_proxy_running; then
    prun=1
  fi
  is_pkg_installed "$FLCLASH_PKG" && fl_inst=1
  is_pkg_installed "$CMFA_PKG" && cm_inst=1

  local tun_devs="" dev iface flags
  for dev in /sys/class/net/tun[0-9]*; do
    [ -e "$dev" ] || continue
    iface="${dev##*/}"
    flags="unknown"
    if [ -r "$dev/flags" ]; then
      IFS= read -r flags < "$dev/flags" 2>/dev/null || flags="unknown"
    fi
    if [ -z "$tun_devs" ]; then
      tun_devs="${iface}(flags=${flags})"
    else
      tun_devs="${tun_devs} ${iface}(flags=${flags})"
    fi
  done
  [ -z "$tun_devs" ] && tun_devs="none"

  local apps_out="" apps_count=0
  apps_out="$(cmd_get_apps)"
  if [ -n "$apps_out" ]; then
    apps_count="$(printf '%s\n' "$apps_out" | wc -l | tr -d '[:space:]')"
  fi

  local logs_count=0
  if [ -s "$LOG_FILE" ]; then
    logs_count="$(wc -l < "$LOG_FILE" 2>/dev/null | tr -d '[:space:]')"
    case "$logs_count" in
      ''|*[!0-9]*) logs_count=0 ;;
    esac
  fi

  printf '=== AutoProxy for KSU Diagnostic Report ===\n'
  printf 'Export Time: %s\n' "$export_time"
  printf 'Module: %s (%s, code=%s)\n' "$mod_name" "$mod_ver" "$mod_code"
  printf 'Device: %s %s\n' "$mfr" "$model"
  printf 'Android: %s (API %s)\n' "$rel" "$sdk"
  printf 'Kernel: %s\n' "$kern"
  printf 'KernelSU: %s\n' "$ksu_ver"
  printf '\n[Runtime Status]\n'
  printf 'DAEMON_RUNNING=%s\n' "$drun"
  printf 'DAEMON_PID=%s\n' "$dpid"
  printf 'PROXY_RUNNING=%s\n' "$prun"
  printf 'TUN_IFACE=%s\n' "$TUN_IFACE"
  printf 'TUN_DEVS=%s\n' "$tun_devs"
  printf 'FLCLASH_INSTALLED=%s\n' "$fl_inst"
  printf 'CMFA_INSTALLED=%s\n' "$cm_inst"
  printf '\n[Config]\n'
  printf 'ENABLED=%s\n' "$ENABLED"
  printf 'CLIENT_MODE=%s\n' "$CLIENT_MODE"
  printf 'COOLDOWN_SEC=%s\n' "$COOLDOWN_SEC"
  printf 'LOG_ENABLED=%s\n' "$LOG_ENABLED"
  printf 'STRICT_VPN_CHECK=%s\n' "$STRICT_VPN_CHECK"
  printf 'CUSTOM_CMD=%s\n' "$CUSTOM_CMD"
  printf '\n[Whitelist Apps (%s)]\n' "$apps_count"
  if [ -n "$apps_out" ]; then
    printf '%s\n' "$apps_out"
  else
    printf '(empty)\n'
  fi
  printf '\n[Runtime Logs (%s)]\n' "$logs_count"
  if [ -s "$LOG_FILE" ]; then
    cat "$LOG_FILE" 2>/dev/null
  else
    printf '(empty)\n'
  fi
}

cmd_dump_report() {
  build_diagnostic_report
}

cmd_export_log() {
  ensure_data_dir
  local ts filename out_dir="" out_file="" tmp_file=""
  ts="$(date '+%Y%m%d_%H%M%S' 2>/dev/null)"
  [ -z "$ts" ] && ts="export"
  filename="AutoProxy_log_${ts}.txt"

  if [ -d "/storage/emulated/0" ] && mkdir -p "/storage/emulated/0/Download" 2>/dev/null; then
    out_dir="/storage/emulated/0/Download"
  elif [ -d "/sdcard" ] && mkdir -p "/sdcard/Download" 2>/dev/null; then
    out_dir="/sdcard/Download"
  else
    mkdir -p "$DATA_DIR/exports" 2>/dev/null
    out_dir="$DATA_DIR/exports"
  fi

  out_file="${out_dir}/${filename}"
  tmp_file="${out_file}.tmp.$$"

  if build_diagnostic_report > "$tmp_file" 2>/dev/null; then
    chmod 0644 "$tmp_file" 2>/dev/null
    if mv -f "$tmp_file" "$out_file" 2>/dev/null && [ -s "$out_file" ]; then
      printf 'OK|%s\n' "$out_file"
      return 0
    fi
  fi

  rm -f "$tmp_file" 2>/dev/null
  printf 'FAILED\n'
  return 1
}

cmd_clear_logs() {
  ensure_data_dir
  local tmp_file="$LOG_FILE.tmp.$$"
  : > "$tmp_file"
  chmod 0644 "$tmp_file" 2>/dev/null
  mv -f "$tmp_file" "$LOG_FILE"
  printf 'CLEARED\n'
}

cmd_list_launchable() {
  local out
  out="$(cmd package query-activities --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER 2>/dev/null)"
  if [ -n "$out" ]; then
    printf '%s\n' "$out" | awk -F'/' '/\//{gsub(/^[[:space:]]+/,"",$1); if ($1 ~ /^[a-zA-Z0-9_]+\.[a-zA-Z0-9._]+$/) print $1}' | sort -u
    return 0
  fi
  pm list packages 2>/dev/null | sed 's/^package://' | sort -u
}

UNZIP_BIN=""
UNZIP_SUB=""
find_unzip() {
  local bb
  for bb in /data/adb/ksu/bin/busybox /data/adb/ap/bin/busybox /data/adb/magisk/busybox; do
    if [ -x "$bb" ]; then
      UNZIP_BIN="$bb"
      UNZIP_SUB="unzip"
      return 0
    fi
  done
  if command -v busybox >/dev/null 2>&1; then
    UNZIP_BIN="busybox"
    UNZIP_SUB="unzip"
    return 0
  fi
  if command -v unzip >/dev/null 2>&1; then
    UNZIP_BIN="unzip"
    UNZIP_SUB=""
    return 0
  fi
  return 1
}

run_unzip() {
  if [ -n "$UNZIP_SUB" ]; then
    "$UNZIP_BIN" "$UNZIP_SUB" "$@"
  else
    "$UNZIP_BIN" "$@"
  fi
}

# 从所有 Split APK 中提取最高优先级的 PNG/WebP 应用图标并缓存为 Data URI
cmd_get_icon() {
  local pkg="$1"
  case "$pkg" in
    ''|*..*|*/*) return 1 ;;
    *.*) ;;
    *) return 1 ;;
  esac
  case "$pkg" in
    *[!a-zA-Z0-9._]*) return 1 ;;
  esac

  mkdir -p "$ICON_CACHE_DIR" 2>/dev/null
  chmod 0755 "$ICON_CACHE_DIR" 2>/dev/null
  local cache_file="$ICON_CACHE_DIR/${pkg}.uri"

  if [ -f "$cache_file" ]; then
    local cached
    cached="$(cat "$cache_file" 2>/dev/null)"
    if [ "$cached" = "NONE" ] || [ -z "$cached" ]; then
      return 1
    fi
    printf '%s\n' "$cached"
    return 0
  fi

  if ! find_unzip; then
    return 1
  fi

  local paths
  paths="$(pm path "$pkg" 2>/dev/null | sed -n 's/^package://p')"
  if [ -z "$paths" ]; then
    return 1
  fi

  local best_score=0 best_apk="" best_entry=""
  local apk entry score mime b64 uri tmp_file old_ifs
  old_ifs="$IFS"
  IFS='
'
  for apk in $paths; do
    [ -f "$apk" ] || continue
    # 解析 unzip -l 输出中的 res/...png|webp 条目并按清晰度与语义打分
    entry="$(run_unzip -l "$apk" 2>/dev/null | awk '
      {
        name = $NF
        low = tolower(name)
        if (low !~ /^res\/.*\.(png|webp)$/) next
        if (low ~ /notification|shortcut|badge|mono|monochrome|background|splash|banner|widget|ic_menu|ic_stat/) next

        base_score = 0
        if (low ~ /mipmap/) {
          if (low ~ /ic_launcher_round\./ || low ~ /ic_launcher\./ || low ~ /\/ic_launcher[^\/]*\./) base_score = 500
          else if (low ~ /app_icon|icon\./) base_score = 350
          else base_score = 200
        } else if (low ~ /drawable/) {
          if (low ~ /ic_launcher_round\./ || low ~ /ic_launcher\./ || low ~ /\/ic_launcher[^\/]*\./) base_score = 300
          else next
        } else {
          next
        }

        if (low ~ /foreground/) base_score -= 120
        if (low ~ /round/) base_score += 5

        dpi = 10
        if (low ~ /xxxhdpi/) dpi = 90
        else if (low ~ /xxhdpi/) dpi = 80
        else if (low ~ /xhdpi/) dpi = 70
        else if (low ~ /hdpi/) dpi = 60
        else if (low ~ /mdpi/) dpi = 40
        else if (low ~ /anydpi/) dpi = 30

        score = base_score + dpi
        if (score > max_score) {
          max_score = score
          best = name
        }
      }
      END {
        if (best != "") print max_score "|" best
      }
    ')"
    [ -n "$entry" ] || continue
    score="${entry%%'|'*}"
    entry="${entry#*'|'}"
    case "$score" in
      ''|*[!0-9]*) continue ;;
    esac
    if [ "$score" -gt "$best_score" ]; then
      best_score="$score"
      best_apk="$apk"
      best_entry="$entry"
    fi
  done
  IFS="$old_ifs"

  if [ -z "$best_apk" ] || [ -z "$best_entry" ]; then
    tmp_file="$cache_file.tmp.$$"
    printf 'NONE\n' > "$tmp_file"
    mv -f "$tmp_file" "$cache_file" 2>/dev/null
    return 1
  fi

  case "$best_entry" in
    *.webp|*.WEBP) mime="image/webp" ;;
    *) mime="image/png" ;;
  esac

  b64="$(run_unzip -p "$best_apk" "$best_entry" 2>/dev/null | base64 2>/dev/null | tr -d '\r\n')"
  if [ -z "$b64" ] || [ "${#b64}" -gt 700000 ]; then
    tmp_file="$cache_file.tmp.$$"
    printf 'NONE\n' > "$tmp_file"
    mv -f "$tmp_file" "$cache_file" 2>/dev/null
    return 1
  fi

  uri="data:${mime};base64,${b64}"
  tmp_file="$cache_file.tmp.$$"
  printf '%s\n' "$uri" > "$tmp_file"
  chmod 0644 "$tmp_file" 2>/dev/null
  mv -f "$tmp_file" "$cache_file" 2>/dev/null
  printf '%s\n' "$uri"
  return 0
}

case "$1" in
  status) cmd_status ;;
  start-daemon) cmd_start_daemon ;;
  stop-daemon) cmd_stop_daemon ;;
  restart-daemon) cmd_stop_daemon >/dev/null; cmd_start_daemon ;;
  reload) cmd_reload ;;
  test-trigger) cmd_test_trigger ;;
  save-config) cmd_save_config ;;
  save-apps) cmd_save_apps ;;
  get-apps) cmd_get_apps ;;
  get-logs) cmd_get_logs ;;
  clear-logs) cmd_clear_logs ;;
  dump-report) cmd_dump_report ;;
  export-log) cmd_export_log ;;
  list-launchable) cmd_list_launchable ;;
  get-icon) cmd_get_icon "$2" ;;
  *)
    printf 'Usage: %s {status|start-daemon|stop-daemon|restart-daemon|reload|test-trigger|save-config|save-apps|get-apps|get-logs|clear-logs|dump-report|export-log|list-launchable|get-icon <pkg>}\n' "$0"
    exit 1
    ;;
esac
