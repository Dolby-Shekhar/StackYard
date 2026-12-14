import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextStatuses } from './orderStatus';

test('shipped orders can only be delivered', () => {
  assert.deepEqual(nextStatuses('shipped'), ['delivered']);
});

test('finished orders cannot change', () => {
  assert.deepEqual(nextStatuses('delivered'), []);
  assert.deepEqual(nextStatuses('cancelled'), []);
});
