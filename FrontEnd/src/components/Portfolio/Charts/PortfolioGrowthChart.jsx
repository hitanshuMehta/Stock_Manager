import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { useTheme } from '../../../contexts/ThemeContext.jsx';

const PortfolioGrowthChart = ({ stocks }) => {
  const { colors } = useTheme();
  // Calculate daily portfolio value based on purchase dates
  const generateGrowthData = () => {
    if (!stocks || stocks.length === 0) return [];

    // Group stocks by symbol
    const stocksBySymbol = new Map();
    stocks.forEach(stock => {
      if (!stocksBySymbol.has(stock.symbol)) {
        stocksBySymbol.set(stock.symbol, []);
      }
      stocksBySymbol.get(stock.symbol).push(stock);
    });

    // Create a map of dates and accumulate portfolio value
    const dateMap = new Map();
    const today = new Date();

    // Process each symbol group
    stocksBySymbol.forEach((symbolStocks, symbol) => {
      // For each date, sum up all quantities of this symbol and use latest price
      const totalQuantity = symbolStocks.reduce((sum, s) => sum + (s.quantity || 0), 0);
      const currentPrice = symbolStocks[0].cmpRate || 0; // Use first stock's latest price (same for all)
      const totalValue = totalQuantity * currentPrice;

      // Add data points from earliest purchase date onwards
      const earliestDate = new Date(Math.min(...symbolStocks.map(s => new Date(s.purchaseDate))));
      let currentDate = new Date(earliestDate);
      
      while (currentDate <= today) {
        const dateStr = currentDate.toISOString().split('T')[0];
        if (!dateMap.has(dateStr)) {
          dateMap.set(dateStr, 0);
        }
        dateMap.set(dateStr, dateMap.get(dateStr) + totalValue);
        currentDate.setDate(currentDate.getDate() + 1);
      }
    });

    // Convert to array and sort by date
    const data = Array.from(dateMap.entries())
      .map(([date, value]) => ({
        date: new Date(date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
        value: Math.round(value),
        fullDate: date
      }))
      .sort((a, b) => new Date(a.fullDate) - new Date(b.fullDate))
      // Keep every 7th day to avoid overcrowding
      .filter((_, index) => index % 7 === 0);

    return data.length > 0 ? data : [];
  };

  const data = generateGrowthData();

  if (data.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Portfolio Value Growth</h3>
        <div className="h-64 flex items-center justify-center text-gray-400 dark:text-gray-500">
          Add stocks to see portfolio growth chart
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
      <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Portfolio Value Growth 📈</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={colors.gridStroke} />
          <XAxis dataKey="date" stroke={colors.text} />
          <YAxis stroke={colors.text} />
          <Tooltip 
            formatter={(value) => `₹${value.toLocaleString('en-IN')}`}
            contentStyle={{ 
              backgroundColor: colors.bg,
              border: `1px solid ${colors.gridStroke}`,
              color: colors.text
            }}
            labelStyle={{ color: colors.text }}
          />
          <Legend wrapperStyle={{ color: colors.text }} />
          <Line 
            type="monotone" 
            dataKey="value" 
            stroke={colors.lineColor} 
            strokeWidth={2}
            dot={false}
            name="Portfolio Value"
            isAnimationActive={true}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default PortfolioGrowthChart;
