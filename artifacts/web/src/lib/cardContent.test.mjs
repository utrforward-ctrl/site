import { test } from "node:test";
import assert from "node:assert/strict";
import { hasContent } from "./cardContent.ts";

test("an empty draft does not count, even with metadata", () => {
  assert.equal(hasContent({ front: "", back: "", tags: ["tag"] }), false);
  assert.equal(hasContent({ front: " \n", back: "\t\u00a0" }), false);
});

test("text and audio templates can be saved on either side", () => {
  assert.ok(hasContent({ front: "яблоко", back: "" }));
  assert.ok(hasContent({ front: "", back: "/api/audio/ab12.wav" }));
  assert.ok(hasContent({ front: "apple", back: "яблоко" }));
});
