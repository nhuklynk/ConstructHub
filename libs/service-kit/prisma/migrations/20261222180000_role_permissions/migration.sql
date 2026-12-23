-- CreateEnum
CREATE TYPE "Permission" AS ENUM ('PROJECT_EDIT', 'PROJECT_DELETE', 'MEMBER_MANAGE', 'CONTRACT_EDIT', 'DOCUMENT_UPLOAD', 'DOCUMENT_CONFIRM', 'DOCUMENT_REMOVE');

-- CreateTable
CREATE TABLE "role_permissions" (
    "role" "ProjectRole" NOT NULL,
    "permission" "Permission" NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("role","permission")
);

-- The rules that were fixed in code until now.
INSERT INTO "role_permissions" ("role", "permission") VALUES
    ('MANAGER', 'PROJECT_EDIT'),
    ('MANAGER', 'PROJECT_DELETE'),
    ('MANAGER', 'MEMBER_MANAGE'),
    ('MANAGER', 'CONTRACT_EDIT'),
    ('MANAGER', 'DOCUMENT_UPLOAD'),
    ('MANAGER', 'DOCUMENT_CONFIRM'),
    ('MANAGER', 'DOCUMENT_REMOVE'),
    ('DOCUMENT_CONTROLLER', 'DOCUMENT_UPLOAD'),
    ('DOCUMENT_CONTROLLER', 'DOCUMENT_CONFIRM'),
    ('DOCUMENT_CONTROLLER', 'DOCUMENT_REMOVE'),
    ('ENGINEER', 'DOCUMENT_UPLOAD'),
    ('ACCOUNTANT', 'DOCUMENT_UPLOAD');
