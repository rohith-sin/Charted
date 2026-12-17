import { defineFunction } from '@aws-amplify/backend'

export const checkIn = defineFunction({
  name: 'check-in',
  entry: './handler.ts',
  runtime: 22,
  memoryMB: 512,
  timeoutSeconds: 10,
  // Lives in the data stack: it resolves a mutation and is granted the model tables.
  resourceGroupName: 'data',
})
