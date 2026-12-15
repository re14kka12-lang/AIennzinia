# AIennzinia

## DB(PostgreSQL)の起動

1. Docker Desktop をインストールして起動する
2. `.env.example` を `.env` にコピーし、`POSTGRES_PASSWORD` を決める(`.env` は Git に入れない)
3. `docker compose up -d`(`docker compose ps` で healthy になるまで待つ)

## バックエンドの起動

```powershell
cd backend
$env:DB_PASSWORD = "<.env の POSTGRES_PASSWORD>"
.\gradlew.bat bootRun
```

- 起動時に Flyway がテーブルを作る
- `http://127.0.0.1:8080/api/ping/db` で DB への接続を確認できる
- DB なしで起動するときは `--spring.profiles.active=nodb`

## フロントエンドの起動

Node.js(LTS)が必要。バックエンドを起動してから実行する。

```powershell
cd frontend
npm install
npm run dev
```

- `http://localhost:5173` で開く。`/api` へのリクエストは `127.0.0.1:8080` のバックエンドへ中継される
- 確認用: `npm run build`、`npm run lint`

## 開発フロー

Issue を作成 → `feature/#<issue番号>-<短い説明>` ブランチ → PR → Squash マージ。`main` への直接 push は禁止。
詳細は [CLAUDE.md](CLAUDE.md) を参照。
