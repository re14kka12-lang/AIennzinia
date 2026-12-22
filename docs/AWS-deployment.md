# AWS デプロイ手順(AWS CLI + Terraform)

[← 技術選択](技術選択.md)

このアプリを AWS 上で動かすための、準備と進め方をまとめる。AWS・Terraform・IaC を初めて触る人を対象にしている。

> **この文書の範囲**
> - 範囲: 基礎知識、アカウントと認証の設定、構成案、Terraform と AI(Claude Code)を使った進め方、安全策、費用
> - 範囲外: 実際のリソースを作る Terraform コード(別 Issue で作る)
> - 料金・画面・バージョンは変わる。迷ったら公式ドキュメントを優先する

---

## 0. 全体像(まずここだけ読めば流れが分かる)

やりたいことを一言で言うと、**「インフラの設計図(コード)を書いて、コマンドで AWS に作らせる。その作業を AI が手伝う」**こと。登場するものと、その関係は次のとおり。

```mermaid
flowchart LR
    You["あなた(人)"] -->|指示、確認、許可| AI["Claude Code(AI)"]
    AI -->|書く| TF["Terraform のコード<br/>(.tf ファイル)"]
    TF -->|読み込む| T["terraform コマンド"]
    T -->|"AWS に依頼<br/>(認証済みの接続)"| AWS["AWS<br/>(サーバー、DB など)"]
    CLI["AWS CLI<br/>(ログインと確認)"] -.->|"一時的な鍵を渡す"| T
    Git["GitHub<br/>(コードの履歴、PR)"] <-.->|保存、レビュー| TF
```

| 登場するもの | 役割(たとえ) |
|---|---|
| Terraform のコード | **設計図**。「こんなサーバーとデータベースがほしい」と書く |
| `terraform` コマンド | **施工業者**。設計図を見て、AWS に実際に作らせる |
| AWS CLI | **入館証の発行窓口**。ログインして、AWS に入るための一時的な鍵を受け取る。AWS の状態を確認するのにも使う |
| AWS | **建設する土地**。実際にサーバーやデータベースができる場所 |
| Claude Code(AI) | **設計士の助手**。設計図を書き、施工の予告(`plan`)を説明する。**着工(`apply`)は、あなたが許可した時だけ** |

作業は、大きく次の順で進む(詳しくは 8 章)。

```mermaid
flowchart LR
    A["1. アカウントを作る<br/>(2 章)"] --> B["2. 認証を設定する<br/>(3 章)"]
    B --> C["3. 構成を決める<br/>(4 章)"]
    C --> D["4. Terraform で<br/>少しずつ作る<br/>(5 章)"]
    D --> E["5. 動作確認して<br/>片付ける<br/>(7 章)"]
```

---

## 1. 基礎知識

### 1.1 AWS とは
Amazon が提供するクラウド。サーバー、データベース、ネットワークなどを、必要な分だけ借りて、使った分だけ支払う。借りるものを「リソース」と呼ぶ。

**自分で機械を買うのとの違い**: 自宅や会社にサーバーを置くと、購入、設置、故障対応が必要になる。AWS なら、コマンド 1 つで借りて、不要になったら返せる。その代わり、**借りている間は料金が発生し続ける**(7 章)。

AWS の中の入れ物の関係は、次のようになっている。

```mermaid
flowchart TB
    subgraph ACC["AWS アカウント(契約と請求の単位)"]
        subgraph REG["リージョン: 東京(ap-northeast-1)"]
            subgraph VPC["VPC(自分専用のネットワーク)"]
                EC2["EC2<br/>(サーバー)"]
                RDS["RDS<br/>(データベース)"]
            end
            S3["S3<br/>(ファイル置き場)"]
        end
        IAM["IAM<br/>(誰が何をしてよいか。リージョンに依存しない)"]
    end
```

読み方: アカウントの中に、リージョン(地域)があり、その中にネットワークやサーバーを置く。**リージョンが違うと、同じアカウントでも別世界**になるので、「作ったはずのものが見えない」ときは、リージョンを確認する。

