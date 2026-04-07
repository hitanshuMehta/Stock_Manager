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

const AssetAllocationChart = ({ stocks }) => {
  const { colors } = useTheme();

  // Helper function to normalize company symbol (remove exchange suffix)
  const getCompanyName = (symbol) => {
    return symbol ? symbol.split('.')[0] : symbol;
  };

  const generateAllocationData = () => {
    if (!stocks || stocks.length === 0) return [];

    // Group stocks by company name (ignore exchange suffix) to aggregate multiple holdings
    const stocksBySymbol = new Map();
    stocks.forEach(stock => {
      const companyName = getCompanyName(stock.symbol);
      if (!stocksBySymbol.has(companyName)) {
        stocksBySymbol.set(companyName, {
          symbol: companyName,
          totalQuantity: 0,
          totalValue: 0,
          totalCost: 0,
          fullName: stock.fullName,
          stocks: []
        });
      }
      const entry = stocksBySymbol.get(companyName);
      entry.totalQuantity += stock.quantity || 0;
      entry.totalValue += (stock.quantity || 0) * (stock.cmpRate || 0);
      entry.totalCost += stock.purchaseAmount || 0;
      entry.stocks.push(stock);
    });

    const totalValue = Array.from(stocksBySymbol.values()).reduce((sum, entry) => sum + entry.totalValue, 0);

    if (totalValue === 0) return [];

    return Array.from(stocksBySymbol.values())
      .map((entry) => ({
        name: entry.symbol,
        value: Math.round((entry.totalValue / totalValue) * 100),
        amount: Math.round(entry.totalValue),
        symbol: entry.symbol,
        quantity: entry.totalQuantity,
        avgPrice: (entry.totalValue / entry.totalQuantity).toFixed(2)
      }))
      .filter(item => item.amount > 0)
      .sort((a, b) => b.value - a.value);
  };

  const data = generateAllocationData();

  if (data.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Asset Allocation</h3>
        <div className="h-64 flex items-center justify-center text-gray-400 dark:text-gray-500">
          Add stocks to see asset allocation
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
      <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Asset Allocation 🥧</h3>
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ symbol, value }) => `${symbol} ${value}%`}
            outerRadius={100}
            fill="#8884d8"
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={colors.colors[index % colors.colors.length]} />
            ))}
          </Pie>
          <Tooltip 
            formatter={(value, name, props) => [
              `${value}% (₹${props.payload.amount.toLocaleString('en-IN')})`,
              props.payload.symbol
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
    </div>
  );
};

export default AssetAllocationChart;
