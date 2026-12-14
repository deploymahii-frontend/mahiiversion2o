import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { z } from 'zod';
import { UserRole } from '@mahii/shared';
import { isDatabaseConnected, MomentModel, UserModel } from '@mahii/database';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { verifyAccessToken } from '../../utils/jwt';
import { sendError, sendSuccess } from '../../utils/response';

export const momentsRouter = Router();

const postLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many Mahii Moment uploads. Please try again shortly.',
    error: { code: 'RATE_LIMITED' },
  },
});

const SAFE_IMAGE_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;

function isValidMomentImage(value: string): boolean {
  if (!value || value.length > 2_500_000) return false;
  if (SAFE_IMAGE_DATA_URL_RE.test(value)) return true;
  if (value.startsWith('/images/')) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const createMomentSchema = z.object({
  imageUrl: z
    .string()
    .trim()
    .min(5, 'Please upload a photo for your Mahii Moment')
    .refine(isValidMomentImage, 'Upload a valid JPEG, PNG, or WebP photo under 1.8 MB'),
  caption: z
    .string()
    .trim()
    .min(1, 'Please add a short caption')
    .max(500, 'Caption must be under 500 characters'),
  locationTag: z.string().trim().max(120).optional().or(z.literal('')),
});

const createCommentSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Comment cannot be empty')
    .max(300, 'Comment must be under 300 characters'),
});

function getOptionalAuthUserId(authHeader?: string): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  try {
    return verifyAccessToken(token).sub;
  } catch {
    return null;
  }
}

function serializeMoment(
  doc: {
    _id: unknown;
    authorUserId: unknown;
    authorName: string;
    authorCity?: string;
    imageUrl: string;
    caption: string;
    locationTag?: string;
    likedByUserIds?: unknown[];
    likesCount?: number;
    comments?: Array<{
      _id: unknown;
      userId: unknown;
      authorName: string;
      text: string;
      createdAt: Date;
    }>;
    commentsCount?: number;
    createdAt: Date;
  },
  viewerUserId: string | null
) {
  const likedSet = new Set((doc.likedByUserIds ?? []).map((id) => String(id)));
  return {
    _id: String(doc._id),
    authorUserId: String(doc.authorUserId),
    authorName: doc.authorName,
    authorCity: doc.authorCity,
    imageUrl: doc.imageUrl,
    caption: doc.caption,
    locationTag: doc.locationTag,
    likesCount: doc.likesCount ?? likedSet.size,
    likedByMe: viewerUserId ? likedSet.has(viewerUserId) : false,
    commentsCount: doc.commentsCount ?? (doc.comments?.length ?? 0),
    comments: (doc.comments ?? []).map((c) => ({
      _id: String(c._id),
      userId: String(c.userId),
      authorName: c.authorName,
      text: c.text,
      createdAt: c.createdAt,
    })),
    createdAt: doc.createdAt,
  };
}

/**
 * GET /api/v1/moments
 * Public Instagram-style food moments feed (also shown on homepage).
 */
