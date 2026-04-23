import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { SearchSelect, type SearchSelectOption } from '../../../components/ui';
import { useLanguage } from '../../../contexts/LanguageContext';
import { geoApi } from '../api';

/**
 * Three cascading searchable selects: Country → City → District.
 * Each level clears its downstream when the parent changes, so we never
 * persist a city that doesn't belong to the selected country.
 *
 * Compact: a single value object `{country_id, city_id, district_id}`
 * is passed in/out so forms can persist all three with one `onChange`.
 */
export interface GeoValue {
  country_id: string | null;
  city_id: string | null;
  district_id: string | null;
}

interface Props {
  value: GeoValue;
  onChange: (next: GeoValue) => void;
  required?: boolean;
  disabled?: boolean;
  /** Render inline (grid) vs stacked. */
  layout?: 'grid' | 'stack';
  /** Control which levels to show. Default: all three. */
  levels?: { country?: boolean; city?: boolean; district?: boolean };
}

export const GeographyFields = ({
  value, onChange, required, disabled, layout = 'grid', levels,
}: Props) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const showCountry = levels?.country ?? true;
  const showCity = levels?.city ?? true;
  const showDistrict = levels?.district ?? true;

  const countries = useQuery({
    queryKey: ['geo-countries'],
    queryFn: () => geoApi.countries(),
    staleTime: 10 * 60 * 1000,
  });

  const cities = useQuery({
    queryKey: ['geo-cities', value.country_id],
    queryFn: () => geoApi.cities(value.country_id!),
    enabled: !!value.country_id,
    staleTime: 10 * 60 * 1000,
  });

  const districts = useQuery({
    queryKey: ['geo-districts', value.city_id],
    queryFn: () => geoApi.districts(value.city_id!),
    enabled: !!value.city_id,
    staleTime: 10 * 60 * 1000,
  });

  // When the parent becomes invalid, clear the child to keep the value
  // internally consistent. This matters on initial load where the form
  // might hydrate with a city but no country.
  useEffect(() => {
    if (!value.country_id && (value.city_id || value.district_id)) {
      onChange({ ...value, city_id: null, district_id: null });
    }
  }, [value.country_id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!value.city_id && value.district_id) {
      onChange({ ...value, district_id: null });
    }
  }, [value.city_id]); // eslint-disable-line react-hooks/exhaustive-deps

  const countryOpts = useMemo<SearchSelectOption[]>(
    () => (countries.data ?? []).map((c) => ({
      value: c.id,
      label: language === 'ar' ? c.name_ar : c.name,
      keywords: `${c.name_ar} ${c.iso2} ${c.iso3}`,
      hint: c.dial_code,
    })),
    [countries.data, language],
  );

  const cityOpts = useMemo<SearchSelectOption[]>(
    () => (cities.data ?? []).map((c) => ({
      value: c.id,
      label: language === 'ar' ? c.name_ar : c.name,
      keywords: c.name_ar,
    })),
    [cities.data, language],
  );

  const districtOpts = useMemo<SearchSelectOption[]>(
    () => (districts.data ?? []).map((d) => ({
      value: d.id,
      label: language === 'ar' ? d.name_ar : d.name,
      keywords: d.name_ar,
    })),
    [districts.data, language],
  );

  const wrapper = layout === 'grid'
    ? 'grid gap-3 sm:grid-cols-3'
    : 'flex flex-col gap-3';

  return (
    <div className={wrapper}>
      {showCountry ? (
        <SearchSelect
          label={t('geo.country', { defaultValue: 'Country' })}
          required={required}
          disabled={disabled}
          value={value.country_id}
          onChange={(id) => onChange({ country_id: id, city_id: null, district_id: null })}
          options={countryOpts}
        />
      ) : null}

      {showCity ? (
        <SearchSelect
          label={t('geo.city', { defaultValue: 'City' })}
          disabled={disabled || !value.country_id || cities.isLoading}
          value={value.city_id}
          onChange={(id) => onChange({ ...value, city_id: id, district_id: null })}
          options={cityOpts}
          placeholder={value.country_id ? undefined : t('geo.pick_country_first', { defaultValue: 'Pick a country first' })}
        />
      ) : null}

      {showDistrict ? (
        <SearchSelect
          label={t('geo.district', { defaultValue: 'District' })}
          disabled={disabled || !value.city_id || districts.isLoading}
          value={value.district_id}
          onChange={(id) => onChange({ ...value, district_id: id })}
          options={districtOpts}
          placeholder={value.city_id ? undefined : t('geo.pick_city_first', { defaultValue: 'Pick a city first' })}
        />
      ) : null}
    </div>
  );
};
