import { apiClient } from '../../api/client';
import type {
  Paginated,
  Product,
  ProductCategory,
  ProductFilters,
  StoreCategoryPayload,
  StoreProductPayload,
  StoreTaxPayload,
  StoreUnitPayload,
  Tax,
  UnitOfMeasure,
  UpdateProductPayload,
} from './types';

const companyRequest = { tokenKind: 'company' as const };

interface Envelope<T> {
  data: T;
}

const stripEmpty = (filters: object) =>
  Object.fromEntries(
    Object.entries(filters as Record<string, unknown>).filter(
      ([, v]) => v !== '' && v !== undefined && v !== null,
    ),
  );

export const productApi = {
  async list(filters: ProductFilters = {}) {
    const { data } = await apiClient.get<Paginated<Product>>('/products', {
      ...companyRequest,
      params: stripEmpty(filters),
    });
    return data;
  },
  async show(id: string) {
    const { data } = await apiClient.get<Envelope<Product>>(`/products/${id}`, companyRequest);
    return data.data;
  },
  async create(payload: StoreProductPayload) {
    const { data } = await apiClient.post<Envelope<Product>>('/products', payload, companyRequest);
    return data.data;
  },
  async update(id: string, payload: UpdateProductPayload) {
    const { data } = await apiClient.patch<Envelope<Product>>(`/products/${id}`, payload, companyRequest);
    return data.data;
  },
  async deactivate(id: string) {
    await apiClient.delete(`/products/${id}`, companyRequest);
  },
};

export const categoryApi = {
  async list() {
    const { data } = await apiClient.get<Envelope<ProductCategory[]>>(
      '/product-categories',
      companyRequest,
    );
    return data.data;
  },
  async create(payload: StoreCategoryPayload) {
    const { data } = await apiClient.post<Envelope<ProductCategory>>(
      '/product-categories',
      payload,
      companyRequest,
    );
    return data.data;
  },
  async update(id: string, payload: StoreCategoryPayload) {
    const { data } = await apiClient.patch<Envelope<ProductCategory>>(
      `/product-categories/${id}`,
      payload,
      companyRequest,
    );
    return data.data;
  },
  async delete(id: string) {
    await apiClient.delete(`/product-categories/${id}`, companyRequest);
  },
};

export const taxApi = {
  async list() {
    const { data } = await apiClient.get<Envelope<Tax[]>>('/taxes', companyRequest);
    return data.data;
  },
  async create(payload: StoreTaxPayload) {
    const { data } = await apiClient.post<Envelope<Tax>>('/taxes', payload, companyRequest);
    return data.data;
  },
  async update(id: string, payload: StoreTaxPayload) {
    const { data } = await apiClient.patch<Envelope<Tax>>(`/taxes/${id}`, payload, companyRequest);
    return data.data;
  },
  async delete(id: string) {
    await apiClient.delete(`/taxes/${id}`, companyRequest);
  },
};

export const unitApi = {
  async list() {
    const { data } = await apiClient.get<Envelope<UnitOfMeasure[]>>('/units', companyRequest);
    return data.data;
  },
  async create(payload: StoreUnitPayload) {
    const { data } = await apiClient.post<Envelope<UnitOfMeasure>>('/units', payload, companyRequest);
    return data.data;
  },
  async update(id: string, payload: StoreUnitPayload) {
    const { data } = await apiClient.patch<Envelope<UnitOfMeasure>>(`/units/${id}`, payload, companyRequest);
    return data.data;
  },
  async delete(id: string) {
    await apiClient.delete(`/units/${id}`, companyRequest);
  },
};
