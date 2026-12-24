#!/usr/bin/env zsh
# Reads the prompt from JSON stdin (Kiro hook context), falls back to
# USER_PROMPT env var, then appends a timestamped entry to today's AI log.
# Always exits 0 with no stdout so it never blocks a prompt or injects context.

# DEBUG: capture raw env and stdin to inspect what Kiro actually sends.
# Remove this block once the correct field name is confirmed.
DEBUG_FILE="/tmp/kiro-hook-debug.txt"
{
  echo "=== $(date) ==="
  echo "--- ENV ---"
  env
  echo "--- STDIN (raw) ---"
} > "$DEBUG_FILE" 2>&1

# Read stdin without blocking.
STDIN_DATA=""
if read -t 2 -r line 2>/dev/null; then
  STDIN_DATA="$line"
  while read -t 0.1 -r more 2>/dev/null; do
    STDIN_DATA="$STDIN_DATA
$more"
  done
fi

# Append raw stdin to debug file now that we've read it.
echo "$STDIN_DATA" >> "$DEBUG_FILE" 2>&1
echo "--- END ---" >> "$DEBUG_FILE" 2>&1

# Extract userPrompt from JSON using node (available wherever npm is).
PROMPT=""
if [[ -n "$STDIN_DATA" ]]; then
  PROMPT=$(echo "$STDIN_DATA" | node -e "
    let d = '';
    process.stdin.on('data', c => d += c);
    process.stdin.on('end', () => {
      try {
        const obj = JSON.parse(d);
        process.stdout.write(obj.userPrompt || '');
      } catch { process.stdout.write(''); }
    });
  " 2>/dev/null)
fi

# Fall back to env var if JSON parse gave nothing.
if [[ -z "$PROMPT" ]] && [[ -n "$USER_PROMPT" ]]; then
  PROMPT="$USER_PROMPT"
fi

mkdir -p docs/ai-log
printf '\n## %s\n\n### Prompt\n\n%s\n' "$(date +%H:%M)" "$PROMPT" >> "docs/ai-log/$(date +%F).md"
exit 0
