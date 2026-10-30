import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

const bucket = () => process.env.EVIDENCE_BUCKET || 'fpas-evidence';
const objectEndpoint = () => process.env.AWS_ENDPOINT_URL_S3;
const hasObjectStorage = () => Boolean(
  objectEndpoint() && process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY && process.env.AWS_REGION
);

let s3: S3Client | undefined;
function getS3Client() {
  if (!hasObjectStorage()) throw new Error('Evidence object storage is not configured. Set Neon S3 environment variables.');
  if (!s3) s3 = new S3Client({
    region: process.env.AWS_REGION,
    endpoint: objectEndpoint(),
    forcePathStyle: true
  });
  return s3;
}

function isObjectPath(filePath: string) {
  return filePath.startsWith('s3://');
}

function objectKey(filePath: string) {
  const key = filePath.slice('s3://'.length);
  const slash = key.indexOf('/');
  if (slash < 1 || key.slice(0, slash) !== bucket()) throw new Error('Evidence object reference is invalid.');
  return key.slice(slash + 1);
}

export function makeEvidenceObjectKey(userId: string, originalName: string) {
  const safeName = path.basename(originalName).replace(/[^a-zA-Z0-9.-]/g, '_').slice(-120) || 'evidence';
  return `${userId}/${Date.now()}-${crypto.randomUUID()}-${safeName}`;
}

export async function saveEvidence(key: string, bytes: Buffer, contentType: string): Promise<string> {
  if (hasObjectStorage()) {
    await getS3Client().send(new PutObjectCommand({ Bucket: bucket(), Key: key, Body: bytes, ContentType: contentType }));
    return `s3://${bucket()}/${key}`;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('Evidence object storage is not configured. Uploads are disabled to prevent files being lost on restart.');
  }
  const localRoot = path.resolve(process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads'));
  const localPath = path.join(localRoot, key);
  await fs.mkdir(path.dirname(localPath), { recursive: true });
  await fs.writeFile(localPath, bytes, { flag: 'wx' });
  return localPath;
}

export async function readEvidence(filePath: string): Promise<Buffer> {
  if (!isObjectPath(filePath)) return fs.readFile(filePath);
  const result = await getS3Client().send(new GetObjectCommand({ Bucket: bucket(), Key: objectKey(filePath) }));
  if (!result.Body) throw new Error('Evidence object has no content.');
  return Buffer.from(await result.Body.transformToByteArray());
}

export async function deleteEvidence(filePath: string): Promise<void> {
  if (isObjectPath(filePath)) {
    await getS3Client().send(new DeleteObjectCommand({ Bucket: bucket(), Key: objectKey(filePath) }));
    return;
  }
  await fs.unlink(filePath).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error;
  });
}
