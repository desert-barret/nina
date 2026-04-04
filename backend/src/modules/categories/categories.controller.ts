import {
  Controller, Get, Post, Put, Delete,
  Body, Param, Query, ParseIntPipe, UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CategoriesService } from './categories.service';
import {
  CreateCategoryDto, UpdateCategoryDto,
  CreateSubcategoryDto, UpdateSubcategoryDto,
} from './dto/categories.dto';

@Controller('categories')
@UseGuards(JwtAuthGuard)
export class CategoriesController {
  constructor(private readonly svc: CategoriesService) {}

  // ── Categories ──────────────────────────────────────────────────────────

  @Get()
  findAll(@Query('companyId') companyId?: string) {
    return this.svc.findAllCategories(companyId ? parseInt(companyId, 10) : undefined);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) { return this.svc.findOneCategory(id); }

  @Post()
  create(@Body() dto: CreateCategoryDto) { return this.svc.createCategory(dto); }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCategoryDto) {
    return this.svc.updateCategory(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) { return this.svc.removeCategory(id); }

  // ── Subcategories ───────────────────────────────────────────────────────

  @Get(':id/subcategories')
  findSubcategories(@Param('id', ParseIntPipe) id: number) {
    return this.svc.findSubcategoriesByCategory(id);
  }

  @Post(':id/subcategories')
  createSubcategory(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateSubcategoryDto,
  ) { return this.svc.createSubcategory(id, dto); }

  @Put('subcategories/:subId')
  updateSubcategory(
    @Param('subId', ParseIntPipe) subId: number,
    @Body() dto: UpdateSubcategoryDto,
  ) { return this.svc.updateSubcategory(subId, dto); }

  @Delete('subcategories/:subId')
  removeSubcategory(@Param('subId', ParseIntPipe) subId: number) {
    return this.svc.removeSubcategory(subId);
  }
}
