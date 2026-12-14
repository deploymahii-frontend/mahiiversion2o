import mongoose, { Document, Schema } from 'mongoose';

export interface IMomentComment {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  authorName: string;
  text: string;
  createdAt: Date;
}

export interface IMoment extends Document {
  authorUserId: mongoose.Types.ObjectId;
  authorName: string;
  authorCity?: string;
  imageUrl: string;
  caption: string;
  locationTag?: string;
  likedByUserIds: mongoose.Types.ObjectId[];
  likesCount: number;
  comments: IMomentComment[];
  commentsCount: number;
  isHidden: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const momentCommentSchema = new Schema<IMomentComment>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, required: true, trim: true, maxlength: 100 },
    text: { type: String, required: true, trim: true, minlength: 1, maxlength: 300 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const momentSchema = new Schema<IMoment>(
  {
    authorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    authorName: { type: String, required: true, trim: true, maxlength: 100 },
    authorCity: { type: String, trim: true, maxlength: 80 },
    imageUrl: { type: String, required: true, maxlength: 2600000 },
    caption: { type: String, required: true, trim: true, minlength: 1, maxlength: 500 },
    locationTag: { type: String, trim: true, maxlength: 120 },
    likedByUserIds: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
    likesCount: { type: Number, default: 0, min: 0, validate: Number.isInteger },
    comments: { type: [momentCommentSchema], default: [] },
    commentsCount: { type: Number, default: 0, min: 0, validate: Number.isInteger },
    isHidden: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

momentSchema.index({ isHidden: 1, createdAt: -1 });

export const MomentModel =
  mongoose.models.Moment || mongoose.model<IMoment>('Moment', momentSchema);
