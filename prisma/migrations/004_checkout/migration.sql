-- CreateTable
CREATE TABLE `Purchase` (
    `id` VARCHAR(191) NOT NULL,
    `familyId` VARCHAR(191) NOT NULL,
    `buyerEmail` VARCHAR(191) NOT NULL,
    `priceId` VARCHAR(191) NOT NULL,
    `pendingFamily` VARCHAR(191) NULL,
    `providerId` VARCHAR(191) NULL,
    `state` ENUM('PENDING', 'ACTIVE', 'CLOSED', 'REVIEW') NOT NULL DEFAULT 'PENDING',
    `terms` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `completedAt` DATETIME(3) NULL,

    UNIQUE INDEX `Purchase_pendingFamily_key`(`pendingFamily`),
    UNIQUE INDEX `Purchase_providerId_key`(`providerId`),
    INDEX `Purchase_familyId_createdAt_idx`(`familyId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Purchase` ADD CONSTRAINT `Purchase_familyId_fkey` FOREIGN KEY (`familyId`) REFERENCES `Family`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

