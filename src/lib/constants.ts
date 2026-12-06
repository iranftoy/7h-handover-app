export const DOC_STATUS = {
  DRAFT: "DRAFT",
  PENDING: "PENDING",
  PUBLISHED: "PUBLISHED",
  ARCHIVED: "ARCHIVED",
} as const;

export type DocStatusValue = (typeof DOC_STATUS)[keyof typeof DOC_STATUS];

export const ROLE_LABELS: Record<string, string> = {
  MEMBER: "普通社员",
  ADMIN: "管理员",
};

export const DOC_STATUS_LABELS: Record<string, string> = {
  DRAFT: "草稿",
  PENDING: "待审核",
  PUBLISHED: "已发布",
  ARCHIVED: "已归档",
};

export const DOC_STATUS_STYLES: Record<string, string> = {
  DRAFT: "bg-outline-variant/40 text-on-surface-variant",
  PENDING: "bg-warning-container text-on-warning-container",
  PUBLISHED: "bg-success-container text-on-success-container",
  ARCHIVED: "bg-surface-container-highest text-on-surface-variant",
};

export const PAGE_SIZE = 9;
export const SITE_NAME = "创客七户社 · 交接知识库";
export const SITE_SHORT = "7hmakers";
