-- CreateTable
CREATE TABLE "roles" (
    "id" UUID NOT NULL,
    "code" TEXT,
    "name" TEXT NOT NULL,
    "permissions" "Permission"[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_code_key" ON "roles"("code");

-- CreateIndex
CREATE UNIQUE INDEX "roles_name_key" ON "roles"("name");

-- The default roles, with the permissions admins had already set for them.
INSERT INTO "roles" ("id", "code", "name", "permissions")
SELECT gen_random_uuid(), d.code, d.name,
       ARRAY(SELECT rp."permission" FROM "role_permissions" rp WHERE rp."role"::text = d.code ORDER BY rp."permission")
FROM (VALUES
    ('MANAGER', 'Quản lý dự án'),
    ('DOCUMENT_CONTROLLER', 'Cán bộ hồ sơ'),
    ('ENGINEER', 'Kỹ thuật / QA-QC'),
    ('ACCOUNTANT', 'Kế toán'),
    ('VIEWER', 'Xem')
) AS d(code, name);

-- One role per user instead of one per project. Someone with different roles keeps the last in spec order
-- (VIEWER is last), so nobody gains rights in a project; someone in no project becomes VIEWER.
ALTER TABLE "users" ADD COLUMN "role_id" UUID;
UPDATE "users" u SET "role_id" = (
    SELECT r."id" FROM "roles" r
    WHERE r."code" = COALESCE((SELECT max(m."role")::text FROM "project_members" m WHERE m."user_id" = u."id"), 'VIEWER')
);
ALTER TABLE "users" ALTER COLUMN "role_id" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- DropTable
DROP TABLE "role_permissions";

-- AlterTable
ALTER TABLE "project_members" DROP COLUMN "role";

-- DropEnum
DROP TYPE "ProjectRole";
