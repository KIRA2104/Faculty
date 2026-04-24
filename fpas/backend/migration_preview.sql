-- AlterTable
ALTER TABLE "KpiMaster" ADD COLUMN     "description" TEXT DEFAULT '',
ADD COLUMN     "targetDesignations" "Designation"[] DEFAULT ARRAY['Professor', 'AssociateProfessor', 'AssistantProfessor']::"Designation"[];

