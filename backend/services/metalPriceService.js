import { supabase } from '../utils/supabase.js';
import fs from 'fs';
import path from 'path';

const CACHE_FILE = path.resolve('metal_prices_cache.json');
const DEFAULT_GOLD = 2350.50;
const DEFAULT_SILVER = 28.75;

// Memory cache fallback
let memoryCache = {
  gold: DEFAULT_GOLD,
  silver: DEFAULT_SILVER,
  lastUpdated: new Date().toISOString(),
  source: 'Simulation (Default)'
};

// Load initial cache from file if exists
try {
  if (fs.existsSync(CACHE_FILE)) {
    const data = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
    if (data && data.gold) {
      memoryCache = data;
      console.log('[Metal Price Cache] Loaded cache from file:', memoryCache);
    }
  }
} catch (err) {
  console.error('[Metal Price Cache] Failed to read cache file:', err);
}

// Log API call helper
async function logApiCall(apiName, endpoint, statusCode, requestPayload, responsePayload, errorMessage) {
  try {
    await supabase.from('api_logs').insert({
      api_name: apiName,
      endpoint,
      status_code: statusCode,
      request_payload: requestPayload ? JSON.stringify(requestPayload) : null,
      response_payload: responsePayload ? (typeof responsePayload === 'string' ? responsePayload : JSON.stringify(responsePayload)) : null,
      error_message: errorMessage
    });
  } catch (dbErr) {
    console.error('[Api Logging] Failed to log API call to database:', dbErr.message);
  }
}

export async function fetchMetalPricesFromExternal() {
  const apiKey = process.env.METAL_PRICE_API_KEY;
  let gold = null;
  let silver = null;
  let source = '';
  let fetchedSuccessful = false;

  // 1. Try GoldAPI.io first if key is present
  if (apiKey) {
    console.log('[Metal Price Service] Attempting to fetch from GoldAPI.io...');
    try {
      // Fetch Gold
      const goldRes = await fetch('https://www.goldapi.io/api/XAU/USD', {
        headers: { 'x-access-token': apiKey }
      });
      const goldData = await goldRes.json();
      
      // Fetch Silver
      const silverRes = await fetch('https://www.goldapi.io/api/XAG/USD', {
        headers: { 'x-access-token': apiKey }
      });
      const silverData = await silverRes.json();

      if (goldRes.status === 200 && silverRes.status === 200 && goldData.price && silverData.price) {
        gold = goldData.price;
        silver = silverData.price;
        source = 'GoldAPI.io';
        fetchedSuccessful = true;
        await logApiCall('GoldAPI', 'https://www.goldapi.io/api/XAU&XAG/USD', 200, { keyUsed: '***' }, { gold: goldData, silver: silverData });
      } else {
        const errMsg = `GoldAPI returned status: Gold(${goldRes.status}), Silver(${silverRes.status})`;
        await logApiCall('GoldAPI', 'https://www.goldapi.io/api/XAU&XAG/USD', goldRes.status, null, null, errMsg);
      }
    } catch (err) {
      console.error('[Metal Price Service] GoldAPI fetch error:', err.message);
      await logApiCall('GoldAPI', 'https://www.goldapi.io/api/XAU&XAG/USD', 500, null, null, err.message);
    }
  }

  // 2. Try CoinGecko Fallback if GoldAPI key is missing or failed
  if (!fetchedSuccessful) {
    console.log('[Metal Price Service] Attempting CoinGecko public API fallback...');
    try {
      const cgRes = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=pax-gold,kinesis-silver&vs_currencies=usd');
      const cgData = await cgRes.json();
      
      if (cgRes.status === 200 && cgData['pax-gold'] && cgData['kinesis-silver']) {
        gold = cgData['pax-gold'].usd;
        silver = cgData['kinesis-silver'].usd;
        source = 'CoinGecko (Live Fallback)';
        fetchedSuccessful = true;
        await logApiCall('CoinGecko', 'https://api.coingecko.com/api/v3/simple/price', 200, null, cgData);
      } else {
        await logApiCall('CoinGecko', 'https://api.coingecko.com/api/v3/simple/price', cgRes.status, null, null, `Status: ${cgRes.status}`);
      }
    } catch (err) {
      console.error('[Metal Price Service] CoinGecko fetch error:', err.message);
      await logApiCall('CoinGecko', 'https://api.coingecko.com/api/v3/simple/price', 500, null, null, err.message);
    }
  }

  // 3. Fallback to Simulation if all external calls fail
  if (!fetchedSuccessful) {
    console.log('[Metal Price Service] Using simulated price feed...');
    // Introduce dynamic mock fluctuation (starts at base prices and wanders)
    const min = new Date().getMinutes();
    gold = DEFAULT_GOLD + Math.sin(min * 0.1) * 20;
    silver = DEFAULT_SILVER + Math.cos(min * 0.1) * 1.5;
    source = 'Simulation (Offline)';
    fetchedSuccessful = true;
  }

  // Save successful response to cache
  const updatedCache = {
    gold: parseFloat(gold.toFixed(2)),
    silver: parseFloat(silver.toFixed(2)),
    lastUpdated: new Date().toISOString(),
    source
  };

  memoryCache = updatedCache;
  try {
    fs.writeFileSync(CACHE_FILE, JSON.stringify(updatedCache, null, 2));
  } catch (writeErr) {
    console.error('[Metal Price Cache] Failed to write cache file:', writeErr);
  }

  return memoryCache;
}

// Fetch prices dynamically on access if cache threshold is expired
export async function getLatestPrices() {
  const thresholdMs = (parseInt(process.env.METAL_PRICE_REFRESH_INTERVAL) || 60) * 1000;
  const ageMs = Date.now() - new Date(memoryCache.lastUpdated).getTime();

  if (ageMs > thresholdMs) {
    console.log('[Metal Price Service] Cache expired. Triggering background refresh...');
    fetchMetalPricesFromExternal().catch(err => console.error('[Background Fetch] Error:', err));
  }

  return memoryCache;
}
