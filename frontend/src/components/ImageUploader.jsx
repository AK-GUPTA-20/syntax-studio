import React, { useEffect, useId, useRef, useState } from 'react';
import { Upload, Check, AlertCircle, Image as ImageIcon, ShieldCheck, Loader2, X } from 'lucide-react';
import { uploadImageApi } from '../api/client';
import { validateImageFile, sanitizeFileName } from '../utils/security';

export default function ImageUploader({
  onUploadComplete,
  currentImageUrl,
  folder = '/syntax-studio',
  token,
  label = 'Upload Image (ImageKit)',
}) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const successTimerRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
      }
    };
  }, []);

  const processFile = async (file, resetInput) => {
    if (!file || uploading) return;

    setError(null);
    setSuccess(false);
    if (successTimerRef.current) {
      clearTimeout(successTimerRef.current);
      successTimerRef.current = null;
    }

    // Deep security inspection: MIME, extension, SVG rejection, magic-bytes
    const securityCheck = await validateImageFile(file);
    if (!securityCheck.isValid) {
      setError(securityCheck.error);
      if (resetInput) resetInput();
      return;
    }

    setUploading(true);

    try {
      const sanitizedName = sanitizeFileName(file.name);
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const base64Data = reader.result;
          const uploadRes = await uploadImageApi(base64Data, sanitizedName, folder, token);
          if (uploadRes && uploadRes.url) {
            onUploadComplete?.(uploadRes.url);
            setSuccess(true);
            successTimerRef.current = setTimeout(() => setSuccess(false), 3000);
          } else {
            throw new Error('Upload succeeded but no CDN URL returned');
          }
        } catch (uploadErr) {
          console.error('Upload API failure:', uploadErr);
          setError(uploadErr.message || 'ImageKit upload failed');
        } finally {
          setUploading(false);
          if (resetInput) resetInput();
        }
      };
      reader.onerror = () => {
        setError('Error reading local file');
        setUploading(false);
        if (resetInput) resetInput();
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setError(err.message || 'Error reading local file');
      setUploading(false);
      if (resetInput) resetInput();
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    processFile(file, () => {
      if (e.target) e.target.value = '';
    });
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!uploading) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (uploading) return;
    const file = e.dataTransfer?.files?.[0];
    if (file) processFile(file);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="block text-xs font-semibold text-ink">
          {label}
        </label>
        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700 dark:text-[#5FC8C8]">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          Magic-byte verified
        </span>
      </div>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={[
          'rounded-xl border border-dashed p-3.5 transition-colors flex flex-col sm:flex-row sm:items-center gap-3.5',
          isDragging
            ? 'border-emerald-500 bg-emerald-50/70 dark:border-[#E8A33D] dark:bg-[#E8A33D]/10'
            : 'border-border-strong bg-surface hover:border-emerald-400/70 dark:hover:border-[#5FC8C8]/60',
        ].join(' ')}
      >
        {currentImageUrl ? (
          <div className="w-16 h-16 rounded-xl border border-border overflow-hidden bg-canvas-subtle shrink-0 relative group">
            <img
              src={currentImageUrl}
              alt="Uploaded preview"
              width={64}
              height={64}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover"
            />
            {onUploadComplete && (
              <button
                type="button"
                onClick={() => onUploadComplete('')}
                aria-label="Clear current image"
                className="absolute top-1 right-1 w-5 h-5 rounded-md bg-slate-900/85 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity hover:bg-red-600"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>
        ) : (
          <div
            className="w-16 h-16 rounded-xl border border-border bg-canvas-subtle flex items-center justify-center text-ink-subtle shrink-0"
            aria-hidden="true"
          >
            <ImageIcon className="w-6 h-6" />
          </div>
        )}

        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor={inputId}
              className={[
                'inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors',
                uploading
                  ? 'border-border bg-canvas-subtle text-ink-muted cursor-wait'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-[#5FC8C8]/35 dark:bg-[#5FC8C8]/10 dark:text-[#5FC8C8] dark:hover:bg-[#5FC8C8]/20 cursor-pointer',
              ].join(' ')}
            >
              {uploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700 dark:text-[#5FC8C8]" aria-hidden="true" />
              ) : (
                <Upload className="w-3.5 h-3.5 text-emerald-700 dark:text-[#5FC8C8]" aria-hidden="true" />
              )}
              <span>{uploading ? 'Uploading to ImageKit...' : 'Choose or drop image'}</span>
              <input
                ref={fileInputRef}
                id={inputId}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                disabled={uploading}
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>
          <p className="text-[11px] font-mono text-ink-muted">
            PNG, JPG, WebP, or GIF via ImageKit CDN (max 5 MB, SVG blocked)
          </p>
        </div>
      </div>

      {success && (
        <p role="status" className="text-xs font-medium text-emerald-700 dark:text-[#6FCF97] flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Uploaded to ImageKit CDN successfully.
        </p>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-red-700 dark:text-[#EF6E6E] flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}
