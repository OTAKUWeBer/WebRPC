#!/usr/bin/env bash

HOST_NAME="com.antigravity.browser_discord_rpc"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WRAPPER_SH="$SCRIPT_DIR/companion/host-runner.sh"
MANIFEST_FIREFOX="$SCRIPT_DIR/companion/firefox_manifest.json"
MANIFEST_CHROME="$SCRIPT_DIR/companion/chrome_manifest.json"

cat << EOF > "$WRAPPER_SH"
#!/usr/bin/env bash
exec node "$SCRIPT_DIR/companion/server.js" --native-messaging
EOF
chmod +x "$WRAPPER_SH"

cat << EOF > "$MANIFEST_FIREFOX"
{
  "name": "$HOST_NAME",
  "description": "Discord Rich Presence Bridge Host for Firefox",
  "path": "$WRAPPER_SH",
  "type": "stdio",
  "allowed_extensions": ["discord-rpc-extension@antigravity.dev"]
}
EOF

cat << EOF > "$MANIFEST_CHROME"
{
  "name": "$HOST_NAME",
  "description": "Discord Rich Presence Bridge Host for Chrome",
  "path": "$WRAPPER_SH",
  "type": "stdio",
  "allowed_origins": ["chrome-extension://*/"]
}
EOF

# Detect OS and place manifests in standard directories
if [[ "$OSTYPE" == "darwin"* ]]; then
  # macOS
  FF_DIR="$HOME/Library/Application Support/Mozilla/NativeMessagingHosts"
  CR_DIR="$HOME/Library/Application Support/Google/Chrome/NativeMessagingHosts"
else
  # Linux
  FF_DIR="$HOME/.mozilla/native-messaging-hosts"
  CR_DIR="$HOME/.config/google-chrome/NativeMessagingHosts"
fi

mkdir -p "$FF_DIR" "$CR_DIR"
cp "$MANIFEST_FIREFOX" "$FF_DIR/$HOST_NAME.json"
cp "$MANIFEST_CHROME" "$CR_DIR/$HOST_NAME.json"

echo "Native messaging host registered successfully for macOS / Linux!"
