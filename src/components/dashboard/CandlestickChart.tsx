import { useEffect, useRef } from 'react';
import { createChart, ColorType, CandlestickSeries, LineSeries } from 'lightweight-charts';

const generateCandles = (count: number) => {
  const data = [];
  let open = 1.0840;
  const now = Math.floor(Date.now() / 1000);
  const interval = 300; // 5min

  for (let i = 0; i < count; i++) {
    const close = open + (Math.random() - 0.48) * 0.002;
    const high = Math.max(open, close) + Math.random() * 0.001;
    const low = Math.min(open, close) - Math.random() * 0.001;

    data.push({
      time: (now - (count - i) * interval) as any,
      open: parseFloat(open.toFixed(5)),
      high: parseFloat(high.toFixed(5)),
      low: parseFloat(low.toFixed(5)),
      close: parseFloat(close.toFixed(5)),
    });
    open = close;
  }
  return data;
};

const CandlestickChart = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: 'hsl(215, 15%, 50%)',
        fontSize: 10,
      },
      grid: {
        vertLines: { color: 'hsl(220, 16%, 14%)' },
        horzLines: { color: 'hsl(220, 16%, 14%)' },
      },
      width: containerRef.current.clientWidth,
      height: 300,
      crosshair: {
        vertLine: { color: 'hsl(142, 70%, 45%)', width: 1, style: 2 },
        horzLine: { color: 'hsl(142, 70%, 45%)', width: 1, style: 2 },
      },
      timeScale: {
        borderColor: 'hsl(220, 16%, 18%)',
        timeVisible: true,
      },
      rightPriceScale: { borderColor: 'hsl(220, 16%, 18%)' },
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: 'hsl(142, 70%, 45%)',
      downColor: 'hsl(0, 72%, 51%)',
      borderUpColor: 'hsl(142, 70%, 45%)',
      borderDownColor: 'hsl(0, 72%, 51%)',
      wickUpColor: 'hsl(142, 70%, 50%)',
      wickDownColor: 'hsl(0, 72%, 55%)',
    });

    const candles = generateCandles(100);
    candleSeries.setData(candles);

    // Trade markers as a line
    const tradeLevel = candles[candles.length - 20]?.close || 1.084;
    const tradeLine = chart.addSeries(LineSeries, {
      color: 'hsl(38, 92%, 50%)',
      lineWidth: 1,
      lineStyle: 2,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });
    tradeLine.setData(candles.slice(-25).map(c => ({ time: c.time, value: tradeLevel })));

    const handleResize = () => {
      if (containerRef.current) chart.applyOptions({ width: containerRef.current.clientWidth });
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, []);

  return (
    <div className="panel-gradient rounded-lg border border-border p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-foreground">EURUSD — M5</h3>
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1"><span className="w-2 h-0.5 bg-warning rounded" /> Open Trade</span>
        </div>
      </div>
      <div ref={containerRef} />
    </div>
  );
};

export default CandlestickChart;
