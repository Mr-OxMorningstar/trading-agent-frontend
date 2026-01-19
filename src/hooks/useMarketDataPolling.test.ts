// Mocking the store and its actions
jest.mock('../store/marketDataStore', () => ({
  useMarketDataStore: jest.fn(),
}));

// Import the hook and the mocked store
import { useMarketDataStore } from '../store/marketDataStore';
import { useMarketDataPolling } from './useMarketDataPolling';

// Mocking global timer functions for testing
let mockIntervalId: NodeJS.Timeout | null = null;
let mockSetIntervalCallback: (() => void) | null = null;

const mockSetInterval = jest.fn((callback: () => void, delay?: number) => {
  mockIntervalId = setTimeout(callback, delay) as any; // Use setTimeout for mock, cast to NodeJS.Timeout
  mockSetIntervalCallback = callback; // Store callback for manual invocation
  return mockIntervalId;
});
const mockClearInterval = jest.fn((id: NodeJS.Timeout | null) => {
  if (id !== null) {
    clearTimeout(id as any); // Use clearTimeout for mock
  }
  mockIntervalId = null; // Reset mock interval ID
});

// Capture original timer functions to restore them later
const originalSetInterval = window.setInterval;
const originalClearInterval = window.clearInterval;

describe('useMarketDataPolling', () => {
  beforeAll(() => {
    // Replace global setInterval and clearInterval with mocks
    // Note: In a real Jest environment, jest.useFakeTimers() is preferred.
    window.setInterval = mockSetInterval as any;
    window.clearInterval = mockClearInterval as any;
  });

  afterAll(() => {
    // Restore original timer functions
    window.setInterval = originalSetInterval;
    window.clearInterval = originalClearInterval;
  });

  beforeEach(() => {
    // Reset all mocks before each test
    jest.clearAllMocks();
    mockIntervalId = null;
    mockSetIntervalCallback = null;

    // Mock the useMarketDataStore hook to return a controlled store object
    const mockFetchData = jest.fn();
    const mockStore = {
      fetchData: mockFetchData,
      loading: false, // Assume not loading initially for most tests
    };
    (useMarketDataStore as jest.Mock).mockReturnValue(mockStore);
  });

  test('should call fetchData initially on mount', () => {
    useMarketDataPolling(); // Mount the hook

    // Verify that fetchData was called once immediately
    expect(useMarketDataStore().fetchData).toHaveBeenCalledTimes(1);
  });

  test('should call fetchData periodically', () => {
    useMarketDataPolling(); // Mount the hook

    // Simulate the interval firing.
    // In a real Jest setup, you'd use jest.advanceTimersByTime(delay).
    // Here, we manually invoke the callback captured by the mock.
    if (mockSetIntervalCallback) {
      mockSetIntervalCallback(); // Simulate first interval firing
      mockSetIntervalCallback(); // Simulate second interval firing
    }

    // fetchData should have been called 1 (initial) + 2 (intervals) = 3 times
    expect(useMarketDataStore().fetchData).toHaveBeenCalledTimes(3);
  });

  test('should not poll if loading state is true', () => {
    // Configure the mock store to return loading: true
    const mockFetchData = jest.fn();
    const mockStore = {
      fetchData: mockFetchData,
      loading: true, // Simulate loading state
    };
    (useMarketDataStore as jest.Mock).mockReturnValue(mockStore);

    useMarketDataPolling(); // Mount the hook

    // fetchData should still be called once initially
    expect(mockFetchData).toHaveBeenCalledTimes(1);

    // Simulate interval firing while loading
    if (mockSetIntervalCallback) {
      mockSetIntervalCallback();
    }

    // fetchData should NOT be called again if loading is true
    expect(mockFetchData).toHaveBeenCalledTimes(1);
  });

  test('should clear the interval on unmount', () => {
    let cleanupFunction: (() => void) | null = null;

    // Mock React.useEffect to capture the cleanup function returned by the hook's useEffect
    // This is a simplified approach to capturing cleanup; Jest's fake timers handle this more directly.
    const originalUseEffect = React.useEffect;
    React.useEffect = jest.fn((callback, deps) => {
      // We are interested in the effect that sets up the interval (likely with an empty dependency array)
      if (deps && deps.length === 0) {
        // Execute the effect to get the cleanup function
        cleanupFunction = callback();
      }
      // Call the original useEffect for any other potential effects if needed
      return originalUseEffect(callback, deps);
    });

    useMarketDataPolling(); // Mount the hook

    // Ensure interval was set and an ID was returned
    expect(mockSetInterval).toHaveBeenCalledTimes(1);
    expect(mockIntervalId).not.toBeNull();

    // Simulate component unmount by calling the captured cleanup function
    if (cleanupFunction) {
      cleanupFunction();
    }

    // Check if clearInterval was called with the correct interval ID
    expect(mockClearInterval).toHaveBeenCalledTimes(1);
    expect(mockClearInterval).toHaveBeenCalledWith(mockIntervalId);

    // Restore original useEffect
    React.useEffect = originalUseEffect;
  });
});
