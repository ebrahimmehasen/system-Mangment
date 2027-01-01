-- CreateEnum
CREATE TYPE "TargetClientBranches" AS ENUM ('yes', 'possible', 'none_found');

-- AlterTable
ALTER TABLE "target_clients" ADD COLUMN     "area" TEXT,
ADD COLUMN     "branches" "TargetClientBranches",
ADD COLUMN     "employee_count" INTEGER,
ADD COLUMN     "industry" TEXT,
ADD COLUMN     "size_level" INTEGER;
