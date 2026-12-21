import { test } from "node:test";
import assert from "node:assert/strict";
import { canClearPendingWrite } from "../../../../lib/card-sync/src/index.ts";

test("a push clears the dirty flag only when its revision is still current", () => {
  assert.equal(canClearPendingWrite(11, 11), true);
  assert.equal(canClearPendingWrite(11, 12), false);
});

test("an answer entered during a PUT remains pending for the next poll", () => {
  let revision = 11;
  let pendingWrite = true;
  const pushRevision = revision;

  revision++;
  if (canClearPendingWrite(pushRevision, revision)) pendingWrite = false;
  assert.equal(pendingWrite, true);

  const nextPushRevision = revision;
  if (canClearPendingWrite(nextPushRevision, revision)) pendingWrite = false;
  assert.equal(pendingWrite, false);
});
