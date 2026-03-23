import { categoryRepository } from '../repositories/category-repository';
import { auditService } from './audit-service';
import { Category, CreateCategoryInput, UpdateCategoryInput } from '../types/category';

export const categoryService = {
  async createCategory(actorId: string, input: CreateCategoryInput): Promise<Category> {
    const existing = await categoryRepository.findByName(input.name);
    if (existing) throw Object.assign(new Error('Category name already exists'), { statusCode: 409 });
    const category = await categoryRepository.create(input);
    await auditService.logEvent(actorId, 'category.created', 'Category', category.categoryId, { name: category.name });
    return category;
  },

  async listCategories(isAdmin: boolean): Promise<Category[]> {
    return categoryRepository.list(isAdmin);
  },

  async updateCategory(actorId: string, categoryId: string, input: UpdateCategoryInput): Promise<Category> {
    const existing = await categoryRepository.getById(categoryId);
    if (!existing) throw Object.assign(new Error('Category not found'), { statusCode: 404 });

    if (input.name && input.name !== existing.name) {
      const nameConflict = await categoryRepository.findByName(input.name);
      if (nameConflict && nameConflict.categoryId !== categoryId) {
        throw Object.assign(new Error('Category name already exists'), { statusCode: 409 });
      }
    }

    const updated = await categoryRepository.update(categoryId, input);
    if (!updated) throw Object.assign(new Error('Category not found'), { statusCode: 404 });
    await auditService.logEvent(actorId, 'category.updated', 'Category', categoryId, { changes: input });
    return updated;
  },

  async deactivateCategory(actorId: string, categoryId: string): Promise<void> {
    const existing = await categoryRepository.getById(categoryId);
    if (!existing) throw Object.assign(new Error('Category not found'), { statusCode: 404 });
    // Idempotent: already inactive is a no-op
    if (!existing.active) return;
    await categoryRepository.deactivate(categoryId);
    await auditService.logEvent(actorId, 'category.deactivated', 'Category', categoryId, { name: existing.name });
  },
};
