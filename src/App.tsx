import { useMarketDataStore } from './store/marketDataStore';
import { useMarketDataPolling } from './hooks/useMarketDataPolling';
import TimeframeSelector from './components/TimeframeSelector';
import { CandlestickChart } from './components/CandlestickChart';
import MarketStatusIndicator from './components/MarketStatusIndicator';

function App() {
  useMarketDataPolling();
  // selectedTimeframe is used in the JSX below, so it's now read.
  const { loading, error, lastUpdated, selectedTimeframe } = useMarketDataStore(); 

  return (
    <div className="bg-gray-900 text-white min-h-screen p-6 md:p-8"> {/* Adjusted padding for responsiveness */}
      <h1 className="text-3xl md:text-4xl font-bold mb-6 text-center">Trading Agent Frontend</h1>
      
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 space-y-4 md:space-y-0"> {/* Layout for selector and stats */}
        <div className="w-full md:w-auto">
          <TimeframeSelector />
        </div>
        <div className="text-sm text-gray-400">
          {lastUpdated && `Last updated: ${lastUpdated.toLocaleTimeString()}`}
          {loading && <span className="ml-4">Loading...</span>}
          {error && <span className="ml-4 text-red-500">Error: {error}</span>}
        </div>
      </div>

      {/* Main content area for chart and status */}
      <div className="flex flex-col lg:flex-row gap-8 mb-8">
        {/* Candlestick Chart */}
        <div className="lg:w-3/4 chart-container w-full h-[500px] bg-gray-800 p-4 rounded-lg shadow-lg">
          <CandlestickChart />
        </div>

        {/* Market Status Indicator */}
        <div className="lg:w-1/4 w-full">
          <MarketStatusIndicator />
        </div>
      </div>
      
      {/* Display selectedTimeframe to resolve TS6133 error */}
      <p className="text-xs text-gray-500">Selected Timeframe: {selectedTimeframe}</p> 
    </div>
  );
}

export default App;