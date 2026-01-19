import { useEffect, useRef } from 'react';
import { useMarketDataStore } from '../store/marketDataStore';

const POLLING_INTERVAL = 75000; // 75 seconds

export const useMarketDataPolling = () => {
  const { fetchData, loading } = useMarketDataStore();
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    const poll = async () => {
      if (!loading) {
        await fetchData();
      }
    };

    // Initial fetch
    poll();

    // Set up interval
    intervalRef.current = window.setInterval(poll, POLLING_INTERVAL);

    // Cleanup on unmount
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [fetchData, loading]);
};
