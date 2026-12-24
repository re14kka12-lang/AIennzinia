# Terraform と AWS provider のバージョン、接続先の設定。
# 認証情報はコードに書かない。AWS CLI のプロファイル(~/.aws)を自動で使う。

terraform {
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }

    # DB パスワードの自動生成に使う
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

provider "aws" {
  region = var.region

  # 作るリソースすべてに付ける目印。コンソールで探すときと、消し忘れの確認に使う
  default_tags {
    tags = {
      Project   = var.project
      ManagedBy = "terraform"
    }
  }
}
