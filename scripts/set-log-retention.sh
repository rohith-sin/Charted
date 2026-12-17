#!/usr/bin/env bash
# Set a retention period on the CloudWatch log groups of one Amplify sandbox.
# Amplify's helper Lambdas create their log groups at runtime with "never expire",
# so CloudFormation cannot manage them. Run this after each sandbox deploy.
#
# Usage (Git Bash, from the repo root):
#   ./scripts/set-log-retention.sh <sandbox-identifier> [days]   # days defaults to 7
set -euo pipefail
# Stop Git Bash on Windows from rewriting "/aws/lambda/..." into a Windows path.
export MSYS_NO_PATHCONV=1

id="${1:?usage: $0 <sandbox-identifier> [days]}"
days="${2:-7}"
profile="${AWS_PROFILE:-charted}"
region="ap-southeast-2"

# Helper Lambda names start with the sandbox stack name ("amplify-charted-<id>-sandbox-...")
# cut to 25 or more characters. Build the same 25-character prefix so that, for example,
# "rohi" does not also match "rohith".
stack="amplify-charted-${id}-sandbox"
prefix="/aws/lambda/${stack:0:25}"

groups=$(aws logs describe-log-groups --profile "$profile" --region "$region" \
  --log-group-name-prefix "$prefix" --query 'logGroups[].logGroupName' --output text)

if [ -z "$groups" ]; then
  echo "No log groups found with prefix $prefix"
  exit 0
fi

for g in $groups; do
  aws logs put-retention-policy --profile "$profile" --region "$region" \
    --log-group-name "$g" --retention-in-days "$days"
  echo "$g -> ${days} days"
done
