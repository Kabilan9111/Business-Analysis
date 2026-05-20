import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';
import * as XLSX from 'xlsx';
import { logger } from '../utils/logger';

export interface ParsedRow {
  [key: string]: any;
}

export interface ParsedFileResult {
  data: ParsedRow[];
  headers: string[];
  rowCount: number;
  preview: ParsedRow[];
}

export class FileParserService {
  // ============================================================================
  // CSV PARSER
  // ============================================================================
  static async parseCSV(filePath: string): Promise<ParsedFileResult> {
    try {
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      const data: ParsedRow[] = parse(fileContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        relax_column_count: true,
      });

      const headers = data.length > 0 ? Object.keys(data[0] as Record<string, unknown>) : [];
      const preview = data.slice(0, 5);

      logger.info(`CSV parsed: ${data.length} rows, ${headers.length} columns`);
      return { data, headers, rowCount: data.length, preview };
    } catch (error) {
      logger.error(`CSV parse error: ${error}`);
      throw new Error(`Failed to parse CSV: ${error}`);
    }
  }

  // ============================================================================
  // XLSX PARSER
  // ============================================================================
  static async parseXLSX(filePath: string): Promise<ParsedFileResult> {
    try {
      const workbook = XLSX.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json<ParsedRow>(worksheet);

      const headers = data.length > 0 ? Object.keys(data[0]) : [];
      const preview = data.slice(0, 5);

      logger.info(`XLSX parsed: ${data.length} rows, ${headers.length} columns from sheet "${sheetName}"`);
      return { data, headers, rowCount: data.length, preview };
    } catch (error) {
      logger.error(`XLSX parse error: ${error}`);
      throw new Error(`Failed to parse XLSX: ${error}`);
    }
  }

  // ============================================================================
  // JSON PARSER
  // ============================================================================
  static async parseJSON(filePath: string): Promise<ParsedFileResult> {
    try {
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      let data = JSON.parse(fileContent);

      // Handle both array and object formats
      if (!Array.isArray(data)) {
        if (data.data && Array.isArray(data.data)) {
          data = data.data;
        } else {
          data = [data];
        }
      }

      const headers = data.length > 0 ? Object.keys(data[0]) : [];
      const preview = data.slice(0, 5);

      logger.info(`JSON parsed: ${data.length} rows, ${headers.length} columns`);
      return { data, headers, rowCount: data.length, preview };
    } catch (error) {
      logger.error(`JSON parse error: ${error}`);
      throw new Error(`Failed to parse JSON: ${error}`);
    }
  }

  // ============================================================================
  // PDF PARSER (Basic text extraction)
  // ============================================================================
  static async parsePDF(filePath: string): Promise<ParsedFileResult> {
    try {
      const fileBuffer = fs.readFileSync(filePath);
      const pdfModule = require('pdf-parse');
      const pdfData = await pdfModule(fileBuffer);

      // Extract text and split into lines
      const text = pdfData.text;
      const lines = text.split('\n').filter((line: string) => line.trim());

      // Try to parse as structured data (tables)
      const data: ParsedRow[] = [];
      let headers: string[] = [];

      // Simple heuristic: first non-empty line as headers
      if (lines.length > 0) {
        headers = lines[0].split(/\s{2,}/).filter((h: string) => h.trim());
        
        // Parse remaining lines as data rows
        for (let i = 1; i < lines.length; i++) {
          const values = lines[i].split(/\s{2,}/);
          if (values.length === headers.length) {
            const row: ParsedRow = {};
            headers.forEach((header: string, idx: number) => {
              row[header.trim()] = values[idx].trim();
            });
            data.push(row);
          }
        }
      }

      const preview = data.slice(0, 5);

      logger.info(`PDF parsed: ${data.length} rows extracted from ${pdfData.numpages} pages`);
      return { 
        data: data.length > 0 ? data : [{ text: text.substring(0, 500) }], 
        headers: headers.length > 0 ? headers : ['text'],
        rowCount: data.length,
        preview 
      };
    } catch (error) {
      logger.error(`PDF parse error: ${error}`);
      throw new Error(`Failed to parse PDF: ${error}`);
    }
  }

  // ============================================================================
  // UNIFIED PARSER
  // ============================================================================
  static async parseFile(filePath: string, mimeType: string): Promise<ParsedFileResult> {
    const ext = path.extname(filePath).toLowerCase();

    if (mimeType.includes('csv') || ext === '.csv') {
      return this.parseCSV(filePath);
    } else if (mimeType.includes('spreadsheet') || mimeType.includes('excel') || ext === '.xlsx') {
      return this.parseXLSX(filePath);
    } else if (mimeType.includes('json') || ext === '.json') {
      return this.parseJSON(filePath);
    } else if (mimeType.includes('pdf') || ext === '.pdf') {
      return this.parsePDF(filePath);
    } else {
      throw new Error(`Unsupported file format: ${ext}`);
    }
  }

  // ============================================================================
  // DATA CLEANING & NORMALIZATION
  // ============================================================================
  static normalizeRow(row: ParsedRow, headers: string[]): ParsedRow {
    const normalized: ParsedRow = {};

    for (const header of headers) {
      let value = row[header];

      // Normalize numeric values
      if (typeof value === 'string') {
        const num = parseFloat(value.replace(/[^0-9.-]/g, ''));
        if (!isNaN(num)) {
          normalized[header] = num;
          continue;
        }

        // Normalize dates
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          normalized[header] = date.toISOString();
          continue;
        }

        // Normalize booleans
        if (value.toLowerCase() === 'true' || value.toLowerCase() === 'yes') {
          normalized[header] = true;
          continue;
        }
        if (value.toLowerCase() === 'false' || value.toLowerCase() === 'no') {
          normalized[header] = false;
          continue;
        }
      }

      normalized[header] = value;
    }

    return normalized;
  }

  // ============================================================================
  // DATA TYPE DETECTION
  // ============================================================================
  static detectDataType(value: any): string {
    if (value === null || value === undefined) return 'null';
    if (typeof value === 'boolean') return 'boolean';
    if (typeof value === 'number') return 'number';
    if (!isNaN(Date.parse(value))) return 'date';
    if (typeof value === 'string') {
      if (value.includes('@')) return 'email';
      if (value.match(/^\+?[\d\s\-()]+$/)) return 'phone';
      return 'string';
    }
    return 'unknown';
  }

  // ============================================================================
  // DETECT DATA CATEGORIES
  // ============================================================================
  static detectDataCategory(headers: string[], data: ParsedRow[]): string {
    const lowerHeaders = headers.map(h => h.toLowerCase());
    
    // Order detection patterns
    if (lowerHeaders.some(h => h.includes('order') && h.includes('id'))) return 'order';
    if (lowerHeaders.some(h => h.includes('product') && (h.includes('name') || h.includes('id')))) return 'product';
    if (lowerHeaders.some(h => (h.includes('customer') || h.includes('client')) && (h.includes('name') || h.includes('id')))) return 'customer';
    if (lowerHeaders.some(h => h.includes('transaction') || h.includes('payment'))) return 'transaction';
    if (lowerHeaders.some(h => h.includes('revenue') || h.includes('sales'))) return 'metric';
    if (lowerHeaders.some(h => h.includes('forecast'))) return 'forecast';
    
    // Fallback: check column count and data patterns
    if (headers.length > 10) return 'metric';
    return 'unknown';
  }
}
