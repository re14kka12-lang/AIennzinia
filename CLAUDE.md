# AIennzinia 開発ルール(Claude Code は厳守すること)

## 作業フロー
1. **Issue が先**: コード・文書を変更する前に、必ず GitHub Issue を作成する(既存 Issue があればその番号を使う)。Issue なしで変更しない。
2. **ブランチ**: 最新の `main` から作成する。命名は `<type>/<issue番号>-<kebab-case説明>`。
   - type: `feat` / `fix` / `docs` / `chore` / `refactor` / `test`
   - 例: `feat/12-card-due-date`
3. **1 Issue = 1 ブランチ = 1 PR**。
4. **PR**: タイトルは日本語。本文に `Closes #<Issue番号>` を入れる(テンプレートに従う)。
5. **マージ**: Squash マージのみ。マージ後ブランチは自動削除。**Claude はユーザーの明示的な指示があるまでマージしない。**

## 禁止事項
- `main` への直接コミット・直接 push(GitHub の Ruleset と `.claude/hooks/guard-git.sh` で強制)
- force push(`--force` / `--force-with-lease` / `+refspec`)
- `--no-verify` などによるフックの回避
- Issue を作らない作業、番号のないブランチ名

## コミット
- メッセージは日本語。既存履歴の書式(1行目に要約)に合わせる。
- 作業は小さな単位でコミットする。
