import api from './api';

export interface Category {
  categoryId: string;
  name: string;
  description?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCategoryInput {
  name: string;
  description?: string;
}

export interface UpdateCategoryInput {
  name?: string;
  description?: string;
}

export const categoryService = {
  async listCategories(): Promise<Category[]> {
    const res = await api.get<{ categories: Category[] }>('/categories');
    return res.data.categories;
  },

  async createCategory(input: CreateCategoryInput): Promise<Category> {
    const res = await api.post<{ category: Category }>('/categories', input);
    return res.data.category;
  },

  async updateCategory(categoryId: string, input: UpdateCategoryInput): Promise<Category> {
    const res = await api.put<{ category: Category }>(`/categories/${categoryId}`, input);
    return res.data.category;
  },

  async deactivateCategory(categoryId: string): Promise<void> {
    await api.put(`/categories/${categoryId}/deactivate`);
  },
};