| 用語 | 意味 |
|---|---|
| アカウント | AWS の契約の単位。請求もここに集まる |
| リージョン | リソースを置く地域。日本は東京(`ap-northeast-1`)。リソースはリージョンごとに別 |
| IAM | 「誰が何をしてよいか」を決める仕組み(ユーザー、ロール、権限) |
| VPC | AWS 内の自分専用のネットワーク |
| EC2 | 仮想サーバー |
| RDS | 管理済みのデータベース(PostgreSQL が使える) |
| S3 | ファイル置き場 |
| ECS / Fargate | コンテナ(Docker)を、サーバー管理なしで動かす仕組み |
| ALB | 外からのアクセスを振り分ける入口(ロードバランサー) |
| ECR | Docker イメージの置き場 |

### 1.2 AWS CLI とは
AWS をコマンドで操作するツール(`aws` コマンド)。コンソール(Web 画面)でできることは、ほぼコマンドでできる。

```
aws s3 ls                      # S3 の一覧
aws sts get-caller-identity    # 「今、誰として AWS に接続しているか」を確認
```

### 1.3 IaC(Infrastructure as Code)とは
サーバーやネットワークなどのインフラを、**手作業ではなくコード(設定ファイル)で定義する**考え方。

- 手作業(コンソール操作): 手順が記録に残らない。再現できない。ミスに気づきにくい
- IaC: 設定がファイルになる。Git で履歴が残り、レビューでき、同じ環境を何度でも作れ、消すのも一発

このプロジェクトが Issue、ブランチ、PR で変更を管理しているのと同じ発想を、インフラにも適用する。

```mermaid
flowchart TB
    subgraph M["手作業(コンソール操作)"]
        direction LR
        M1["画面をクリックして作る"] --> M2["何をしたか<br/>記録に残らない"] --> M3["同じ環境を<br/>作り直せない"]
    end
    subgraph C["IaC(コードで定義)"]
        direction LR
        C1["コードを書く"] --> C2["Git に履歴が残る<br/>PR でレビューできる"] --> C3["同じ環境を<br/>何度でも作れる、消せる"]
    end
```

**たとえ**: 手作業は「口頭で伝えた手順で料理を作る」、IaC は「レシピを書いて、誰でも同じ料理を作れるようにする」こと。レシピ(コード)を直せば、料理(インフラ)も直せる。

### 1.4 Terraform とは
IaC のツールの 1 つ。`.tf` ファイルに「こういうリソースがほしい」と書くと、Terraform が AWS に作ってくれる。

| 用語 | 意味 |
|---|---|
| provider | Terraform と AWS をつなぐ部品。`aws` provider を使う |
| resource | 作るもの 1 つ(例: S3 バケット、EC2) |
| variable | 外から渡す値(リージョン、名前など) |
| output | 作った結果として表示する値(URL など) |
| module | 複数の resource をまとめた部品 |
| **state** | 「Terraform が何を作ったか」の記録(`terraform.tfstate`)。**これと実際の AWS の差分を見て、何をするか決める** |
| backend | state の保管場所。今回は S3 に置く |

基本の流れは 3 コマンド。

```
terraform init     # 準備(provider のダウンロードなど)
terraform plan     # 「何がどう変わるか」の予告。**何も変更しない**
terraform apply    # 実際に作る・変える(確認を求められる)
terraform destroy  # 作ったものを全部消す
```

**最重要の習慣: `plan` の結果を必ず読んでから `apply` する。** 特に `destroy`(削除)と `replace`(作り直し)の表示は要注意。データベースが作り直されるとデータが消える。

#### Terraform が「何をするか」を決める仕組み

Terraform は、**3 つを見比べて、差分だけを実行する**。

