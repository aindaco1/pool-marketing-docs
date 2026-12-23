// Amounts in cents, rates in basis points. Round weighted costs once per backer
// so net, runway and the itemized breakdown always agree, even for small gifts.
function campaignPlan(x) {
  const round = (amount, divisor = 10000n) => (amount + divisor / 2n) / divisor;
  const ceil = (amount, divisor) => (amount + divisor - 1n) / divisor;
  const count = x.audience;
  const needed = ceil(x.goal, x.pledge);
  const shipped = x.physical;
  const production = round(x.reward * shipped);
  const packing = round(x.pack * shipped);
  const postage = round(shipped * (x.local * (10000n - x.abroad) + x.foreign * x.abroad), 100000000n);
  const processing = round(x.pledge * x.card) + x.flat;
  const platform = round(x.pledge * x.platform);
  const tax = round(x.pledge * x.taxable * x.rate, 100000000n);
  const reserve = round((production + packing + postage) * x.buffer);
  const unit = x.pledge - processing - platform - production - packing - postage - tax - reserve;
  const gross = count * x.pledge;
  const net = unit * count - x.fixed;
  const netGoalCount = unit > 0n ? ceil(x.goal + x.fixed, unit) : null;
  return {
    needed, gross, net, unit, netGoalCount,
    netGoal: netGoalCount === null ? null : netGoalCount * x.pledge,
    gap: gross < x.goal ? x.goal - gross : 0n,
    more: count < needed ? needed - count : 0n,
    atGoal: needed * unit - x.fixed,
    packages: round(shipped * count),
    making: production * count, packing: packing * count, postage: postage * count,
    fees: processing * count, commission: platform * count, taxes: tax * count,
    reserve: reserve * count, overhead: x.fixed, costs: gross - net,
    exampleFee: round(x.pledge * 500n) * count
  };
}
if (typeof module !== 'undefined') module.exports = campaignPlan;
