const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');

function setup() {
  const values = new Map(), window = {};
  const localStorage = {
    key(i) { return [...values.keys()][i]; },
    get length() { return values.size; },
    getItem(k) { return values.get(k) ?? null; },
    setItem(k, v) { values.set(k, String(v)); },
  };
  vm.runInNewContext(readFileSync(join(__dirname, '../public/js/talents.js'), 'utf8'),
    {window, localStorage, navigator: {}});
  return {values, localStorage, ...window.TIN_TALENTS};
}

test('existing receipts survive and checking then finishing credits only the difference', () => {
  const {credit, wallet, values, units} = setup();
  values.set('tin_reward_older', '12');
  values.set('tin_reward_invalid', '-5');
  values.set('tin_hist', '{}');
  assert.equal(credit('practice',1), 1);
  assert.equal(credit('practice',2), 1);
  assert.equal(credit('practice',2), 0);
  assert.equal(credit('practice',1), 0);
  assert.equal(credit('practice',5), 3);
  assert.equal(credit('contest',0), 0);
  assert.equal(wallet().balance, 17);
  assert.equal(units({sec:'mt'}, {pts:6,max:10}), 3);
  assert.equal(units({sec:'ms'}, {pts:0,max:5}), 0);
  assert.equal(units({sec:'mc'}, {pts:4,max:4}), 1);
});

test('each house can be bought once and only after the previous district is complete', async () => {
  const {credit, wallet, build, houses} = setup();
  assert.equal(await build(1), false);
  assert.equal(await build(25), false);
  credit('history',780);
  assert.equal(await build(9), false);
  assert.equal(await build(17), false);
  for (const id of [8,2,1,7,5,4,6,3]) assert.ok(await build(id));
  assert.equal(wallet().balance,600);
  assert.equal(wallet().level,1);
  assert.equal(await build(1),false);
  assert.equal(await build(17),false);
  for (const id of [11,10,9,12,16,13,14,15]) assert.ok(await build(id));
  assert.equal(wallet().balance,340);
  assert.equal(wallet().level,2);
  for(let i=17;i<24;i++) assert.ok(await build(i));
  assert.equal(wallet().count, houses.length-1);
  assert.equal(wallet().balance,60);
  assert.ok(await build(24));
  assert.equal(wallet().count,24);
  assert.equal(wallet().balance,0);
  assert.equal(wallet().spent,780);
  assert.equal(await build(24),false);
});

test('a failed save never charges the player or grants a house', async () => {
  const {credit, wallet, build, localStorage} = setup();
  credit('test',5);
  localStorage.setItem = () => { throw Error('quota'); };
  assert.equal(await build(1),null);
  assert.equal(wallet().count,0);
  assert.equal(wallet().balance,5);
});
