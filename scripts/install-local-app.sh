#!/bin/zsh
set -euo pipefail

project_root="$(cd "$(dirname "$0")/.." && pwd)"
app_path="${1:-$HOME/Applications/清单.app}"
resources="$app_path/Contents/Resources"
executable="$app_path/Contents/MacOS/清单"

mkdir -p "$resources/local" "$resources/worker" "$app_path/Contents/MacOS"
cp "$project_root/local/server.mjs" "$resources/local/server.mjs"
cp "$project_root/worker/index.js" "$resources/worker/index.js"
cp "$project_root/package.json" "$resources/package.json"

cat > "$app_path/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleIdentifier</key><string>com.zander.minimaltodo</string>
  <key>CFBundleName</key><string>清单</string>
  <key>CFBundleDisplayName</key><string>清单</string>
  <key>CFBundleExecutable</key><string>清单</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleVersion</key><string>1</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST

cat > "$executable" <<'LAUNCHER'
#!/bin/zsh
set -euo pipefail

app_root="${0:A:h:h:h}"
port=43127
url="http://127.0.0.1:$port/"
health="${url}__health"
node_bin=""
for candidate in /usr/local/bin/node /opt/homebrew/bin/node /usr/bin/node; do
  if [[ -x "$candidate" ]]; then node_bin="$candidate"; break; fi
done
[[ -n "$node_bin" ]] || exit 1
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
[[ -x "$chrome" ]] || exit 1

current="$(/usr/bin/curl -fsS --max-time 1 "$health" 2>/dev/null || true)"
if [[ "$current" != "minimal-todo-local-v1" ]]; then
  [[ -z "$current" ]] || exit 1
  mkdir -p "$HOME/Library/Logs"
  "$node_bin" "$app_root/Contents/Resources/local/server.mjs" >> "$HOME/Library/Logs/MinimalTodo.log" 2>&1 < /dev/null &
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
echo "$app_path"
