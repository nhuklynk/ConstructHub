-- AlterTable
ALTER TABLE "projects" ADD COLUMN     "removed_at" TIMESTAMP(3),
ADD COLUMN     "removed_by" UUID;
