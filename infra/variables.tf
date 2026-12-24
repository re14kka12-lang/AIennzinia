# 外から変えられる値。既定値のままで動く。

variable "region" {
  description = "リソースを作るリージョン(東京)"
  type        = string
  default     = "ap-northeast-1"
}

variable "project" {
  description = "リソース名と目印(タグ)に使う名前"
  type        = string
  default     = "aiennzinia"
}

variable "instance_type" {
  description = "EC2 のインスタンスタイプ。メモリが足りなければ t3.small にする"
  type        = string
  default     = "t3.micro"
}

variable "root_volume_size" {
  description = "EC2 のディスク(EBS)の大きさ(GB)"
  type        = number
  default     = 20
}

variable "my_ip_cidr" {
  description = "アクセスを許可する自分の PC のグローバル IP(例: 203.0.113.5/32)。terraform.tfvars に書く"
  type        = string

  validation {
    # /32(1 つの IP だけ)以外は受け付けない。0.0.0.0/0(全世界に公開)を、うっかり入れないため
    condition     = can(regex("^\\d{1,3}(\\.\\d{1,3}){3}/32$", var.my_ip_cidr)) && var.my_ip_cidr != "0.0.0.0/32"
    error_message = "my_ip_cidr は、自分の IP を /32 付きで指定する(例: 203.0.113.5/32)。全世界への公開(0.0.0.0/0)は指定できない。"
  }
}

variable "ssh_public_key_path" {
  description = "EC2 に登録する SSH の公開鍵のファイル。秘密鍵(拡張子なし)は、AWS にも Git にも置かない"
  type        = string
  default     = "~/.ssh/aiennzinia_ed25519.pub"
}

variable "docker_compose_version" {
  description = "インストールする Docker Compose のバージョン(再現性のため固定する)"
  type        = string
  default     = "v5.8.1"
}

variable "swap_size_gb" {
  description = "スワップ領域の大きさ(GB)。メモリが小さい t3.micro で、Java と DB を同時に動かすための保険"
  type        = number
  default     = 2
}

variable "vpc_cidr" {
  description = "VPC のアドレス範囲"
  type        = string
  default     = "10.0.0.0/16"
}

variable "public_subnet_cidr" {
  description = "公開サブネットのアドレス範囲"
  type        = string
  default     = "10.0.1.0/24"
}
