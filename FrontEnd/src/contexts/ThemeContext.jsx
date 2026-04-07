import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext(null);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  const [isDark, setIsDark] = useState(() => {
    // Check localStorage first
    const saved = localStorage.getItem('theme');
    if (saved) {
      return saved === 'dark';
    }
    // Check system preference
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // Initialize dark mode on mount
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, []);

  useEffect(() => {
    // Update localStorage and DOM when theme changes
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    const root = document.documentElement;
    
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const toggleTheme = () => {
    setIsDark(prev => !prev);
  };

  const theme = {
    isDark,
    // Chart colors for light mode
    light: {
      bg: '#ffffff',
      text: '#111827',
      textSecondary: '#6b7280',
      gridStroke: '#e5e7eb',
      lineColor: '#3b82f6',
      colors: [
        '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6',
        '#ec4899', '#06b6d4', '#14b8a6', '#f43f5e', '#6366f1'
      ]
    },
    // Chart colors for dark mode
    dark: {
      bg: '#1f2937',
      text: '#f3f4f6',
      textSecondary: '#d1d5db',
      gridStroke: '#374151',
      lineColor: '#60a5fa',
      colors: [
        '#60a5fa', '#f87171', '#34d399', '#fbbf24', '#a78bfa',
        '#f472b6', '#22d3ee', '#2dd4bf', '#fb7185', '#818cf8'
      ]
    }
  };

  const colors = isDark ? theme.dark : theme.light;

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme, theme, colors }}>
      {children}
    </ThemeContext.Provider>
  );
};
