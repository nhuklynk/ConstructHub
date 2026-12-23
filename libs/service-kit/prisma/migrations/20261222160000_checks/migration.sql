-- CreateEnum
CREATE TYPE "CheckKind" AS ENUM ('DOCUMENT', 'DRAWING');

-- CreateTable
CREATE TABLE "checks" (
    "id" UUID NOT NULL,
    "kind" "CheckKind" NOT NULL,
    "item_code" TEXT,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "checks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "checks_user_id_idx" ON "checks"("user_id");

