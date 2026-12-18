import { bodyLimit as honoBodyLimit } from 'hono/body-limit';
import { httpError } from '../httpError';

export const bodyLimit = (maxBytes: number) =>
  honoBodyLimit({
    maxSize: maxBytes,
    onError: () => {
      throw httpError(413, 'PAYLOAD_TOO_LARGE', `Request body is larger than ${maxBytes} bytes`);
    },
  });
