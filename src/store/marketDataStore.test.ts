// Mocking dependencies
// Mock the fetch API globally for testing service calls
let mockFetch: jest.Mock;

// Mocking the marketDataService file
jest.mock('../services/marketDataService', () => ({
  fetchMarketData: jest.fn(),
}));

// Mocking the utils/dataProcessing file
jest.mock('../utils/dataProcessing', () => ({
  deduplicateAndSort: jest.fn((data: any[]) => [...data]), // Simple mock: returns data as is
  createWindowedCandles: jest.fn((data: any[], interval: number) => {
    // Basic mock implementation: return dummy candles for testing
    // In a real scenario, this would process data based on interval
    if (!data || data.length === 0) return [];
    return data.map((d: any) => ({
      timestamp: d.timestamp || new Date().toISOString(),
      open: d.open || 100,
      high: d.high || 110,
      low: d.low || 90,
      close: d.close || 105,
      volume: d.volume || 1000,
      percent_change: d.percent_change || 5,
      symbol: d.symbol || 'BTC',
      market_open: d.market_open === undefined ? 1 : d.market_open,
    }));
  }),
}));

// Import the store and mocked functions
import { useMarketDataStore } from './marketDataStore';
import { fetchMarketData } from '../services/marketDataService';
import { deduplicateAndSort, createWindowedCandles } from '../utils/dataProcessing';

// Mock the entire store using the create function structure to control state and actions
// This allows us to mock specific internal functions and control state easily
const mockStoreSetup = (overrideState = {}) => {
  // Create a mock store instance using the actual store logic but with mock implementations
  const initialMocks = {
    fetchMarketData: jest.fn(),
    setRawEvents: jest.fn(),
    setSelectedTimeframe: jest.fn(),
    // Add other internal functions that might need mocking if they were complex
  };

  // Re-implement the store logic with mocked functions and controlled state
  const mockUseMarketDataStore = jest.fn().mockImplementation((selector?: (state: any) => any) => {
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
      fetchData: async () => {
        mockUseMarketDataStore().loading = true;
        mockUseMarketDataStore().error = null;
        try {
          const currentSelectedTimeframe = mockUseMarketDataStore().selectedTimeframe;
          const data = await mockFetchData(currentSelectedTimeframe); // Use the mocked fetch
          mockSetRawEvents(data); // Use the mocked setRawEvents
          mockUseMarketDataStore().lastUpdated = new Date();
          mockUseMarketDataStore().loading = false;
        } catch (error: any) {
          mockUseMarketDataStore().error = error.message;
          mockUseMarketDataStore().loading = false;
        }
      },
      setRawEvents: (events: any[]) => {
        const processedEvents = deduplicateAndSort(events); // Use mocked deduplicateAndSort
        const candles1m = createWindowedCandles(processedEvents, 1); // Use mocked createWindowedCandles
        const candles5m = createWindowedCandles(processedEvents, 5);
        const candles15m = createWindowedCandles(processedEvents, 15);
        const latestCandle = processedEvents[processedEvents.length - 1];
        const marketStatus = latestCandle?.market_open === 1 ? 'Market Open' : 'Market Closed';

        mockUseMarketDataStore().rawEvents = processedEvents;
        mockUseMarketDataStore().candles1m = candles1m;
        mockUseMarketDataStore().candles5m = candles5m;
        mockUseMarketDataStore().candles15m = candles15m;
        mockUseMarketDataStore().marketStatus = marketStatus;
      },
      setSelectedTimeframe: (timeframe: string) => {
        mockUseMarketDataStore().selectedTimeframe = timeframe;
      },
      ...overrideState,
    };
    
    // Simulate updating the store state if necessary for more complex scenarios,
    // but for direct action testing, direct modification of state is often easier in mocks.
    
    if (selector) {
      return selector(state);
    }
    return state;
  });

  // Return the mocked hook and its internal functions for spying
  return { mockUseMarketDataStore, mockFetchData, mockSetRawEvents, initialMocks };
};


