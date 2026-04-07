import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell
} from 'recharts';
import { useTheme } from '../../../contexts/ThemeContext.jsx';

const StockPerformanceChart = ({ stocks }) => {
  const { colors } = useTheme();

  // Helper function to normalize company symbol (remove exchange suffix)
  const getCompanyName = (symbol) => {
    return symbol ? symbol.split('.')[0] : symbol;
  };

  const generatePerformanceData = () => {
    if (!stocks || stocks.length === 0) return [];

    // Group stocks by company name (ignore exchange suffix) to aggregate multiple holdings
    const stocksBySymbol = new Map();
    stocks.forEach(stock => {
      const companyName = getCompanyName(stock.symbol);
      if (!stocksBySymbol.has(companyName)) {
        stocksBySymbol.set(companyName, {
          symbol: companyName,
          totalQuantity: 0,
          currentValue: 0,
          totalCost: 0,
          stocks: []
        });
      }
      const entry = stocksBySymbol.get(companyName);
      entry.totalQuantity += stock.quantity || 0;
      entry.currentValue += (stock.quantity || 0) * (stock.cmpRate || 0);
      entry.totalCost += stock.purchaseAmount || 0;
      entry.stocks.push(stock);
    });

    return Array.from(stocksBySymbol.values())
      .map(entry => {
        const profitLoss = entry.currentValue - entry.totalCost;
        const profitLossPercent = entry.totalCost > 0 
          ? (profitLoss / entry.totalCost) * 100 
          : 0;
        const avgPrice = entry.totalQuantity > 0 ? (entry.totalCost / entry.totalQuantity) : 0;

        return {
          symbol: entry.symbol,
          profitLoss: Math.round(profitLoss),
          percentage: parseFloat(profitLossPercent.toFixed(2)),
          currentValue: Math.round(entry.currentValue),
          purchaseAmount: Math.round(entry.totalCost),
          quantity: entry.totalQuantity,
          avgPrice: avgPrice.toFixed(2)
        };
      })
      .sort((a, b) => b.profitLoss - a.profitLoss);
  };

  const data = generatePerformanceData();

  if (data.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Stock Performance</h3>
        <div className="h-64 flex items-center justify-center text-gray-400 dark:text-gray-500">
          Add stocks to see performance comparison
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
      <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Stock Performance Comparison �</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={colors.gridStroke} />
          <XAxis dataKey="symbol" stroke={colors.text} />
          <YAxis stroke={colors.text} />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: colors.bg,
              border: `1px solid ${colors.gridStroke}`,
              color: colors.text,
              borderRadius: '8px',
              padding: '12px'
            }}
            labelStyle={{ color: colors.text }}
            cursor={{ fill: 'rgba(59, 130, 246, 0.1)' }}
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload;
                return (
                  <div className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg p-3 shadow-lg">
                    <div className="font-bold text-blue-600 dark:text-blue-400 mb-2">{data.symbol}</div>
                    <div className="text-sm space-y-1 text-gray-700 dark:text-gray-300">
                      <div className="flex justify-between gap-4">
                        <span>Quantity:</span>
                        <span className="font-medium">{data.quantity} units</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span>Avg Cost:</span>
                        <span className="font-medium">₹{parseFloat(data.avgPrice).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span>Total Investment:</span>
                        <span className="font-medium">₹{data.purchaseAmount.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between gap-4 border-t border-gray-300 dark:border-gray-600 pt-1 mt-1">
                        <span>Current Value:</span>
                        <span className="font-medium">₹{data.currentValue.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span>Profit/Loss:</span>
                        <span className={`font-bold ${data.profitLoss >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                          {data.profitLoss >= 0 ? '+' : ''}₹{data.profitLoss.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span>Return %:</span>
                        <span className={`font-bold ${data.percentage >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                          {data.percentage >= 0 ? '+' : ''}{data.percentage}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              }
              return null;
            }}
          />
          <Legend wrapperStyle={{ color: colors.text }} />
          <Bar dataKey="profitLoss" fill="#3b82f6" name="Profit/Loss (₹)">
            {data.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={entry.profitLoss >= 0 ? '#10b981' : '#ef4444'} 
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default StockPerformanceChart;
