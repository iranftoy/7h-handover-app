"use client";

import Link from "next/link";
import { Archive, ArrowUpDown, CheckCheck, Pencil, Trash2 } from "lucide-react";
import { DOC_STATUS } from "@/lib/constants";
import {
  archiveDocumentAction,
  deleteDocumentAction,
  publishDocumentAction,
  togglePinAction,
} from "@/server/actions/documents";
import { Button } from "@/components/ui/button";

export function DocAdminBar({
  docId,
  slug,
  status,
  pinned,
  isAdmin,
  canEdit,
  canDelete,
}: {
  docId: string;
  slug: string;
  status: string;
  pinned: boolean;
  isAdmin: boolean;
  canEdit: boolean;
  canDelete: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {canEdit ? (
        <Link
          href={`/docs/${slug}/edit`}
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-medium text-on-primary transition-colors hover:bg-primary/90"
        >
          <Pencil className="h-4 w-4" />
          编辑
        </Link>
      ) : null}

      {isAdmin ? (
        <>
          {status !== DOC_STATUS.PUBLISHED ? (
            <form action={publishDocumentAction}>
              <input type="hidden" name="docId" value={docId} />
              <Button type="submit" size="sm" variant="tonal">
                <CheckCheck className="h-4 w-4" />
                发布
              </Button>
            </form>
          ) : (
            <form action={archiveDocumentAction}>
              <input type="hidden" name="docId" value={docId} />
              <Button type="submit" size="sm" variant="outlined">
                <Archive className="h-4 w-4" />
                归档
              </Button>
            </form>
          )}
          <form action={togglePinAction}>
            <input type="hidden" name="docId" value={docId} />
            <Button type="submit" size="sm" variant="text">
              <ArrowUpDown className="h-4 w-4" />
              {pinned ? "取消置顶" : "置顶"}
            </Button>
          </form>
        </>
      ) : null}

      {canDelete ? (
        <form
          action={deleteDocumentAction}
          onSubmit={(event) => {
            if (!window.confirm("确定删除这篇文档？删除后不可恢复。")) event.preventDefault();
          }}
        >
          <input type="hidden" name="docId" value={docId} />
          <input type="hidden" name="redirectTo" value="/" />
          <Button type="submit" size="sm" variant="text" className="text-error hover:bg-error/10">
            <Trash2 className="h-4 w-4" />
            删除
          </Button>
        </form>
      ) : null}
    </div>
  );
}
