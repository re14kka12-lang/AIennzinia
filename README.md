# AIennzinia(シンプルタスクボード)

個人利用の Trello 風タスク管理 Web アプリケーション。リストにカードを並べ、ドラッグ&ドロップでカードを動かして進捗を管理する。
スクールの課題として、要件定義から実装、確認までを一通り経験することを目的に開発している。

## 主な機能と実装状況

機能の定義は [要件定義書](docs/要件定義書.md) の「4.1 対象」にある。

| ID | 機能 | 状況 |
|---|---|---|
| F-01 | ボード表示(リストを横に並べて表示) | 実装済み(初期の3リスト自動作成は未実装) |
| F-02 | カード追加 | 実装済み |
| F-03 | カード削除 | 実装済み |
| F-04 | カード移動(ドラッグ&ドロップ) | 実装済み |
| F-05 | データ保存(DB に自動保存) | 実装済み |
| F-06 | エクスポート | 未実装 |
| F-07 | インポート | 未実装 |
| F-08 | カード編集 | 実装済み |
| F-09 | カード並び替え | 実装済み |
| F-10 | リスト追加 | 実装済み |
| F-11 | リスト名変更 | 未実装 |
| F-12 | リスト削除 | 未実装 |
| F-13 | 期限と優先度 | 実装済み |
| F-14 | ユーザー登録(登録のみ。ログインとユーザー別のボードはなし) | 実装済み |
| F-15 | リストの並び替え表示(手動順・期限順・優先度順) | 実装済み |
| F-16 | カード検索(ヘッダーの検索欄でカードを絞り込む) | 実装済み |

## 技術スタック

| 区分 | 技術 |
|---|---|
| フロントエンド | React、TypeScript、Vite、Tailwind CSS、dnd-kit、npm |
| バックエンド | Java、Spring Boot、Spring Data JPA、Flyway、Bean Validation、Gradle |
| データベース | PostgreSQL(Docker Compose で起動) |

バージョンと選んだ理由は [技術選択](docs/技術選択.md) を参照。

## 構成

```mermaid
flowchart LR
    B[ブラウザ<br/>React :5173] -->|HTTP、JSON| S[バックエンド<br/>Spring Boot :8080]
    S -->|SQL| D[(PostgreSQL :5432)]
```

```text
.
├── backend/    Spring Boot(Java)。API と DB の操作、Flyway のマイグレーション
├── frontend/   React + TypeScript(Vite)。画面
├── infra/      Terraform。AWS(EC2、RDS、ネットワーク)の定義
├── deploy/     AWS へのデプロイ用スクリプトと設定(systemd、nginx)
├── docs/       要件定義などのドキュメント
├── docker-compose.yml   PostgreSQL の起動設定
├── .env.example         DB の接続設定の例
└── CLAUDE.md            開発ルール
```

AWS に置く構成(EC2 の nginx + Spring Boot、RDS)は、[インフラ構成](docs/インフラ構成.md)を参照。

開発中の固定ポートは、バックエンド `8080`、フロントエンド `5173`、DB `5432`。Vite の `/api` は `127.0.0.1:8080` に中継される。

## 起動方法

### 1. DB(PostgreSQL)

1. Docker Desktop をインストールして起動する
2. `.env.example` を `.env` にコピーし、`POSTGRES_PASSWORD` を決める(`.env` は Git に入れない)
3. `docker compose up -d`(`docker compose ps` で healthy になるまで待つ)

### 2. バックエンド

```powershell
cd backend
$env:DB_PASSWORD = "<.env の POSTGRES_PASSWORD>"
.\gradlew.bat bootRun
```

- 起動時に Flyway がテーブルを作る
- `http://127.0.0.1:8080/api/ping/db` で DB への接続を確認できる
- DB なしで起動するときは `--spring.profiles.active=nodb`

### 3. フロントエンド

Node.js(LTS)が必要。バックエンドを起動してから実行する。

```powershell
cd frontend
npm install
npm run dev
```

`http://localhost:5173` で開く。

### 確認用コマンド

| 対象 | コマンド |
|---|---|
| フロントエンドのビルド | `cd frontend; npm run build` |
| フロントエンドの静的解析 | `cd frontend; npm run lint` |
| バックエンドのテスト | `cd backend; .\gradlew.bat test` |
| バックエンドの静的解析とテスト(Checkstyle、SpotBugs) | `cd backend; .\gradlew.bat check` |

## API 一覧

すべて `/api` 配下。

| メソッドと URL | 内容 |
|---|---|
| `GET /api/ping` | 死活確認 |
| `GET /api/ping/db` | DB への接続確認 |
| `GET /api/lists` | リストの一覧 |
| `POST /api/lists` | リストの追加 |
| `GET /api/tasks` | カードの一覧(`?keyword=` で、テキストの部分一致で絞り込む。100 文字まで) |
| `POST /api/tasks` | カードの追加 |
| `PUT /api/tasks/{id}` | カードの更新(テキスト、優先度、期限) |
| `DELETE /api/tasks/{id}` | カードの削除 |
| `PATCH /api/tasks/{id}/move` | カードの移動(リストと順番の変更) |
| `POST /api/users` | ユーザー登録(ユーザー名とパスワード。重複は 409) |

リクエストとレスポンスの詳細は、[TaskController.java](backend/src/main/java/com/example/backend/TaskController.java)、[UserController.java](backend/src/main/java/com/example/backend/UserController.java) を参照。

## ドキュメント

| 文書 | 内容 |
|---|---|
| [要件定義書](docs/要件定義書.md) | 背景、目的、機能一覧、スコープ、制約(入口) |
| [ユースケース](docs/ユースケース.md) | 利用者の操作の流れ |
| [画面仕様](docs/画面仕様.md) | レイアウト、構成要素、状態、メッセージ |
| [データ設計](docs/データ設計.md) | ER図、テーブル定義、エクスポート形式 |
| [非機能要件](docs/非機能要件.md) | 性能、信頼性、セキュリティなどの目標値 |
| [技術選択](docs/技術選択.md) | 採用技術、バージョン、理由、見直す条件 |
| [インフラ構成](docs/インフラ構成.md) | AWS の構成図、構成要素、ディレクトリ構成、運用の流れ |
| [受け入れ条件](docs/受け入れ条件.md) | 完成と判断する条件 |

## 開発フロー

Issue を作成 → `feature/#<issue番号>-<短い説明>` ブランチ → PR → Squash マージ。`main` への直接 push は禁止。

- コミットメッセージの1行目は `#<Issue番号> <日本語の要約>`
- PR のタイトルは日本語で、本文に `Closes #<Issue番号>` を含める
- 詳細は [CLAUDE.md](CLAUDE.md) を参照
