const rates = {
  AF: { tax_name: 'VAT', gold: 0.0, silver: 10.0 },
  AL: { tax_name: 'VAT', gold: 0.0, silver: 20.0 },
  DZ: { tax_name: 'VAT', gold: 0.0, silver: 19.0 },
  AR: { tax_name: 'VAT', gold: 0.0, silver: 21.0 },
  AM: { tax_name: 'VAT', gold: 0.0, silver: 20.0 },
  AU: { tax_name: 'GST', gold: 0.0, silver: 0.0 }, // Australia: both gold and silver exempt
  AT: { tax_name: 'VAT', gold: 0.0, silver: 20.0 },
  AZ: { tax_name: 'VAT', gold: 0.0, silver: 18.0 },
  BD: { tax_name: 'VAT', gold: 0.0, silver: 15.0 },
  BY: { tax_name: 'VAT', gold: 0.0, silver: 20.0 },
  BE: { tax_name: 'VAT', gold: 0.0, silver: 21.0 },
  BO: { tax_name: 'VAT', gold: 0.0, silver: 13.0 },
  BA: { tax_name: 'VAT', gold: 0.0, silver: 17.0 },
  BR: { tax_name: 'ICMS', gold: 0.0, silver: 17.0 },
  BG: { tax_name: 'VAT', gold: 0.0, silver: 20.0 },
  KH: { tax_name: 'VAT', gold: 0.0, silver: 10.0 },
  CM: { tax_name: 'VAT', gold: 0.0, silver: 19.2 },
  CA: { tax_name: 'HST/GST', gold: 0.0, silver: 0.0 }, // Canada: both gold and silver exempt
  CL: { tax_name: 'VAT', gold: 0.0, silver: 19.0 },
  CN: { tax_name: 'VAT', gold: 0.0, silver: 13.0 },
  CO: { tax_name: 'VAT', gold: 0.0, silver: 16.0 },
  HR: { tax_name: 'VAT', gold: 0.0, silver: 25.0 },
  CY: { tax_name: 'VAT', gold: 0.0, silver: 19.0 },
  CZ: { tax_name: 'VAT', gold: 0.0, silver: 21.0 },
  DK: { tax_name: 'VAT', gold: 0.0, silver: 25.0 },
  DO: { tax_name: 'ITBIS', gold: 0.0, silver: 18.0 },
  EC: { tax_name: 'VAT', gold: 0.0, silver: 15.0 },
  EG: { tax_name: 'VAT', gold: 0.0, silver: 14.0 },
  SV: { tax_name: 'VAT', gold: 0.0, silver: 13.0 },
  EE: { tax_name: 'VAT', gold: 0.0, silver: 22.0 },
  FI: { tax_name: 'VAT', gold: 0.0, silver: 25.5 },
  FR: { tax_name: 'VAT', gold: 0.0, silver: 20.0 },
  GE: { tax_name: 'VAT', gold: 0.0, silver: 18.0 },
  DE: { tax_name: 'VAT', gold: 0.0, silver: 19.0 },
  GR: { tax_name: 'VAT', gold: 0.0, silver: 24.0 },
  GT: { tax_name: 'VAT', gold: 0.0, silver: 12.0 },
  HN: { tax_name: 'ISV', gold: 0.0, silver: 15.0 },
  HU: { tax_name: 'VAT', gold: 0.0, silver: 27.0 },
  IS: { tax_name: 'VAT', gold: 0.0, silver: 24.0 },
  IN: { tax_name: 'GST', gold: 3.0, silver: 3.0 }, // India GST: 3% on both gold and silver
  ID: { tax_name: 'VAT', gold: 0.0, silver: 11.0 },
  IR: { tax_name: 'VAT', gold: 0.0, silver: 9.0 },
  IE: { tax_name: 'VAT', gold: 0.0, silver: 23.0 },
  IL: { tax_name: 'VAT', gold: 0.0, silver: 17.0 },
  IT: { tax_name: 'VAT', gold: 0.0, silver: 22.0 },
  JP: { tax_name: 'Consumption Tax', gold: 0.0, silver: 10.0 },
  JO: { tax_name: 'GST', gold: 0.0, silver: 16.0 },
  KZ: { tax_name: 'VAT', gold: 0.0, silver: 12.0 },
  KE: { tax_name: 'VAT', gold: 0.0, silver: 16.0 },
  KR: { tax_name: 'VAT', gold: 0.0, silver: 10.0 },
  LV: { tax_name: 'VAT', gold: 0.0, silver: 21.0 },
  LB: { tax_name: 'VAT', gold: 0.0, silver: 11.0 },
  LT: { tax_name: 'VAT', gold: 0.0, silver: 21.0 },
  LU: { tax_name: 'VAT', gold: 0.0, silver: 17.0 },
  MY: { tax_name: 'SST', gold: 0.0, silver: 6.0 },
  MT: { tax_name: 'VAT', gold: 0.0, silver: 18.0 },
  MX: { tax_name: 'VAT', gold: 0.0, silver: 16.0 },
  MD: { tax_name: 'VAT', gold: 0.0, silver: 20.0 },
  ME: { tax_name: 'VAT', gold: 0.0, silver: 21.0 },
  MA: { tax_name: 'VAT', gold: 0.0, silver: 20.0 },
  NL: { tax_name: 'VAT', gold: 0.0, silver: 21.0 },
  NZ: { tax_name: 'GST', gold: 0.0, silver: 15.0 },
  NO: { tax_name: 'VAT', gold: 0.0, silver: 25.0 },
  PK: { tax_name: 'GST', gold: 0.0, silver: 18.0 },
  PA: { tax_name: 'ITBMS', gold: 0.0, silver: 7.0 },
  PE: { tax_name: 'IGV', gold: 0.0, silver: 18.0 },
  PH: { tax_name: 'VAT', gold: 0.0, silver: 12.0 },
  PL: { tax_name: 'VAT', gold: 0.0, silver: 23.0 },
  PT: { tax_name: 'VAT', gold: 0.0, silver: 23.0 },
  RO: { tax_name: 'VAT', gold: 0.0, silver: 19.0 },
  RU: { tax_name: 'VAT', gold: 0.0, silver: 20.0 },
  SA: { tax_name: 'VAT', gold: 0.0, silver: 15.0 },
  SG: { tax_name: 'GST', gold: 0.0, silver: 0.0 }, // Singapore: both gold and silver exempt
  SK: { tax_name: 'VAT', gold: 0.0, silver: 20.0 },
  SI: { tax_name: 'VAT', gold: 0.0, silver: 22.0 },
  ZA: { tax_name: 'VAT', gold: 0.0, silver: 15.0 },
  ES: { tax_name: 'VAT', gold: 0.0, silver: 21.0 },
  LK: { tax_name: 'VAT', gold: 0.0, silver: 15.0 },
  SE: { tax_name: 'VAT', gold: 0.0, silver: 25.0 },
  CH: { tax_name: 'VAT', gold: 0.0, silver: 8.1 }, // Switzerland: Gold 0%, Silver 8.1%
  TW: { tax_name: 'VAT', gold: 0.0, silver: 5.0 },
  TH: { tax_name: 'VAT', gold: 0.0, silver: 7.0 },
  TN: { tax_name: 'VAT', gold: 0.0, silver: 19.0 },
  TR: { tax_name: 'VAT', gold: 0.0, silver: 20.0 },
  UA: { tax_name: 'VAT', gold: 0.0, silver: 20.0 },
  AE: { tax_name: 'VAT', gold: 0.0, silver: 5.0 }, // UAE: Gold 0%, Silver 5%
  GB: { tax_name: 'VAT', gold: 0.0, silver: 20.0 }, // UK VAT: Gold 0%, Silver 20%
  US: { tax_name: 'Sales Tax', gold: 0.0, silver: 5.0 }, // US: Gold 0% (exempt), Silver 5% (standard average)
  UY: { tax_name: 'VAT', gold: 0.0, silver: 22.0 },
  UZ: { tax_name: 'VAT', gold: 0.0, silver: 12.0 },
  VE: { tax_name: 'VAT', gold: 0.0, silver: 16.0 },
  VN: { tax_name: 'VAT', gold: 0.0, silver: 10.0 }
};

export const getStandardTaxRule = (countryCode, countryName = '', assetType = 'gold') => {
  const code = (countryCode || '').toUpperCase();
  const asset = (assetType || 'gold').toLowerCase();
  
  if (rates[code]) {
    const percentage = rates[code].gold > 0 ? rates[code].gold : rates[code].silver;
    return {
      country: countryName || code,
      country_code: code,
      tax_name: rates[code].tax_name,
      tax_percentage: percentage,
      status: 'active'
    };
  }
  return {
    country: countryName || code,
    country_code: code,
    tax_name: 'VAT/GST',
    tax_percentage: 15.0, // standard default
    status: 'active'
  };
};
