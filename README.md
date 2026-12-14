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
