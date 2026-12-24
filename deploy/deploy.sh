#!/bin/bash
# AWS(EC2)へのデプロイスクリプト。何度実行しても同じ結果になる。
#
#   使い方(Git Bash で、リポジトリのどこからでも):
#     deploy/deploy.sh backend    バックエンドだけ(JAR のビルド → 配置 → 再起動)
#     deploy/deploy.sh frontend   フロントエンドだけ(ビルド → 配置 → nginx の再読み込み)
#     deploy/deploy.sh all        両方
#
#   前提: EC2 が起動中(IP は起動のたびに変わるので、毎回 AWS から調べる)
#         AWS CLI のログイン済み、Terraform の state(infra/)がある
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
KEY="$HOME/.ssh/aiennzinia_ed25519"
REGION="ap-northeast-1"

target="${1:-}"
case "$target" in
  backend | frontend | all) ;;
  *) echo "使い方: deploy/deploy.sh {backend|frontend|all}" >&2; exit 2 ;;
esac

# --- 接続先を調べる(Terraform の出力と、AWS の現在の状態) ---
INSTANCE_ID="$(cd "$ROOT/infra" && terraform output -raw instance_id)"
RDS_ENDPOINT="$(cd "$ROOT/infra" && terraform output -raw rds_endpoint)"
IP="$(aws ec2 describe-instances --instance-ids "$INSTANCE_ID" --region "$REGION" \
  --query 'Reservations[0].Instances[0].PublicIpAddress' --output text)"
if [ -z "$IP" ] || [ "$IP" = "None" ]; then
  echo "EC2($INSTANCE_ID)が起動していません。先に起動してください。" >&2
  exit 1
fi
echo "接続先: ec2-user@$IP (RDS: $RDS_ENDPOINT)"

SSH_OPTS=(-i "$KEY" -o StrictHostKeyChecking=accept-new -o ConnectTimeout=10 -o BatchMode=yes
  -o LogLevel=ERROR)
remote() { ssh "${SSH_OPTS[@]}" "ec2-user@$IP" "$@"; }
upload() { scp "${SSH_OPTS[@]}" "$@" "ec2-user@$IP:/tmp/"; }

deploy_backend() {
  echo "== バックエンド: JAR をビルド"
  (cd "$ROOT/backend" && ./gradlew.bat bootJar -q)
  local jar
  jar="$(ls "$ROOT"/backend/build/libs/*.jar | grep -v -- '-plain' | head -n 1)"
  echo "   $jar"

  echo "== バックエンド: アップロード"
  cp "$jar" "$ROOT/deploy/.backend.jar.tmp"
  upload "$ROOT/deploy/.backend.jar.tmp" "$ROOT/deploy/run-backend.sh" "$ROOT/deploy/aiennzinia.service"
  rm -f "$ROOT/deploy/.backend.jar.tmp"

  echo "== バックエンド: 配置と再起動"
  # DB_URL は秘密ではない(パスワードは含まない)。パスワードは、起動時に SSM から取得する
  remote "RDS_ENDPOINT=$RDS_ENDPOINT bash -s" <<'REMOTE'
set -euo pipefail
id aiennzinia >/dev/null 2>&1 || sudo useradd --system --home-dir /opt/aiennzinia --shell /sbin/nologin aiennzinia
sudo mkdir -p /opt/aiennzinia /etc/aiennzinia
sudo install -m 644 -o root -g root /tmp/.backend.jar.tmp /opt/aiennzinia/backend.jar
sudo install -m 755 -o root -g root /tmp/run-backend.sh /opt/aiennzinia/run-backend.sh
sudo install -m 644 -o root -g root /tmp/aiennzinia.service /etc/systemd/system/aiennzinia.service
printf 'DB_URL=jdbc:postgresql://%s:5432/appdb?sslmode=require\nDB_USER=app\n' "$RDS_ENDPOINT" \
  | sudo tee /etc/aiennzinia/env >/dev/null
sudo chmod 644 /etc/aiennzinia/env
rm -f /tmp/.backend.jar.tmp /tmp/run-backend.sh /tmp/aiennzinia.service
sudo systemctl daemon-reload
sudo systemctl enable aiennzinia >/dev/null 2>&1
sudo systemctl restart aiennzinia
echo "   サービスを再起動しました(起動の完了は、ログで確認する)"
REMOTE
}

deploy_frontend() {
  echo "== フロントエンド: ビルド"
  (cd "$ROOT/frontend" && npm ci --no-audit --no-fund --silent && npm run build --silent)

  echo "== フロントエンド: アップロードと配置"
  upload "$ROOT/deploy/nginx.conf"
  tar -C "$ROOT/frontend/dist" -cz . | remote \
    'sudo rm -rf /usr/share/nginx/aiennzinia && sudo mkdir -p /usr/share/nginx/aiennzinia && sudo tar -xz -C /usr/share/nginx/aiennzinia && sudo chmod -R a+rX /usr/share/nginx/aiennzinia'

  echo "== フロントエンド: nginx の設定を反映"
  remote 'bash -s' <<'REMOTE'
set -euo pipefail
sudo install -m 644 -o root -g root /tmp/nginx.conf /etc/nginx/nginx.conf
rm -f /tmp/nginx.conf
sudo nginx -t
sudo systemctl enable nginx >/dev/null 2>&1
sudo systemctl reload nginx
echo "   nginx: $(systemctl is-active nginx)"
REMOTE
}

case "$target" in
  backend) deploy_backend ;;
  frontend) deploy_frontend ;;
  all) deploy_backend; deploy_frontend ;;
esac

echo "完了。画面: http://$IP/"
