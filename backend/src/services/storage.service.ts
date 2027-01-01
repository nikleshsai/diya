import crypto from 'node:crypto';
import path from 'node:path';
import { getSupabaseAdminClient } from '../config/supabase';
import { AppError } from '../middleware/error.middleware';
import * as designRepo from '../repositories/design.repository';

export const DESIGN_STORAGE_BUCKET = 'diya-designs';
export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateImageUpload(file: { mimetype: string; size: number; originalname: string }) {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
    throw new AppError(
      'Unsupported image type. Allowed formats: JPEG, PNG, WebP.',
      400,
      'INVALID_FILE_TYPE'
    );
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    throw new AppError(
      'File size exceeds the 5 MB maximum limit.',
      400,
      'FILE_TOO_LARGE'
    );
  }
}

async function ensureDesignBucket(): Promise<void> {
  const supabase = getSupabaseAdminClient();
  const { data } = await supabase.storage.getBucket(DESIGN_STORAGE_BUCKET);
  if (!data) {
    const { error } = await supabase.storage.createBucket(DESIGN_STORAGE_BUCKET, {
      public: true,
      fileSizeLimit: MAX_UPLOAD_SIZE_BYTES,
      allowedMimeTypes: Array.from(ALLOWED_IMAGE_MIME_TYPES),
    });
    if (error && !error.message.toLowerCase().includes('already exists')) {
      throw new AppError(error.message, 500, 'STORAGE_BUCKET_INIT_FAILED');
    }
  }
}

async function uploadBufferToDesignStorage(
  designNumber: string,
  kind: 'main' | 'fabric-mask' | 'embroidery-mask',
  file: Express.Multer.File
): Promise<{ path: string; publicUrl: string }> {
  validateImageUpload(file);
  await ensureDesignBucket();

  const supabase = getSupabaseAdminClient();
  const ext = path.extname(file.originalname).toLowerCase() || '.webp';
  const uniqueId = crypto.randomBytes(4).toString('hex');
  const storagePath = `designs/${designNumber}/${kind}-${Date.now()}-${uniqueId}${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(DESIGN_STORAGE_BUCKET)
    .upload(storagePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (uploadError) {
    throw new AppError(uploadError.message, 500, 'STORAGE_UPLOAD_FAILED');
  }

  const { data: urlData } = supabase.storage
    .from(DESIGN_STORAGE_BUCKET)
    .getPublicUrl(storagePath);

  return {
    path: storagePath,
    publicUrl: urlData.publicUrl,
  };
}

export async function uploadOrReplaceDesignMainImage(
  designId: string,
  file: Express.Multer.File,
  adminUserId?: string
) {
  const design = await designRepo.findDesignById(designId);
  if (!design) throw new AppError('Design not found.', 404, 'DESIGN_NOT_FOUND');

  const uploaded = await uploadBufferToDesignStorage(design.design_number, 'main', file);

  // Preserve fabric_mask_url and embroidery_mask_url when replacing main image
  const updated = await designRepo.updateDesignById(designId, {
    main_image_url: uploaded.publicUrl,
  });

  await designRepo.insertDesignChangeHistory([
    {
      design_id: designId,
      field_name: 'main_image_url',
      previous_value: design.main_image_url,
      new_value: uploaded.publicUrl,
      change_reason: 'Design main image uploaded/replaced via Storage API (masks preserved).',
      changed_by: adminUserId,
    },
  ]);

  return {
    design: updated,
    uploaded,
  };
}

export async function uploadDesignMasks(
  designId: string,
  files: { fabricMask?: Express.Multer.File; embroideryMask?: Express.Multer.File },
  adminUserId?: string
) {
  const design = await designRepo.findDesignById(designId);
  if (!design) throw new AppError('Design not found.', 404, 'DESIGN_NOT_FOUND');

  if (!files.fabricMask && !files.embroideryMask) {
    throw new AppError(
      'Provide at least one mask file (fabric_mask or embroidery_mask).',
      400,
      'NO_MASK_FILES'
    );
  }

  const patch: { fabric_mask_url?: string; embroidery_mask_url?: string } = {};
  const history: Array<{
    design_id: string;
    field_name: string;
    previous_value: string | null;
    new_value: string;
    change_reason?: string;
    changed_by?: string;
  }> = [];

  if (files.fabricMask) {
    const res = await uploadBufferToDesignStorage(
      design.design_number,
      'fabric-mask',
      files.fabricMask
    );
    patch.fabric_mask_url = res.publicUrl;
    history.push({
      design_id: designId,
      field_name: 'fabric_mask_url',
      previous_value: design.fabric_mask_url,
      new_value: res.publicUrl,
      change_reason: 'Fabric mask uploaded via Storage API.',
      changed_by: adminUserId,
    });
  }

  if (files.embroideryMask) {
    const res = await uploadBufferToDesignStorage(
      design.design_number,
      'embroidery-mask',
      files.embroideryMask
    );
    patch.embroidery_mask_url = res.publicUrl;
    history.push({
      design_id: designId,
      field_name: 'embroidery_mask_url',
      previous_value: design.embroidery_mask_url,
      new_value: res.publicUrl,
      change_reason: 'Embroidery mask uploaded via Storage API.',
      changed_by: adminUserId,
    });
  }

  const updated = await designRepo.updateDesignById(designId, patch);
  await designRepo.insertDesignChangeHistory(history);

  return { design: updated };
}

export async function deleteUnusedStorageObject(designId: string, storagePath: string) {
  const design = await designRepo.findDesignById(designId);
  if (!design) throw new AppError('Design not found.', 404, 'DESIGN_NOT_FOUND');

  const activeUrls = [
    design.main_image_url,
    design.fabric_mask_url ?? '',
    design.embroidery_mask_url ?? '',
  ];

  if (activeUrls.some((url) => url.includes(storagePath))) {
    throw new AppError(
      'Cannot delete a storage object that is currently referenced by the design.',
      409,
      'STORAGE_OBJECT_IN_USE'
    );
  }

  const supabase = getSupabaseAdminClient();
  const { error } = await supabase.storage.from(DESIGN_STORAGE_BUCKET).remove([storagePath]);
  if (error) throw new AppError(error.message, 500, 'STORAGE_DELETE_FAILED');

  return { deletedPath: storagePath };
}
