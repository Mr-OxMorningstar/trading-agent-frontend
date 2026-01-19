// Mock the fetch API globally for testing
// In a real Jest setup, you might use jest.mock('node-fetch') or similar
// For this example, we'll assume a global fetch mock is sufficient for simulation.
// Note: In a real environment, you'd likely use Jest's built-in mocking capabilities.
let fetchMock: jest.Mock;

// Helper to get the last candle data for the selected timeframe
const getLastCandleForTimeframe = (state: any, timeframe: string): any => {
  let candles: any[] = [];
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

// Mocking the store and its functions for tests that depend on it
const mockMarketDataStore = (overrideState = {}) => {
  const state = {
    rawEvents: [],
    candles1m: [],
    candles5m: [],
    candles15m: [],
    selectedTimeframe: '1m',
    lastUpdated: null,
    marketStatus: 'Market Closed',
    loading: false,
    error: null,
    fetchData: jest.fn(),
    setRawEvents: jest.fn(),
    setSelectedTimeframe: jest.fn(),
    ...overrideState,
  };
  // Mocking the hook and returning a selector function that mimics the store's behavior
  const useMarketDataStore = jest.fn().mockImplementation((selector?: (state: any) => any) => {
    if (selector) {
      return selector(state);
    }
    return state; // Return the whole state if no selector
  });
  return { useMarketDataStore, state };
};


// Mocking the marketDataService file for tests that depend on it
jest.mock('./marketDataService', () => ({
  fetchMarketData: jest.fn(),
}));

// Dynamically import the mocked fetchMarketData
const { fetchMarketData } = require('./marketDataService');

describe('marketDataService', () => {
  beforeEach(() => {
    // Reset all mocks before each test
    jest.clearAllMocks();
    // Re-mock fetch for each test if it's being mocked directly
    if (typeof fetch === 'undefined') {
      // Define fetch if it's not globally available (e.g., in some Node environments without polyfills)
      global.fetch = require('node-fetch');
    }
    fetchMock = jest.fn();
    global.fetch = fetchMock;
  });

  test('should fetch market data for a given timeframe', async () => {
    const mockTimeframe = '1m';
    const mockApiResponse = [
      {
        timestamp: '2023-01-01T10:00:00Z',
        open: 100,
        high: 105,
        low: 98,
        close: 102,
        volume: 1000,
        percent_change: 2,
        symbol: 'BTC',
        market_open: 1,
      },
      {
        timestamp: '2023-01-01T10:01:00Z',
        open: 102,
        high: 103,
        low: 101,
        close: 103,
        volume: 500,
        percent_change: 1,
        symbol: 'BTC',
        market_open: 1,
      },
    ];

    // Mock fetch to return a successful response
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => mockApiResponse,
    });

    const data = await fetchMarketData(mockTimeframe);

    // Assert that fetch was called with the correct URL
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:5678/webhook/65fe5cba-6752-491c-8bb1-8ffdc2b1848f?timeframe=1m');

    // Assert that the returned data is correct
    expect(data).toEqual(mockApiResponse);
  });

  test('should throw an error if fetch fails', async () => {
    const mockTimeframe = '5m';

    // Mock fetch to return an error response
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
    });

    await expect(fetchMarketData(mockTimeframe)).rejects.toThrow('Failed to fetch market data for timeframe 5m');

    // Assert that fetch was called
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:5678/webhook/65fe5cba-6752-491c-8bb1-8ffdc2b1848f?timeframe=5m');
  });

  test('should throw an error if json parsing fails', async () => {
    const mockTimeframe = '15m';

    // Mock fetch to return a response with invalid JSON
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => { throw new Error('Invalid JSON'); },
    });

    await expect(fetchMarketData(mockTimeframe)).rejects.toThrow('Invalid JSON');

    // Assert that fetch was called
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:5678/webhook/65fe5cba-6752-491c-8bb1-8ffdc2b1848f?timeframe=15m');
  });
});
