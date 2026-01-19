import { TickCandle } from '../types/marketData';

export const deduplicateAndSort = (candles: TickCandle[]): TickCandle[] => {
  const seen = new Set<string>();
  const uniqueCandles = candles.filter(candle => {
    const compositeKey = `${candle.timestamp}|${candle.symbol}`;
    if (seen.has(compositeKey)) {
      return false;
    }
    seen.add(compositeKey);
    return true;
  });

  return uniqueCandles.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
};

const createCandleFromWindow = (window: TickCandle[], symbol: string): TickCandle => {
    const first = window[0];
    const last = window[window.length - 1];
    const high = Math.max(...window.map(c => c.high));
    const low = Math.min(...window.map(c => c.low));
    const open = first.open;
    const close = last.close;
    const percent_change = ((close - open) / open) * 100;
  
    return {
      timestamp: first.timestamp,
      open,
      high,
      low,
      close,
      volume: window.reduce((acc, c) => acc + (c.volume || 0), 0),
      percent_change,
      symbol,
      market_open: last.market_open,
    };
  };

export const createWindowedCandles = (candles: TickCandle[], timeframe: number): TickCandle[] => {
    const windows: { [key: string]: TickCandle[] } = {};
  
    candles.forEach(candle => {
      const windowTime = new Date(new Date(candle.timestamp).getTime() - (new Date(candle.timestamp).getTime() % (timeframe * 60000)));
      const key = `${windowTime.toISOString()}|${candle.symbol}`;
  
      if (!windows[key]) {
        windows[key] = [];
      }
      windows[key].push(candle);
    });
  
    return Object.entries(windows).map(([key, window]) => {
        const symbol = key.split('|')[1];
        return createCandleFromWindow(window, symbol)
    });
  };
  
