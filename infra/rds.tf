# RDS(PostgreSQL)。EC2 からだけ接続できるようにする。
#
# 守ること:
#   - インターネットに公開しない(publicly_accessible = false、非公開サブネット)
#   - 5432 は、EC2 のセキュリティグループからだけ許可する(自分の PC からも届かない)
#   - 料金を抑える: 小さいインスタンス、Multi-AZ なし、レプリカなし、NAT Gateway なし、
#     Secrets Manager なし(パスワードは SSM Parameter Store に置く。標準なら無料)
#
# 使う provider(random)は、versions.tf に書いてある。

variable "db_name" {
  description = "RDS に作るデータベース名(docker-compose.yml の POSTGRES_DB と同じ)"
  type        = string
  default     = "appdb"
}

variable "db_username" {
  description = "RDS の管理ユーザー名(docker-compose.yml の POSTGRES_USER と同じ)"
  type        = string
  default     = "app"
}

variable "db_instance_class" {
  description = "RDS のインスタンスタイプ(小さいものほど安い)"
  type        = string
  default     = "db.t4g.micro"
}

variable "db_allocated_storage" {
  description = "RDS のディスクの大きさ(GB)。20 が最小"
  type        = number
  default     = 20
}

variable "db_private_subnet_cidrs" {
  description = "RDS 用の非公開サブネットのアドレス範囲(別々の AZ に 2 つ必要)"
  type        = list(string)
  default     = ["10.0.2.0/24", "10.0.3.0/24"]
}

# ---------------------------------------------------------------------------
# ネットワーク: 非公開サブネット 2 つ(RDS の仕様で、別々の AZ に 2 つ以上が必要)
# ルートテーブルを関連付けない = VPC 内の通信(local)だけで、インターネットへの経路がない
# ---------------------------------------------------------------------------

resource "aws_subnet" "db" {
  count = length(var.db_private_subnet_cidrs)

  vpc_id            = aws_vpc.main.id
  cidr_block        = var.db_private_subnet_cidrs[count.index]
  availability_zone = data.aws_availability_zones.available.names[count.index]

  map_public_ip_on_launch = false

  tags = {
    Name = "${var.project}-db-${count.index + 1}"
  }
}

resource "aws_db_subnet_group" "main" {
  name       = "${var.project}-db"
  subnet_ids = aws_subnet.db[*].id

  tags = {
    Name = "${var.project}-db"
  }
}

# ---------------------------------------------------------------------------
# セキュリティグループ: 5432 は、EC2 のセキュリティグループからだけ
# (IP ではなく「EC2 のセキュリティグループに属するもの」を相手に指定する)
# 送信ルールは作らない(RDS から外へ出る通信は不要)
# ---------------------------------------------------------------------------

resource "aws_security_group" "rds" {
  name        = "${var.project}-rds"
  description = "RDS: PostgreSQL from the EC2 security group only"
  vpc_id      = aws_vpc.main.id

  tags = {
    Name = "${var.project}-rds"
  }
}

resource "aws_vpc_security_group_ingress_rule" "rds_from_ec2" {
  security_group_id            = aws_security_group.rds.id
  description                  = "PostgreSQL from EC2 only"
  ip_protocol                  = "tcp"
  from_port                    = 5432
  to_port                      = 5432
  referenced_security_group_id = aws_security_group.ec2.id
}

# EC2 側にも、RDS(5432)への送信を許可する。EC2 の送信は HTTPS(443)だけにしてあるため、
# これがないと、EC2 から RDS に届かない
resource "aws_vpc_security_group_egress_rule" "ec2_to_rds" {
  security_group_id            = aws_security_group.ec2.id
  description                  = "PostgreSQL to RDS"
  ip_protocol                  = "tcp"
  from_port                    = 5432
  to_port                      = 5432
  referenced_security_group_id = aws_security_group.rds.id
}

# ---------------------------------------------------------------------------
# パスワード: 自動生成し、SSM Parameter Store(SecureString、暗号化)に保存する
# コードにも Git にも書かない。state には入る(state は Git に入れない)
# ---------------------------------------------------------------------------

resource "random_password" "db" {
  length = 32
  # RDS のパスワードに使えない文字( / @ " 空白 )を避ける
  special          = true
  override_special = "!#$%^&*()-_=+[]{}<>?"
}

resource "aws_ssm_parameter" "db_password" {
  name        = "/${var.project}/db/password"
  description = "RDS master password"
  type        = "SecureString"
  value       = random_password.db.result
}

# EC2 のロールに、このパスワードだけを読む権限を付ける
data "aws_iam_policy_document" "read_db_password" {
  statement {
    actions   = ["ssm:GetParameter"]
    resources = [aws_ssm_parameter.db_password.arn]
  }
}

resource "aws_iam_role_policy" "read_db_password" {
  name   = "${var.project}-read-db-password"
  role   = aws_iam_role.ec2.id
  policy = data.aws_iam_policy_document.read_db_password.json
}

# ---------------------------------------------------------------------------
# RDS 本体
# ---------------------------------------------------------------------------

resource "aws_db_instance" "main" {
  identifier = "${var.project}-db"

  engine         = "postgres"
  engine_version = "17"
  instance_class = var.db_instance_class

  allocated_storage = var.db_allocated_storage
  storage_type      = "gp3"
  storage_encrypted = true

  db_name  = var.db_name
  username = var.db_username
  password = random_password.db.result

  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.rds.id]
  publicly_accessible    = false
  multi_az               = false

  # 学習用の設定: 料金を抑え、片付け(destroy)を簡単にする。
  # 本番では、バックアップを有効にし、削除保護を付け、最終スナップショットを取る
  backup_retention_period    = 0
  skip_final_snapshot        = true
  deletion_protection        = false
  apply_immediately          = true
  auto_minor_version_upgrade = true

  tags = {
    Name = "${var.project}-db"
  }

  lifecycle {
    # マイナーバージョンの自動更新で、plan に差分が出ないようにする
    ignore_changes = [engine_version]
  }
}

output "rds_endpoint" {
  description = "RDS の接続先(ホスト名)。VPC の中からだけ届く"
  value       = aws_db_instance.main.address
}

output "db_password_parameter" {
  description = "DB パスワードを保存した SSM パラメータの名前(値は、ここには出さない)"
  value       = aws_ssm_parameter.db_password.name
}
