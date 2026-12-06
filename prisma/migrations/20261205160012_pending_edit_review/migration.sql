-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_PendingEdit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "documentId" TEXT NOT NULL,
    "editorId" TEXT NOT NULL,
    "editorName" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "content" TEXT NOT NULL DEFAULT '',
    "categoryId" TEXT,
    "tags" TEXT NOT NULL DEFAULT '[]',
    "rejected" BOOLEAN NOT NULL DEFAULT false,
    "reviewNote" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PendingEdit_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_PendingEdit" ("categoryId", "content", "createdAt", "documentId", "editorId", "editorName", "id", "summary", "tags", "title", "updatedAt") SELECT "categoryId", "content", "createdAt", "documentId", "editorId", "editorName", "id", "summary", "tags", "title", "updatedAt" FROM "PendingEdit";
DROP TABLE "PendingEdit";
ALTER TABLE "new_PendingEdit" RENAME TO "PendingEdit";
CREATE UNIQUE INDEX "PendingEdit_documentId_key" ON "PendingEdit"("documentId");
CREATE INDEX "PendingEdit_rejected_idx" ON "PendingEdit"("rejected");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
