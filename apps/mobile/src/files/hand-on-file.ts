import type { PaperFile } from '@raylinea/contracts';
import { documentBytesAt } from '@raylinea/data';
import { Linking, Platform } from 'react-native';
import Share, { type ShareOptions } from 'react-native-share';

type FileAt = Pick<PaperFile, 'url' | 'name' | 'type'>;

/** How the library says that a person closed the iPhone's Files sheet, whatever `failOnCancel` asks. */
const CLOSED = 'CANCELLED';

/**
 * Android's browser opens the address, which downloads the file. The iPhone's only shows it, so there the phone's
 * own Files sheet opens in the app and the person says where it goes.
 */
export async function saveFile(file: FileAt, signal: AbortSignal): Promise<void> {
  if (Platform.OS === 'android') {
    await Linking.openURL(file.url);
    return;
  }
  const { stem, ending } = partsOf(file.name);
  // The library writes the ending itself, by what stands last in the address's type.
  await openWith(file, signal, (bytes) => ({
    url: `data:application/${ending};base64,${bytes}`,
    filename: stem,
    saveToFiles: true,
  }));
}

/** The phone's share sheet with the file itself, not its address, which ends in minutes. */
export async function sendFile(file: FileAt, signal: AbortSignal): Promise<void> {
  const { name, type } = file;
  await openWith(file, signal, (bytes) => ({
    url: `data:${type};base64,${bytes}`,
    type,
    // Android's half adds the ending itself, by the type.
    filename: Platform.OS === 'android' ? partsOf(name).stem : name,
    useInternalStorage: true,
  }));
}

/**
 * Reads the file and opens one of the phone's own sheets with it. Closed again it is an answer, and no failure.
 * The bytes go as text: that is the one form the sheets take on both phones, and the file it writes lies in the
 * app's own cache.
 */
async function openWith(
  { url }: FileAt,
  signal: AbortSignal,
  sheet: (bytes: string) => ShareOptions,
): Promise<void> {
  const bytes = await base64Of(await documentBytesAt(url, signal));
  if (signal.aborted) return;
  try {
    await Share.open({ ...sheet(bytes), failOnCancel: false });
  } catch (error) {
    if ((error as { readonly code?: unknown }).code !== CLOSED) throw error;
  }
}

/** "BOM - Design 1.pdf" as "BOM - Design 1" and "pdf". */
function partsOf(name: string): { readonly stem: string; readonly ending: string } {
  const dot = name.lastIndexOf('.');
  if (dot < 1) throw new Error('a file we made has a name with no ending');
  return { stem: name.slice(0, dot), ending: name.slice(dot + 1) };
}

function base64Of(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('the file could not be read'));
    reader.onload = () => {
      const read = reader.result as string;
      resolve(read.slice(read.indexOf(',') + 1));
    };
    reader.readAsDataURL(blob);
  });
}
