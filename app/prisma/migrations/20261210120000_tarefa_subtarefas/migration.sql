ALTER TABLE "Tarefa" ADD COLUMN "parentId" TEXT;
CREATE INDEX "Tarefa_parentId_idx" ON "Tarefa"("parentId");
ALTER TABLE "Tarefa" ADD CONSTRAINT "Tarefa_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Tarefa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
