export type UserRole = 'student' | 'writer' | 'admin';

export const ORDER_STATUSES = [
  'Pending',
  'Available',
  'Accepted',
  'In Progress',
  'Submitted for Review',
  'Revision Requested',
  'Completed',
  'Cancelled',
  'Disputed',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const DISPUTE_STATUSES = [
  'Open',
  'Under Review',
  'Resolved',
  'Dismissed',
] as const;

export type DisputeStatus = (typeof DISPUTE_STATUSES)[number];

export type VerificationStatus = 'pending' | 'verified' | 'rejected';

export interface FileAttachment {
  fileId: string;
  originalName: string;
  storedName?: string;
  mimeType: string;
  size: number;
  url: string;
  storage: 'local' | 'cloudinary';
  uploadedBy: string;
  uploadedAt: string;
}

export interface UserRecord {
  _id: string;
  name: string;
  email: string;
  passwordHash: string | null;
  role: UserRole;
  avatarUrl?: string;
  isActive: boolean;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudentProfileRecord {
  _id: string;
  userId: string;
  university: string;
  degreeLevel: string;
  major: string;
  academicYear: string;
  preferredCitationStyle: string;
  bio: string;
  createdAt: string;
  updatedAt: string;
}

export interface WriterProfileRecord {
  _id: string;
  userId: string;
  headline: string;
  bio: string;
  subjects: string[];
  education: string;
  yearsExperience: number;
  languages: string[];
  isVerified: boolean;
  verificationStatus: VerificationStatus;
  verificationNotes: string;
  ratingAverage: number;
  reviewCount: number;
  completedOrdersCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface OrderRecord {
  _id: string;
  orderCode: string;
  studentId: string;
  writerId: string | null;
  subject: string;
  topic: string;
  description: string;
  academicLevel: string;
  citationStyle: string;
  pageCount: number;
  deadline: string;
  budget: number;
  status: OrderStatus;
  attachments: FileAttachment[];
  deliverables: FileAttachment[];
  rejectedByWriters: string[];
  revisionNotes: string;
  acceptedAt: string | null;
  submittedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MessageRecord {
  _id: string;
  orderId: string;
  senderId: string;
  receiverId: string | null;
  content: string;
  attachment: FileAttachment | null;
  readBy: string[];
  createdAt: string;
}

export interface NotificationRecord {
  _id: string;
  userId: string;
  type:
    | 'order_status'
    | 'new_message'
    | 'writer_assigned'
    | 'revision_requested'
    | 'dispute_update'
    | 'verification'
    | 'review_received';
  title: string;
  message: string;
  link: string;
  orderId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ReviewRecord {
  _id: string;
  orderId: string;
  studentId: string;
  writerId: string;
  rating: number;
  comment: string;
  isVisible: boolean;
  createdAt: string;
}

export interface DisputeRecord {
  _id: string;
  orderId: string;
  raisedBy: string;
  againstUserId: string | null;
  reason: string;
  description: string;
  status: DisputeStatus;
  adminResolutionNotes: string;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderActivityRecord {
  _id: string;
  orderId: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus | null;
  details: string;
  createdAt: string;
}

export interface ContactInquiryRecord {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'New' | 'Reviewed';
  createdAt: string;
}
