import { describe, test } from "node:test";
import assert from "node:assert/strict";
import validator from "../src/validators.js";
import { Commands, Directions } from "../src/constants.js";
let xFunc = validator.x;
let yFunc = validator.y;
let fFunc = validator.f;
let cmdFunc = validator.cmd;
describe("validator testCases", () => {
  describe("x validator", () => {
    test("given an invalid type returns false", () => {
      const expected = false;
      const xValues = [undefined, null, NaN, "string", {}, [], Infinity, 2.5];
      xValues.forEach((x) => {
        const actual = xFunc(x);
        assert.deepEqual(actual, expected);
      });
    });
    test("given an out of range value returns false", () => {
      const expected = false;
      const xValues = [-1, 6];
      xValues.forEach((x) => {
        const actual = xFunc(x);
        assert.deepEqual(actual, expected);
      });
    });
    test("given a correct type and value returns true", () => {
      const expected = true;
      const xValues = [0, 1, 2, 3, 4, 5];
      xValues.forEach((x) => {
        const actual = xFunc(x);
        assert.deepEqual(actual, expected);
      });
    });
  });
  describe("y validator", () => {
    test("given an invalid type returns false", () => {
      const expected = false;
      const yValues = [undefined, null, NaN, "string", {}, [], Infinity, 4.2];
      yValues.forEach((y) => {
        const actual = yFunc(y);
        assert.deepEqual(actual, expected);
      });
    });
    test("given an out of range value returns false", () => {
      const expected = false;
      const yValues = [-1, 6];
      yValues.forEach((y) => {
        const actual = yFunc(y);
        assert.deepEqual(actual, expected);
      });
    });
    test("given a correct type and value returns true", () => {
      const expected = true;
      const yValues = [0, 1, 2, 3, 4, 5];
      yValues.forEach((y) => {
        const actual = yFunc(y);
        assert.deepEqual(actual, expected);
      });
    });
  });
  describe("f validator", () => {
    test("given an invalid type returns false", () => {
      const expected = false;
      const fValues = [undefined, null, NaN, 123, {}, []];
      fValues.forEach((f) => {
        const actual = fFunc(f);
        assert.deepEqual(actual, expected);
      });
    });
    test("given a value not within the Directions list returns false", () => {
      const expected = false;
      const actual = fFunc("wrongValue");
      assert.deepEqual(actual, expected);
    });
    test("given a correct type and value within the Directions list returns true", () => {
      const expected = true;
      Directions.forEach((f) => {
        const actual = fFunc(f);
        assert.deepEqual(actual, expected);
      });
    });
  });
  describe("cmd validator", () => {
    test("given an invalid type returns false", () => {
      const expected = false;
      const cmdValues = [undefined, null, NaN, 123, {}, []];
      cmdValues.forEach((cmd) => {
        const actual = cmdFunc(cmd);
        assert.deepEqual(actual, expected);
      });
    });
    test("given a value not within the Commands list returns false", () => {
      const expected = false;
      const actual = cmdFunc("report");
      assert.deepEqual(actual, expected);
    });
    test("given a correct type and value within the Commands list returns true", () => {
      const expected = true;
      Commands.forEach((f) => {
        const actual = cmdFunc(f);
        assert.deepEqual(actual, expected);
      });
    });
  });
});
