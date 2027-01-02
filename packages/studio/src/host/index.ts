/**
 * What an app around the studio mounts and reads. Its own entry, with no screen in it: a page that
 * draws no design (a sign-in) loads none of the studio's 3D code.
 */
export { keptChange, keptInTab } from './kept-for';
export { OneToast, type ToastLine } from './one-toast';
export { pickFile } from './pick-file';
export { tokenFromAround } from './product-host';
export { answerLeaveAsks } from './product-leave';
export { sayToProduct } from './product-line';
export { followProductSetup, productSetup, productTold } from './product-setup';
export { ReaderMount } from './reader-mount';
export {
  type ProductPaths,
  type StudioHost,
  StudioHostProvider,
  type StudioPaths,
} from './studio-host';
export {
  designPath,
  designSitePath,
  proposalBuilderPath,
  proposalDocumentPath,
  proposalPath,
  proposalVersionsPath,
  SITE_DETAILS_FROM_PROPOSALS,
  studioPaths,
} from './studio-paths';
export { openImagePicker, useImageFile } from './use-image-file';
export { useSpreadsheetFile } from './use-spreadsheet-file';
export { inPhoneWebView, tokenFromPhone } from './web-view-host';
