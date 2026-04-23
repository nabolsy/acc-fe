import { apiClient } from '../../api/client';
import type { City, Country, District, PhoneFormatResult } from './types';

const cr = { tokenKind: 'company' as const };
type Env<T> = { data: T };

/**
 * Reference data that never changes per-tenant. Long cache in caller
 * (React Query) is safe.
 */
export const geoApi = {
  async countries() {
    const { data } = await apiClient.get<Env<Country[]>>('/geo/countries', cr);
    return data.data;
  },
  async cities(countryId: string) {
    const { data } = await apiClient.get<Env<City[]>>('/geo/cities', {
      ...cr, params: { country_id: countryId },
    });
    return data.data;
  },
  async districts(cityId: string) {
    const { data } = await apiClient.get<Env<District[]>>('/geo/districts', {
      ...cr, params: { city_id: cityId },
    });
    return data.data;
  },
  async formatPhone(countryId: string, phone: string) {
    const { data } = await apiClient.post<Env<PhoneFormatResult>>('/geo/phone/format',
      { country_id: countryId, phone }, cr);
    return data.data;
  },
};