```mermaid
flowchart LR
    CODE["① コード(.tf)<br/>あるべき姿"] --> PLAN{"terraform plan<br/>差分を計算"}
    STATE["② state<br/>Terraform が作ったと<br/>記録しているもの"] --> PLAN
    REAL["③ 実際の AWS<br/>今の状態"] --> PLAN
    PLAN --> DIFF["差分の予告<br/>(作る、変える、消す)"]
    DIFF -->|"人が読んで OK"| APPLY["terraform apply<br/>実行する"]
    APPLY --> REAL
    APPLY --> STATE
```

たとえば、コードに「サーバー 1 台」と書いてあり、AWS にまだ何もなければ、plan は「1 台作る」と予告する。すでに 1 台あれば、「変更なし」になる。だから、**同じ `apply` を何度実行しても、結果は同じ**(これを冪等性という)。

**state を失うと**、Terraform は「自分が何を作ったか」を忘れ、すでにあるものを知らずに、また作ろうとする。だから、state は大事に保管する(5.3)。

#### 最小のコード例と読み方

S3 バケット(ファイル置き場)を 1 つ作る例。

```hcl
terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"   # AWS と話すための部品
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = "ap-northeast-1"       # 東京リージョンに作る
}

resource "aws_s3_bucket" "example" {      # 種類 "aws_s3_bucket"、このコード内での名前 "example"
  bucket = "aiennzinia-example-12345"     # バケット名(世界で 1 つだけの名前にする)
}

output "bucket_name" {
  value = aws_s3_bucket.example.bucket    # 作った結果を表示する
}
```

- `resource "種類" "名前"` が、**作るものの 1 件分**。`{ }` の中に、そのものの設定を書く
- `aws_s3_bucket.example.bucket` のように、**他のリソースの値を参照できる**。これで、「DB ができてから、その接続先をアプリに渡す」といった順序を、Terraform が自動で判断する
- 認証情報は、コードに書かない。3 章でログインした情報を、Terraform が自動で使う

#### `plan` の結果の読み方

`plan` の出力には、行頭に記号が付く。

| 記号 | 意味 | 注意度 |
|---|---|---|
| `+` | 新しく作る | 低(費用は増える) |
| `~` | 今あるものを、その場で変更する | 中(内容を確認する) |
| `-` | 削除する | **高** |
| `-/+` | 削除して、作り直す(replace) | **最高**(DB なら、データが消える) |

最後の行の `Plan: 3 to add, 1 to change, 0 to destroy.` を必ず見る。**意図していない `destroy` が 1 以上なら、`apply` しない。** 理由が分からなければ、AI に「なぜ削除になるのか」を説明させる。

### 1.5 AI に任せる、とは
Claude Code が、Terraform のコードを書き、`terraform plan` を実行して結果を説明する。ただし、**AWS に変更を加える操作(`apply`、`destroy`)は、人が `plan` を読んで許可してから行う**。理由は、間違えると費用がかかったり、データが消えたりするため。詳しくは「6. AI に任せる範囲と安全策」。

---

## 2. AWS アカウントの準備(最初の 1 回、コンソールで行う)

最初のアカウント作成と、認証の入口づくりだけは、コンソール(Web)で行う必要がある。ここ以外は、コマンドで進める。

1. **アカウントを作る**: AWS の公式サイトでサインアップする(メールアドレス、クレジットカード、電話番号が必要)
2. **ルートユーザーに MFA を設定する**: サインアップ時のメールアドレスで入るユーザーが「ルートユーザー」で、全権限を持つ。スマホの認証アプリで MFA(多要素認証)を必ず有効にする
3. **ルートユーザーは、普段使わない**: 以降の作業は、次の 3 で作るユーザーで行う
4. **予算アラートを設定する**: コンソールの「Billing and Cost Management」→「Budgets」で、月額の上限(例: 20 USD)を決め、超えそうならメールが来るようにする。**これは必ずやる**

**なぜルートユーザーを普段使わないのか**: ルートユーザーは、アカウントの削除や請求の変更を含め、何でもできる。万一乗っ取られると、取り返しがつかない。普段は、権限を限った別のユーザーで作業し、ルートは金庫にしまっておく。

