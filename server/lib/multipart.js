/**
 * MULTIPART/FORM-DATA PARSER (Zero External Dependencies)
 * Parses binary file uploads and form fields cleanly from Express request streams.
 */

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB

export const ALLOWED_EXTENSIONS = new Set([
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'txt',
  'csv',
]);

export function parseMultipartRequest(req, maxBytes = MAX_UPLOAD_BYTES) {
  return new Promise((resolve, reject) => {
    const contentType = req.headers['content-type'] || '';
    const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
    if (!boundaryMatch) {
      return reject(new Error('Invalid multipart request: missing boundary header.'));
    }

    const boundary = boundaryMatch[1] || boundaryMatch[2];
    const chunks = [];
    let totalBytes = 0;

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        req.destroy();
        reject(new Error(`File exceeds maximum allowed size of ${Math.round(maxBytes / (1024 * 1024))} MB.`));
        return;
      }
      chunks.push(chunk);
    });

    req.on('error', (err) => reject(err));

    req.on('end', () => {
      try {
        const buffer = Buffer.concat(chunks);
        const delimiter = Buffer.from(`--${boundary}`);
        const fields = {};
        const files = [];

        let pos = buffer.indexOf(delimiter);
        if (pos === -1) {
          return reject(new Error('Malformed multipart payload.'));
        }

        while (pos !== -1) {
          const nextPos = buffer.indexOf(delimiter, pos + delimiter.length);
          if (nextPos === -1) break;

          // Skip delimiter and leading CRLF
          let partStart = pos + delimiter.length;
          if (buffer[partStart] === 0x2d && buffer[partStart + 1] === 0x2d) {
            break; // Reached closing "--"
          }
          if (buffer[partStart] === 0x0d && buffer[partStart + 1] === 0x0a) {
            partStart += 2;
          }

          let partEnd = nextPos;
          if (buffer[partEnd - 2] === 0x0d && buffer[partEnd - 1] === 0x0a) {
            partEnd -= 2;
          }

          const part = buffer.subarray(partStart, partEnd);
          const headerEnd = part.indexOf(Buffer.from('\r\n\r\n'));

          if (headerEnd !== -1) {
            const headerStr = part.subarray(0, headerEnd).toString('utf8');
            const bodyBuf = part.subarray(headerEnd + 4);

            const nameMatch = headerStr.match(/name="([^"]+)"/i);
            const filenameMatch = headerStr.match(/filename="([^"]*)"/i);
            const mimeMatch = headerStr.match(/Content-Type:\s*([^\r\n;]+)/i);

            const fieldName = nameMatch ? nameMatch[1] : null;
            if (fieldName) {
              if (filenameMatch && filenameMatch[1]) {
                files.push({
                  fieldName,
                  originalName: filenameMatch[1],
                  mimeType: mimeMatch ? mimeMatch[1].trim() : 'application/octet-stream',
                  buffer: bodyBuf,
                  size: bodyBuf.length,
                });
              } else {
                fields[fieldName] = bodyBuf.toString('utf8');
              }
            }
          }

          pos = nextPos;
        }

        resolve({ fields, files });
      } catch (err) {
        reject(err);
      }
    });
  });
}

export function formatBytesLabel(bytes = 0) {
  const num = Number(bytes) || 0;
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}
