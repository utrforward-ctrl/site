import assert from "node:assert/strict";
import test from "node:test";
import {
  beginAccountSync,
  createAccountSyncScope,
  isCurrentAccountSync,
} from "./accountSyncScope.js";

const userACard = {
  id: "card-user-a",
  front: "A private question",
  back: "A private answer",
};
const userBCard = {
  id: "card-user-b",
  front: "B private question",
  back: "B private answer",
};

test("stale initial loads and later polls cannot cross accounts", async () => {
  const scope = createAccountSyncScope();
  let visibleCards = [];

  const userAToken = beginAccountSync(scope, "user-a");
  const delayedUserALoad = Promise.resolve([userACard]);

  const userBToken = beginAccountSync(scope, "user-b");
  visibleCards = [];
  const userBLoad = await Promise.resolve([userBCard]);
  if (isCurrentAccountSync(scope, userBToken)) visibleCards = userBLoad;

  const userALoad = await delayedUserALoad;
  if (isCurrentAccountSync(scope, userAToken)) visibleCards = userALoad;

  assert.deepEqual(visibleCards, [userBCard]);
  assert.equal(visibleCards.some(card => card.id === userACard.id), false);
  assert.equal(visibleCards.some(card => card.front === userACard.front), false);

  const userBPoll = await Promise.resolve([userBCard]);
  if (isCurrentAccountSync(scope, userBToken)) visibleCards = userBPoll;

  assert.deepEqual(visibleCards.map(({ id, front, back }) => ({ id, front, back })), [
    { id: userBCard.id, front: userBCard.front, back: userBCard.back },
  ]);
});