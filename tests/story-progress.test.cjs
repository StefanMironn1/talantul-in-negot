const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');

const window = { TIN: { CATS: ['p', 'c23'].map(id => ({ id, tests: 35 })) } };
vm.runInNewContext(readFileSync(join(__dirname, '../public/js/story-progress.js'), 'utf8'), {window});
const {fromHistory} = window.TIN_STORY;

test('one chapter at the start, then a new one at 1, 5, 10 and 20 completed tests', () => {
  const history = {};
  for (let count = 0; count <= 35; count++) {
    if (count) history['p:' + count] = {tries: 1, best: 0};
    const book = fromHistory(history);
    const expected = [0, 1, 5, 10, 20].filter(threshold => count >= threshold).length;
    assert.equal(book.unlocked, expected);
    assert.equal(book.latest.title, ['Plecarea', 'Negoțul', 'Groapa', 'Socoteala', 'Rândul tău'][expected - 1]);
    assert.equal(book.remaining, expected === 5 ? 0 : [0, 1, 5, 10, 20][expected] - count);
  }
});

test('same number in a different category counts, repeats and verse exercises do not', () => {
  const history = Object.freeze({
    'p:1': {tries: 12, best: 95}, 'c23:1': {tries: 1, best: 40},
    'p:v1': {best: 90}, 'unknown:1': {}, 'p:0': {}, 'p:36': {}, 'c23:01': {}, 'p:12': null,
  });
  assert.equal(fromHistory(history).completed, 2);
  assert.equal(fromHistory(history).remaining, 3);
  assert.equal(fromHistory(null).unlocked, 1);
});
