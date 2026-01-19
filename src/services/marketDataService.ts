import { type TickCandle } from '../types/marketData';

const API_URL = 'http://localhost:5678/webhook/65fe5cba-6752-491c-8bb1-8ffdc2b1848f';

export const fetchMarketData = async (): Promise<TickCandle[]> => {
  const response = await fetch(API_URL);

  if (!response.ok) {
    throw new Error('Failed to fetch market data');
  }
  const data = await response.json();
  console.log('Fetched data:', data);
  return data;
};
