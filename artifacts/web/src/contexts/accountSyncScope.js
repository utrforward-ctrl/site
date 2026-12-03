/**
 * Tracks which authenticated account owns asynchronous card synchronization.
 * A token becomes stale as soon as a different account starts a sync session.
 */
export function createAccountSyncScope() {
  return { generation: 0, userId: undefined };
}

export function beginAccountSync(scope, userId) {
  scope.generation += 1;
  scope.userId = userId;
  return { generation: scope.generation, userId };
}

export function isCurrentAccountSync(scope, token) {
  return scope.generation === token.generation && scope.userId === token.userId;
}