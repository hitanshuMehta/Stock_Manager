import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  Legend,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { useTheme } from '../../../contexts/ThemeContext.jsx';

const GainersLosersChart = ({ stocks }) => {
  const { colors } = useTheme();

  // Helper function to normalize company symbol (remove exchange suffix)
  const getCompanyName = (symbol) => {
    return symbol ? symbol.split('.')[0] : symbol;
  };

  const generateGainersLosersData = () => {
    if (!stocks || stocks.length === 0) return [];

    // Group stocks by company name (ignore exchange suffix)
    const stocksBySymbol = new Map();
    stocks.forEach(stock => {
      const companyName = getCompanyName(stock.symbol);
      if (!stocksBySymbol.has(companyName)) {
        stocksBySymbol.set(companyName, {
          symbol: companyName,
          totalQuantity: 0,
          currentValue: 0,
          totalCost: 0
        });
      }
      const entry = stocksBySymbol.get(companyName);
      entry.totalQuantity += stock.quantity || 0;
      entry.currentValue += (stock.quantity || 0) * (stock.cmpRate || 0);
      entry.totalCost += stock.purchaseAmount || 0;
    });

    let gainers = 0;
    let losers = 0;

    stocksBySymbol.forEach(entry => {
      const profitLoss = entry.currentValue - entry.totalCost;
      if (profitLoss >= 0) {
        gainers++;
      } else {
        losers++;
      }
    });

    return [
      {
        name: 'Gainers',
        value: gainers,
        count: gainers,
        percentage: stocksBySymbol.size > 0 ? ((gainers / stocksBySymbol.size) * 100).toFixed(1) : 0
      },
      {
        name: 'Losers',
        value: losers,
        count: losers,
        percentage: stocksBySymbol.size > 0 ? ((losers / stocksBySymbol.size) * 100).toFixed(1) : 0
      }
    ].filter(item => item.count > 0);
  };

  const data = generateGainersLosersData();

  if (stocks.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Portfolio Health Status</h3>
        <div className="h-64 flex items-center justify-center text-gray-400 dark:text-gray-500">
          Add stocks to see portfolio health
        </div>
      </div>
    );
  }

  const gainersCount = data.find(d => d.name === 'Gainers')?.count || 0;
  const losersCount = data.find(d => d.name === 'Losers')?.count || 0;
  
  // Count unique symbols (aggregated view)
  const uniqueSymbols = new Set(stocks.map(s => s.symbol));
  const totalStocks = uniqueSymbols.size;

  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
      <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Gainers vs Losers 🔴🟢</h3>
      
      {data.length > 0 ? (
        <>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percentage }) => `${name} ${percentage}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                <Cell fill="#10b981" />
                <Cell fill="#ef4444" />
              </Pie>
              <Tooltip 
                formatter={(value, name, props) => [
                  `${props.payload.count} stocks (${props.payload.percentage}%)`,
                  props.payload.name
                ]}
                contentStyle={{ 
                  backgroundColor: colors.bg,
                  border: `1px solid ${colors.gridStroke}`,
                  color: colors.text
                }}
                labelStyle={{ color: colors.text }}
              />
              <Legend wrapperStyle={{ color: colors.text }} />
            </PieChart>
          </ResponsiveContainer>
        </>
      ) : (
        <div className="text-center text-gray-500 dark:text-gray-400 py-8">
          No holdings yet
        </div>
      )}
    </div>
  );
};

export default GainersLosersChart;