```mermaid
flowchart LR
    ROOT["ルートユーザー<br/>全権限。MFA を付けて<br/>普段は使わない"] -.->|"最初の 1 回だけ使って作る"| ID["IAM Identity Center<br/>のユーザー<br/>(普段使う)"]
    ID -->|"許可セットの範囲で操作"| WORK["AWS CLI、Terraform<br/>での作業"]
```

---

## 3. 認証設定(AWS CLI から接続できるようにする)

コマンドが AWS に操作を許してもらうには、「自分が誰か」を証明する必要がある。方法は 2 つある。

| 方法 | 内容 | 判断 |
|---|---|---|
| **IAM Identity Center(SSO)** | ログインして、短時間だけ有効な一時的な鍵をもらう | **推奨**。鍵が漏れても短時間で失効する |
| IAM ユーザーのアクセスキー | 長期間有効な鍵(ID とシークレット)をファイルに置く | 漏れると被害が大きい。避ける |

**アクセスキーは、チャットに貼らない、Git に入れない、AI に見せない。** 漏れると第三者に勝手に使われ、高額請求の原因になる。

**SSO のログインの流れ**(`aws sso login` を実行したときに起きること):

```mermaid
sequenceDiagram
    participant U as あなた
    participant CLI as AWS CLI
    participant B as ブラウザ
    participant SSO as IAM Identity Center
    participant AWS as AWS(各サービス)
    U->>CLI: aws sso login
    CLI->>B: ログイン画面を開く
    B->>SSO: ユーザー名、パスワード、MFA
    SSO-->>CLI: 一時的な鍵(数時間で失効)
    Note over CLI: 鍵は PC 内にキャッシュされる<br/>(パスワードは保存されない)
    U->>CLI: terraform plan など
    CLI->>AWS: 一時的な鍵つきで依頼
    AWS-->>CLI: 結果
```

ポイントは、**設定ファイルに保存されるのは「どこにログインするか」だけ**で、秘密の鍵は入らないこと。そのため、設定ファイル(`C:\Users\<ユーザー名>\.aws\config`)を誤って人に見せても、被害が小さい。

### 3.1 IAM Identity Center の設定(コンソール、1 回だけ)
1. コンソールで、リージョンを東京(`ap-northeast-1`)にして「IAM Identity Center」を開き、「有効にする」
2. 「ユーザー」で、自分用のユーザーを作る(メールに招待が届くので、パスワードと MFA を設定する)
3. 「アクセス許可セット」を作る。最初は学習用として `AdministratorAccess` でもよいが、後で絞る(6 章)
4. 「AWS アカウント」で、自分のアカウントに、作ったユーザーとアクセス許可セットを割り当てる
5. 「設定」画面に出る **AWS アクセスポータルの URL**(`https://d-xxxxxxxxxx.awsapps.com/start`)を控える

### 3.2 ツールのインストール(Windows、PowerShell)

```powershell
winget install Amazon.AWSCLI
winget install Hashicorp.Terraform
```

インストール後、PowerShell を開き直して確認する。

```powershell
aws --version
terraform version
```

### 3.3 AWS CLI の SSO 設定とログイン

```powershell
aws configure sso
```

聞かれることと答え:

| 質問 | 答え |
|---|---|
| SSO session name | 好きな名前(例: `aiennzinia`) |
| SSO start URL | 3.1 の 5 で控えた URL |
| SSO region | `ap-northeast-1` |
| SSO registration scopes | そのまま Enter |
| (ブラウザが開く) | ログインして許可する |
| CLI default client Region | `ap-northeast-1` |
| CLI default output format | `json` |
| CLI profile name | 例: `aiennzinia`(この名前を以後使う) |

ログインと確認:

```powershell
aws sso login --profile aiennzinia
aws sts get-caller-identity --profile aiennzinia
```

