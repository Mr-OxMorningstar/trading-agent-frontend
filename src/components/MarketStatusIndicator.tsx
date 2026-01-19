import React from 'react';
import { useMarketDataStore } from '../store/marketDataStore';
import type { TickCandle } from '../types/marketData'; // Type-only import

// Helper to get the correct candle data based on timeframe
const getLastCandleForTimeframe = (state: any, timeframe: string): TickCandle | null => {
  let candles: TickCandle[] = [];
  switch (timeframe) {
    case '1m':
      candles = state.candles1m;
      break;
    case '5m':
      candles = state.candles5m;
      break;
    case '15m':
      candles = state.candles15m;
      break;
    default:
      return null;
  }
  return candles.length > 0 ? candles[candles.length - 1] : null;
};

const MarketStatusIndicator: React.FC = () => {
  // Removed unused lastUpdated from destructuring. selectedTimeframe is used in the selector.
  const latestCandle = useMarketDataStore((state) => getLastCandleForTimeframe(state, state.selectedTimeframe));

  if (!latestCandle) {
    return <div className="market-status-indicator text-gray-400">No data available</div>;
  }

  const { open, high, low, close, volume, percent_change, market_open } = latestCandle;

  const marketStatus = market_open === 1 ? 'Market Open' : 'Market Closed';

  return (
    <div className="market-status-indicator bg-gray-800 p-4 rounded-md shadow-lg">
      <div className="flex justify-between items-center mb-2">
        <span className="text-gray-400 text-sm">Market Status:</span>
        <span className={`font-semibold ${market_open === 1 ? 'text-green-400' : 'text-red-400'}`}>
          {marketStatus}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
        <div className="flex justify-between">
          <span className="text-gray-400 text-sm">Open:</span>
          <span className="font-medium">${open.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400 text-sm">High:</span>
          <span className="font-medium">${high.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400 text-sm">Low:</span>
          <span className="font-medium">${low.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400 text-sm">Close:</span>
          <span className="font-medium">${close.toFixed(2)}</span>
        </div>
        <div className="flex justify-between col-span-2">
          <span className="text-gray-400 text-sm">Volume:</span>
          <span className="font-medium">{volume !== null ? volume.toLocaleString() : 'N/A'}</span>
        </div>
        <div className="flex justify-between col-span-2">
          <span className="text-gray-400 text-sm">Change:</span>
          <span className={`font-semibold ${percent_change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {percent_change.toFixed(2)}%
          </span>
        </div>
      </div>
    </div>
  );
};

export default MarketStatusIndicator;
