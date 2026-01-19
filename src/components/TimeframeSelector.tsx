import React from 'react';
import { useMarketDataStore } from '../store/marketDataStore';

const TimeframeSelector: React.FC = () => {
  const { selectedTimeframe, setSelectedTimeframe } = useMarketDataStore();

  const timeframes = ['1m', '5m', '15m'];

  return (
    <div className="timeframe-selector">
      {timeframes.map((tf) => (
        <button
          key={tf}
          className={`timeframe-button ${selectedTimeframe === tf ? 'active' : ''}`}
          onClick={() => setSelectedTimeframe(tf as '1m' | '5m' | '15m')}
        >
          {tf}
        </button>
      ))}
    </div>
  );
};

export default TimeframeSelector;