アカウント ID と自分のユーザー情報が表示されれば成功。ログインの有効期限(数時間)が切れたら、`aws sso login` をやり直す。

### 3.4 毎回 `--profile` を付けないために

```powershell
$env:AWS_PROFILE = "aiennzinia"
```

(そのウィンドウの間だけ有効。Terraform も同じプロファイルで AWS に接続する)

### 3.5 つまずいたとき

| 症状 | 対処 |
|---|---|
| `aws` が見つからない | PowerShell を開き直す。それでも出なければ、インストールをやり直す |
| `The SSO session ... has expired` | `aws sso login --profile aiennzinia` をやり直す |
| `Unable to locate credentials` | `AWS_PROFILE` が設定されているか確認する |
| `AccessDenied` | アクセス許可セットに、その操作の権限がない |

---

## 4. デプロイ先の構成案

現状のアプリは、バックエンド(Spring Boot)、フロントエンド(React、ビルドして静的ファイルにする)、PostgreSQL の 3 つ。バックエンドからフロントを配信する構成は**未実装**([技術選択](技術選択.md)の 1 章)なので、構成案は 2 つに分けて考える。

| | 案 A: EC2 1 台 | 案 B: ECS Fargate + RDS |
|---|---|---|
| 内容 | 1 台のサーバー上で、今の `docker-compose.yml` に近い形で動かす | コンテナを Fargate で動かし、DB は RDS(管理済み PostgreSQL) |
| 覚えること | 少ない | 多い(ECR、ECS、ALB、RDS、VPC) |
| 月額の目安 | 安い(数千円以下) | 高め(ALB と RDS の固定費がある) |
| 運用の手間 | OS の更新、DB のバックアップを自分で行う | 少ない(DB のバックアップは自動) |
| 向く場面 | **学習、まず動かす** | 本番に近い運用 |

**推奨: 最初は案 A で、AWS と Terraform の一連の流れを経験する。** そのあと必要になったら案 B へ進む。どちらも、Terraform で作るので、作り直しは容易。

**案 A: EC2 1 台**

```mermaid
flowchart LR
    U["利用者の<br/>ブラウザ"] -->|"HTTP(S)"| EC2
    subgraph AWS["AWS(東京リージョン)"]
        subgraph EC2["EC2(1 台)"]
            direction TB
            FE["フロント<br/>(静的ファイル)"]
            BE["Spring Boot"]
            DB[("PostgreSQL<br/>Docker")]
            BE --> DB
        end
        SM["Secrets Manager<br/>(DB パスワード)"] -.-> BE
    end
```

- 今の `docker-compose.yml` の考え方をそのまま使える。覚えることが少ない
- 弱点: サーバーが壊れると DB も一緒に失う。バックアップ(EBS スナップショットなど)を自分で設定する必要がある

**案 B: ECS Fargate + RDS**

```mermaid
flowchart LR
    U["利用者の<br/>ブラウザ"] -->|"HTTPS"| ALB
    subgraph AWS["AWS(東京リージョン)"]
        subgraph PUB["公開サブネット"]
            ALB["ALB<br/>(入口)"]
        end
        subgraph PRI["非公開サブネット(外から直接届かない)"]
            ECS["ECS Fargate<br/>(Spring Boot コンテナ)"]
            RDS[("RDS<br/>PostgreSQL")]
        end
        ECR["ECR<br/>(Docker イメージ)"] -.->|"イメージを取得"| ECS
        SM["Secrets Manager<br/>(DB パスワード)"] -.-> ECS
        ALB --> ECS --> RDS
    end
```

- 入口(ALB)だけを公開し、アプリと DB は外から直接届かない場所に置く。セキュリティ上は案 A より堅い
- 弱点: 部品が多く、ALB と RDS の固定費がかかる

