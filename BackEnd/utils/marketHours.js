import { MARKET_HOURS } from '../config/constants.js';

/**
 * Check if current time is within market hours (IST)
 */
export const isWithinMarketHours = (date = new Date()) => {
  const istDate = new Date(date.toLocaleString('en-US', { timeZone: MARKET_HOURS.timezone }));
  const hours = istDate.getHours();
  const minutes = istDate.getMinutes();
  const day = istDate.getDay();
  
  if (day === 0 || day === 6) return false;
  
  const currentTime = hours * 60 + minutes;
  const openTime = MARKET_HOURS.openHour * 60 + MARKET_HOURS.openMinute;
  const closeTime = MARKET_HOURS.closeHour * 60 + MARKET_HOURS.closeMinute;
  
  return currentTime >= openTime && currentTime <= closeTime;
};

/**
 * Check if price was fetched after market close on same day
 */
export const isPriceFetchedAfterMarketClose = (priceFetchedAt) => {
  if (!priceFetchedAt) return false;
  
  const fetchDate = new Date(priceFetchedAt);
  const istFetchDate = new Date(fetchDate.toLocaleString('en-US', { timeZone: MARKET_HOURS.timezone }));
  const now = new Date();
  const istNow = new Date(now.toLocaleString('en-US', { timeZone: MARKET_HOURS.timezone }));
  
  const isSameDay = istFetchDate.toDateString() === istNow.toDateString();
  if (!isSameDay) return false;
  
  const fetchHours = istFetchDate.getHours();
  const fetchMinutes = istFetchDate.getMinutes();
  const fetchTime = fetchHours * 60 + fetchMinutes;
  const closeTime = MARKET_HOURS.closeHour * 60 + MARKET_HOURS.closeMinute;
  
  return fetchTime > closeTime;
};

/**
 * Determine if stock price needs update
 */
export const needsPriceUpdate = (stock) => {
  if (!stock.cmpRate || !stock.priceFetchedAt) {
    return { needsUpdate: true, reason: 'No price data available' };
  }
  
  const fetchDate = new Date(stock.priceFetchedAt);
  const istFetchDate = new Date(fetchDate.toLocaleString('en-US', { timeZone: MARKET_HOURS.timezone }));
  const now = new Date();
  const istNow = new Date(now.toLocaleString('en-US', { timeZone: MARKET_HOURS.timezone }));
  
  const isSameDay = istFetchDate.toDateString() === istNow.toDateString();
  
  if (isSameDay && isPriceFetchedAfterMarketClose(stock.priceFetchedAt)) {
    return { needsUpdate: false, reason: 'Price already updated after market close today' };
  }
  
  if (isWithinMarketHours()) {
    return { needsUpdate: true, reason: 'Market is open' };
  }
  
  const nowHours = istNow.getHours();
  const nowMinutes = istNow.getMinutes();
  const nowTime = nowHours * 60 + nowMinutes;
  const closeTime = MARKET_HOURS.closeHour * 60 + MARKET_HOURS.closeMinute;
  
  if (nowTime > closeTime) {
    if (isSameDay) {
      const fetchHours = istFetchDate.getHours();
      const fetchMinutes = istFetchDate.getMinutes();
      const fetchTime = fetchHours * 60 + fetchMinutes;
      
      if (fetchTime <= closeTime) {
        return { needsUpdate: true, reason: 'Market closed, need post-close update' };
      }
    } else {
      return { needsUpdate: true, reason: 'Price data is from previous day' };
    }
  }
  
  if (!isSameDay) {
    return { needsUpdate: false, reason: 'Have previous day closing price, market not open yet' };
  }
  
  return { needsUpdate: false, reason: 'Already have latest price' };
};

/**
 * Convert trading symbol format for different APIs
 */
export const formatSymbolForAPI = (symbol, apiType = 'finnhub') => {
  let formatted = symbol.toUpperCase();
  
  switch(apiType) {
    case 'finnhub':
      if (!formatted.includes('.')) {
        return `${formatted}.NS`;
      } else if (formatted.includes('.BSE')) {
        return formatted.replace('.BSE', '.BO');
      } else if (formatted.includes('.NSE')) {
        return formatted.replace('.NSE', '.NS');
      }
      return formatted;
      
    case 'yahoo':
      if (formatted.includes('.BSE')) {
        return formatted.replace('.BSE', '.BO');
      } else if (formatted.includes('.NSE')) {
        return formatted.replace('.NSE', '.NS');
      } else if (!formatted.includes('.')) {
        return `${formatted}.NS`;
      }
      return formatted;
      
    case 'alpha':
      if (formatted.includes('.NSE')) {
        return formatted.replace('.NSE', '.BSE');
      } else if (!formatted.includes('.BSE') && !formatted.includes('.')) {
        return `${formatted}.BSE`;
      }
      return formatted;
      
    default:
      return formatted;
  }
};
