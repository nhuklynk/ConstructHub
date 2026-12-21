-- CreateEnum
CREATE TYPE "DocumentStatus" AS ENUM ('UPLOADED', 'CONFIRMED');

-- AlterTable
ALTER TABLE "documents" ADD COLUMN     "confirmed_at" TIMESTAMP(3),
ADD COLUMN     "confirmed_by" UUID,
ADD COLUMN     "extracted" JSONB,
ADD COLUMN     "metadata" JSONB,
ADD COLUMN     "status" "DocumentStatus" NOT NULL DEFAULT 'UPLOADED';
