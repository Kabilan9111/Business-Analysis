-- CreateTable
CREATE TABLE "customers" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "companyRegistration" TEXT,
    "industry" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "country" TEXT NOT NULL DEFAULT 'India',
    "phone" TEXT,
    "subscriptionTier" TEXT NOT NULL DEFAULT 'pro',
    "customerLifetimeValue" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "churnRiskScore" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT,
    "basePrice" DECIMAL(15,2) NOT NULL,
    "monthlyRecurringRevenue" DECIMAL(15,2) NOT NULL,
    "annualPrice" DECIMAL(15,2) NOT NULL,
    "conversionRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "profitMargin" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "totalUnitsSold" INTEGER NOT NULL DEFAULT 0,
    "totalRevenueGenerated" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "growthPercentage" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "paymentStatus" TEXT NOT NULL DEFAULT 'completed',
    "refundStatus" TEXT NOT NULL DEFAULT 'none',
    "refundAmount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "salesChannel" TEXT NOT NULL DEFAULT 'website',
    "region" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "forecasts" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "forecastDate" TIMESTAMP(3) NOT NULL,
    "predictedRevenue" DECIMAL(15,2) NOT NULL,
    "lowerBound" DECIMAL(15,2) NOT NULL,
    "upperBound" DECIMAL(15,2) NOT NULL,
    "confidenceScore" DECIMAL(5,2) NOT NULL DEFAULT 95,
    "anomalyScore" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "trendDirection" TEXT NOT NULL DEFAULT 'stable',
    "modelVersion" TEXT NOT NULL DEFAULT '1.0',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "forecasts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "revenue_insights" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "insightType" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "confidenceScore" INTEGER NOT NULL DEFAULT 80,
    "affectedRegion" TEXT,
    "affectedProduct" TEXT,
    "severity" TEXT NOT NULL DEFAULT 'medium',
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),

    CONSTRAINT "revenue_insights_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "risk_alerts" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "alertTitle" TEXT NOT NULL,
    "alertMessage" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'medium',
    "riskCategory" TEXT NOT NULL,
    "isResolved" BOOLEAN NOT NULL DEFAULT false,
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "risk_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "region_performance" (
    "id" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "totalRevenue" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "totalOrders" INTEGER NOT NULL DEFAULT 0,
    "averageOrderValue" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "customerCount" INTEGER NOT NULL DEFAULT 0,
    "growthPercentage" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "marketShare" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "conversionRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "churnRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "lastUpdated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "region_performance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_performance" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "totalRevenue" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "totalOrders" INTEGER NOT NULL DEFAULT 0,
    "averageOrderValue" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "unitsSold" INTEGER NOT NULL DEFAULT 0,
    "conversionRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "growthPercentage" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "refundRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "customerCount" INTEGER NOT NULL DEFAULT 0,
    "repeatCustomers" INTEGER NOT NULL DEFAULT 0,
    "lastUpdated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_performance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_activities" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "activityType" TEXT NOT NULL,
    "metadata" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_metrics" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "totalRevenue" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "totalOrders" INTEGER NOT NULL DEFAULT 0,
    "newCustomers" INTEGER NOT NULL DEFAULT 0,
    "churnedCustomers" INTEGER NOT NULL DEFAULT 0,
    "averageOrderValue" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "conversionRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "refundRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "monthly_metrics" (
    "id" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "totalRevenue" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "totalOrders" INTEGER NOT NULL DEFAULT 0,
    "newCustomers" INTEGER NOT NULL DEFAULT 0,
    "repeatOrders" INTEGER NOT NULL DEFAULT 0,
    "averageOrderValue" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "conversionRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "retentionRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "firstName" TEXT,
    "lastName" TEXT,
    "role" TEXT NOT NULL DEFAULT 'user',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastLoginAt" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "forecast_models" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "modelType" TEXT NOT NULL,
    "version" TEXT NOT NULL DEFAULT '1.0',
    "accuracy" DECIMAL(5,2) NOT NULL,
    "mape" DECIMAL(5,2) NOT NULL,
    "rmse" DECIMAL(15,2) NOT NULL,
    "mae" DECIMAL(15,2) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "deployedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "forecast_models_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "forecast_accuracy" (
    "id" TEXT NOT NULL,
    "forecastId" TEXT NOT NULL,
    "actualRevenue" DECIMAL(15,2) NOT NULL,
    "predictedRevenue" DECIMAL(15,2) NOT NULL,
    "absoluteError" DECIMAL(15,2) NOT NULL,
    "percentageError" DECIMAL(5,2) NOT NULL,
    "evaluatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "forecast_accuracy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "anomalies" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'medium',
    "description" TEXT NOT NULL,
    "anomalyScore" DECIMAL(5,2) NOT NULL,
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isInvestigated" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "anomalies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_predictions" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "churnRisk" DECIMAL(5,2) NOT NULL,
    "ltv_predicted" DECIMAL(15,2) NOT NULL,
    "repurchaseProbability" DECIMAL(5,2) NOT NULL,
    "daysUntilChurn" INTEGER,
    "segmentPredicted" TEXT,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_predictions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "status" TEXT NOT NULL DEFAULT 'completed',
    "paymentMethod" TEXT,
    "refundedAt" TIMESTAMP(3),
    "refundedAmount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "source" TEXT NOT NULL,
    "metadata" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscriptions" (
    "id" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "planName" TEXT NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "billingCycle" TEXT NOT NULL DEFAULT 'monthly',
    "status" TEXT NOT NULL DEFAULT 'active',
    "currentPeriodStart" TIMESTAMP(3) NOT NULL,
    "currentPeriodEnd" TIMESTAMP(3) NOT NULL,
    "canceledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shopify_sync_logs" (
    "id" TEXT NOT NULL,
    "syncType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "recordsProcessed" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "shopify_sync_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stripe_sync_logs" (
    "id" TEXT NOT NULL,
    "syncType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "recordsProcessed" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "stripe_sync_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ga_sync_logs" (
    "id" TEXT NOT NULL,
    "syncType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "recordsProcessed" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "ga_sync_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alert_history" (
    "id" TEXT NOT NULL,
    "alertTitle" TEXT NOT NULL,
    "alertMessage" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "aiRecommendation" TEXT,
    "dismissedAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "alert_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_recommendations" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "expectedImpact" TEXT NOT NULL,
    "confidenceScore" INTEGER NOT NULL DEFAULT 0,
    "actionRequired" TEXT,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "implementedAt" TIMESTAMP(3),

    CONSTRAINT "ai_recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "funnel_analytics" (
    "id" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "conversionRate" DECIMAL(5,2) NOT NULL,
    "predictedCount" INTEGER,
    "predictedConversion" DECIMAL(5,2) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "funnel_analytics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_forecasts" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "currentStock" INTEGER NOT NULL,
    "predictedDepletion" TIMESTAMP(3),
    "reorderDate" TIMESTAMP(3),
    "stockoutRisk" TEXT NOT NULL DEFAULT 'low',
    "recommendedAction" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "inventory_forecasts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "file_uploads" (
    "id" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "filePath" TEXT NOT NULL,
    "fileFormat" TEXT NOT NULL,
    "uploadStatus" TEXT NOT NULL DEFAULT 'uploaded',
    "analysisStatus" TEXT NOT NULL DEFAULT 'pending',
    "errorMessage" TEXT,
    "recordsExtracted" INTEGER NOT NULL DEFAULT 0,
    "dataPreview" TEXT,
    "aiInsights" TEXT,
    "aggregatedMetrics" TEXT,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "analyzedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),

    CONSTRAINT "file_uploads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analyzed_data" (
    "id" TEXT NOT NULL,
    "fileUploadId" TEXT NOT NULL,
    "rowNumber" INTEGER NOT NULL,
    "dataType" TEXT NOT NULL,
    "extractedData" TEXT NOT NULL,
    "normalizedData" TEXT,
    "aiAnalysis" TEXT,
    "confidence" DECIMAL(5,2) NOT NULL DEFAULT 95,
    "mappedTo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analyzed_data_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "uploaded_business_metrics" (
    "id" TEXT NOT NULL,
    "fileUploadId" TEXT NOT NULL,
    "metricDate" TIMESTAMP(3) NOT NULL,
    "metricType" TEXT NOT NULL,
    "metricName" TEXT NOT NULL,
    "metricValue" DECIMAL(15,2) NOT NULL,
    "aggregationType" TEXT NOT NULL DEFAULT 'sum',
    "dimension" TEXT,
    "dimensionValue" TEXT,
    "aiInsight" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "uploaded_business_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "customers_email_key" ON "customers"("email");

-- CreateIndex
CREATE INDEX "customers_region_idx" ON "customers"("region");

-- CreateIndex
CREATE INDEX "customers_city_idx" ON "customers"("city");

-- CreateIndex
CREATE INDEX "customers_subscriptionTier_idx" ON "customers"("subscriptionTier");

-- CreateIndex
CREATE INDEX "products_category_idx" ON "products"("category");

-- CreateIndex
CREATE UNIQUE INDEX "orders_orderId_key" ON "orders"("orderId");

-- CreateIndex
CREATE INDEX "orders_customerId_idx" ON "orders"("customerId");

-- CreateIndex
CREATE INDEX "orders_productId_idx" ON "orders"("productId");

-- CreateIndex
CREATE INDEX "orders_region_idx" ON "orders"("region");

-- CreateIndex
CREATE INDEX "orders_createdAt_idx" ON "orders"("createdAt");

-- CreateIndex
CREATE INDEX "orders_paymentStatus_idx" ON "orders"("paymentStatus");

-- CreateIndex
CREATE INDEX "forecasts_productId_idx" ON "forecasts"("productId");

-- CreateIndex
CREATE INDEX "forecasts_forecastDate_idx" ON "forecasts"("forecastDate");

-- CreateIndex
CREATE INDEX "revenue_insights_generatedAt_idx" ON "revenue_insights"("generatedAt");

-- CreateIndex
CREATE INDEX "revenue_insights_insightType_idx" ON "revenue_insights"("insightType");

-- CreateIndex
CREATE INDEX "risk_alerts_customerId_idx" ON "risk_alerts"("customerId");

-- CreateIndex
CREATE INDEX "risk_alerts_severity_idx" ON "risk_alerts"("severity");

-- CreateIndex
CREATE INDEX "risk_alerts_detectedAt_idx" ON "risk_alerts"("detectedAt");

-- CreateIndex
CREATE UNIQUE INDEX "region_performance_region_key" ON "region_performance"("region");

-- CreateIndex
CREATE UNIQUE INDEX "product_performance_productId_key" ON "product_performance"("productId");

-- CreateIndex
CREATE INDEX "user_activities_customerId_idx" ON "user_activities"("customerId");

-- CreateIndex
CREATE INDEX "user_activities_timestamp_idx" ON "user_activities"("timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "daily_metrics_date_key" ON "daily_metrics"("date");

-- CreateIndex
CREATE UNIQUE INDEX "monthly_metrics_year_month_key" ON "monthly_metrics"("year", "month");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE INDEX "forecast_models_modelType_idx" ON "forecast_models"("modelType");

-- CreateIndex
CREATE INDEX "forecast_accuracy_forecastId_idx" ON "forecast_accuracy"("forecastId");

-- CreateIndex
CREATE INDEX "anomalies_type_idx" ON "anomalies"("type");

-- CreateIndex
CREATE INDEX "anomalies_severity_idx" ON "anomalies"("severity");

-- CreateIndex
CREATE INDEX "anomalies_detectedAt_idx" ON "anomalies"("detectedAt");

-- CreateIndex
CREATE INDEX "customer_predictions_customerId_idx" ON "customer_predictions"("customerId");

-- CreateIndex
CREATE INDEX "customer_predictions_churnRisk_idx" ON "customer_predictions"("churnRisk");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_externalId_key" ON "transactions"("externalId");

-- CreateIndex
CREATE INDEX "transactions_externalId_idx" ON "transactions"("externalId");

-- CreateIndex
CREATE INDEX "transactions_status_idx" ON "transactions"("status");

-- CreateIndex
CREATE INDEX "transactions_source_idx" ON "transactions"("source");

-- CreateIndex
CREATE INDEX "transactions_createdAt_idx" ON "transactions"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "subscriptions_externalId_key" ON "subscriptions"("externalId");

-- CreateIndex
CREATE INDEX "subscriptions_externalId_idx" ON "subscriptions"("externalId");

-- CreateIndex
CREATE INDEX "subscriptions_status_idx" ON "subscriptions"("status");

-- CreateIndex
CREATE INDEX "shopify_sync_logs_syncType_idx" ON "shopify_sync_logs"("syncType");

-- CreateIndex
CREATE INDEX "shopify_sync_logs_status_idx" ON "shopify_sync_logs"("status");

-- CreateIndex
CREATE INDEX "stripe_sync_logs_syncType_idx" ON "stripe_sync_logs"("syncType");

-- CreateIndex
CREATE INDEX "stripe_sync_logs_status_idx" ON "stripe_sync_logs"("status");

-- CreateIndex
CREATE INDEX "ga_sync_logs_syncType_idx" ON "ga_sync_logs"("syncType");

-- CreateIndex
CREATE INDEX "ga_sync_logs_status_idx" ON "ga_sync_logs"("status");

-- CreateIndex
CREATE INDEX "alert_history_severity_idx" ON "alert_history"("severity");

-- CreateIndex
CREATE INDEX "alert_history_status_idx" ON "alert_history"("status");

-- CreateIndex
CREATE INDEX "alert_history_createdAt_idx" ON "alert_history"("createdAt");

-- CreateIndex
CREATE INDEX "ai_recommendations_category_idx" ON "ai_recommendations"("category");

-- CreateIndex
CREATE INDEX "ai_recommendations_confidenceScore_idx" ON "ai_recommendations"("confidenceScore");

-- CreateIndex
CREATE INDEX "funnel_analytics_date_idx" ON "funnel_analytics"("date");

-- CreateIndex
CREATE INDEX "inventory_forecasts_productId_idx" ON "inventory_forecasts"("productId");

-- CreateIndex
CREATE INDEX "file_uploads_uploadStatus_idx" ON "file_uploads"("uploadStatus");

-- CreateIndex
CREATE INDEX "file_uploads_analysisStatus_idx" ON "file_uploads"("analysisStatus");

-- CreateIndex
CREATE INDEX "file_uploads_uploadedAt_idx" ON "file_uploads"("uploadedAt");

-- CreateIndex
CREATE INDEX "analyzed_data_fileUploadId_idx" ON "analyzed_data"("fileUploadId");

-- CreateIndex
CREATE INDEX "analyzed_data_dataType_idx" ON "analyzed_data"("dataType");

-- CreateIndex
CREATE INDEX "analyzed_data_confidence_idx" ON "analyzed_data"("confidence");

-- CreateIndex
CREATE INDEX "uploaded_business_metrics_fileUploadId_idx" ON "uploaded_business_metrics"("fileUploadId");

-- CreateIndex
CREATE INDEX "uploaded_business_metrics_metricDate_idx" ON "uploaded_business_metrics"("metricDate");

-- CreateIndex
CREATE INDEX "uploaded_business_metrics_metricType_idx" ON "uploaded_business_metrics"("metricType");

-- CreateIndex
CREATE INDEX "uploaded_business_metrics_dimension_idx" ON "uploaded_business_metrics"("dimension");

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forecasts" ADD CONSTRAINT "forecasts_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "risk_alerts" ADD CONSTRAINT "risk_alerts_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_performance" ADD CONSTRAINT "product_performance_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_activities" ADD CONSTRAINT "user_activities_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analyzed_data" ADD CONSTRAINT "analyzed_data_fileUploadId_fkey" FOREIGN KEY ("fileUploadId") REFERENCES "file_uploads"("id") ON DELETE CASCADE ON UPDATE CASCADE;
