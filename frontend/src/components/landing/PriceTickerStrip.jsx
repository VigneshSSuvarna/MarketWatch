const TICKER_SAMPLES = [
  { commodity: 'Tomato', mandi: 'Bangalore', price: '₹32/kg', delta: '+2.4%', up: true },
  { commodity: 'Onion', mandi: 'Hyderabad', price: '₹28/kg', delta: '+3.2%', up: true },
  { commodity: 'Potato', mandi: 'Mysore', price: '₹22/kg', delta: '-1.1%', up: false },
  { commodity: 'Chilli', mandi: 'Chennai', price: '₹64/kg', delta: '+1.8%', up: true },
  { commodity: 'Brinjal', mandi: 'Chennai', price: '₹36/kg', delta: '+4.0%', up: true },
  { commodity: 'Cabbage', mandi: 'Mysore', price: '₹19/kg', delta: '-0.9%', up: false },
  { commodity: 'Carrot', mandi: 'Bangalore', price: '₹42/kg', delta: '+1.5%', up: true },
  { commodity: 'Wheat', mandi: 'Hyderabad', price: '₹2,640/qtl', delta: '+0.8%', up: true },
];

export default function PriceTickerStrip() {
  const items = [...TICKER_SAMPLES, ...TICKER_SAMPLES];

  return (
    <section
      aria-label="Sample mandi price ticker"
      className="relative z-10 border-y border-line bg-surface-subtle/75 backdrop-blur-sm py-3"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 flex items-center gap-4">
        <span className="shrink-0 text-[10px] font-mono uppercase tracking-[0.18em] text-ink-muted border border-line rounded-full px-2.5 py-0.5 bg-surface/60">
          Sample data
        </span>

        <div className="mw-marquee-wrapper flex-1 overflow-hidden">
          <div className="mw-marquee-track gap-3 text-xs font-mono tabular-nums">
            {items.map((item, idx) => (
              <span
                key={`${item.commodity}-${item.mandi}-${idx}`}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-line bg-surface/80 px-3.5 py-1 text-ink-secondary"
              >
                <span className="font-sans font-medium text-ink">{item.commodity}</span>
                <span className="text-ink-muted">· {item.mandi}</span>
                <span className="text-ink">{item.price}</span>
                <span className={item.up ? 'text-up' : 'text-down'}>
                  {item.up ? '▲' : '▼'} {item.delta.replace(/^[+-]/, '')}
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
