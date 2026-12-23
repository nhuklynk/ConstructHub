import type { ContractType, Permission, StructureType, WorkType } from "@/types";
import type { MessageKey } from "@/lib/i18n";

export const structureTypeLabel: Record<StructureType, MessageKey> = {
  ROAD: "structureType.road",
  BRIDGE: "structureType.bridge",
  CULVERT: "structureType.culvert",
};

export const workTypeLabel: Record<WorkType, MessageKey> = {
  NEW_CONSTRUCTION: "workType.new",
  UPGRADE: "workType.upgrade",
  REPAIR: "workType.repair",
};

export const permissionLabel: Record<Permission, MessageKey> = {
  PROJECT_EDIT: "permission.projectEdit",
  PROJECT_DELETE: "project.delete",
  MEMBER_MANAGE: "permission.memberManage",
  CONTRACT_EDIT: "permission.contractEdit",
  DOCUMENT_UPLOAD: "permission.documentUpload",
  DOCUMENT_CONFIRM: "permission.documentConfirm",
  DOCUMENT_REMOVE: "permission.documentRemove",
};

export const contractTypeLabel: Record<ContractType, MessageKey> = {
  UNIT_PRICE_FIXED: "contractType.fixedUnitPrice",
  UNIT_PRICE_ADJUSTABLE: "contractType.adjustableUnitPrice",
  LUMP_SUM: "contractType.lumpSum",
};
