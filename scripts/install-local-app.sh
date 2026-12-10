#!/bin/zsh
set -euo pipefail

project_root="$(cd "$(dirname "$0")/.." && pwd)"
app_path="${1:-$HOME/Applications/ADHD Todo.app}"
resources="$app_path/Contents/Resources"
executable="$app_path/Contents/MacOS/ADHD Todo"

mkdir -p "$resources/local" "$resources/worker" "$app_path/Contents/MacOS"
cp "$project_root/local/server.mjs" "$resources/local/server.mjs"
cp "$project_root/worker/index.js" "$resources/worker/index.js"
cp "$project_root/worker/focus.js" "$resources/worker/focus.js"
cp "$project_root/package.json" "$resources/package.json"

cat > "$app_path/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleIdentifier</key><string>com.zander.adhdtodo</string>
  <key>CFBundleName</key><string>ADHD Todo</string>
  <key>CFBundleDisplayName</key><string>ADHD Todo</string>
  <key>CFBundleExecutable</key><string>ADHD Todo</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleVersion</key><string>1</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST

cat > "$executable" <<'LAUNCHER'
#!/bin/zsh
set -euo pipefail

port=43127
url="http://127.0.0.1:$port/"
health="${url}__health"
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
[[ -x "$chrome" ]] || exit 1

current="$(/usr/bin/curl -fsS --max-time 1 "$health" 2>/dev/null || true)"
if [[ "$current" != "minimal-todo-local-v1" ]]; then
  [[ -z "$current" ]] || exit 1
  /bin/launchctl kickstart -k "gui/$(id -u)/com.zander.adhdtodo" >/dev/null 2>&1
  for attempt in {1..40}; do
    current="$(/usr/bin/curl -fsS --max-time 1 "$health" 2>/dev/null || true)"
    [[ "$current" == "minimal-todo-local-v1" ]] && break
    /bin/sleep 0.1
  done
  [[ "$current" == "minimal-todo-local-v1" ]] || exit 1
fi

"$chrome" --profile-directory=Default --app="$url" --new-window >/dev/null 2>&1 &
LAUNCHER

chmod +x "$executable"

/bin/launchctl bootout "gui/$(id -u)/com.zander.adhdtodo" 2>/dev/null || true
existing_pid="$(/usr/sbin/lsof -tiTCP:43127 -sTCP:LISTEN | /usr/bin/head -1 || true)"
if [[ -n "$existing_pid" ]]; then
  existing_command="$(/bin/ps -p "$existing_pid" -o command= || true)"
  if [[ "$existing_command" != *'/Contents/Resources/local/server.mjs'* ]]; then
    echo 'Port 43127 is used by another program.' >&2
    exit 1
  fi
  /bin/kill "$existing_pid"
  for attempt in {1..40}; do
    /bin/kill -0 "$existing_pid" 2>/dev/null || break
    /bin/sleep 0.1
  done
fi

node_bin="$(command -v node)"
mkdir -p "$HOME/Library/Logs"
agent_path="$HOME/Library/LaunchAgents/com.zander.adhdtodo.plist"
mkdir -p "$(dirname "$agent_path")"
cat > "$agent_path" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>com.zander.adhdtodo</string>
  <key>ProgramArguments</key><array><string>$node_bin</string><string>$resources/local/server.mjs</string></array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>$HOME/Library/Logs/ADHDTodo.log</string>
  <key>StandardErrorPath</key><string>$HOME/Library/Logs/ADHDTodo.log</string>
</dict></plist>
PLIST
/usr/bin/plutil -lint "$agent_path" >/dev/null
/bin/launchctl bootstrap "gui/$(id -u)" "$agent_path"
for attempt in {1..40}; do
  current="$(/usr/bin/curl -fsS --max-time 1 http://127.0.0.1:43127/__health 2>/dev/null || true)"
  [[ "$current" == 'minimal-todo-local-v1' ]] && break
  /bin/sleep 0.1
done
[[ "$current" == 'minimal-todo-local-v1' ]] || { echo 'Local service did not start.' >&2; exit 1; }
echo "$app_path"
