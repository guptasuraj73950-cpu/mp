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

export type DisputeStatus = 'Open' | 'Under Review' | 'Resolved' | 'Dismissed';

export interface FileAttachment {
  fileId: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  storage: 'local' | 'cloudinary';
  uploadedBy: string;
  uploadedAt: string;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  isActive: boolean;
  isSample?: boolean;
  createdAt: string;
}

export interface StudentProfile {
  _id: string;
  userId: string;
  university: string;
  degreeLevel: string;
  major: string;
  academicYear: string;
  preferredCitationStyle: string;
  bio: string;
}

export interface WriterProfile {
  _id: string;
  userId: string;
  headline: string;
  bio: string;
  subjects: string[];
  education: string;
  yearsExperience: number;
  languages: string[];
  isVerified: boolean;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  verificationNotes: string;
  ratingAverage: number;
  reviewCount: number;
  completedOrdersCount: number;
}

export interface OrderSummary {
  _id: string;
  orderCode: string;
  studentId: string;
  writerId: string | null;
  studentName: string;
  writerName: string | null;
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
  revisionNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderActivity {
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

export interface ReviewItem {
  _id: string;
  orderId: string;
  studentId: string;
  writerId: string;
  rating: number;
  comment: string;
  isVisible: boolean;
  createdAt: string;
  studentName?: string;
  writerName?: string;
  orderCode?: string;
}

export interface DisputeItem {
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
  orderCode?: string;
  orderTopic?: string;
  orderStatus?: OrderStatus;
  raisedByName?: string;
  raisedByRole?: UserRole;
  againstName?: string;
}

export interface OrderDetail extends OrderSummary {
  student: {
    _id: string;
    name: string;
    email: string;
    avatarUrl: string;
    university: string;
    degreeLevel: string;
  } | null;
  writer: {
    _id: string;
    name: string;
    email: string;
    avatarUrl: string;
    headline: string;
    isVerified: boolean;
    ratingAverage: number;
  } | null;
  activities: OrderActivity[];
  review: ReviewItem | null;
  disputes: DisputeItem[];
}

export interface ConversationSummary {
  orderId: string;
  orderCode: string;
  topic: string;
  subject: string;
  status: OrderStatus;
  counterpart: {
    _id: string;
    name: string;
    role: UserRole;
    avatarUrl: string;
  } | null;
  lastMessage: {
    content: string;
    createdAt: string;
    senderId: string;
  } | null;
  unreadCount: number;
}

export interface MessageItem {
  _id: string;
  orderId: string;
  senderId: string;
  receiverId: string | null;
  senderName: string;
  senderRole: UserRole;
  content: string;
  attachment: FileAttachment | null;
  readBy: string[];
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  link: string;
  orderId?: string;
  isRead: boolean;
  createdAt: string;
}
