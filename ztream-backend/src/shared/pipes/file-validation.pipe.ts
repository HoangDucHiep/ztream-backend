import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { Readable } from 'stream';
import { validateFileFormat, validateFileSize } from '../utils/file.util';

export interface FileUploadValue {
  filename: string;
  mimetype: string;
  encoding: string;
  createReadStream: () => Readable;
}

@Injectable()
export class FileValidationPipe implements PipeTransform {
  public async transform(value: FileUploadValue): Promise<FileUploadValue> {
    if (!value.filename)
      throw new BadRequestException('File must have a filename');

    const { filename, createReadStream } = value;
    const fileStream = createReadStream();
    const allowedFormats = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
    const isFileFormatValid = validateFileFormat(filename, allowedFormats);

    if (!isFileFormatValid) {
      throw new BadRequestException(
        `File format is not allowed. Allowed formats are: ${allowedFormats.join(', ')}`,
      );
    }

    const isFileSizeValid = await validateFileSize(
      fileStream,
      10 * 1024 * 1024,
    ); // 10MB

    if (!isFileSizeValid) {
      throw new BadRequestException(
        'File size exceeds the allowed limit of 10MB',
      );
    }

    return value;
  }
}
