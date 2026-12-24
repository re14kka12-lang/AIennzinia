output "instance_id" {
  description = "EC2 のインスタンス ID"
  value       = aws_instance.app.id
}

output "ssh_command_after_start" {
  description = "EC2 を起動したあと、SSH で入るコマンド。<IP> は、下の public_ip_command で調べる"
  value       = "ssh -i ~/.ssh/aiennzinia_ed25519 ec2-user@<IP>"
}

output "public_ip_command" {
  description = "起動中の EC2 のパブリック IP を調べるコマンド(起動のたびに変わる)"
  value       = "aws ec2 describe-instances --instance-ids ${aws_instance.app.id} --region ${var.region} --query Reservations[0].Instances[0].PublicIpAddress --output text"
}

output "start_instance_command" {
  description = "停止中の EC2 を起動するコマンド"
  value       = "aws ec2 start-instances --instance-ids ${aws_instance.app.id} --region ${var.region}"
}

output "stop_instance_command" {
  description = "使わないときに停止するコマンド(計算料金とパブリック IP の料金を止める)"
  value       = "aws ec2 stop-instances --instance-ids ${aws_instance.app.id} --region ${var.region}"
}

output "ssm_start_session_command" {
  description = "SSM で EC2 に入るコマンド(SSH の予備。Session Manager プラグインが必要)"
  value       = "aws ssm start-session --target ${aws_instance.app.id} --region ${var.region}"
}
