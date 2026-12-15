#!/bin/bash
# PreToolUse(Bash) hook: main への直接 commit/push、force push、規則違反ブランチでの commit をブロックする。
# 終了コード 2 でツール実行を拒否し、stderr を Claude に返す。
#
# 複合コマンド(例: git checkout -b X && git commit && git push)に対応するため、
# コマンド内で checkout/switch により切り替わるブランチを「実効ブランチ」として判定する。
input=$(cat)
cmd=$(printf '%s' "$input" | sed -n 's/.*"command"[[:space:]]*:[[:space:]]*"\(\([^"\\]\|\\.\)*\)".*/\1/p' | head -1)

deny() { echo "BLOCKED: $1 (CLAUDE.md の開発ルール参照: Issue→ブランチ→PR)" >&2; exit 2; }

# git サブコマンドとして現れる場所(行頭、; & | ( の直後、改行の直後)だけを対象にする
sep='(^|[;&|(]|\\n)[[:space:]]*'
has_git() { printf '%s' "$cmd" | grep -Eq "${sep}git[[:space:]]+$1([[:space:]]|\$)"; }

# 実効ブランチ: 現在のブランチ → コマンド内の最後の切り替え(-b/-c で作成、または main/master へ切り替え)
branch=$(git rev-parse --abbrev-ref HEAD 2>/dev/null)
switched=$(printf '%s' "$cmd" \
  | grep -oE "git[[:space:]]+(checkout|switch)[[:space:]]+((-b|-B|-c|-C)[[:space:]]+[A-Za-z0-9][A-Za-z0-9_./#-]*|(main|master)([[:space:]]|[;&|]|\$))" \
  | tail -1 | sed -E 's/^git[[:space:]]+(checkout|switch)[[:space:]]+(-[bBcC][[:space:]]+)?//; s/[[:space:];&|]+$//')
[ -n "$switched" ] && branch="$switched"

if has_git push; then
  pushseg=$(printf '%s' "$cmd" | grep -oE 'git[[:space:]]+push[^;&|\\]*')
  case "$pushseg" in
    *--force*|*" -f "*|*" -f"|*"+refs"*|*" +"[a-zA-Z]*) deny "force push は禁止" ;;
  esac
  if printf '%s' "$pushseg" | grep -Eq '[ :](main|master)([ ]|$)'; then
    deny "main への push は禁止"
  fi
  if [ "$branch" = "main" ] || [ "$branch" = "master" ]; then
    if ! printf '%s' "$pushseg" | grep -Eq ' [A-Za-z0-9_./#-]+:[A-Za-z0-9_./#-]+'; then
      deny "main 上からの push は禁止"
    fi
  fi
fi

if has_git commit; then
  if [ "$branch" = "main" ] || [ "$branch" = "master" ]; then
    deny "main 上でのコミットは禁止。feature/#<issue番号>-<短い説明> のブランチを切ること"
  fi
  if ! printf '%s' "$branch" | grep -Eq '^feature/#[0-9]+-[a-z0-9][a-z0-9-]*$'; then
    deny "ブランチ名が規則違反: '$branch'。feature/#<issue番号>-<短い説明>(英小文字・数字・ハイフン)にすること"
  fi
fi
exit 0
