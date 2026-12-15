---
name: dev-servers
description: 動作確認のためにバックエンド(8080)とフロントエンド(5173)の開発サーバーを起動する。ポートが競合したら占有プロセスを停止し、必ず既定のポートで起動する。「サーバーを起動して」「動作確認して」のときに使う。
---

# 開発サーバーの起動

ポートは固定。**別のポートで起動してはいけない**(Vite の `/api` 中継先やバックエンドの設定が合わず、動かなくなる)。

| 対象 | ポート |
|---|---|
| バックエンド(Spring Boot) | 8080 |
| フロントエンド(Vite) | 5173 |
| DB(PostgreSQL、Docker) | 5432(`docker compose` で管理。プロセスは停止しない) |

## 手順

1. DB が起動していなければ `docker compose up -d`(`.env` の `POSTGRES_PASSWORD` が必要)
2. 各ポートを空ける(競合していれば、占有プロセスを停止する。ユーザーから許可済み)
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .claude/skills/dev-servers/free-port.ps1 8080
   powershell -NoProfile -ExecutionPolicy Bypass -File .claude/skills/dev-servers/free-port.ps1 5173
   ```
3. バックエンドをバックグラウンドで起動する(`DB_PASSWORD` は環境変数で渡す)
   ```powershell
   cd backend; $env:DB_PASSWORD = "<.env の POSTGRES_PASSWORD>"; .\gradlew.bat bootRun
   ```
   `http://127.0.0.1:8080/api/ping` が `ok` を返すまで待つ
4. フロントエンドをバックグラウンドで起動する(Node.js の PATH が通っていないときは、`C:\Program Files\nodejs` を PATH に足す)
   ```powershell
   cd frontend; npm run dev
   ```
   `http://localhost:5173` が応答するまで待つ。Vite は `strictPort: true` なので、5173 が使えなければエラーで終了する(別ポートには逃げない)

## 禁止
- `--port`、`server.port`、`SERVER_PORT` などでポートを変えて起動すること(settings.json で拒否している)
- 競合したときに、停止せず別ポートで済ませること
- 停止してよいのは、8080 と 5173 を占有しているプロセスだけ。5432 は触らない(`free-port.ps1` も、この 2 つ以外は拒否して終了する)
