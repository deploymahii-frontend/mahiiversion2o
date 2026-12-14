'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  Heart,
  ImagePlus,
  Loader2,
  MapPin,
  MessageCircle,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { UserRole } from '@mahii/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';

export interface MomentCommentItem {
  _id: string;
  userId: string;
  authorName: string;
  text: string;
  createdAt: string;
}

export interface MahiiMomentItem {
  _id: string;
  authorUserId: string;
  authorName: string;
  authorCity?: string;
  imageUrl: string;
  caption: string;
  locationTag?: string;
  likesCount: number;
  likedByMe: boolean;
  commentsCount: number;
  comments: MomentCommentItem[];
  createdAt: string;
}

function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(isoDate).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
}

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format'));
      img.onload = () => {
        const maxSide = 1080;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image processing is unavailable in this browser'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function MahiiMomentsFeed({
  variant = 'full',
}: {
  variant?: 'home' | 'full';
}) {
  const { user, accessToken } = useAuth();
  const [moments, setMoments] = useState<MahiiMomentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [composerOpen, setComposerOpen] = useState(variant === 'full');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [locationTag, setLocationTag] = useState('');
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [heartFlashId, setHeartFlashId] = useState<string | null>(null);
  const [submittingCommentId, setSubmittingCommentId] = useState<string | null>(null);
  const [actionHint, setActionHint] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const limit = variant === 'home' ? 4 : 25;

  const loadMoments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ moments: MahiiMomentItem[] }>(`/moments?limit=${limit}`, {
        ...(accessToken ? { token: accessToken } : {}),
      });
      if (res.success && res.data) {
        setMoments(res.data.moments ?? []);
      }
    } catch {
      setMoments([]);
    } finally {
      setLoading(false);
    }
  }, [limit, accessToken]);

  useEffect(() => {
    loadMoments();
  }, [loadMoments]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    try {
      const compressed = await compressImageFile(file);
      if (compressed.length > 2_400_000) {
        setFormError('Selected photo is too large. Please pick a smaller image.');
        return;
      }
      setImagePreview(compressed);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to process image');
    }
  };

  const handleCreateMoment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) {
      setFormError('Please sign in with your MAHII.IN account to upload a Mahii Moment.');
      return;
    }
    if (!imagePreview) {
      setFormError('Please select a food photo to upload.');
      return;
    }
    if (!caption.trim()) {
      setFormError('Please write a short caption for your photo.');
      return;
    }

    setFormError(null);
    setFormSuccess(null);
    setUploading(true);
    try {
      const res = await apiFetch<{ moment: MahiiMomentItem }>('/moments', {
        method: 'POST',
        token: accessToken,
        body: JSON.stringify({
          imageUrl: imagePreview,
          caption: caption.trim(),
          locationTag: locationTag.trim() || undefined,
        }),
      });

      if (!res.success || !res.data?.moment) {
        setFormError(res.message || 'Could not upload Mahii Moment');
        return;
      }

      setMoments((prev) => [res.data!.moment, ...prev]);
      setImagePreview(null);
      setCaption('');
      setLocationTag('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFormSuccess('Your Mahii Moment is live!');
      if (variant === 'home') setComposerOpen(false);
    } finally {
      setUploading(false);
    }
  };

  const handleToggleLike = async (momentId: string) => {
    if (!accessToken) {
      setActionHint('Sign in with your account to like or comment on Mahii Moments.');
      return;
    }
    setActionHint(null);
    setHeartFlashId(momentId);
    setTimeout(() => setHeartFlashId((curr) => (curr === momentId ? null : curr)), 650);

    // Optimistic update
    setMoments((prev) =>
      prev.map((m) =>
        m._id === momentId
          ? {
              ...m,
              likedByMe: !m.likedByMe,
              likesCount: Math.max(0, m.likesCount + (m.likedByMe ? -1 : 1)),
            }
          : m
      )
    );

    const res = await apiFetch<{ likesCount: number; likedByMe: boolean }>(
      `/moments/${momentId}/like`,
      { method: 'POST', token: accessToken }
    );
    if (res.success && res.data) {
      setMoments((prev) =>
        prev.map((m) =>
          m._id === momentId
            ? { ...m, likesCount: res.data!.likesCount, likedByMe: res.data!.likedByMe }
            : m
        )
      );
    }
  };

  const handleAddComment = async (e: React.FormEvent, momentId: string) => {
    e.preventDefault();
    if (!accessToken) {
      setActionHint('Sign in with your account to comment on Mahii Moments.');
      return;
    }
    const text = (commentInputs[momentId] ?? '').trim();
    if (!text) return;

    setSubmittingCommentId(momentId);
    setActionHint(null);
    try {
      const res = await apiFetch<{ comment: MomentCommentItem; commentsCount: number }>(
        `/moments/${momentId}/comments`,
        {
          method: 'POST',
          token: accessToken,
          body: JSON.stringify({ text }),
        }
      );
      if (res.success && res.data?.comment) {
        setMoments((prev) =>
          prev.map((m) =>
            m._id === momentId
              ? {
                  ...m,
                  comments: [...m.comments, res.data!.comment],
                  commentsCount: res.data!.commentsCount,
                }
              : m
          )
        );
        setCommentInputs((prev) => ({ ...prev, [momentId]: '' }));
        setExpandedComments((prev) => ({ ...prev, [momentId]: true }));
      }
    } finally {
      setSubmittingCommentId(null);
    }
  };

  const handleDeleteMoment = async (momentId: string) => {
    if (!accessToken) return;
    const res = await apiFetch(`/moments/${momentId}`, {
      method: 'DELETE',
      token: accessToken,
    });
    if (res.success) {
      setMoments((prev) => prev.filter((m) => m._id !== momentId));
    }
  };

  return (
    <section className="space-y-4">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-tr from-brand-orange via-pink-500 to-amber-400 text-white shadow-sm">
            <Camera className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-[#132247] dark:text-white sm:text-lg">
              Mahii Moment
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Share your plate, like &amp; comment with local foodies
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {variant === 'home' && (
            <button
              type="button"
              onClick={() => setComposerOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#132247] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-brand-orange"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              {composerOpen ? 'Close Upload' : 'Upload Photo'}
            </button>
          )}
          {variant === 'home' && (
            <Link
              href="/moments"
              className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#132247] hover:border-brand-orange hover:text-brand-orange dark:border-slate-700 dark:bg-brand-navy dark:text-slate-200"
            >
              View All →
            </Link>
          )}
        </div>
      </div>

      {actionHint && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
          <span>{actionHint}</span>
          <div className="flex gap-2">
            <Link href="/login" className="font-extrabold underline">
              Sign In
            </Link>
            <Link href="/register" className="font-extrabold text-brand-orange underline">
              Create Account
            </Link>
          </div>
        </div>
      )}

      {/* Instagram-style Upload Composer */}
      {composerOpen && (
        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-brand-navy sm:p-5">
          {!user ? (
            <div className="flex flex-col items-center justify-between gap-3 py-3 text-center sm:flex-row sm:text-left">
              <div>
                <p className="text-sm font-extrabold text-[#132247] dark:text-white">
                  Create an account to share your Mahii Moment
                </p>
                <p className="text-xs text-slate-500">
                  Signed-in users can upload food photos, like dishes, and post comments.
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Link href="/login">
                  <Button size="sm" variant="outline" className="rounded-full">
                    Sign In
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="sm" className="rounded-full">
                    Create Account
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleCreateMoment} className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr from-brand-orange to-pink-500 text-xs font-extrabold text-white">
                    {user.fullName.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-[#132247] dark:text-white">
                      {user.fullName}
                    </p>
                    <p className="text-[10px] text-slate-400">New Mahii Moment</p>
                  </div>
                </div>
                <Badge tone="orange">Photo Post</Badge>
              </div>

              {!imagePreview ? (
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-[#F8FAFD] px-4 py-7 text-center transition hover:border-brand-orange dark:border-slate-700 dark:bg-slate-900/50">
                  <ImagePlus className="h-8 w-8 text-brand-orange" />
                  <p className="mt-2 text-xs font-extrabold text-[#132247] dark:text-white">
                    Tap to choose a food photo from gallery or camera
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">JPG, PNG or WebP supported</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700">
                  <img
                    src={imagePreview}
                    alt="Selected Mahii Moment preview"
                    className="max-h-80 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImagePreview(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    aria-label="Remove selected photo"
                    className="absolute right-2.5 top-2.5 rounded-full bg-black/70 p-1.5 text-white hover:bg-red-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  maxLength={500}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Write a caption (e.g. Best Kolhapuri Thali!)"
                  className="rounded-xl border border-slate-200 bg-[#F8FAFD] px-3.5 py-2.5 text-xs font-medium text-[#132247] focus:border-brand-orange focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFD] px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-orange" />
                  <input
                    type="text"
                    maxLength={120}
                    value={locationTag}
                    onChange={(e) => setLocationTag(e.target.value)}
                    placeholder="Hotel / Place name (optional)"
                    className="w-full bg-transparent text-xs font-medium text-[#132247] focus:outline-none dark:text-white"
                  />
                </div>
              </div>

              {formError && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:bg-red-950/30 dark:text-red-300">
                  {formError}
                </p>
              )}
              {formSuccess && (
                <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                  {formSuccess}
                </p>
              )}

              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="sm"
                  disabled={uploading || !imagePreview}
                  className="rounded-full px-5"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Sharing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" /> Share Mahii Moment
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Feed Cards */}
      {loading ? (
        <div
          className={`grid gap-5 ${
            variant === 'home' ? 'sm:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="h-72 animate-pulse rounded-3xl border border-slate-200 bg-slate-200/70 dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : moments.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-brand-navy">
          <Camera className="mx-auto h-8 w-8 text-brand-orange" />
          <p className="mt-2 text-sm font-extrabold text-[#132247] dark:text-white">
            No Mahii Moments shared yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Be the first to upload a food photo from your favourite hotel or mess!
          </p>
          {variant === 'home' && (
            <Link href="/moments" className="mt-4 inline-block">
              <Button size="sm" className="rounded-full">
                Open Mahii Moment
              </Button>
            </Link>
          )}
        </div>
      ) : (
        <div
          className={`grid gap-5 ${
            variant === 'home' ? 'sm:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {moments.map((moment) => {
            const canDelete =
              user &&
              (user.id === moment.authorUserId ||
                user.role === UserRole.ADMIN ||
                user.role === UserRole.SUPER_ADMIN);
            const showAllComments = Boolean(expandedComments[moment._id]);
            const visibleComments = showAllComments
              ? moment.comments
              : moment.comments.slice(-2);

            return (
              <article
                key={moment._id}
                className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-brand-navy"
              >
                {/* Card Header (No Follow button — pure upload, like, comment) */}
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-brand-orange via-pink-500 to-amber-400 p-[2px]">
                      <div className="flex h-full w-full items-center justify-center rounded-full bg-[#132247] text-[11px] font-extrabold text-white">
                        {moment.authorName.slice(0, 2).toUpperCase()}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-[#132247] dark:text-white">
                        {moment.authorName}
                      </p>
                      {(moment.locationTag || moment.authorCity) && (
                        <p className="flex items-center gap-1 truncate text-[11px] text-slate-500">
                          <MapPin className="h-3 w-3 shrink-0 text-brand-orange" />
                          {moment.locationTag || moment.authorCity}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-medium text-slate-400">
                      {formatRelativeTime(moment.createdAt)}
                    </span>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteMoment(moment._id)}
                        aria-label="Delete Mahii Moment"
                        className="rounded-full p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Photo Container with Double-Tap to Like */}
                <div
                  onDoubleClick={() => handleToggleLike(moment._id)}
                  className="relative aspect-[4/3] w-full cursor-pointer overflow-hidden bg-slate-100 dark:bg-slate-900"
                >
                  <img
                    src={moment.imageUrl}
                    alt={moment.caption}
                    className="h-full w-full object-cover"
                  />
                  {heartFlashId === moment._id && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15">
                      <Heart className="h-16 w-16 animate-ping fill-white text-white" />
                    </div>
                  )}
                </div>

                {/* Like & Comment Bar */}
                <div className="space-y-2.5 p-4">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(moment._id)}
                      aria-label={moment.likedByMe ? 'Unlike moment' : 'Like moment'}
                      className={`inline-flex items-center gap-1.5 text-xs font-extrabold transition ${
                        moment.likedByMe
                          ? 'text-rose-500'
                          : 'text-slate-600 hover:text-rose-500 dark:text-slate-300'
                      }`}
                    >
                      <Heart
                        className={`h-5 w-5 ${
                          moment.likedByMe ? 'fill-rose-500 text-rose-500' : ''
                        }`}
                      />
                      <span className="tabular-nums">{moment.likesCount}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedComments((prev) => ({
                          ...prev,
                          [moment._id]: !prev[moment._id],
                        }))
                      }
                      aria-label="Toggle comments"
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-600 hover:text-brand-orange dark:text-slate-300"
                    >
                      <MessageCircle className="h-5 w-5" />
                      <span className="tabular-nums">{moment.commentsCount}</span>
                    </button>
                  </div>

                  {/* Caption */}
                  <p className="text-xs leading-relaxed text-[#132247] dark:text-slate-200">
                    <span className="mr-1.5 font-extrabold">{moment.authorName}</span>
                    {moment.caption}
                  </p>

                  {/* Comments List */}
                  {moment.commentsCount > 2 && !showAllComments && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedComments((prev) => ({ ...prev, [moment._id]: true }))
                      }
                      className="text-[11px] font-bold text-slate-400 hover:text-brand-orange"
                    >
                      View all {moment.commentsCount} comments
                    </button>
                  )}

                  {visibleComments.length > 0 && (
                    <div className="space-y-1 rounded-2xl bg-[#F8FAFD] px-3 py-2 text-xs dark:bg-slate-900/60">
                      {visibleComments.map((c) => (
                        <div key={c._id} className="flex items-baseline justify-between gap-2">
                          <p className="text-slate-700 dark:text-slate-300">
                            <span className="mr-1.5 font-extrabold text-[#132247] dark:text-white">
                              {c.authorName}
                            </span>
                            {c.text}
                          </p>
                          <span className="shrink-0 text-[10px] text-slate-400">
                            {formatRelativeTime(c.createdAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add Comment Input */}
                  <form
                    onSubmit={(e) => handleAddComment(e, moment._id)}
                    className="flex items-center gap-2 pt-1"
                  >
                    <input
                      type="text"
                      maxLength={300}
                      value={commentInputs[moment._id] ?? ''}
                      onChange={(e) =>
                        setCommentInputs((prev) => ({ ...prev, [moment._id]: e.target.value }))
                      }
                      placeholder={
                        user ? 'Add a comment...' : 'Sign in to add a comment...'
                      }
                      className="flex-1 rounded-full border border-slate-200 bg-[#F8FAFD] px-3.5 py-1.5 text-xs text-[#132247] placeholder:text-slate-400 focus:border-brand-orange focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={submittingCommentId === moment._id}
                      aria-label="Post comment"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#132247] text-white transition hover:bg-brand-orange disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
