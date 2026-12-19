# AIennzinia 開発ルール(Claude Code は厳守すること)

このルールは例外なく守る。守れない事情がある場合は、作業を止めてユーザーに確認する。

## 1. Issue 必須
- コード・文書・設定を **変更する前に**、必ず GitHub Issue を作成する(既存 Issue があればその番号を使う)。
- Issue がない状態でブランチ作成・コミットをしない。
- Issue には目的・やること・完了条件を書く(`.github/ISSUE_TEMPLATE/` のテンプレートに従う)。

## 2. ブランチ命名規則
- 形式: `feature/#<Issue番号>-<短い説明>`
  - 短い説明は英小文字・数字・ハイフンのみ(kebab-case)。
  - 例: `feature/#12-card-due-date`、`feature/#7-fix-login-error`
- 必ず最新の `main` から作成する。
- **1 Issue = 1 ブランチ = 1 PR**。

## 3. main への直接プッシュ禁止
- `main` への直接コミット・直接 push は禁止。
- force push(`--force` / `--force-with-lease` / `+refspec`)は禁止。
- `--no-verify` などによる hook の回避は禁止。
- GitHub の Ruleset と `.claude/hooks/guard-git.sh` で強制している。

## 4. PR 必須
- `main` への変更は必ず Pull Request 経由で行う。
- PR タイトルは日本語。本文は `.github/pull_request_template.md` に従い、`Closes #<Issue番号>` を含める。
- マージは **Squash マージのみ**。マージ後ブランチは自動削除。
- **Claude はユーザーの明示的な指示があるまでマージしない。**

## 5. コミットメッセージ規則
- 1 行目: `#<Issue番号> <日本語の要約>`(例: `#12 カードに期限の入力欄を追加`)。
- 要約は「何をしたか」を端的に書く(目安 50 文字以内、文末に句点を付けない)。
- 補足が必要なら 1 行空けて本文に「なぜ」を書く。
- 1 コミット = 1 つの意味のある変更。無関係な変更を混ぜない。
- Claude が作るコミットの末尾には、システムから指示された `Co-Authored-By` 行を付ける。

## 6. 開発サーバーとポート
- 動作確認用にサーバーを起動するときのポートは **固定**: バックエンド `8080`、フロントエンド `5173`。
- ポートが競合したら、**占有しているプロセスを必ず停止してから**、既定のポートで起動する。別のポートで一時的に起動しない(Vite の `/api` 中継先などが合わず動かない)。
- 停止してよいのは 8080 と 5173 を占有するプロセスのみ(ユーザー許可済み)。DB(5432)は `docker compose` で管理し、プロセスを直接停止しない。
- ポートを変える起動オプション・環境変数(`--port`、`server.port`、`SERVER_PORT` など)は使わない(`.claude/settings.json` で拒否)。Vite は `strictPort: true`、バックエンドは `server.port=8080` を明示してある。
- 起動手順は `/dev-servers` スキル(`.claude/skills/dev-servers/`)に従う。

## 7. 品質レビュー
- 「品質チェック」「レビュー」を頼まれたときは、`/quality-review` スキル(`.claude/skills/quality-review/`)の観点に従う。
- 指摘と修正は分け、修正は別の Issue で行う。
