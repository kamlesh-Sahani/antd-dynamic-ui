import { api, uploadApi } from "../../../utils/api";

export type UploadMode = "s3" | "server" | "manual";

export interface UploadOptions {
  folder?: string;
  onProgress?: (percent: number) => void;
}

export interface UploadResult {
  url: string;
  key?: string;
  [key: string]: any;
}

export interface S3UploadConfig {
  /** Endpoint for requesting a presigned POST policy. Default: "/api/v1/upload/presigned-url" */
  presignedUrl?: string;
  /** Endpoint for verifying upload completion. Default: "/api/v1/upload/verify" */
  verifyUrl?: string;
  /** Endpoint for deleting uploaded files. Default: "/api/v1/upload/delete" */
  deleteUrl?: string;
  /** Skip backend verification step after S3 upload completes */
  skipVerify?: boolean;
  /** Custom handler overriding presigned URL fetch */
  getPresignedUrl?: (data: { filename: string; contentType: string; folder?: string }) => Promise<any>;
  /** Custom handler overriding upload verification */
  verifyUpload?: (data: { key: string }) => Promise<any>;
  /** Custom handler overriding file deletion */
  deleteFiles?: (keys: string[]) => Promise<any>;
}

export interface ServerUploadConfig {
  /** Multipart upload endpoint on your server (e.g. "/api/v1/upload") */
  url: string;
  /** FormData field name for the file. Default: "file" */
  fieldName?: string;
  /** Extra FormData key/value pairs sent alongside the file */
  extraData?: Record<string, any>;
  /** Optional server endpoint to delete a removed file (receives { keys } or { key }) */
  deleteUrl?: string;
  /** Custom request headers merged into upload request */
  headers?: Record<string, string>;
  /** Custom response parser returning { url, key } */
  parseResponse?: (res: any) => UploadResult;
}

const DEFAULT_S3_ENDPOINTS = {
  presignedUrl: "/api/v1/upload/presigned-url",
  verifyUrl: "/api/v1/upload/verify",
  deleteUrl: "/api/v1/upload/delete",
};

/**
 * Uploads a file directly to cloud storage (S3/MinIO) via configurable endpoints:
 * 1. Requests a presigned POST policy from `s3Config.presignedUrl`.
 * 2. Uploads the raw file directly to storage with progress tracking (0% -> 90%).
 * 3. Optionally verifies file arrival with `s3Config.verifyUrl` and returns the permanent URL.
 */
export async function uploadFileToS3(
  file: File,
  options: UploadOptions = {},
  s3Config: S3UploadConfig = {}
): Promise<UploadResult> {
  const { folder = "uploads", onProgress } = options;
  const contentType = file.type || "application/octet-stream";

  const reqPayload = {
    filename: file.name,
    contentType,
    folder,
  };

  const res: any = s3Config.getPresignedUrl
    ? await s3Config.getPresignedUrl(reqPayload)
    : await api.post(s3Config.presignedUrl || DEFAULT_S3_ENDPOINTS.presignedUrl, reqPayload);

  const payload = res?.data?.data || res?.data || res;
  const { url, fields, key } = payload || {};

  if (!url || !fields || !key) {
    throw new Error(res?.message || "Failed to obtain upload ticket from server");
  }

  await uploadWithProgress(url, fields, file, (percent) => {
    onProgress?.(Math.round(percent * 0.9));
  });

  const bucketUrl = url.endsWith("/") ? url.slice(0, -1) : url;

  if (s3Config.skipVerify || s3Config.verifyUrl === "") {
    onProgress?.(100);
    return {
      url: `${bucketUrl}/${key}`,
      key,
    };
  }

  onProgress?.(95);

  const verifyRes: any = s3Config.verifyUpload
    ? await s3Config.verifyUpload({ key })
    : await api.post(s3Config.verifyUrl || DEFAULT_S3_ENDPOINTS.verifyUrl, { key });

  const verified = verifyRes?.data?.data || verifyRes?.data || verifyRes;
  const finalUrl = verified?.url || `${bucketUrl}/${key}`;

  onProgress?.(100);

  return {
    url: finalUrl,
    key: verified?.key || key,
  };
}

/**
 * Uploads a file directly to a backend endpoint as multipart/form-data.
 */
export async function uploadFileToServer(
  file: File,
  serverConfig: ServerUploadConfig,
  options: UploadOptions = {}
): Promise<UploadResult> {
  if (!serverConfig?.url) {
    throw new Error("Server upload URL is required");
  }

  const { folder, onProgress } = options;
  const fieldName = serverConfig.fieldName || "file";
  const formData = new FormData();

  if (serverConfig.extraData) {
    Object.entries(serverConfig.extraData).forEach(([k, v]) => {
      if (v !== undefined && v !== null) {
        formData.append(k, typeof v === "string" ? v : String(v));
      }
    });
  }
  if (folder && (!serverConfig.extraData || !("folder" in serverConfig.extraData))) {
    formData.append("folder", folder);
  }
  formData.append(fieldName, file);

  onProgress?.(25);

  const res: any = await uploadApi.uploadFile(
    serverConfig.url,
    formData,
    serverConfig.headers ? { headers: serverConfig.headers } : undefined
  );

  onProgress?.(100);

  if (serverConfig.parseResponse) {
    return serverConfig.parseResponse(res);
  }

  const payload = res?.data?.data ?? res?.data ?? res;
  const uploadedUrl =
    (typeof payload === "string" ? payload : payload?.url || payload?.secure_url || payload?.location) || "";
  const uploadedKey = payload?.key || payload?.public_id || payload?.filename || "";

  if (!uploadedUrl) {
    throw new Error(res?.data?.message || "Server upload did not return a file URL");
  }

  return {
    url: uploadedUrl,
    ...(uploadedKey ? { key: uploadedKey } : {}),
  };
}

/**
 * Deletes uploaded files by key according to the active upload mode/config.
 */
export async function deleteUploadedFiles(
  keys: string[],
  config: {
    uploadMode?: UploadMode;
    s3Config?: S3UploadConfig;
    serverConfig?: ServerUploadConfig;
  } = {}
): Promise<void> {
  if (!keys.length) return;

  const { uploadMode = "s3", s3Config = {}, serverConfig } = config;

  if (uploadMode === "manual") return;

  if (uploadMode === "server") {
    if (serverConfig?.deleteUrl) {
      await api.post(serverConfig.deleteUrl, { keys });
    }
    return;
  }

  if (s3Config.deleteFiles) {
    await s3Config.deleteFiles(keys);
    return;
  }

  if (s3Config.deleteUrl === "") return;

  await api.post(s3Config.deleteUrl || DEFAULT_S3_ENDPOINTS.deleteUrl, { keys });
}

/**
 * Helper to stream FormData to storage via XMLHttpRequest to track live upload progress.
 */
function uploadWithProgress(
  url: string,
  fields: Record<string, string>,
  file: File,
  onProgress?: (percent: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    Object.entries(fields).forEach(([k, v]) => formData.append(k, v));
    formData.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", url, true);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Storage upload failed with status ${xhr.status}`));
      }
    };

    xhr.onerror = () => reject(new Error("Network error during file upload"));
    xhr.send(formData);
  });
}
