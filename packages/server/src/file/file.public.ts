/**
 * The one files table. The service is exported whole for a module that works on a
 * stored file — an import confirms and reads its spreadsheet through `confirmed` and `readStored`,
 * then opens it with the one spreadsheet reader; a module never reaches
 * the store or the repository. What a third party answered for a place is kept through the cache.
 */
export { FileCacheService } from './file.cache.service';
export {
  type DocumentMade,
  type DocumentOf,
  type DocumentPut,
  FileDocumentService,
  pdfBytesOf,
} from './file.documents.service';
export { FileModule } from './file.module';
export { FileService } from './file.service';
export {
  readSheetRows,
  readSpreadsheet,
  type SheetRowsRead,
  type SpreadsheetRead,
} from './file.spreadsheet';
export {
  type FileNamer,
  FileSubjectRegistry,
  type SubjectJudge,
  type SubjectPerson,
} from './file.subject.registry';
export { fileNameOf } from './internal/file-name';
