import { Request, Response } from 'express';
import * as path from 'path';
import * as fs from 'fs';
import multer from 'multer';
import { prisma } from '../config/prisma';
import { logger } from '../utils/logger';
import { FileParserService, ParsedFileResult } from '../services/file-parser.service';
import { AIAnalysisService, AggregatedMetrics } from '../services/ai-analysis.service';
import { asyncHandler } from '../middleware/errorHandler';

// ============================================================================
// MULTER CONFIGURATION
// ============================================================================

const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(7);
    const ext = path.extname(file.originalname);
    cb(null, `${timestamp}-${random}${ext}`);
  },
});

const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedMimes = [
    'text/csv',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/json',
    'application/pdf',
  ];

  const allowedExts = ['.csv', '.xlsx', '.xls', '.json', '.pdf'];

  const ext = path.extname(file.originalname).toLowerCase();
  const isMimeAllowed = allowedMimes.some(mime => file.mimetype.includes(mime) || file.mimetype === 'application/octet-stream');
  const isExtAllowed = allowedExts.includes(ext);

  if (isMimeAllowed || isExtAllowed) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file type: ${file.mimetype}`));
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB
  },
});

// ============================================================================
// FILE UPLOAD HANDLER
// ============================================================================

export const uploadFile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file provided' });
  }

  logger.info(`File upload started: ${req.file.originalname} (${req.file.size} bytes)`);

  try {
    // Create file upload record
    const fileUpload = await prisma.fileUpload.create({
      data: {
        originalName: req.file.originalname,
        fileName: req.file.filename,
        mimeType: req.file.mimetype,
        fileSize: req.file.size,
        filePath: req.file.path,
        fileFormat: path.extname(req.file.originalname).toLowerCase().substring(1),
        uploadStatus: 'uploaded',
        analysisStatus: 'pending',
      },
    });

    logger.info(`FileUpload record created: ${fileUpload.id}`);

    // Parse file
    let parsedData: ParsedFileResult;
    try {
      parsedData = await FileParserService.parseFile(req.file.path, req.file.mimetype);
      logger.info(`File parsed: ${parsedData.rowCount} rows, ${parsedData.headers.length} columns`);
    } catch (parseError) {
      logger.error(`Parse error: ${parseError}`);
      await prisma.fileUpload.update({
        where: { id: fileUpload.id },
        data: {
          uploadStatus: 'failed',
          analysisStatus: 'failed',
          errorMessage: String(parseError),
        },
      });
      return res.status(400).json({
        error: 'Failed to parse file',
        message: String(parseError),
        fileUploadId: fileUpload.id,
      });
    }

    // Update file upload with parsed data preview
    await prisma.fileUpload.update({
      where: { id: fileUpload.id },
      data: {
        recordsExtracted: parsedData.rowCount,
        dataPreview: JSON.stringify(parsedData.preview),
        uploadStatus: 'parsing',
        analysisStatus: 'processing',
      },
    });

    // Create analyzed data records
    const dataCategory = FileParserService.detectDataCategory(parsedData.headers, parsedData.data);
    for (const [idx, row] of parsedData.data.entries()) {
      const normalizedRow = FileParserService.normalizeRow(row, parsedData.headers);
      
      try {
        await prisma.analyzedData.create({
          data: {
            fileUploadId: fileUpload.id,
            rowNumber: idx + 1,
            dataType: dataCategory,
            extractedData: JSON.stringify(row),
            normalizedData: JSON.stringify(normalizedRow),
            confidence: 95,
          },
        });
      } catch (e) {
        logger.warn(`Failed to create analyzed data record: ${e}`);
      }
    }

    // Run AI analysis
    const analysisService = new AIAnalysisService();
    let metrics: AggregatedMetrics = {};
    let insights = [];

    try {
      metrics = await analysisService.aggregateMetrics(parsedData.data, parsedData.headers, dataCategory);
      logger.info(`Metrics aggregated: ${JSON.stringify(metrics)}`);

      insights = await analysisService.generateInsights(fileUpload.id, parsedData.data, metrics, dataCategory);
      logger.info(`Generated ${insights.length} insights`);

      // Create database records from data
      const headerMap = createHeaderMap(parsedData.headers);
      if (dataCategory === 'customer' || dataCategory === 'order') {
        await analysisService.createCustomersFromData(fileUpload.id, parsedData.data, headerMap);
        await analysisService.createOrdersFromData(fileUpload.id, parsedData.data, headerMap);
      }
    } catch (analysisError) {
      logger.error(`Analysis error: ${analysisError}`);
    }

    // Update file upload with analysis results
    await prisma.fileUpload.update({
      where: { id: fileUpload.id },
      data: {
        uploadStatus: 'analyzed',
        analysisStatus: 'completed',
        analyzedAt: new Date(),
        aiInsights: JSON.stringify(insights),
        aggregatedMetrics: JSON.stringify(metrics),
      },
    });

    logger.info(`File analysis completed: ${fileUpload.id}`);

    res.status(200).json({
      success: true,
      fileUploadId: fileUpload.id,
      fileName: req.file.originalname,
      rowsExtracted: parsedData.rowCount,
      headers: parsedData.headers,
      preview: parsedData.preview,
      metrics,
      insights,
      message: 'File uploaded and analyzed successfully',
    });
  } catch (error) {
    logger.error(`Upload error: ${error}`);
    res.status(500).json({
      error: 'File upload failed',
      message: String(error),
    });
  }
});

// ============================================================================
// GET FILE UPLOADS
// ============================================================================

export const getFileUploads = asyncHandler(async (req: Request, res: Response) => {
  const uploads = await prisma.fileUpload.findMany({
    orderBy: { uploadedAt: 'desc' },
    take: 20,
    select: {
      id: true,
      originalName: true,
      fileFormat: true,
      fileSize: true,
      uploadStatus: true,
      analysisStatus: true,
      recordsExtracted: true,
      uploadedAt: true,
      analyzedAt: true,
      errorMessage: true,
    },
  });

  res.json({
    success: true,
    count: uploads.length,
    data: uploads,
  });
});

// ============================================================================
// GET FILE UPLOAD DETAILS
// ============================================================================

export const getFileUploadDetails = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const fileUpload = await prisma.fileUpload.findUnique({
    where: { id },
    include: {
      analyzedData: {
        take: 100,
      },
    },
  });

  if (!fileUpload) {
    return res.status(404).json({ error: 'File upload not found' });
  }

  let metrics = {};
  let insights = [];
  let aggregatedMetrics = {};

  try {
    if (fileUpload.aggregatedMetrics) {
      aggregatedMetrics = JSON.parse(fileUpload.aggregatedMetrics);
    }
    if (fileUpload.aiInsights) {
      insights = JSON.parse(fileUpload.aiInsights);
    }
  } catch (e) {
    logger.warn(`Failed to parse stored JSON: ${e}`);
  }

  res.json({
    success: true,
    data: {
      ...fileUpload,
      metrics: aggregatedMetrics,
      insights,
      analyzedData: fileUpload.analyzedData.slice(0, 10),
    },
  });
});

// ============================================================================
// DELETE FILE UPLOAD
// ============================================================================

export const deleteFileUpload = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const fileUpload = await prisma.fileUpload.findUnique({
    where: { id },
  });

  if (!fileUpload) {
    return res.status(404).json({ error: 'File upload not found' });
  }

  // Delete file from disk
  try {
    if (fs.existsSync(fileUpload.filePath)) {
      fs.unlinkSync(fileUpload.filePath);
    }
  } catch (e) {
    logger.warn(`Failed to delete file: ${e}`);
  }

  // Delete from database
  await prisma.fileUpload.delete({
    where: { id },
  });

  // Delete associated analyzed data
  await prisma.analyzedData.deleteMany({
    where: { fileUploadId: id },
  });

  res.json({
    success: true,
    message: 'File upload deleted',
  });
});

// ============================================================================
// HELPER FUNCTION
// ============================================================================

function createHeaderMap(headers: string[]): Record<string, string> {
  const map: Record<string, string> = {};
  const lower = headers.map(h => h.toLowerCase());

  map.amount = headers[lower.findIndex(h => h.includes('amount') || h.includes('revenue') || h.includes('total'))];
  map.customerId = headers[lower.findIndex(h => h.includes('customer') && h.includes('id'))];
  map.customer = headers[lower.findIndex(h => h.includes('customer') || h.includes('client'))];
  map.product = headers[lower.findIndex(h => h.includes('product'))];
  map.region = headers[lower.findIndex(h => h.includes('region') || h.includes('location') || h.includes('area'))];

  return map;
}

// ============================================================================
// HEALTH CHECK
// ============================================================================

export const health = asyncHandler(async (_req: Request, res: Response) => {
  res.json({
    status: 'success',
    message: 'File upload API is healthy',
  });
});
