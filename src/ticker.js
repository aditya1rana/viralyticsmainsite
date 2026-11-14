export function initStockTicker() {
  const ticker = document.getElementById('stock-ticker');
  if (!ticker) return;

  const tickerItems = [
    { name: "VIRALYTICS.GG", symbol: "VRLT", price: "NYC DIV", change: "EST. 2026", up: true },
    { name: "VIEWS GENERATED", symbol: "VIEW", price: "50M+", change: "8 CAMPAIGNS", up: true },
    { name: "DISCORD HIVE", symbol: "DSCD", price: "1,000+", change: "MEMBERS", up: true },
    { name: "NETWORK STATUS", symbol: "NETW", price: "ONLINE", change: "24/7 LIVE", up: true },
    { name: "ATTENTION FLOW", symbol: "FLOW", price: "SCALING", change: "FEED SWARM", up: true },
    { name: "DEPLOYMENT ENGINE", symbol: "DEPL", price: "READY", change: "ZERO FRICTION", up: true },
    { name: "PAYOUT PROTOCOL", symbol: "PYMT", price: "DIRECT", change: "AUTOMATED", up: true },
    { name: "WHITELIST FEED", symbol: "WHTL", price: "SECURED", change: "MULTI-CHANNEL", up: true },
    { name: "ALGORITHM HOOKS", symbol: "HOOK", price: "VERIFIED", change: "HIGH RETENTION", up: true }
  ];

  function createTickerItemHTML(item) {
    const changeClass = item.up ? "ticker-green" : "ticker-red";
    const arrow = item.up ? "▲" : "▼";
    return `
      <div class="ticker-item">
        <span class="mono-text" style="color: #fff; font-weight: bold;">${item.name}</span>
        <span class="mono-text" style="color: #555;">[${item.symbol}]</span>
        <span class="mono-text">${item.price}</span>
        <span class="mono-text ${changeClass}">${arrow} ${item.change}</span>
      </div>
    `;
  }

  // Populate list once
  let bandHTML = tickerItems.map(createTickerItemHTML).join("");
  
  // Clone it to ensure seamless wrap-around looping
  ticker.innerHTML = bandHTML + bandHTML;
}
