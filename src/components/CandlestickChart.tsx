import { useEffect, useRef } from 'react';
import { createChart, type IChartApi, type ISeriesApi, type UTCTimestamp, CrosshairMode, CandlestickSeries, LineSeries, AreaSeries } from 'lightweight-charts';
import { useMarketDataStore } from '../store/marketDataStore';
import type { TickCandle } from '../types/marketData';

interface IndicatorConfig {
  type: 'line' | 'area';
  color: string;
  lineWidth?: number;
  title: string;
  dataSource: (candles: TickCandle[]) => { time: UTCTimestamp; value: number }[];
}

interface CandlestickChartProps {
  colors?: {
    upColor?: string;
    downColor?: string;
    borderUpColor?: string;
    borderDownColor?: string;
    wickUpColor?: string;
    wickDownColor?: string;
  };
  indicators?: IndicatorConfig[];
  height?: number;
}

// Removed unused TechnicalIndicatorOptions interface

const getCandles = (store: { candles1m: TickCandle[]; candles5m: TickCandle[]; candles15m: TickCandle[] }, timeframe: string): TickCandle[] => {
    switch (timeframe) {
        case '1m':
            return store.candles1m;
        case '5m':
            return store.candles5m;
        case '15m':
            return store.candles15m;
        default:
            return [];
    }
}

export const CandlestickChart = ({ colors, indicators, height = 500 }: CandlestickChartProps) => {
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const chartRef = useRef<IChartApi | null>(null);
    const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
    const indicatorSeriesRefs = useRef<Map<string, ISeriesApi<'Line' | 'Area'>>>(new Map());
    const { selectedTimeframe } = useMarketDataStore(); 
    const candles = useMarketDataStore(state => getCandles(state, selectedTimeframe));

    // Effect to create the chart instance
    useEffect(() => {
        let chartInstance: IChartApi | null = null; // Use a local variable for the instance
        if (chartContainerRef.current) {
            chartInstance = createChart(chartContainerRef.current, {
                width: chartContainerRef.current.clientWidth,
                height: height,
                layout: {
                    background: { color: '#1f2937' },
                    textColor: '#d1d5db',
                },
                grid: {
                    vertLines: { color: '#374151' },
                    horzLines: { color: '#374151' },
                },
                crosshair: {
                    mode: CrosshairMode.Normal,
                },
                timeScale: {
                    timeVisible: true,
                    secondsVisible: true,
                },
            });
            chartRef.current = chartInstance; // Assign to ref after creation
        }

        // Cleanup function: remove the chart instance when the component unmounts
        return () => {
            if (chartInstance) { // Use the local instance for cleanup
                chartInstance.remove(); 
                chartRef.current = null;
                // Clear all series refs
                candlestickSeriesRef.current = null; 
                const currentIndicatorSeriesRefs = indicatorSeriesRefs.current;
                currentIndicatorSeriesRefs.clear();
            }
        };
    }, [height]); // Depend on height prop for chart re-initialization if height changes

    // Effect to add the candlestick and indicator series AFTER the chart instance is created
    useEffect(() => {
        if (chartRef.current) { // Check if chart instance is available in the ref
            // Use addCandlestickSeries instead of addSeries
            candlestickSeriesRef.current = chartRef.current.addSeries(CandlestickSeries, {
                upColor: colors?.upColor || '#22c55e',
                downColor: colors?.downColor || '#ef4444',
                borderDownColor: colors?.borderDownColor || '#ef4444',
                borderUpColor: colors?.borderUpColor || '#22c55e',
                wickDownColor: colors?.wickDownColor || '#ef4444',
                wickUpColor: colors?.wickUpColor || '#22c55e',
            });

            // Clear existing indicator series
            indicatorSeriesRefs.current.forEach(series => {
                try {
                    chartRef.current?.removeSeries(series);
                } catch (error) {
                    console.error(`Failed to remove indicator series:`, error);
                }
            });
            indicatorSeriesRefs.current.clear();

            // Add indicator series dynamically
            if (indicators && indicators.length > 0) {
                indicators.forEach(indicator => {
                    try {
                        let series: ISeriesApi<'Line' | 'Area'>;
                        if (indicator.type === 'line') {
                            series = chartRef.current!.addSeries(LineSeries, {
                                color: indicator.color,
                                lineWidth: indicator.lineWidth as number || 2,
                                title: indicator.title,
                            });
                        } else {
                            series = chartRef.current!.addSeries(AreaSeries, {
                                topColor: indicator.color + '40',
                                bottomColor: indicator.color + '40',
                                lineColor: indicator.color,
                                lineWidth: indicator.lineWidth as number || 2,
                                title: indicator.title,
                            });
                        }
                        indicatorSeriesRefs.current.set(indicator.title, series);
                    } catch (error) {
                        console.error(`Failed to add series for indicator ${indicator.title}:`, error);
                    }
                });
            }
        } else {
            console.error("CandlestickChart: Chart instance not available to add series.");
        }
        // This effect depends on chartRef.current being set. It should run after the first effect.
    }, [colors, indicators]); // Depend on colors and indicators


    // Effect to update chart data when candles change
    useEffect(() => {
        // Only update if we have a candlestick series and actual candle data
        if (candlestickSeriesRef.current && candles.length > 0) {
            const chartData = candles.map((candle: TickCandle) => ({
                time: (new Date(candle.timestamp).getTime() / 1000) as UTCTimestamp,
                open: candle.open,
                high: candle.high,
                low: candle.low,
                close: candle.close,
            }));
            candlestickSeriesRef.current.setData(chartData);
            chartRef.current?.timeScale().fitContent(); // Fit content to view all data
        }
    }, [candles]); // Re-run whenever the candles data changes

    // Effect for handling window resize
    useEffect(() => {
        const handleResize = () => {
            if (chartRef.current && chartContainerRef.current) {
                chartRef.current.resize(chartContainerRef.current.clientWidth, height);
            }
        };

        window.addEventListener('resize', handleResize);
        // Cleanup listener on component unmount
        return () => window.removeEventListener('resize', handleResize);
    }, [height]); // Depend on height prop in case it changes

    return <div ref={chartContainerRef} className="w-full" />;
};