どちらでも、共通で考えること:
- **Dockerfile がまだない**: バックエンド用(とフロント配信用)の Dockerfile が必要
- **DB のパスワードは、コードに書かない**: AWS の Secrets Manager か SSM Parameter Store に置く(現在も、パスワードは環境変数 `DB_PASSWORD` で渡す設計)
- **DB は外部に公開しない**: 5432 番は、アプリからだけ接続できるようにする(NF-21 と同じ考え方)
- **HTTPS**: 独自ドメインと証明書(ACM)が必要。まずは HTTP のみで確認し、あとで追加してもよい
- **`server.address=127.0.0.1`**: 現在の設定は localhost 限定。AWS 上では外から届くよう、環境ごとに設定を切り替える必要がある(実装時に別 Issue で対応する)

---

## 5. Terraform の進め方

### 5.1 ディレクトリ構成(案)

```
infra/
  bootstrap/        # state 用の S3 バケットを作る(最初に 1 回)
  main.tf           # 本体の構成
  variables.tf      # 変数
  outputs.tf        # 出力
  providers.tf      # provider と backend の設定
```

### 5.2 Git に入れてよいもの、いけないもの

| 入れる | 入れない(`.gitignore` に追加する) |
|---|---|
| `*.tf`、`.terraform.lock.hcl` | `.terraform/`、`*.tfstate`、`*.tfstate.*`、`*.tfvars`(秘密を含みうる) |

state には、パスワードなどの秘密が平文で入ることがある。**state は Git に入れない。**

### 5.3 state の置き場所
自分の PC に置くと、PC が壊れたら失われる。S3 バケットに置く(`backend "s3"`)。最近の Terraform は、S3 だけでロック(同時実行の防止)ができる(`use_lockfile = true`)。state 用バケットだけは、Terraform の外(`bootstrap/`、または AWS CLI)で最初に作る。バケットは、バージョニングを有効にし、公開を禁止にする。

```mermaid
flowchart LR
    T["terraform コマンド"] -->|"読み書き"| ST[("S3 バケット<br/>terraform.tfstate")]
    T -->|"作る、変える、消す"| AWSR["AWS のリソース"]
    ST -.->|"何を作ったかの記録"| AWSR
```

ニワトリと卵の問題がある。「state を置くバケット」自体は、state がまだ使えないので、Terraform の本体とは別に最初に作る(5.1 の `bootstrap/`)。

### 5.4 作業の流れ(1 つの変更につき)
1. Issue を作る → ブランチを切る(このリポジトリのルールのとおり)
2. `.tf` を書く
3. `terraform fmt`(整形)、`terraform validate`(文法チェック)
4. `terraform plan` で、変更内容を確認する
5. 内容を読んで、問題なければ `terraform apply`
6. 動作を確認する。PR を出す
7. 練習が終わったら、`terraform destroy` で消す(費用を止める)

---

## 6. AI(Claude Code)に任せる範囲と安全策

| 操作 | AI | 人 |
|---|---|---|
| `.tf` を書く、直す | ○ | レビューする |
| `terraform fmt / validate / plan` | ○ | 結果を読む |
| `aws ... describe-* / list-* / get-*`(参照のみ) | ○ | - |
| `terraform apply / destroy` | **人が許可した時だけ** | `plan` を読んでから許可する |
| 認証情報(鍵、パスワード)の取り扱い | 見ない、書かない | 自分で設定する |

1 回の変更が、次のように流れる。**途中の「人が判断する」2 か所が、安全のための関門**になる。

```mermaid
flowchart TD
    S["あなたが AI に依頼<br/>例: DB を追加して"] --> W["AI が .tf を書く"]
    W --> V["AI が fmt、validate、plan を実行"]
    V --> R{"人が plan を読む<br/>意図した変更か?<br/>destroy は 0 か?"}
    R -->|"NG、不明点あり"| Q["AI に質問、修正を依頼"]
    Q --> W
    R -->|OK| AP["人が apply を許可<br/>(保存した plan を実行)"]
    AP --> CK["AI が aws CLI で<br/>結果を確認(参照のみ)"]
    CK --> PR{"人が動作確認"}
    PR -->|OK| PUSH["コミット、PR<br/>(通常の開発ルール)"]
    PR -->|NG| Q
```

