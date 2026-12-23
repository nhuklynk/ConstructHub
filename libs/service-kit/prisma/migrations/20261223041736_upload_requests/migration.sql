-- CreateEnum
CREATE TYPE "ProcessingStatus" AS ENUM ('NOT_STARTED', 'PROCESSING', 'PASSED', 'NEEDS_REVIEW', 'FAILED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "UploadStatus" AS ENUM ('ACCEPTED', 'COMPLETED', 'FAILED');

-- AlterTable
ALTER TABLE "documents" ADD COLUMN     "processing" "ProcessingStatus",
ADD COLUMN     "processing_notes" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "upload_requests" (
    "id" UUID NOT NULL,
    "contract_id" UUID NOT NULL,
    "item_code" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "requested_by" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "status" "UploadStatus" NOT NULL DEFAULT 'ACCEPTED',

    CONSTRAINT "upload_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "upload_requests_contract_id_created_at_idx" ON "upload_requests"("contract_id", "created_at");

-- AddForeignKey
ALTER TABLE "upload_requests" ADD CONSTRAINT "upload_requests_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