momentsRouter.get('/', async (req, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendSuccess(res, 200, 'Database unavailable; no moments loaded', { moments: [] });
      return;
    }

    const rawLimit = Number(req.query.limit) || 20;
    const limit = Math.max(1, Math.min(50, rawLimit));
    const viewerUserId = getOptionalAuthUserId(req.headers.authorization);

    const docs = await MomentModel.find({ isHidden: false })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    sendSuccess(res, 200, 'Mahii Moments fetched', {
      moments: docs.map((d) => serializeMoment(d as any, viewerUserId)),
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/v1/moments
 * Registered/signed-in users upload a photo moment with caption & optional location.
 */
momentsRouter.post(
  '/',
  requireAuth,
  postLimiter,
  validateBody(createMomentSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const body = req.body as z.infer<typeof createMomentSchema>;
      const user = await UserModel.findById(req.auth!.userId)
        .select('fullName city')
        .lean<{ fullName?: string; city?: string }>();

      const authorName = user?.fullName || 'MAHII Foodie';
      const authorCity = user?.city;

      const created = await MomentModel.create({
        authorUserId: req.auth!.userId,
        authorName,
        authorCity,
        imageUrl: body.imageUrl,
        caption: body.caption,
        locationTag: body.locationTag?.trim() || undefined,
      });

      sendSuccess(res, 201, 'Mahii Moment shared!', {
        moment: serializeMoment(created.toObject() as any, req.auth!.userId),
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/v1/moments/:momentId/like
 * Toggle like on a Mahii Moment (authenticated users only).
 */
momentsRouter.post('/:momentId/like', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
      return;
    }

    const momentId = String(req.params.momentId);
    if (!mongoose.Types.ObjectId.isValid(momentId)) {
      sendError(res, 400, 'Invalid moment ID', 'INVALID_ID');
      return;
    }

    const moment = await MomentModel.findOne({ _id: momentId, isHidden: false });
    if (!moment) {
      sendError(res, 404, 'Mahii Moment not found', 'MOMENT_NOT_FOUND');
      return;
    }

    const userId = req.auth!.userId;
    const alreadyLiked = moment.likedByUserIds.some((id: unknown) => String(id) === userId);

    if (alreadyLiked) {
      moment.likedByUserIds = moment.likedByUserIds.filter((id: unknown) => String(id) !== userId);
    } else {
      moment.likedByUserIds.push(new mongoose.Types.ObjectId(userId));
    }
    moment.likesCount = moment.likedByUserIds.length;
    await moment.save();

    sendSuccess(res, 200, alreadyLiked ? 'Like removed' : 'Moment liked!', {
      momentId: String(moment._id),
      likesCount: moment.likesCount,
      likedByMe: !alreadyLiked,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/v1/moments/:momentId/comments
 * Add a comment to a Mahii Moment (authenticated users only).
 */
momentsRouter.post(
  '/:momentId/comments',
  requireAuth,
  validateBody(createCommentSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!isDatabaseConnected()) {
        sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
        return;
      }

      const momentId = String(req.params.momentId);
      if (!mongoose.Types.ObjectId.isValid(momentId)) {
        sendError(res, 400, 'Invalid moment ID', 'INVALID_ID');
        return;
      }

      const moment = await MomentModel.findOne({ _id: momentId, isHidden: false });
      if (!moment) {
        sendError(res, 404, 'Mahii Moment not found', 'MOMENT_NOT_FOUND');
        return;
      }

      const body = req.body as z.infer<typeof createCommentSchema>;
      const user = await UserModel.findById(req.auth!.userId)
        .select('fullName')
        .lean<{ fullName?: string }>();

      const authorName = user?.fullName || 'MAHII Foodie';
      moment.comments.push({
        userId: new mongoose.Types.ObjectId(req.auth!.userId),
        authorName,
        text: body.text,
        createdAt: new Date(),
      });
      moment.commentsCount = moment.comments.length;
      await moment.save();

      const added = moment.comments[moment.comments.length - 1];
      sendSuccess(res, 201, 'Comment posted', {
        momentId: String(moment._id),
        commentsCount: moment.commentsCount,
        comment: {
          _id: String(added._id),
          userId: String(added.userId),
          authorName: added.authorName,
          text: added.text,
          createdAt: added.createdAt,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * DELETE /api/v1/moments/:momentId
 * Author or Admin can delete a Mahii Moment.
 */
momentsRouter.delete('/:momentId', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!isDatabaseConnected()) {
      sendError(res, 503, 'Database unavailable', 'DB_UNAVAILABLE');
      return;
    }

    const momentId = String(req.params.momentId);
    if (!mongoose.Types.ObjectId.isValid(momentId)) {
      sendError(res, 400, 'Invalid moment ID', 'INVALID_ID');
      return;
    }

    const moment = await MomentModel.findById(momentId);
    if (!moment) {
      sendError(res, 404, 'Mahii Moment not found', 'MOMENT_NOT_FOUND');
      return;
    }

    const isOwner = String(moment.authorUserId) === req.auth!.userId;
    const isAdmin =
      req.auth!.role === UserRole.ADMIN || req.auth!.role === UserRole.SUPER_ADMIN;

    if (!isOwner && !isAdmin) {
      sendError(res, 403, 'You can only delete your own Mahii Moment', 'FORBIDDEN');
      return;
    }

    await moment.deleteOne();
    sendSuccess(res, 200, 'Mahii Moment deleted', { momentId: req.params.momentId });
  } catch (error) {
    next(error);
  }
});