具体的な安全策:
- **権限を絞る**: 慣れたら、`AdministratorAccess` をやめ、必要なサービスだけの権限にする。AI が使うプロファイルは、まず参照専用(`ReadOnlyAccess`)にして、`plan` だけ行わせる方法もある
- **Claude Code の許可設定**: `.claude/settings.json` で、`terraform apply`、`terraform destroy`、`aws ... delete-*` は都度確認(または拒否)にする。既存の「ポート変更の拒否」と同じ仕組み
- **plan を保存して apply する**: `terraform plan -out=tfplan` で保存し、`terraform apply tfplan` で、読んだ内容どおりの変更だけを実行する
- **削除保護**: DB など消えると困るものには、`lifecycle { prevent_destroy = true }` と、RDS の削除保護を付ける
- **予算アラート**: 2 章の 4 を必ず設定する
- **リージョンを固定する**: 意図しないリージョンにリソースを作らない

---

## 7. 費用と片付け

- AWS は、**使っている間、課金が続く**。動作確認が終わったら `terraform destroy` で消す
- **無料枠**: 新規アカウントには、無料枠(クレジット)がある。ただし条件と期間は変わるので、公式の最新情報を確認する
- **固定費に注意**: ALB、NAT Gateway、RDS は、使っていなくても時間単位で課金される。学習中は、NAT Gateway を使わない構成にする
- **確認する場所**: コンソールの「Billing and Cost Management」→「Cost Explorer」
- **消し忘れの確認**: `destroy` 後、コンソールの「Tag Editor」や、各サービスの一覧に、リソースが残っていないか確認する(state 用の S3 バケットは、費用が小さいので残してよい)

---

## 8. 進めるステップ(全体の順序)

| # | 内容 | 担当 |
|---|---|---|
| 1 | アカウント作成、MFA、予算アラート(2 章) | 人 |
| 2 | IAM Identity Center、CLI のインストールとログイン(3 章) | 人 |
| 3 | `aws sts get-caller-identity` で接続を確認する | 人 → AI に結果を共有してよい |
| 4 | 構成案(4 章)を決める | 人と AI で相談 |
| 5 | Dockerfile を作る | AI(別 Issue) |
| 6 | state 用バケットを作る、Terraform の骨組みを作る | AI(別 Issue)、人が `apply` |
| 7 | ネットワーク、DB、アプリの順に、少しずつ追加して `plan` → `apply` | AI(別 Issue)、人が `apply` |
| 8 | 動作確認、`destroy` で片付け | 人 |

**1 つずつ小さく進める。** 一度に全部作ると、失敗したときに原因が分からなくなる。

```mermaid
flowchart TD
    subgraph H["人が行う(コンソールと手元)"]
        S1["1 アカウント、MFA、予算"] --> S2["2 SSO、CLI ログイン"] --> S3["3 接続の確認"]
    end
    S3 --> S4["4 構成案を決める<br/>(人と AI で相談)"]
    subgraph A["AI が書き、人が apply"]
        S5["5 Dockerfile"] --> S6["6 state 用バケット、<br/>Terraform の骨組み"] --> S7["7 ネットワーク → DB → アプリ"]
    end
    S4 --> S5
    S7 --> S8["8 動作確認、destroy で片付け"]
```

**迷ったときの合言葉**: 「`plan` を読んだか」「予算アラートはあるか」「消し忘れはないか」。

---

## 9. 参考(公式ドキュメント)

- AWS CLI の SSO 設定: 「Configuring IAM Identity Center authentication with the AWS CLI」
- Terraform チュートリアル: HashiCorp Developer の「Get Started - AWS」
- Terraform AWS provider: Terraform Registry の `hashicorp/aws`
- S3 backend: Terraform ドキュメントの「Backend Type: s3」
- AWS の料金: 「AWS Pricing Calculator」
