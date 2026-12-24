# EC2 サーバー 1 台。段階 1 では、アプリは載せない(SSM で入れることの確認まで)。

# 最新の Amazon Linux 2023 の AMI(OS のイメージ)を、AWS が公開している値から取得する
data "aws_ssm_parameter" "al2023" {
  name = "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64"
}

# SSH の公開鍵を、AWS に登録する。公開鍵は、秘密にしなくてよい情報
resource "aws_key_pair" "main" {
  key_name   = "${var.project}-key"
  public_key = file(pathexpand(var.ssh_public_key_path))
}

resource "aws_instance" "app" {
  key_name                    = aws_key_pair.main.key_name
  ami                         = data.aws_ssm_parameter.al2023.value
  instance_type               = var.instance_type
  subnet_id                   = aws_subnet.public.id
  vpc_security_group_ids      = [aws_security_group.ec2.id]
  iam_instance_profile        = aws_iam_instance_profile.ec2.name
  associate_public_ip_address = true

  # IMDSv2 を必須にする(サーバー内部の情報を、不正に読まれにくくする)
  metadata_options {
    http_endpoint = "enabled"
    http_tokens   = "required"
  }

  root_block_device {
    volume_type = "gp3"
    volume_size = var.root_volume_size
    encrypted   = true
  }

  # 初回起動時に 1 回だけ実行される、サーバーの初期設定。
  # 内容を変えても、すでに動いているサーバーには反映されない(作り直したときに効く)。
  # 実行結果は、サーバー内の /var/log/cloud-init-output.log に残る
  user_data = <<-EOT
    #!/bin/bash
    set -euo pipefail

    # Docker、Git、Java 25(Amazon Corretto)
    dnf install -y docker git java-25-amazon-corretto-headless
    systemctl enable --now docker
    if id ssm-user >/dev/null 2>&1; then usermod -aG docker ssm-user; fi

    # nginx(Web サーバー)。80 番で初期画面が出れば、サーバーと通信の経路が正常
    dnf install -y nginx
    systemctl enable --now nginx

    # Docker Compose プラグイン(バージョンを固定)
    mkdir -p /usr/local/lib/docker/cli-plugins
    curl -fsSL -o /usr/local/lib/docker/cli-plugins/docker-compose \
      https://github.com/docker/compose/releases/download/${var.docker_compose_version}/docker-compose-linux-x86_64
    chmod +x /usr/local/lib/docker/cli-plugins/docker-compose

    # スワップ領域
    if ! swapon --show | grep -q /swapfile; then
      fallocate -l ${var.swap_size_gb}G /swapfile
      chmod 600 /swapfile
      mkswap /swapfile
      swapon /swapfile
      grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
    fi
  EOT

  # user_data を変えても、動いているサーバーを作り直さない(DB のデータを守るため)
  user_data_replace_on_change = false

  tags = {
    Name = "${var.project}-app"
  }

  lifecycle {
    # 新しい AMI が公開されても、動いているサーバーを作り直さない。
    # (作り直されると、中のデータ=DB が消えるため)
    #
    # associate_public_ip_address: EC2 を停止している間は、パブリック IP が外れて、
    # AWS 上の値が false になる。比較の対象にすると、停止中の plan で「作り直し」になる。
    # IP の割り当ては、サブネットの map_public_ip_on_launch が行うので、ここでは無視する
    ignore_changes = [ami, associate_public_ip_address]
  }
}
