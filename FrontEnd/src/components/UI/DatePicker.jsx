import React, { useState, useRef, useEffect } from "react";

const DatePicker = ({ value, onChange, label, required = false, disabled = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(
    value ? new Date(value) : new Date()
  );
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [showYearPicker, setShowYearPicker] = useState(false);
  const pickerRef = useRef(null);

  // Format date to yyyy-MM-dd
  const formatDate = (date) => {
    if (!date) return "";
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  // Format date for display
  const formatDisplayDate = (date) => {
    if (!date) return "";
    return new Date(date).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  // Get days in month
  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  // Get first day of month (0 = Sunday, 1 = Monday, etc.)
  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  // Get all days to display in calendar (including previous/next month days)
  const getCalendarDays = () => {
    const firstDay = getFirstDayOfMonth(currentMonth);
    const daysInMonth = getDaysInMonth(currentMonth);
    const daysInPrevMonth = getDaysInMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1)
    );

    const days = [];

    // Previous month days
    for (let i = firstDay - 1; i >= 0; i--) {
      days.push({
        day: daysInPrevMonth - i,
        isCurrentMonth: false,
        isDisabled: true,
      });
    }

    // Current month days
    const today = new Date();
    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth(),
        i
      );
      const isDisabled = date > today; // Disable future dates
      days.push({
        day: i,
        date: formatDate(date),
        isCurrentMonth: true,
        isDisabled: isDisabled,
        isToday: formatDate(date) === formatDate(today),
        isSelected: formatDate(date) === value,
      });
    }

    // Next month days
    const remainingDays = 42 - days.length; // 6 rows × 7 days
    for (let i = 1; i <= remainingDays; i++) {
      days.push({
        day: i,
        isCurrentMonth: false,
        isDisabled: true,
      });
    }

    return days;
  };

  // Handle day click
  const handleDayClick = (day) => {
    if (!day.isCurrentMonth || day.isDisabled) return;
    onChange(day.date);
    setIsOpen(false);
  };

  // Handle month navigation
  const handlePrevMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1)
    );
  };

  const handleNextMonth = () => {
    const today = new Date();
    const nextMonth = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth() + 1
    );
    // Don't allow going to next month if it's in the future
    if (nextMonth.getFullYear() < today.getFullYear() ||
        (nextMonth.getFullYear() === today.getFullYear() &&
         nextMonth.getMonth() <= today.getMonth())) {
      setCurrentMonth(nextMonth);
    }
  };

  // Handle month selection
  const handleMonthSelect = (monthIndex) => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), monthIndex, 1)
    );
    setShowMonthPicker(false);
  };

  // Handle year selection
  const handleYearSelect = (year) => {
    setCurrentMonth(
      new Date(year, currentMonth.getMonth(), 1)
    );
    setShowYearPicker(false);
  };

  // Handle clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const calendarDays = getCalendarDays();
  const today = new Date();
  const canGoNext =
    currentMonth.getFullYear() < today.getFullYear() ||
    (currentMonth.getFullYear() === today.getFullYear() &&
      currentMonth.getMonth() < today.getMonth());

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div ref={pickerRef} className="relative">
      {label && (
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      {/* Input Field */}
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-500 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-between"
      >
        <span className="text-left">
          {value ? formatDisplayDate(value) : "Select a date"}
        </span>
        <svg
          className={`w-5 h-5 text-gray-400 dark:text-gray-500 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 14l-7 7m0 0l-7-7m7 7V3"
          />
        </svg>
      </button>

      {/* Calendar Popup */}
      {isOpen && !disabled && (
        <div className="absolute z-50 mt-2 w-full md:w-96 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-xl p-4">
          {/* Month and Year Picker */}
          {showMonthPicker ? (
            <div>
              <button
                type="button"
                onClick={() => setShowMonthPicker(false)}
                className="mb-4 text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
              >
                ← Back to Calendar
              </button>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">
                Select Month - {currentMonth.getFullYear()}
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {[
                  "January", "February", "March", "April", "May", "June",
                  "July", "August", "September", "October", "November", "December"
                ].map((month, index) => {
                  const today = new Date();
                  // Disable future months in future years or future months in current year
                  const isDisabled = 
                    currentMonth.getFullYear() === today.getFullYear() &&
                    index > today.getMonth();
                  
                  return (
                    <button
                      key={month}
                      type="button"
                      onClick={() => !isDisabled && handleMonthSelect(index)}
                      disabled={isDisabled}
                      className={`p-2 text-xs font-medium rounded-lg transition-all ${
                        index === currentMonth.getMonth()
                          ? "bg-blue-600 dark:bg-blue-600 text-white"
                          : isDisabled
                          ? "text-gray-400 dark:text-gray-500 cursor-not-allowed opacity-50"
                          : "text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                      }`}
                    >
                      {month.slice(0, 3)}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : showYearPicker ? (
            <div>
              <button
                type="button"
                onClick={() => setShowYearPicker(false)}
                className="mb-4 text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
              >
                ← Back to Calendar
              </button>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">
                Select Year
              </h3>
              <div className="grid grid-cols-4 gap-2 max-h-64 overflow-y-auto">
                {Array.from({ length: new Date().getFullYear() - 1970 + 1 }, (_, i) => 1970 + i)
                  .reverse()
                  .map((year) => (
                    <button
                      key={year}
                      type="button"
                      onClick={() => handleYearSelect(year)}
                      className={`p-2 text-sm font-medium rounded-lg transition-all ${
                        year === currentMonth.getFullYear()
                          ? "bg-blue-600 dark:bg-blue-600 text-white"
                          : "text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                      }`}
                    >
                      {year}
                    </button>
                  ))}
              </div>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <svg
                    className="w-5 h-5 text-gray-600 dark:text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 19l-7-7 7-7"
                    />
                  </svg>
                </button>

                <div className="text-center flex-1 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowMonthPicker(true)}
                    className="text-sm font-semibold text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 px-3 py-1 rounded-lg transition-colors"
                  >
                    {currentMonth.toLocaleDateString("en-IN", { month: "long" })}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowYearPicker(true)}
                    className="text-sm font-semibold text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 px-3 py-1 rounded-lg transition-colors"
                  >
                    {currentMonth.getFullYear()}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleNextMonth}
                  disabled={
                    !(currentMonth.getFullYear() < new Date().getFullYear() ||
                      (currentMonth.getFullYear() === new Date().getFullYear() &&
                        currentMonth.getMonth() < new Date().getMonth()))
                  }
                  className={`p-1.5 rounded-lg transition-colors ${
                    currentMonth.getFullYear() < new Date().getFullYear() ||
                    (currentMonth.getFullYear() === new Date().getFullYear() &&
                      currentMonth.getMonth() < new Date().getMonth())
                      ? "hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                      : "opacity-50 cursor-not-allowed"
                  }`}
                >
                  <svg
                    className="w-5 h-5 text-gray-600 dark:text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
              </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {weekDays.map((day) => (
              <div
                key={day}
                className="text-center text-xs font-semibold text-gray-500 dark:text-gray-400 py-2"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Days */}
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day, index) => (
              <button
                key={index}
                type="button"
                onClick={() => {
                  handleDayClick(day);
                  // Close all pickers after selecting a date
                  setShowMonthPicker(false);
                  setShowYearPicker(false);
                }}
                disabled={day.isDisabled || !day.isCurrentMonth}
                className={`p-2 text-sm rounded-lg font-medium transition-all ${
                  !day.isCurrentMonth
                    ? "text-gray-300 dark:text-gray-600 cursor-default"
                    : day.isDisabled
                    ? "text-gray-400 dark:text-gray-500 cursor-not-allowed opacity-50"
                    : day.isSelected
                    ? "bg-blue-600 dark:bg-blue-600 text-white hover:bg-blue-700 dark:hover:bg-blue-700 cursor-pointer"
                    : day.isToday
                    ? "bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-200 border border-blue-300 dark:border-blue-700 hover:bg-blue-200 dark:hover:bg-blue-800 cursor-pointer"
                    : "text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                }`}
              >
                {day.day}
              </button>
            ))}
          </div>

          {/* Today Button */}
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={() => {
                const today = formatDate(new Date());
                onChange(today);
                setIsOpen(false);
                setShowMonthPicker(false);
                setShowYearPicker(false);
              }}
              className="w-full py-2 px-3 bg-blue-50 dark:bg-blue-900 text-blue-600 dark:text-blue-200 rounded-lg text-sm font-medium hover:bg-blue-100 dark:hover:bg-blue-800 transition-colors"
            >
              Select Today
            </button>
          </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default DatePicker;
