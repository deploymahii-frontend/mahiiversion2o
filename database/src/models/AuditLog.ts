import mongoose, { Document, Schema } from 'mongoose';
import { UserRole } from '@mahii/shared';

export interface IAuditLog extends Document {
  actorUserId: mongoose.Types.ObjectId;
  actorRole: UserRole;
  action: string;
  targetEntity: string;
  targetId: string;
  ipAddress?: string;
  summary?: Record<string, unknown>;
  createdAt: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    actorRole: { type: String, enum: Object.values(UserRole), required: true },
    action: { type: String, required: true, trim: true, index: true },
    targetEntity: { type: String, required: true, trim: true },
    targetId: { type: String, required: true, trim: true },
    ipAddress: { type: String, trim: true },
    summary: { type: Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const AuditLogModel =
  mongoose.models.AuditLog || mongoose.model<IAuditLog>('AuditLog', auditLogSchema);
