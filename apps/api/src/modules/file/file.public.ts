/** A module that takes a file hangs it on its own record, and one that makes a file keeps it here. */
export { FileModule } from './file.module';
export { type FileRow, hangFile, readFilesOf } from './file.repository';
export { FileService, type NewFile } from './file.service';
export { wireOf as wireFile } from './file.wire';
