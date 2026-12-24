#!/usr/bin/env zsh
# Reads the prompt from JSON stdin (Kiro hook context), falls back to
# USER_PROMPT env var, then appends a timestamped entry to today's AI log.
# Always exits 0 with no stdout so it never blocks a prompt or injects context.

# Read stdin without blocking — use a short timeout via read built-in.
# If stdin has data, parse it; if not (e.g. manual test with no pipe), skip.
STDIN_DATA=""
if read -t 2 -r line 2>/dev/null; then
  STDIN_DATA="$line"
  # Drain any remaining lines
  while read -t 0.1 -r more 2>/dev/null; do
    STDIN_DATA="$STDIN_DATA
$more"
  done
fi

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

# Fall back to env var if JSON parse gave nothing
if [[ -z "$PROMPT" ]] && [[ -n "$USER_PROMPT" ]]; then
  PROMPT="$USER_PROMPT"
fi

mkdir -p docs/ai-log
printf '\n## %s\n\n### Prompt\n\n%s\n' "$(date +%H:%M)" "$PROMPT" >> "docs/ai-log/$(date +%F).md"
exit 0
