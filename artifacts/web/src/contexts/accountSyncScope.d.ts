export type AccountSyncToken = {
  generation: number;
  userId: string | undefined;
};

export type AccountSyncScope = AccountSyncToken;

export function createAccountSyncScope(): AccountSyncScope;
export function beginAccountSync(
  scope: AccountSyncScope,
  userId: string | undefined,
): AccountSyncToken;
export function isCurrentAccountSync(
  scope: AccountSyncScope,
  token: AccountSyncToken,
): boolean;