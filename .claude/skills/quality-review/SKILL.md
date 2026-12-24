---
name: quality-review
description: 実装の品質をレビューする観点(チェックポイント)。フロント(React)、バックエンド(Spring Boot)、インフラ(Terraform、デプロイスクリプト)、文書と実装の整合を、チェックリストで点検する。「品質チェックして」「レビューして」「定石から外れていないか見て」のときに使う。
---

# 品質レビューの観点

2026-12 の品質チェック(Issue #36〜#43)で使った観点。Terraform とデプロイスクリプトの観点は、2026-12 の AWS 構築(Issue #52〜#55)で追加した。指摘は **報告** と **修正** を分け、修正は別の Issue(1 Issue = 1 ブランチ = 1 PR)で行う。

## 進め方

1. 要件定義書と `docs/` を読み、実装(`frontend/src`、`backend/src`、`infra/`、`deploy/`)と突き合わせる
2. 自動チェックを実行する(下の「実行するコマンド」)
3. 下の観点で、コードを読んで点検する
4. 結果を「実装の問題」と「文書と実装の差」に分けて報告する。実装を正として、差は文書を直す
5. 範囲外にしたものは、理由を添えて報告に残す

## 実行するコマンド

| 対象 | コマンド | 見るもの |
|---|---|---|
| フロントの静的解析 | `cd frontend; npm run lint` | oxlint(hooks、a11y、suspicious)。警告も読む |
| フロントのビルド | `cd frontend; npm run build` | 型エラー |
| バックエンド | `cd backend; .\gradlew.bat check` | Checkstyle、SpotBugs、テスト |
| Terraform の書式 | `cd infra; terraform fmt -check -recursive` | 書式の崩れ |
| Terraform の構文 | `cd infra; terraform validate` | 参照の誤り、型、未使用の変数の手がかり |
| Terraform の差分 | `cd infra; terraform plan -detailed-exitcode` | 終了コード 0 = 変更なし、2 = 差分あり。**plan は読み取りのみ**。apply と destroy は、ユーザーの許可なしに実行しない |
| デプロイスクリプト | `bash -n deploy/*.sh`(あれば `shellcheck`) | シェルの構文 |

## フロントエンド(React、TypeScript)

- [ ] **a11y**: 操作要素(button、select、input)を別の操作要素の中に入れていないか。dnd-kit の属性を `<li>` 全体に付けず、つまみ(activator)に付ける
- [ ] **ダイアログ**: 自作の div ではなく `<dialog>` + `showModal()`(フォーカスの閉じ込め、Esc、背面の無効化)
- [ ] **セマンティックな要素**: `role` で済ませず、対応するタグ(`<output>`、`<dialog>` など)を使う
- [ ] **状態**: 同じ事実を複数の state で持っていないか。他の値から求められる値は state にしない
- [ ] **useEffect**: 依存配列が正しいか。effect 内で同期的に setState していないか。リクエストは中断(AbortController)する
- [ ] **非同期の順序**: 応答を待たずに続けて送る書き込みで、サーバーに届く順が前後しないか(1 件ずつ順番に送る)
- [ ] **コンポーネント**: 省略可能な props で、表示用と編集用を 1 つに兼ねていないか。1 つの部品が大きすぎないか
- [ ] **autoFocus、ref の旗**: `autoFocus` や `useRef` の旗で、イベントの二重処理を避けていないか(代替がないか)
- [ ] **キーボード操作**: ドラッグをキーボードでも確かめる。←→が 1 回で隣のリスト(空のリストも)へ移るか、↑↓が同じリスト内を動くか。ドロップ先に列全体を登録していると、自分の列が候補になって 1 回目が空振りする(`keyboardCoordinates.ts`)
- [ ] **型とコメント**: `as` の乱用、古い「仮定」のコメント、使っていない export
- [ ] **テスト**: 純関数(`boardOps.ts` など)にテストがあるか(Vitest は未導入)
- [ ] **セキュリティ**: `dangerouslySetInnerHTML` を使っていない(NF-18)

## バックエンド(Java、Spring Boot)

- [ ] **設定**: `spring.jpa.open-in-view=false`。ポート・接続先・パスワードを直接書かない(NF-24)
- [ ] **型**: 固定の選択肢は `String` + 正規表現ではなく enum。DB の値と API の値は、変換(`AttributeConverter`、`@JsonValue`)で合わせる
- [ ] **エラー**: `@RestControllerAdvice` で ProblemDetail にそろえる。ステータスは 400(検証)、404(なし)、409(重複)
- [ ] **層**: Controller は Repository を直接呼ばず Service を通す(NF-31)。DTO はレスポンスとリクエストを分ける
- [ ] **トランザクション**: 複数行の更新(移動、削除、追加)は `@Transactional`。読み取りは `readOnly = true`
- [ ] **競合**: `max(position)+1` のような「読んでから書く」処理が、同時リクエストで壊れないか(1 人利用なので低リスクと判断した)
- [ ] **JPA**: エンティティに setter を公開していないか。関連を生の ID で持っている理由があるか(`@ManyToOne` にするか)
- [ ] **入力検証**: Bean Validation で型・長さ・形式を見る(NF-19)。パスワードなどを `toString` やログに出さない
- [ ] **SQL**: 利用者の入力を文字列連結で SQL にしない。LIKE の特殊文字をエスケープする(NF-20)
- [ ] **命名**: 実体と名前が合っているか(例: パスワードのエンコーダーだけの `SecurityConfig`)
- [ ] **テスト**: Service の分岐(移動、削除、範囲外、404)と、API の JSON の形・エラー形式(MockMvc)

## インフラ(Terraform、AWS)

- [ ] **秘密情報**: キー、パスワード、自分の IP(`terraform.tfvars`)、state(`*.tfstate`)が Git に入っていない(`.gitignore`)。`.terraform.lock.hcl` は入れる。DB パスワードは `random_password` と SSM の SecureString で扱い、コードに書かない(state には残る点を文書に書く)
- [ ] **バージョン固定**: `required_version`、プロバイダを `~>` で固定している。使っていない変数・出力・プロバイダがない
- [ ] **変数**: `description` と `type` がある。危険な値は `validation` で防ぐ(例: `0.0.0.0/0` を許可に使えない)。秘密の値の既定値を持たない
- [ ] **ネットワークの最小化**: 受信に `0.0.0.0/0` がない。SSH は自分の IP の `/32` だけ。送信も必要なものに絞る。RDS は `publicly_accessible = false` で、EC2 の SG からだけ受ける。サブネットは、DB が複数の AZ にまたがる
- [ ] **暗号化と IMDS**: EBS と RDS が暗号化されている。EC2 は IMDSv2(`http_tokens = "required"`)
- [ ] **IAM の最小権限**: ロールは必要なパラメータ 1 つ、必要なマネージドポリシーだけ。`*` の許可やアクセスキーを EC2 に置かない
- [ ] **置換の罠**: SG の説明、`key_name`、AMI、`user_data` など、変えるとリソースが作り直される属性を、うっかり変えていない。停止中でも `plan` が差分なしになる(`ignore_changes` の理由がコメントにある)
- [ ] **費用**: NAT Gateway、ALB、Elastic IP、Multi-AZ、Secrets Manager、大きなインスタンスを使っていない。EC2 と RDS の停止手順がある。RDS の 7 日での自動再開に注意する
- [ ] **意図的な割り切り**: バックアップなし、削除保護なし、最終スナップショットなし、単一 AZ、HTTP のみ、は、学習用として文書に書いてあるか(書いてあれば指摘にしない)
- [ ] **出力の例**: `outputs.tf` のコマンド例が、そのまま貼って動く(`--query` の引用符など)
- [ ] **文書との整合**: `docs/インフラ構成.md` の構成図、構成要素、ディレクトリ構成が、`infra/` と `deploy/` の実際と合っている(値は例でよい。構成要素の増減を見る)

## デプロイスクリプト(`deploy/`)

- [ ] **シェルの作法**: `set -euo pipefail`、変数の引用符、一時ファイルの後始末。何度実行しても同じ結果になる(冪等)
- [ ] **秘密情報**: パスワードを引数、ログ、ディスクのファイルに出さない(SSM から起動時に取得する)
- [ ] **接続先の取得**: IP、RDS のエンドポイントを固定で書かず、毎回 AWS や `terraform output` から取る
- [ ] **移植性**: Windows 専用のコマンド(`gradlew.bat` など)に頼っていないか。頼るなら文書に書く
- [ ] **systemd**: 専用ユーザー、`Restart=`、`EnvironmentFile`、可能なら `NoNewPrivileges`、`ProtectSystem` などの制限
- [ ] **nginx**: `nginx -t` で確認してから reload する。API の中継先は `127.0.0.1`。警告(`types_hash` など)がない
- [ ] **JVM**: メモリが小さいサーバーに合う設定(`-Xmx`、GC)
- [ ] **バックエンドの待ち受け**: `server.address=127.0.0.1` のまま(NF-21)。外に出すのは nginx だけ

## 文書と実装の整合(実装を正とする)

- [ ] 機能一覧(F-xx)に、実装済みなのに載っていないものがないか(例: 検索 F-16)
- [ ] 文書にあって未実装のものは、削除せず「未実装(予定)」と明記する。実装状況の列を保つ
- [ ] 画面仕様のレイアウト図、部品、メッセージ、状態が、実際の画面と合っているか
- [ ] ユースケースの操作の流れ(例: 編集開始時の全文選択、ドラッグ中の表示)が、実際の動作と合っているか
- [ ] 技術選択のバージョン・構成・テスト方針・設定ファイル名が、`build.gradle`、`package.json` と合っているか
- [ ] 決定した未決事項(API、position、文字数の上限)を「決定」に更新する
- [ ] README の機能表、API 一覧、確認用コマンドが、実装と合っているか
- [ ] 版と改訂履歴を更新する。文書の改行コード(CRLF)を保つ

## 報告の形

- 重要度順に、場所(`ファイル:行`)、何が問題か、定石は何か、を短く書く
- 直した/直さなかったものを分け、直さなかった理由(範囲外、低リスク、意図的)を書く
- 確認できなかったこと(DB なし、ブラウザ未確認など)を、確認できたことと分けて書く
