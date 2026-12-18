ALTER TABLE "User"
  ADD COLUMN "piUid" TEXT,
  ALTER COLUMN "email" DROP NOT NULL,
  ALTER COLUMN "passwordHash" DROP NOT NULL;

CREATE UNIQUE INDEX "User_piUid_key" ON "User"("piUid");
