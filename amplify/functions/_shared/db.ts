import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb'
import type { AppSyncIdentity } from 'aws-lambda'

// Shared by the Charted functions. Table names come from amplify/backend.ts.

export const db = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
})

function env(name: string): string {
  const v = process.env[name]
  if (!v) throw new Error(`Missing environment variable ${name}`)
  return v
}

export const tables = {
  get profile() { return env('PROFILE_TABLE') },
  get visit() { return env('VISIT_TABLE') },
  get achievement() { return env('ACHIEVEMENT_TABLE') },
  get handle() { return env('HANDLE_TABLE') },
}

/** Amplify reads model items through AppSync, which expects these system fields. */
export function modelItem<T extends object>(typename: string, item: T, nowIso: string) {
  return { ...item, __typename: typename, createdAt: nowIso, updatedAt: nowIso }
}

/** Cognito user id of the caller, or null for guests (identity pool) and missing identities. */
export function callerSub(identity: AppSyncIdentity | null | undefined): string | null {
  return identity && 'sub' in identity && typeof identity.sub === 'string' && identity.sub ? identity.sub : null
}

export function isConditionalFailure(err: unknown, index?: number): boolean {
  const e = err as { name?: string; CancellationReasons?: { Code?: string }[] }
  if (e?.name === 'ConditionalCheckFailedException') return true
  if (e?.name !== 'TransactionCanceledException') return false
  const reasons = e.CancellationReasons ?? []
  return index === undefined
    ? reasons.some((r) => r.Code === 'ConditionalCheckFailed')
    : reasons[index]?.Code === 'ConditionalCheckFailed'
}
