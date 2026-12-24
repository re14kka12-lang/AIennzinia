# ネットワーク: EC2 を置く場所。
# NAT Gateway は作らない(固定費がかかる)。EC2 は公開サブネットに置き、
# 外への通信(SSM、パッケージ取得)だけインターネットゲートウェイ経由で行う。
# 外から EC2 へ届くのは、自分の PC の IP からの、決めたポートだけ(下のセキュリティグループ)。

data "aws_availability_zones" "available" {
  state = "available"
}

resource "aws_vpc" "main" {
  cidr_block           = var.vpc_cidr
  enable_dns_support   = true
  enable_dns_hostnames = true

  tags = {
    Name = "${var.project}-vpc"
  }
}

resource "aws_internet_gateway" "main" {
  vpc_id = aws_vpc.main.id

  tags = {
    Name = "${var.project}-igw"
  }
}

resource "aws_subnet" "public" {
  vpc_id            = aws_vpc.main.id
  cidr_block        = var.public_subnet_cidr
  availability_zone = data.aws_availability_zones.available.names[0]

  # SSM が AWS に接続するために、パブリック IP(自動割り当て)が必要。
  # EC2 を停止している間は、この IP の料金はかからない
  map_public_ip_on_launch = true

  tags = {
    Name = "${var.project}-public"
  }
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id

  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.main.id
  }

  tags = {
    Name = "${var.project}-public"
  }
}

resource "aws_route_table_association" "public" {
  subnet_id      = aws_subnet.public.id
  route_table_id = aws_route_table.public.id
}

# 受信は、自分の PC の IP(my_ip_cidr)からの、フロントとバックエンドのポートだけ許可する。
# それ以外(全世界、他の IP、他のポート)からは届かない。
# 送信は HTTPS(443)だけ許可する。SSM との通信とパッケージ取得に足りる。
resource "aws_security_group" "ec2" {
  name = "${var.project}-ec2"
  # 説明文は、あとから変えられない(変えると、EC2 まで作り直しになる)。
  # 作成時の文のまま残している。受信ルールの内容は、下の ingress_rule の description を見る。
  description = "EC2: no inbound, outbound HTTPS only"
  vpc_id      = aws_vpc.main.id

  tags = {
    Name = "${var.project}-ec2"
  }
}

resource "aws_vpc_security_group_ingress_rule" "ssh" {
  security_group_id = aws_security_group.ec2.id
  description       = "SSH from my PC only"
  ip_protocol       = "tcp"
  from_port         = 22
  to_port           = 22
  cidr_ipv4         = var.my_ip_cidr
}

resource "aws_vpc_security_group_ingress_rule" "http" {
  security_group_id = aws_security_group.ec2.id
  description       = "HTTP (nginx) from my PC only"
  ip_protocol       = "tcp"
  from_port         = 80
  to_port           = 80
  cidr_ipv4         = var.my_ip_cidr
}

# フロントエンド(5173)とバックエンド(8080)の受信ルールは、作らない。
# nginx が 80 番で受け、/api を同じサーバー内の 127.0.0.1:8080 へ中継するため、
# 8080 を外に開ける必要がない(バックエンドは外から直接届かない)。

resource "aws_vpc_security_group_egress_rule" "https" {
  security_group_id = aws_security_group.ec2.id
  description       = "HTTPS to anywhere (SSM, package repositories)"
  ip_protocol       = "tcp"
  from_port         = 443
  to_port           = 443
  cidr_ipv4         = "0.0.0.0/0"
}
