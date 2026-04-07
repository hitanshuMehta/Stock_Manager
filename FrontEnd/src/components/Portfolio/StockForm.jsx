import React, { useState, useEffect } from "react";
import DatePicker from "../UI/DatePicker";

// Helper function to format date to yyyy-MM-dd
const formatDate = (date) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const Button = ({
  children,
  type = "button",
  variant = "primary",
  loading,
  onClick,
  className = "",
}) => {
  const baseStyles =
    "px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
  const variants = {
    primary: "bg-blue-600 dark:bg-blue-600 text-white hover:bg-blue-700 dark:hover:bg-blue-700",
    secondary: "bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={loading}
      className={`${baseStyles} ${variants[variant]} ${className}`}
    >
      {loading ? "Loading..." : children}
    </button>
  );
};

const StockForm = ({ stock, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    symbol: "",
    shortName: "",
    fullName: "",
    ineIsin: "",
    purchaseDate: "",
    quantity: "",
    pricePerStock: "",
    purchaseAmount: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [symbolError, setSymbolError] = useState("");

  // Search state - separated from display
  const [searchInput, setSearchInput] = useState(""); // What user types
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  // Get API URL from environment variable
  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  useEffect(() => {
    if (stock) {
      const pricePerStock =
        stock.purchaseAmount && stock.quantity
          ? (stock.purchaseAmount / stock.quantity).toFixed(2)
          : "";

      setFormData({
        symbol: stock.symbol || "",
        shortName: stock.shortName || "",
        fullName: stock.fullName || "",
        ineIsin: stock.ineIsin || "",
        purchaseDate: stock.purchaseDate ? formatDate(stock.purchaseDate) : "",
        quantity: stock.quantity?.toString() || "",
        pricePerStock: pricePerStock,
        purchaseAmount: stock.purchaseAmount?.toString() || "",
      });
      // Keep search input empty when editing - don't trigger search on load
      setSearchInput("");
      setSearchResults([]);
      setShowDropdown(false);
    }
  }, [stock]);

  // Search companies ONLY when user types
  useEffect(() => {
    const searchCompanies = async (signal) => {
      if (searchInput.length < 2) {
        setSearchResults([]);
        setShowDropdown(false);
        return;
      }

      setSearching(true);
      try {
        const response = await fetch(
          `${API_URL}/companies/search?q=${encodeURIComponent(searchInput)}`,
          { signal } // Pass AbortSignal to fetch
        );
        
        // Check if request was aborted
        if (signal.aborted) {
          return;
        }
        
        if (response.ok) {
          const data = await response.json();
          if (!signal.aborted) {
            setSearchResults(data);
            setShowDropdown(true);
          }
        }
      } catch (err) {
        // Ignore abort errors
        if (err.name === 'AbortError') {
          return;
        }
        console.error("Search error:", err);
      } finally {
        setSearching(false);
      }
    };

    const abortController = new AbortController();
    const debounceTimer = setTimeout(() => {
      searchCompanies(abortController.signal);
    }, 300);

    return () => {
      clearTimeout(debounceTimer);
      // Abort the fetch request to prevent race conditions
      abortController.abort();
    };
  }, [searchInput, API_URL]);

  // Auto-fill form when company is selected
  const handleCompanySelect = (company) => {
    setFormData({
      ...formData,
      symbol: company.symbol,
      shortName: company.shortName,
      fullName: company.fullName,
      ineIsin: company.ineIsin,
    });
    // Clear search completely after selecting - don't trigger another search
    setSearchInput("");
    setShowDropdown(false);
    setSearchResults([]);
    setSymbolError("");
  };

  // Validate symbol for .NSE or .BSE suffix
  const validateSymbol = (symbol) => {
    if (!symbol.trim()) {
      setSymbolError("");
      return true;
    }
    const upperSymbol = symbol.toUpperCase();
    if (!upperSymbol.endsWith(".NSE") && !upperSymbol.endsWith(".BSE")) {
      setSymbolError("Symbol must end with .NSE or .BSE suffix");
      return false;
    }
    setSymbolError("");
    return true;
  };

  const handleSymbolChange = (value) => {
    const upperValue = value.toUpperCase();
    setFormData({ ...formData, symbol: upperValue });
    validateSymbol(upperValue);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    // Validate symbol suffix
    if (!validateSymbol(formData.symbol)) {
      setError("Please add .NSE or .BSE suffix to the stock symbol");
      setLoading(false);
      return;
    }

    if (
      !formData.symbol ||
      !formData.shortName ||
      !formData.fullName ||
      !formData.ineIsin ||
      !formData.purchaseDate ||
      !formData.quantity ||
      !formData.purchaseAmount
    ) {
      setError("Please fill in all required fields");
      setLoading(false);
      return;
    }

    if (
      parseFloat(formData.quantity) <= 0 ||
      parseFloat(formData.purchaseAmount) <= 0
    ) {
      setError("Quantity and purchase amount must be greater than 0");
      setLoading(false);
      return;
    }

    try {
      await onSubmit({
        symbol: formData.symbol.toUpperCase(),
        shortName: formData.shortName,
        fullName: formData.fullName,
        ineIsin: formData.ineIsin,
        purchaseDate: formData.purchaseDate,
        quantity: parseFloat(formData.quantity),
        purchaseAmount: parseFloat(formData.purchaseAmount),
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    const newFormData = { ...formData, [field]: value };

    if (field === "quantity" || field === "pricePerStock") {
      const qty = parseFloat(newFormData.quantity) || 0;
      const pricePerStock = parseFloat(newFormData.pricePerStock) || 0;

      if (qty > 0 && pricePerStock > 0) {
        newFormData.purchaseAmount = (qty * pricePerStock).toFixed(2);
      }
    } else if (field === "purchaseAmount") {
      const qty = parseFloat(newFormData.quantity) || 0;
      const totalAmount = parseFloat(newFormData.purchaseAmount) || 0;

      if (qty > 0 && totalAmount > 0) {
        newFormData.pricePerStock = (totalAmount / qty).toFixed(2);
      }
    }

    setFormData(newFormData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-200 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}
      {/* Company Search with Autocomplete (Optional) */}
      <div className="relative">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Search Company{" "}
          <span className="text-gray-400 dark:text-gray-500 text-xs">
            (Optional - or enter manually below)
          </span>
        </label>
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onFocus={() => searchResults.length > 0 && setShowDropdown(true)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
          placeholder="Search by company name, symbol, short name or INE/ISIN..."
        />

        {searching && (
          <div className="absolute right-3 top-11 text-gray-400 dark:text-gray-500">
            <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full"></div>
          </div>
        )}

        {/* Dropdown Results */}
        {showDropdown && searchResults.length > 0 && (
          <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg dark:shadow-2xl max-h-60 overflow-y-auto">
            {searchResults.map((company) => (
              <div
                key={company._id}
                onClick={() => handleCompanySelect(company)}
                className="px-4 py-3 hover:bg-blue-50 dark:hover:bg-gray-700 cursor-pointer border-b dark:border-gray-700 last:border-b-0 transition-colors"
              >
                <div className="font-medium text-gray-900 dark:text-white">
                  {company.fullName}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2 mt-1">
                  <span className="bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded text-xs font-medium">
                    {company.symbol}
                  </span>
                  <span className="text-gray-500 dark:text-gray-400">{company.shortName}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {showDropdown &&
          searchInput.length >= 2 &&
          searchResults.length === 0 &&
          !searching && (
            <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg dark:shadow-2xl p-4 text-center text-gray-500 dark:text-gray-400 text-sm">
              No companies found. Please enter details manually below.
            </div>
          )}
      </div>
      {/* Manual Entry Form - Always Visible */}
      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-4 border border-gray-200 dark:border-gray-600">
        <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">
          Company Details *
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Stock Symbol *
            </label>
            <input
              type="text"
              required
              value={formData.symbol}
              onChange={(e) => handleSymbolChange(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 uppercase bg-white dark:bg-gray-600 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 transition-colors ${
                symbolError
                  ? "border-red-300 dark:border-red-600 bg-red-50 dark:bg-red-900"
                  : "border-gray-300 dark:border-gray-500"
              }`}
              placeholder="e.g., TCS.NSE or RELIANCE.BSE"
            />
            {symbolError && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{symbolError}</p>
            )}
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Must include <span className="font-semibold">.NSE</span> or{" "}
              <span className="font-semibold">.BSE</span> suffix
            </p>
            <p className="mt-1 text-xs text-blue-600 dark:text-blue-400">
              💡 Search on{" "}
              <a
                href="https://www.angelone.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-blue-800 dark:hover:text-blue-300"
              >
                Angel One
              </a>{" "}
              to find the correct symbol
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Short Name *
            </label>
            <input
              type="text"
              required
              value={formData.shortName}
              onChange={(e) =>
                setFormData({ ...formData, shortName: e.target.value })
              }
              className="w-full px-3 py-2 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded-lg text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 transition-colors"
              placeholder="e.g., TCS"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Full Company Name *
          </label>
          <input
            type="text"
            required
            value={formData.fullName}
            onChange={(e) =>
              setFormData({ ...formData, fullName: e.target.value })
            }
            className="w-full px-3 py-2 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded-lg text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 transition-colors"
            placeholder="e.g., Tata Consultancy Services Limited"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            INE/ISIN Number *
          </label>
          <input
            type="text"
            required
            value={formData.ineIsin}
            onChange={(e) =>
              setFormData({ ...formData, ineIsin: e.target.value })
            }
            className="w-full px-3 py-2 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded-lg text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 transition-colors"
            placeholder="e.g., INE467B01029"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Purchase Date with Custom Calendar */}
        <div>
          <DatePicker
            value={formData.purchaseDate}
            onChange={(date) => handleInputChange("purchaseDate", date)}
            label="Purchase Date"
            required={true}
          />
        </div>

        {/* Quantity */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Quantity *
          </label>
          <input
            type="number"
            required
            min="0"
            step="1"
            value={formData.quantity}
            onChange={(e) => handleInputChange("quantity", e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 transition-colors"
            placeholder="No. of shares"
          />
        </div>
      </div>
      {/* Auto-calculating Fields */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900 dark:to-indigo-900 rounded-lg p-4 border border-blue-200 dark:border-blue-700">
        <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-3 flex items-center">
          <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7.414A2 2 0 0015.414 6L12 2.586A2 2 0 0010.586 2H6zm5 6a1 1 0 10-2 0v3.586l-1.293-1.293a1 1 0 10-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 11.586V8z"
              clipRule="evenodd"
            />
          </svg>
          Auto-Calculate Price
        </h4>
        <p className="text-xs text-blue-700 dark:text-blue-200 mb-3">
          Enter any two values and the third will be calculated automatically
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Price Per Stock
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-gray-500 dark:text-gray-400">₹</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.pricePerStock}
                onChange={(e) =>
                  handleInputChange("pricePerStock", e.target.value)
                }
                className="w-full pl-8 pr-3 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 transition-colors"
                placeholder="0.00"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Total Purchase Amount *
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-gray-500 dark:text-gray-400">₹</span>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={formData.purchaseAmount}
                onChange={(e) =>
                  handleInputChange("purchaseAmount", e.target.value)
                }
                className="w-full pl-8 pr-3 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 transition-colors"
                placeholder="0.00"
              />
            </div>
          </div>
        </div>

        {formData.quantity &&
          formData.pricePerStock &&
          formData.purchaseAmount && (
            <div className="mt-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-blue-200 dark:border-blue-700">
              <p className="text-xs text-gray-600 dark:text-gray-300">
                <span className="font-semibold">Calculation:</span>{" "}
                {formData.quantity} shares × ₹{formData.pricePerStock} = ₹
                {formData.purchaseAmount}
              </p>
            </div>
          )}
      </div>
      {/* Calculated Fields Info */}
      <div className="bg-green-50 dark:bg-green-900 rounded-lg p-4 border border-green-200 dark:border-green-700">
        <h4 className="text-sm font-medium text-green-900 dark:text-green-100 mb-2">
          Automatically Calculated
        </h4>
        <p className="text-xs text-green-700 dark:text-green-200">
          Fields like CMP Rate, Profit/Loss, Tax Amount, etc. will be
          automatically calculated when you fetch current market prices.{" "}
        </p>
      </div>
      {/* Form Actions */}
      <div className="flex space-x-3 pt-4">
        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          className="flex-1"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          loading={loading}
          className="flex-1"
          disabled={!!symbolError}
        >
          {stock ? "Update Stock" : "Add Stock"}
        </Button>
      </div>
    </form>
  );
};

export default StockForm;