-- CreateTable
CREATE TABLE "Shop" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopDomain" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "ProductPurchaseCount" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopDomain" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "totalCount" INTEGER NOT NULL DEFAULT 0,
    "count24h" INTEGER NOT NULL DEFAULT 0,
    "count7d" INTEGER NOT NULL DEFAULT 0,
    "count30d" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "WidgetSettings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopDomain" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "displayStyle" TEXT NOT NULL DEFAULT '🔥 {count} people purchased this product',
    "timeRange" TEXT NOT NULL DEFAULT 'all-time',
    "minThreshold" INTEGER NOT NULL DEFAULT 0,
    "fontSize" TEXT NOT NULL DEFAULT '14px',
    "color" TEXT NOT NULL DEFAULT '#1a1a1a',
    "backgroundColor" TEXT NOT NULL DEFAULT '#ffffff',
    "borderRadius" TEXT NOT NULL DEFAULT '8px',
    "icon" TEXT NOT NULL DEFAULT '🔥',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "Shop_shopDomain_key" ON "Shop"("shopDomain");

-- CreateIndex
CREATE UNIQUE INDEX "ProductPurchaseCount_shopDomain_productId_key" ON "ProductPurchaseCount"("shopDomain", "productId");

-- CreateIndex
CREATE UNIQUE INDEX "WidgetSettings_shopDomain_key" ON "WidgetSettings"("shopDomain");
