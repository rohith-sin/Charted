#!/usr/bin/env bash
# Set a retention period on the CloudWatch log groups of one Amplify sandbox or hosted branch.
# Amplify's helper Lambdas create their log groups at runtime with "never expire",
# so CloudFormation cannot manage them. Run this after each deploy.
#
# Usage (Git Bash, from the repo root):
#   ./scripts/set-log-retention.sh <sandbox-identifier> [days]            # a sandbox
#   ./scripts/set-log-retention.sh --branch <app-id> <branch> [days]      # an Amplify Hosting branch
# days defaults to 7.
set -euo pipefail
# Stop Git Bash on Windows from rewriting "/aws/lambda/..." into a Windows path.
export MSYS_NO_PATHCONV=1

usage="usage: $0 <sandbox-identifier> [days]  |  $0 --branch <app-id> <branch> [days]"
if [ "${1:-}" = "--branch" ]; then
  app_id="${2:?$usage}"
  branch="${3:?$usage}"
  days="${4:-7}"
  # Hosted branch stacks are "amplify-<app-id>-<branch>-branch-<hash>".
  stack="amplify-${app_id}-${branch}-branch"
else
  id="${1:?$usage}"
  days="${2:-7}"
  # Sandbox stacks are "amplify-charted-<id>-sandbox-<hash>".
  stack="amplify-charted-${id}-sandbox"
fi
profile="${AWS_PROFILE:-charted}"
region="ap-southeast-2"

# Helper Lambda names start with the stack name cut to 25 or more characters. Build the same
# 25-character prefix so that, for example, sandbox "rohi" does not also match "rohith".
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
