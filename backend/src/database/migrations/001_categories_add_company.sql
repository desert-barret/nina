-- Migration 001: Add companyId to categories table (multi-tenant)
-- Run: node run-migration.js 001

ALTER TABLE `categories`
  ADD COLUMN `companyId` INT NULL AFTER `name`,
  ADD CONSTRAINT `fk_categories_company`
    FOREIGN KEY (`companyId`) REFERENCES `companies` (`id`) ON DELETE CASCADE;

-- Remove global unique constraint on slug, replace with per-company uniqueness
-- (enforced at application level; slug is unique within a company)
ALTER TABLE `categories` DROP INDEX `IDX_categories_slug`;
