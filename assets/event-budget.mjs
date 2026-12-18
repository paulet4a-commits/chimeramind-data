export const usd = amount => '$' + amount.toLocaleString('en-US', {
    minimumFractionDigits:2, maximumFractionDigits:9, useGrouping:true
});
export function estimate(prices, quantities) {
    if (!prices.length || prices.length !== quantities.length ||
        !prices.every(p => Number.isFinite(p) && p >= 0) ||
        !quantities.every(q => Number.isSafeInteger(q) && q >= 0 && q <= 1000000)) return null;
    // Catalog amounts are expressed to at most nine decimal places.
    let nanos = 0n;
    for (const [i, rate] of prices.entries()) {
        nanos += BigInt(Math.round(rate * 1e9)) * BigInt(quantities[i]);
    }
    return Number(nanos) / 1e9;
}
if (typeof document !== 'undefined') {
    for (const box of document.querySelectorAll('[data-event-budget]')) {
        const inputs = [...box.querySelectorAll('input[data-rate]')];
        const prices = inputs.map(x => Number(x.dataset.rate));
        const render = () => {
            const total = estimate(prices, inputs.map(x => x.validity.valid ? x.valueAsNumber : NaN));
            box.querySelector('output').textContent = total == null
                ? 'Check the counts below.' : usd(total);
        };
        box.addEventListener('input',render);
        box.querySelector('[data-counts]').hidden = false;
        render();
    }
}
