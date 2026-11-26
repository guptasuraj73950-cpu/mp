import mongoose, { Schema } from 'mongoose';
import { DISPUTE_STATUSES, ORDER_STATUSES } from '../types.ts';

const FileAttachmentSchema = new Schema(
  {
    fileId: { type: String, required: true },
    originalName: { type: String, required: true },
    storedName: { type: String },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    url: { type: String, required: true },
    storage: { type: String, enum: ['local', 'cloudinary'], default: 'local' },
    uploadedBy: { type: String, required: true },
    uploadedAt: { type: String, required: true },
  },
  { _id: false }
);

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, default: null },
    role: { type: String, enum: ['student', 'writer', 'admin'], required: true },
    avatarUrl: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const StudentProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    university: { type: String, default: '' },
    degreeLevel: { type: String, default: 'Undergraduate' },
    major: { type: String, default: '' },
    academicYear: { type: String, default: '' },
    preferredCitationStyle: { type: String, default: 'APA 7th' },
    bio: { type: String, default: '' },
  },
  { timestamps: true }
);

const WriterProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    headline: { type: String, default: '' },
    bio: { type: String, default: '' },
    subjects: { type: [String], default: [] },
    education: { type: String, default: '' },
    yearsExperience: { type: Number, default: 1 },
    languages: { type: [String], default: ['English'] },
    isVerified: { type: Boolean, default: false },
    verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
    verificationNotes: { type: String, default: '' },
    ratingAverage: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    completedOrdersCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const OrderSchema = new Schema(
  {
    orderCode: { type: String, required: true, unique: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    writerId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    subject: { type: String, required: true, trim: true },
    topic: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    academicLevel: { type: String, default: 'Undergraduate' },
    citationStyle: { type: String, default: 'APA 7th' },
    pageCount: { type: Number, default: 1 },
    deadline: { type: String, required: true },
    budget: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ORDER_STATUSES, default: 'Available', index: true },
    attachments: { type: [FileAttachmentSchema], default: [] },
    deliverables: { type: [FileAttachmentSchema], default: [] },
    rejectedByWriters: { type: [String], default: [] },
    revisionNotes: { type: String, default: '' },
    acceptedAt: { type: String, default: null },
    submittedAt: { type: String, default: null },
    completedAt: { type: String, default: null },
  },
  { timestamps: true }
);

const MessageSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    receiverId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    content: { type: String, default: '' },
    attachment: { type: FileAttachmentSchema, default: null },
    readBy: { type: [String], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const NotificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: [
        'order_status',
        'new_message',
        'writer_assigned',
        'revision_requested',
        'dispute_update',
        'verification',
        'review_received',
      ],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: String, default: '/orders' },
    orderId: { type: String, default: '' },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const ReviewSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    writerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true },
    isVisible: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const DisputeSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    raisedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    againstUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reason: { type: String, required: true },
    description: { type: String, required: true },
    status: { type: String, enum: DISPUTE_STATUSES, default: 'Open' },
    adminResolutionNotes: { type: String, default: '' },
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: String, default: null },
  },
  { timestamps: true }
);

const OrderActivitySchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    actorId: { type: String, required: true },
    actorName: { type: String, required: true },
    actorRole: { type: String, enum: ['student', 'writer', 'admin'], required: true },
    action: { type: String, required: true },
    fromStatus: { type: String, default: null },
    toStatus: { type: String, default: null },
    details: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const ContactInquirySchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    subject: { type: String, required: true },
    message: { type: String, required: true },
    status: { type: String, enum: ['New', 'Reviewed'], default: 'New' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const StudentProfileModel =
  mongoose.models.StudentProfile || mongoose.model('StudentProfile', StudentProfileSchema);
export const WriterProfileModel =
  mongoose.models.WriterProfile || mongoose.model('WriterProfile', WriterProfileSchema);
export const OrderModel = mongoose.models.Order || mongoose.model('Order', OrderSchema);
export const MessageModel = mongoose.models.Message || mongoose.model('Message', MessageSchema);
export const NotificationModel =
  mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);
export const ReviewModel = mongoose.models.Review || mongoose.model('Review', ReviewSchema);
export const DisputeModel = mongoose.models.Dispute || mongoose.model('Dispute', DisputeSchema);
export const OrderActivityModel =
  mongoose.models.OrderActivity || mongoose.model('OrderActivity', OrderActivitySchema);
export const ContactInquiryModel =
  mongoose.models.ContactInquiry || mongoose.model('ContactInquiry', ContactInquirySchema);
