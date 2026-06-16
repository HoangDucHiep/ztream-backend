import { Readable } from 'stream';

export function validateFileFormat(
  filename: string,
  allowedFileFormats: string[],
): boolean {
  const fileParts = filename.split('.');
  const extension = fileParts[fileParts.length - 1];

  return allowedFileFormats.includes(extension);
}

export async function validateFileSize(
  fileStream: Readable,
  allowedFileSizeInBytes: number,
): Promise<boolean> {
  return new Promise((resolve, reject) => {
    let fileSizeInBytes = 0;

    fileStream
      .on('data', (chunk: string | Buffer) => {
        fileSizeInBytes +=
          typeof chunk === 'string'
            ? Buffer.byteLength(chunk)
            : chunk.byteLength;
      })
      .on('end', () => {
        resolve(fileSizeInBytes <= allowedFileSizeInBytes);
      })
      .on('error', (error: Error) => {
        reject(error);
      });
  });
}
