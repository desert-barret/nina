import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './entities/category.entity';
import { Subcategory } from './entities/subcategory.entity';
import {
  CreateCategoryDto, UpdateCategoryDto,
  CreateSubcategoryDto, UpdateSubcategoryDto,
} from './dto/categories.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category) private categoryRepo: Repository<Category>,
    @InjectRepository(Subcategory) private subcategoryRepo: Repository<Subcategory>,
  ) {}

  // ── Categories ──────────────────────────────────────────────────────────

  findAllCategories(companyId?: number) {
    const where = companyId !== undefined ? { companyId } : {};
    return this.categoryRepo.find({ where, relations: ['subcategories'], order: { name: 'ASC' } });
  }

  async findOneCategory(id: number) {
    const category = await this.categoryRepo.findOne({ where: { id }, relations: ['subcategories'] });
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  async createCategory(dto: CreateCategoryDto) {
    const where: any = { slug: dto.slug };
    if (dto.companyId !== undefined) where.companyId = dto.companyId;
    const exists = await this.categoryRepo.findOne({ where });
    if (exists) throw new ConflictException('A category with this slug already exists for this company');
    const category = this.categoryRepo.create(dto);
    return this.categoryRepo.save(category);
  }

  async updateCategory(id: number, dto: UpdateCategoryDto) {
    const current = await this.findOneCategory(id);
    if (dto.slug) {
      const where: any = { slug: dto.slug };
      if (current.companyId !== null) where.companyId = current.companyId;
      const exists = await this.categoryRepo.findOne({ where });
      if (exists && exists.id !== id) throw new ConflictException('Slug already in use');
    }
    await this.categoryRepo.update(id, dto);
    return this.findOneCategory(id);
  }

  async removeCategory(id: number) {
    await this.findOneCategory(id);
    await this.categoryRepo.delete(id);
    return { deleted: true };
  }

  // ── Subcategories ───────────────────────────────────────────────────────

  findSubcategoriesByCategory(categoryId: number) {
    return this.subcategoryRepo.find({ where: { categoryId }, order: { name: 'ASC' } });
  }

  async findOneSubcategory(id: number) {
    const subcategory = await this.subcategoryRepo.findOne({ where: { id }, relations: ['category'] });
    if (!subcategory) throw new NotFoundException('Subcategory not found');
    return subcategory;
  }

  async createSubcategory(categoryId: number, dto: CreateSubcategoryDto) {
    await this.findOneCategory(categoryId);
    const exists = await this.subcategoryRepo.findOne({ where: { categoryId, slug: dto.slug } });
    if (exists) throw new ConflictException('A subcategory with this slug already exists in this category');
    const subcategory = this.subcategoryRepo.create({ ...dto, categoryId });
    return this.subcategoryRepo.save(subcategory);
  }

  async updateSubcategory(id: number, dto: UpdateSubcategoryDto) {
    const subcategory = await this.findOneSubcategory(id);
    if (dto.slug) {
      const exists = await this.subcategoryRepo.findOne({ where: { categoryId: subcategory.categoryId, slug: dto.slug } });
      if (exists && exists.id !== id) throw new ConflictException('Slug already in use in this category');
    }
    await this.subcategoryRepo.update(id, dto);
    return this.findOneSubcategory(id);
  }

  async removeSubcategory(id: number) {
    await this.findOneSubcategory(id);
    await this.subcategoryRepo.delete(id);
    return { deleted: true };
  }
}
