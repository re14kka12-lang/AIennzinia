#!/bin/bash
# PreToolUse(Bash) hook: main への直接 commit/push と force push をブロックする。
# 終了コード 2 でツール実行を拒否し、stderr を Claude に返す。
input=$(cat)
cmd=$(printf '%s' "$input" | sed -n 's/.*"command"[[:space:]]*:[[:space:]]*"\(\([^"\\]\|\\.\)*\)".*/\1/p' | head -1)

deny() { echo "BLOCKED: $1 (CLAUDE.md の開発ルール参照: Issue→ブランチ→PR)" >&2; exit 2; }

case "$cmd" in
  *"git push"*)
    case "$cmd" in
      *--force*|*" -f "*|*" -f"|*"+refs"*|*" +"[a-zA-Z]*) deny "force push は禁止" ;;
    esac
    if printf '%s' "$cmd" | grep -Eq 'git push[^;&|]*[ :](main|master)([ ;&|]|$)'; then
      deny "main への push は禁止"
    fi
    branch=$(git rev-parse --abbrev-ref HEAD 2>/dev/null)
    if [ "$branch" = "main" ] || [ "$branch" = "master" ]; then
      if ! printf '%s' "$cmd" | grep -Eq 'git push[^;&|]* [A-Za-z0-9_./-]+:[A-Za-z0-9_./-]+'; then
        deny "main 上からの push は禁止"
      fi
    fi
    ;;
  *"git commit"*)
    branch=$(git rev-parse --abbrev-ref HEAD 2>/dev/null)
    if [ "$branch" = "main" ] || [ "$branch" = "master" ]; then
      deny "main 上でのコミットは禁止。feature/#<issue番号>-<短い説明> のブランチを切ること"
    fi
    if ! printf '%s' "$branch" | grep -Eq '^feature/#[0-9]+-[a-z0-9][a-z0-9-]*$'; then
      deny "ブランチ名が規則違反: '$branch'。feature/#<issue番号>-<短い説明>(英小文字・数字・ハイフン)にすること"
    fi
    ;;
esac
exit 0
