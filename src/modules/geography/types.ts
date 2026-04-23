export interface Country {
  id: string;
  iso2: string;
  iso3: string;
  name: string;
  name_ar: string;
  dial_code: string;
  currency_code: string;
  phone_format: string | null;
  phone_regex: string | null;
  phone_national_length: number | null;
}

export interface City {
  id: string;
  country_id: string;
  name: string;
  name_ar: string;
}

export interface District {
  id: string;
  city_id: string;
  name: string;
  name_ar: string;
}

export interface PhoneFormatResult {
  valid: boolean;
  e164: string | null;
  formatted: string | null;
}
