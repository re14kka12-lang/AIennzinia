#!/bin/bash
# バックエンドの起動スクリプト(systemd から呼ばれる)。
# DB パスワードを SSM Parameter Store から取得して、環境変数で渡す。
# パスワードはディスクに書かない(このスクリプトにも、設定ファイルにも入れない)。
# DB_URL と DB_USER は、systemd の EnvironmentFile(/etc/aiennzinia/env)から渡される。
set -euo pipefail

DB_PASSWORD="$(aws ssm get-parameter \
  --name /aiennzinia/db/password \
  --with-decryption \
  --region ap-northeast-1 \
  --query Parameter.Value \
  --output text)"
export DB_PASSWORD

# EC2(メモリ 1 GB)向けに、Java のメモリを小さく絞る
exec /usr/bin/java \
  -Xms128m -Xmx384m -XX:+UseSerialGC \
  -jar /opt/aiennzinia/backend.jar