describe('useMarketDataStore', () => {
  let mockFetchData: jest.Mock;
  let mockSetRawEvents: jest.Mock;

  beforeEach(() => {
    // Clear mocks before each test
    jest.clearAllMocks();

    // Setup the mocked store and get its mocked functions
    const { mockUseMarketDataStore, mockFetchData: mf, mockSetRawEvents: msre } = mockStoreSetup();
    useMarketDataStore.mockImplementation(mockUseMarketDataStore); // Apply the mock implementation
    mockFetchData = mf;
    mockSetRawEvents = msre;
    
    // Ensure global fetch is mocked if service calls it directly (though we mocked the module)
    mockFetch = jest.fn();
    global.fetch = mockFetch;
  });

  // Test fetchData action
  describe('fetchData', () => {
    test('should fetch data, update rawEvents, and set loading/lastUpdated', async () => {
      const mockRawData = [{ timestamp: '2023-01-01T10:00:00Z', open: 100, high: 105, low: 98, close: 102, volume: 1000, percent_change: 2, symbol: 'BTC', market_open: 1 }];
      mockFetchData.mockResolvedValue(mockRawData); // Mock the service call

      const store = useMarketDataStore(); // Get the mocked store
      await store.fetchData();

      // Check if fetchMarketData was called correctly
      expect(mockFetchData).toHaveBeenCalledTimes(1);
      expect(mockFetchData).toHaveBeenCalledWith(store.selectedTimeframe); // Ensure it calls with the current timeframe

      // Check if setRawEvents was called with the data
      expect(mockSetRawEvents).toHaveBeenCalledTimes(1);
      expect(mockSetRawEvents).toHaveBeenCalledWith(mockRawData);

      // Check state updates
      const updatedStore = useMarketDataStore();
      expect(updatedStore.loading).toBe(false);
      expect(updatedStore.lastUpdated).toBeInstanceOf(Date);
      expect(updatedStore.error).toBeNull();
    });

    test('should handle errors during fetch', async () => {
      const errorMessage = 'Network error';
      mockFetchData.mockRejectedValue(new Error(errorMessage)); // Mock service call to reject

      const store = useMarketDataStore();
      await store.fetchData();

      expect(mockFetchData).toHaveBeenCalledTimes(1);
      expect(store.error).toBe(errorMessage);
      expect(store.loading).toBe(false);
    });
  });

  // Test setRawEvents action
  describe('setRawEvents', () => {
    test('should process and store candles for different timeframes using mocked utils', () => {
      const mockNewEvents = [
        { timestamp: '2023-01-01T10:00:00Z', open: 100, high: 105, low: 98, close: 102, volume: 1000, percent_change: 2, symbol: 'BTC', market_open: 1 },
        { timestamp: '2023-01-01T10:05:00Z', open: 102, high: 103, low: 101, close: 103, volume: 500, percent_change: 1, symbol: 'BTC', market_open: 1 },
      ];
      
      // Set initial state using the mocked store hook
      const store = useMarketDataStore();
      store.setRawEvents([]); // Ensure it starts clean

      // Call setRawEvents
      store.setRawEvents(mockNewEvents);

      // Verify that deduplicateAndSort and createWindowedCandles were called
      expect(deduplicateAndSort).toHaveBeenCalledTimes(1);
      expect(deduplicateAndSort).toHaveBeenCalledWith(mockNewEvents); // Check it's called with the input events

      expect(createWindowedCandles).toHaveBeenCalledTimes(3); // For 1m, 5m, 15m intervals
      expect(createWindowedCandles).toHaveBeenCalledWith(expect.any(Array), 1); // Check call with 1m interval
      expect(createWindowedCandles).toHaveBeenCalledWith(expect.any(Array), 5); // Check call with 5m interval
      expect(createWindowedCandles).toHaveBeenCalledWith(expect.any(Array), 15); // Check call with 15m interval

      // Verify the state updates (based on mock implementation of createWindowedCandles)
      const updatedStore = useMarketDataStore();
      expect(updatedStore.rawEvents).toEqual(mockNewEvents); // Assumes mock returns input if deduplicateAndSort is identity
      expect(updatedStore.candles1m.length).toBeGreaterThan(0);
      expect(updatedStore.candles5m.length).toBeGreaterThan(0);
      expect(updatedStore.candles15m.length).toBeGreaterThan(0);
      expect(updatedStore.marketStatus).toBe('Market Open'); // Based on mock data
    });

    test('should handle empty new events and recompute candles', () => {
        const initialEvents = [{ timestamp: '2023-01-01T10:00:00Z', open: 100, high: 105, low: 98, close: 102, volume: 1000, percent_change: 2, symbol: 'BTC', market_open: 1 }];
        
        const store = useMarketDataStore();
        store.setRawEvents(initialEvents); // Set initial data

        // Call setRawEvents with an empty array
        store.setRawEvents([]);

        // Verify that utils were called again for recomputation based on existing rawEvents
        expect(deduplicateAndSort).toHaveBeenCalledTimes(1); // Called once for the empty array input
        expect(createWindowedCandles).toHaveBeenCalledTimes(3); // Called for each interval based on potentially changed state (even if rawEvents is empty input to setRawEvents, state might be recomputed)
        
        const updatedStore = useMarketDataStore();
        expect(updatedStore.rawEvents).toEqual([]); // Expect rawEvents to be cleared by empty input
        // Ensure candles are recomputed based on existing rawEvents if deduplicateAndSort is identity.
        // If setRawEvents always recomputes candles from the *new* events, then candles should be empty.
        // In the current mock, setRawEvents uses the input 'events' to compute candles.
        // So if input is [], then candles should be empty.
        expect(updatedStore.candles1m).toEqual([]);
        expect(updatedStore.candles5m).toEqual([]);
        expect(updatedStore.candles15m).toEqual([]);
    });
  });

  // Test setSelectedTimeframe action
  describe('setSelectedTimeframe', () => {
    test('should update the selectedTimeframe state', () => {
      const store = useMarketDataStore();
      expect(store.selectedTimeframe).toBe('1m');

      store.setSelectedTimeframe('5m');
      expect(store.selectedTimeframe).toBe('5m');

      store.setSelectedTimeframe('15m');
      expect(store.selectedTimeframe).toBe('15m');
    });
  });
});
