import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createShareText, drawWeighted } from "../js/fortunes.js";

const fortunes = JSON.parse(
  await readFile(new URL("../data/fortunes.json", import.meta.url), "utf8"),
);
const expectedReadings = [
  "願いごと",
  "人との縁",
  "仕事・学び",
  "健康",
  "金運",
];
const expectedFocuses = ["connection", "challenge", "care"];

test("weighted draw respects the first and last interval", () => {
  assert.equal(drawWeighted(fortunes, () => 0), fortunes[0]);
  assert.equal(drawWeighted(fortunes, () => 0.999999), fortunes.at(-1));
});

test("every fortune has concise readings and a relevant next step", () => {
  assert.ok(fortunes.length >= 6);
  assert.equal(fortunes.reduce((total, fortune) => total + fortune.weight, 0), 100);
  for (const fortune of fortunes) {
    assert.deepEqual(fortune.readings.map(({ label }) => label), expectedReadings);
    assert.ok(fortune.readings.every(({ message }) => typeof message === "string" && message.length > 0));
    for (const focus of expectedFocuses) {
      assert.equal(typeof fortune.actions[focus], "string");
      assert.ok(fortune.actions[focus].length > 0);
    }
  }
});

test("shared post includes the fortune and selected action", () => {
  const fortune = fortunes[0];
  const post = createShareText(fortune, fortune.actions.connection);
  assert.ok(post.includes(fortune.message));
  assert.ok(post.includes(fortune.actions.connection));
  assert.ok(post.includes("#初みくじ"));
});

test("invalid random values and empty weighted data fail explicitly", () => {
  assert.throws(() => drawWeighted([], () => 0), /データがありません/);
  assert.throws(() => drawWeighted(fortunes, () => 1), /0以上1未満/);
});
