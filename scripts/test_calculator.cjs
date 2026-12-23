const test = require("node:test");
const assert = require("node:assert/strict");
const calculate = require("../assets/js/campaign-math.js");
const plan = overrides => calculate({
  goal: 500000n, pledge: 5000n, audience: 60n, fixed: 0n, platform: 0n, card: 290n, flat: 30n,
  physical: 10000n, reward: 0n, pack: 0n, local: 0n, foreign: 0n, abroad: 0n, buffer: 0n,
  rate: 753n, taxable: 0n, ...overrides
});
test("legacy gross plans keep the whole-pledge target and zero platform commission", () => {
  const p = plan({});
  assert.deepEqual([p.needed, p.more, p.net, p.atGoal, p.netGoal], [100n, 40n, 289500n, 482500n, 520000n]);
  assert.equal(p.commission, 0n);
  assert.equal(p.exampleFee, 15000n);
  assert.equal(plan({ goal: 500001n }).needed, 101n);
});
test("international and domestic rewards, tax reserves, fees and overhead balance", () => {
  const p = plan({ pledge: 10000n, goal: 1500000n, physical: 5000n, reward: 1000n,
    pack: 200n, local: 600n, foreign: 1400n, abroad: 2500n, buffer: 1000n, taxable: 5000n,
    platform: 500n, fixed: 10000n });
  assert.deepEqual([p.packages, p.making, p.packing, p.postage, p.reserve], [30n,30000n,6000n,24000n,6000n]);
  assert.deepEqual([p.fees, p.commission, p.taxes, p.net], [19200n,30000n,22620n,452180n]);
  assert.equal(p.netGoal, 1970000n);
  assert.equal(p.costs, p.making + p.packing + p.postage + p.reserve + p.overhead + p.commission + p.fees + p.taxes);
  assert.ok(p.netGoalCount * p.unit - p.overhead >= 1500000n);
  assert.ok((p.netGoalCount - 1n) * p.unit - p.overhead < 1500000n);
});
test("no packages or pledges, zero margin and losses stay explicit", () => {
  assert.equal(plan({ physical: 0n, reward: 200n, local: 999n }).postage, 0n);
  assert.equal(plan({ audience: 0n, fixed: 495n }).net, -495n);
  assert.equal(plan({ reward: 4825n }).netGoal, null);
  assert.equal(plan({ reward: 5000n }).net, -10500n);
  assert.equal(plan({ pledge: 1n }).netGoal, null);
});
test("large inputs retain cent precision", () => {
  const p = plan({ audience: 10000000n, pledge: 99999999n, platform: 500n, taxable: 10000n });
  assert.equal(p.gross,999999990000000n);
  assert.equal(p.gross,p.net+p.costs);
});
