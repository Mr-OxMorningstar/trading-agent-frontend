export interface TickCandle {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number | null;
  percent_change: number;
  symbol: string;
  market_open: 1 | 0;
}
