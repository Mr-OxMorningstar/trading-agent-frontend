import { create } from 'zustand';
import {type TickCandle } from '../types/marketData';
import { fetchMarketData } from '../services/marketDataService';
import { deduplicateAndSort, createWindowedCandles } from '../utils/dataProcessing';

interface MarketDataState {
  rawEvents: TickCandle[];
  candles1m: TickCandle[];
  candles5m: TickCandle[];
  candles15m: TickCandle[];
  selectedTimeframe: '1m' | '5m' | '15m';
  lastUpdated: Date | null;
  marketStatus: 'Market Open' | 'Market Closed';
  loading: boolean;
  error: string | null;
  fetchData: () => Promise<void>;
  setRawEvents: (events: TickCandle[]) => void;
  setSelectedTimeframe: (timeframe: '1m' | '5m' | '15m') => void;
}

export const useMarketDataStore = create<MarketDataState>((set, get) => ({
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
    set({ loading: true, error: null });
    try {
      // const currentSelectedTimeframe = get().selectedTimeframe; // This line is now unused for fetching
      const data = await fetchMarketData(); // Call service without timeframe param
      get().setRawEvents(data);
      set({ lastUpdated: new Date(), loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },
  setRawEvents: (events: TickCandle[]) => {
    const existingEvents = get().rawEvents;
    const allEvents = [...existingEvents, ...events];
    const processedEvents = deduplicateAndSort(allEvents);
    
    const candles1m = createWindowedCandles(processedEvents, 1);
    const candles5m = createWindowedCandles(processedEvents, 5);
    const candles15m = createWindowedCandles(processedEvents, 15);
    const latestCandle = processedEvents[processedEvents.length - 1];
    const marketStatus = latestCandle?.market_open === 1 ? 'Market Open' : 'Market Closed';

    set({ 
      rawEvents: processedEvents, 
      candles1m, 
      candles5m, 
      candles15m,
      marketStatus
    });
  },
  setSelectedTimeframe: (timeframe: '1m' | '5m' | '15m') => {
    set({ selectedTimeframe: timeframe });
  }
}));
