import { defineFunction } from '@aws-amplify/backend'

export const profile = defineFunction({
  name: 'profile',
  entry: './handler.ts',
  runtime: 22,
  memoryMB: 512,
  timeoutSeconds: 10,
  resourceGroupName: 'data',
})
