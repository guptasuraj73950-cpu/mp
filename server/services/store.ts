import fs from 'fs';
import os from 'os';
import path from 'path';
import mongoose from 'mongoose';
import {
  ContactInquiryModel,
  DisputeModel,
  MessageModel,
  NotificationModel,
  OrderActivityModel,
  OrderModel,
  ReviewModel,
  StudentProfileModel,
  UserModel,
  WriterProfileModel,
} from '../models/index.ts';
import type {
  ContactInquiryRecord,
  DisputeRecord,
  MessageRecord,
  NotificationRecord,
  OrderActivityRecord,
  OrderRecord,
  OrderStatus,
  ReviewRecord,
  StudentProfileRecord,
  UserRecord,
  WriterProfileRecord,
} from '../types.ts';

interface StoreData {
  users: UserRecord[];
  studentProfiles: StudentProfileRecord[];
  writerProfiles: WriterProfileRecord[];
  orders: OrderRecord[];
  messages: MessageRecord[];
  notifications: NotificationRecord[];
  reviews: ReviewRecord[];
  disputes: DisputeRecord[];
  orderActivities: OrderActivityRecord[];
  contactInquiries: ContactInquiryRecord[];
}

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'assignment-connect-data')
  : path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'assignment-connect-store.json');

let useMongo = false;
let initPromise: Promise<{ mode: 'mongodb' | 'local-store' }> | null = null;
let memoryState: StoreData = {
  users: [],
  studentProfiles: [],
  writerProfiles: [],
  orders: [],
  messages: [],
  notifications: [],
  reviews: [],
  disputes: [],
  orderActivities: [],
  contactInquiries: [],
};

function newId(): string {
  return new mongoose.Types.ObjectId().toString();
}

function nowIso(): string {
  return new Date().toISOString();
}

function normalizeDoc<T>(doc: any): T {
  if (!doc) return doc;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  if (obj._id) obj._id = String(obj._id);
  if (obj.userId) obj.userId = String(obj.userId);
  if (obj.studentId) obj.studentId = String(obj.studentId);
  if (obj.writerId) obj.writerId = String(obj.writerId);
  if (obj.orderId) obj.orderId = String(obj.orderId);
  if (obj.senderId) obj.senderId = String(obj.senderId);
  if (obj.receiverId) obj.receiverId = String(obj.receiverId);
  if (obj.raisedBy) obj.raisedBy = String(obj.raisedBy);
  if (obj.againstUserId) obj.againstUserId = String(obj.againstUserId);
  if (obj.resolvedBy) obj.resolvedBy = String(obj.resolvedBy);
  if (obj.createdAt instanceof Date) obj.createdAt = obj.createdAt.toISOString();
  if (obj.updatedAt instanceof Date) obj.updatedAt = obj.updatedAt.toISOString();
  return obj as T;
}

function persistLocalStore() {
  if (useMongo) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(memoryState, null, 2), 'utf-8');
  fs.renameSync(tmpFile, STORE_FILE);
}

function loadLocalStore() {
  if (fs.existsSync(STORE_FILE)) {
    try {
      const raw = fs.readFileSync(STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      memoryState = {
        users: parsed.users || [],
        studentProfiles: parsed.studentProfiles || [],
        writerProfiles: parsed.writerProfiles || [],
        orders: parsed.orders || [],
        messages: parsed.messages || [],
        notifications: parsed.notifications || [],
        reviews: parsed.reviews || [],
        disputes: parsed.disputes || [],
        orderActivities: parsed.orderActivities || [],
        contactInquiries: parsed.contactInquiries || [],
      };
    } catch {
      persistLocalStore();
    }
  } else {
    persistLocalStore();
  }
}

async function seedInitialCatalogIfEmpty() {
  const existingUsers = await store.countUsers();
  if (existingUsers > 0) return;

  const t0 = new Date(Date.now() - 86400000 * 6).toISOString();
  const t1 = new Date(Date.now() - 86400000 * 3).toISOString();
  const t2 = new Date(Date.now() - 86400000 * 1).toISOString();

  // Sample non-loginable showcase profiles (passwordHash: null) so marketplace has realistic initial data
  const student1 = await store.createUser({
    name: 'Maya Lin',
    email: 'maya.lin.sample@university.edu',
    passwordHash: null,
    role: 'student',
    avatarUrl: '/src/assets/images/avatar_student_maya_1795707240899.jpg',
    isActive: true,
    isSample: true,
  });

  await store.upsertStudentProfile(student1._id, {
    university: 'University of Washington',
    degreeLevel: 'Graduate (M.S.)',
    major: 'Data Science & Public Policy',
    academicYear: 'Year 2',
    preferredCitationStyle: 'APA 7th',
    bio: 'Graduate researcher focusing on urban sustainability metrics and causal inference.',
  });

  const writer1 = await store.createUser({
    name: 'Dr. Evelyn Vance',
    email: 'evelyn.vance.sample@assignmentconnect.org',
    passwordHash: null,
    role: 'writer',
    avatarUrl: '/src/assets/images/avatar_writer_arjun_1795707241851.jpg',
    isActive: true,
    isSample: true,
  });

  await store.upsertWriterProfile(writer1._id, {
    headline: 'Ph.D. in Quantitative Economics & Research Methodology',
    bio: 'Former university research fellow specializing in empirical econometrics, APA/Chicago literature synthesis, and quantitative study design.',
    subjects: ['Economics', 'Statistics', 'Data Science', 'Public Policy'],
    education: 'Ph.D. Economics, London School of Economics',
    yearsExperience: 9,
    languages: ['English', 'French'],
    isVerified: true,
    verificationStatus: 'verified',
    verificationNotes: 'Academic credentials verified.',
    ratingAverage: 4.9,
    reviewCount: 1,
    completedOrdersCount: 1,
  });

  const writer2 = await store.createUser({
    name: 'Marcus Thorne',
    email: 'marcus.thorne.sample@assignmentconnect.org',
    passwordHash: null,
    role: 'writer',
    avatarUrl: '',
    isActive: true,
    isSample: true,
  });

  await store.upsertWriterProfile(writer2._id, {
    headline: 'M.Eng. Computer Systems & Distributed Architecture Specialist',
    bio: 'Helps undergraduate and graduate engineering students structure algorithms proofs, systems reports, and technical documentation.',
    subjects: ['Computer Science', 'Software Engineering', 'Mathematics'],
    education: 'M.Eng. Computer Science, Cornell University',
    yearsExperience: 6,
    languages: ['English'],
    isVerified: true,
    verificationStatus: 'verified',
    verificationNotes: 'Degree and portfolio verified.',
    ratingAverage: 5.0,
    reviewCount: 0,
    completedOrdersCount: 0,
  });

  const writer3 = await store.createUser({
    name: 'Nadia Al-Mansoor',
    email: 'nadia.almansoor.sample@assignmentconnect.org',
    passwordHash: null,
    role: 'writer',
    avatarUrl: '',
    isActive: true,
    isSample: true,
  });

  await store.upsertWriterProfile(writer3._id, {
    headline: 'Biochemistry & Molecular Biology Academic Editor',
    bio: 'Provides structured lab report reviews, citation audits, and experimental design coaching for life-sciences coursework.',
    subjects: ['Biology', 'Chemistry', 'Healthcare & Nursing'],
    education: 'M.Sc. Molecular Biology, University of Edinburgh',
    yearsExperience: 5,
    languages: ['English', 'Arabic'],
    isVerified: false,
    verificationStatus: 'pending',
    verificationNotes: 'Awaiting admin credential review.',
    ratingAverage: 0,
    reviewCount: 0,
    completedOrdersCount: 0,
  });

  // Sample completed order + review
  const completedOrder = await store.createOrder({
    orderCode: 'AC-2026-1041',
    studentId: student1._id,
    writerId: writer1._id,
    subject: 'Economics',
    topic: 'Difference-in-Differences Policy Evaluation Outline',
    description:
      'Need structured methodological review and annotated Stata script guidance for evaluating municipal transit subsidies across 12 metro areas.',
    academicLevel: 'Graduate (M.S.)',
    citationStyle: 'APA 7th',
    pageCount: 10,
    deadline: new Date(Date.now() - 86400000).toISOString(),
    budget: 145,
    status: 'Completed',
    attachments: [],
    deliverables: [],
    rejectedByWriters: [],
    revisionNotes: '',
    acceptedAt: t0,
    submittedAt: t1,
    completedAt: t2,
  });

  await store.createOrderActivity({
    orderId: completedOrder._id,
    actorId: student1._id,
    actorName: student1.name,
    actorRole: 'student',
    action: 'Order Created',
    fromStatus: null,
    toStatus: 'Available',
    details: 'Submitted assignment brief for Economics.',
  });

  await store.createOrderActivity({
    orderId: completedOrder._id,
    actorId: writer1._id,
    actorName: writer1.name,
    actorRole: 'writer',
    action: 'Order Accepted',
    fromStatus: 'Available',
    toStatus: 'Accepted',
    details: 'Dr. Evelyn Vance accepted the assignment request.',
  });

  await store.createOrderActivity({
    orderId: completedOrder._id,
    actorId: student1._id,
    actorName: student1.name,
    actorRole: 'student',
    action: 'Order Completed',
    fromStatus: 'Submitted for Review',
    toStatus: 'Completed',
    details: 'Student approved the submitted support materials.',
  });

  await store.createReview({
    orderId: completedOrder._id,
    studentId: student1._id,
    writerId: writer1._id,
    rating: 5,
    comment:
      'Clear breakdown of parallel-trends diagnostics and well-annotated reference structure. Helped me tighten my entire methodology chapter.',
    isVisible: true,
  });

  // Two open orders in the Available marketplace queue so newly registered writers can immediately inspect and accept them
  const openOrder1 = await store.createOrder({
    orderCode: 'AC-2026-1042',
    studentId: student1._id,
    writerId: null,
    subject: 'Computer Science',
    topic: 'Distributed Consensus Protocols Comparative Study',
    description:
      'Looking for structured guidance comparing Raft and PBFT fault-tolerance guarantees under network partitions, plus diagram review.',
    academicLevel: 'Undergraduate',
    citationStyle: 'IEEE',
    pageCount: 8,
    deadline: new Date(Date.now() + 86400000 * 5).toISOString(),
    budget: 110,
    status: 'Available',
    attachments: [],
    deliverables: [],
    rejectedByWriters: [],
    revisionNotes: '',
    acceptedAt: null,
    submittedAt: null,
    completedAt: null,
  });

  await store.createOrderActivity({
    orderId: openOrder1._id,
    actorId: student1._id,
    actorName: student1.name,
    actorRole: 'student',
    action: 'Order Created',
    fromStatus: null,
    toStatus: 'Available',
    details: 'Published to available specialist queue.',
  });

  const openOrder2 = await store.createOrder({
    orderCode: 'AC-2026-1043',
    studentId: student1._id,
    writerId: null,
    subject: 'Biology',
    topic: 'CRISPR-Cas9 Off-Target Assay Literature Synthesis',
    description:
      'Need support organizing 18 peer-reviewed papers into a coherent thematic matrix with verified AMA citations.',
    academicLevel: 'Graduate (M.S.)',
    citationStyle: 'AMA',
    pageCount: 12,
    deadline: new Date(Date.now() + 86400000 * 7).toISOString(),
    budget: 160,
    status: 'Available',
    attachments: [],
    deliverables: [],
    rejectedByWriters: [],
    revisionNotes: '',
    acceptedAt: null,
    submittedAt: null,
    completedAt: null,
  });

  await store.createOrderActivity({
    orderId: openOrder2._id,
    actorId: student1._id,
    actorName: student1.name,
    actorRole: 'student',
    action: 'Order Created',
    fromStatus: null,
    toStatus: 'Available',
    details: 'Published to available specialist queue.',
  });
}

export async function initDatabase(): Promise<{ mode: 'mongodb' | 'local-store' }> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const uri = (process.env.MONGODB_URI || '').trim();
    if (uri) {
      try {
        if (mongoose.connection.readyState !== 1) {
          await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
        }
        useMongo = true;
        await seedInitialCatalogIfEmpty();
        console.log('[DB] Connected to MongoDB via Mongoose.');
        return { mode: 'mongodb' as const };
      } catch (err) {
        console.warn('[DB] MongoDB connection failed, falling back to local document store:', (err as Error).message);
      }
    }
    useMongo = false;
    loadLocalStore();
    await seedInitialCatalogIfEmpty();
    console.log('[DB] Running with persistent local document store.');
    return { mode: 'local-store' as const };
  })();
  return initPromise;
}

export function isMongoConnected(): boolean {
  return useMongo;
}

export const store = {
  // ---- Users ----
  async countUsers(filter: Partial<Pick<UserRecord, 'role' | 'isActive'>> = {}): Promise<number> {
    if (useMongo) return UserModel.countDocuments(filter);
    return memoryState.users.filter((u) => {
      if (filter.role && u.role !== filter.role) return false;
      if (typeof filter.isActive === 'boolean' && u.isActive !== filter.isActive) return false;
      return true;
    }).length;
  },

  async findUserById(id: string): Promise<UserRecord | null> {
    if (useMongo) {
      if (!mongoose.isValidObjectId(id)) return null;
      return normalizeDoc<UserRecord>(await UserModel.findById(id).lean());
    }
    return memoryState.users.find((u) => u._id === id) || null;
  },

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const clean = email.trim().toLowerCase();
    if (useMongo) {
      return normalizeDoc<UserRecord>(await UserModel.findOne({ email: clean }).lean());
    }
    return memoryState.users.find((u) => u.email.toLowerCase() === clean) || null;
  },

  async listUsers(): Promise<UserRecord[]> {
    if (useMongo) {
      const docs = await UserModel.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => normalizeDoc<UserRecord>(d));
    }
    return [...memoryState.users].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createUser(data: Omit<UserRecord, '_id' | 'createdAt' | 'updatedAt'>): Promise<UserRecord> {
    if (useMongo) {
      const doc = await UserModel.create(data);
      return normalizeDoc<UserRecord>(doc);
    }
    const ts = nowIso();
    const record: UserRecord = { ...data, _id: newId(), createdAt: ts, updatedAt: ts };
    memoryState.users.push(record);
    persistLocalStore();
    return record;
  },

  async updateUser(id: string, patch: Partial<UserRecord>): Promise<UserRecord | null> {
    if (useMongo) {
      const doc = await UserModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      return normalizeDoc<UserRecord>(doc);
    }
    const idx = memoryState.users.findIndex((u) => u._id === id);
    if (idx === -1) return null;
    memoryState.users[idx] = { ...memoryState.users[idx], ...patch, updatedAt: nowIso() };
    persistLocalStore();
    return memoryState.users[idx];
  },

  // ---- Student Profiles ----
  async getStudentProfile(userId: string): Promise<StudentProfileRecord | null> {
    if (useMongo) {
      return normalizeDoc<StudentProfileRecord>(await StudentProfileModel.findOne({ userId }).lean());
    }
    return memoryState.studentProfiles.find((p) => p.userId === userId) || null;
  },

  async upsertStudentProfile(
    userId: string,
    patch: Partial<Omit<StudentProfileRecord, '_id' | 'userId' | 'createdAt' | 'updatedAt'>>
  ): Promise<StudentProfileRecord> {
    if (useMongo) {
      const doc = await StudentProfileModel.findOneAndUpdate(
        { userId },
        { $set: { ...patch, userId } },
        { new: true, upsert: true }
      ).lean();
      return normalizeDoc<StudentProfileRecord>(doc);
    }
    const idx = memoryState.studentProfiles.findIndex((p) => p.userId === userId);
    const ts = nowIso();
    if (idx === -1) {
      const created: StudentProfileRecord = {
        _id: newId(),
        userId,
        university: patch.university || '',
        degreeLevel: patch.degreeLevel || 'Undergraduate',
        major: patch.major || '',
        academicYear: patch.academicYear || '',
        preferredCitationStyle: patch.preferredCitationStyle || 'APA 7th',
        bio: patch.bio || '',
        createdAt: ts,
        updatedAt: ts,
      };
      memoryState.studentProfiles.push(created);
      persistLocalStore();
      return created;
    }
    memoryState.studentProfiles[idx] = {
      ...memoryState.studentProfiles[idx],
      ...patch,
      updatedAt: ts,
    };
    persistLocalStore();
    return memoryState.studentProfiles[idx];
  },

  // ---- Writer Profiles ----
  async getWriterProfile(userId: string): Promise<WriterProfileRecord | null> {
    if (useMongo) {
      return normalizeDoc<WriterProfileRecord>(await WriterProfileModel.findOne({ userId }).lean());
    }
    return memoryState.writerProfiles.find((p) => p.userId === userId) || null;
  },

  async listWriterProfiles(): Promise<WriterProfileRecord[]> {
    if (useMongo) {
      const docs = await WriterProfileModel.find().lean();
      return docs.map((d) => normalizeDoc<WriterProfileRecord>(d));
    }
    return [...memoryState.writerProfiles];
  },

  async upsertWriterProfile(
    userId: string,
    patch: Partial<Omit<WriterProfileRecord, '_id' | 'userId' | 'createdAt' | 'updatedAt'>>
  ): Promise<WriterProfileRecord> {
    if (useMongo) {
      const doc = await WriterProfileModel.findOneAndUpdate(
        { userId },
        { $set: { ...patch, userId } },
        { new: true, upsert: true }
      ).lean();
      return normalizeDoc<WriterProfileRecord>(doc);
    }
    const idx = memoryState.writerProfiles.findIndex((p) => p.userId === userId);
    const ts = nowIso();
    if (idx === -1) {
      const created: WriterProfileRecord = {
        _id: newId(),
        userId,
        headline: patch.headline || '',
        bio: patch.bio || '',
        subjects: patch.subjects || [],
        education: patch.education || '',
        yearsExperience: patch.yearsExperience ?? 1,
        languages: patch.languages || ['English'],
        isVerified: patch.isVerified ?? false,
        verificationStatus: patch.verificationStatus || 'pending',
        verificationNotes: patch.verificationNotes || '',
        ratingAverage: patch.ratingAverage ?? 0,
        reviewCount: patch.reviewCount ?? 0,
        completedOrdersCount: patch.completedOrdersCount ?? 0,
        createdAt: ts,
        updatedAt: ts,
      };
      memoryState.writerProfiles.push(created);
      persistLocalStore();
      return created;
    }
    memoryState.writerProfiles[idx] = {
      ...memoryState.writerProfiles[idx],
      ...patch,
      updatedAt: ts,
    };
    persistLocalStore();
    return memoryState.writerProfiles[idx];
  },

  // ---- Orders ----
  async generateUniqueOrderCode(): Promise<string> {
    const year = new Date().getFullYear();
    for (let attempt = 0; attempt < 20; attempt++) {
      const suffix = Math.floor(1000 + Math.random() * 9000);
      const code = `AC-${year}-${suffix}`;
      const exists = useMongo
        ? await OrderModel.exists({ orderCode: code })
        : memoryState.orders.some((o) => o.orderCode === code);
      if (!exists) return code;
    }
    return `AC-${year}-${Date.now().toString().slice(-5)}`;
  },

  async createOrder(
    data: Omit<OrderRecord, '_id' | 'createdAt' | 'updatedAt'>
  ): Promise<OrderRecord> {
    if (useMongo) {
      const doc = await OrderModel.create(data);
      return normalizeDoc<OrderRecord>(doc);
    }
    const ts = nowIso();
    const order: OrderRecord = { ...data, _id: newId(), createdAt: ts, updatedAt: ts };
    memoryState.orders.push(order);
    persistLocalStore();
    return order;
  },

  async findOrderById(id: string): Promise<OrderRecord | null> {
    if (useMongo) {
      if (!mongoose.isValidObjectId(id)) return null;
      return normalizeDoc<OrderRecord>(await OrderModel.findById(id).lean());
    }
    return memoryState.orders.find((o) => o._id === id) || null;
  },

  async listOrders(): Promise<OrderRecord[]> {
    if (useMongo) {
      const docs = await OrderModel.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => normalizeDoc<OrderRecord>(d));
    }
    return [...memoryState.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async updateOrder(id: string, patch: Partial<OrderRecord>): Promise<OrderRecord | null> {
    if (useMongo) {
      if (!mongoose.isValidObjectId(id)) return null;
      const doc = await OrderModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      return normalizeDoc<OrderRecord>(doc);
    }
    const idx = memoryState.orders.findIndex((o) => o._id === id);
    if (idx === -1) return null;
    memoryState.orders[idx] = { ...memoryState.orders[idx], ...patch, updatedAt: nowIso() };
    persistLocalStore();
    return memoryState.orders[idx];
  },

  // Atomic lock: only succeeds if order is Pending/Available and writerId is still null
  async atomicAcceptOrder(orderId: string, writerId: string): Promise<OrderRecord | null> {
    const acceptedAt = nowIso();
    if (useMongo) {
      if (!mongoose.isValidObjectId(orderId)) return null;
      const doc = await OrderModel.findOneAndUpdate(
        {
          _id: orderId,
          writerId: null,
          status: { $in: ['Pending', 'Available'] },
        },
        {
          $set: {
            writerId,
            status: 'Accepted',
            acceptedAt,
          },
        },
        { new: true }
      ).lean();
      return normalizeDoc<OrderRecord>(doc);
    }
    const idx = memoryState.orders.findIndex(
      (o) =>
        o._id === orderId &&
        o.writerId === null &&
        (o.status === 'Pending' || o.status === 'Available')
    );
    if (idx === -1) return null;
    memoryState.orders[idx] = {
      ...memoryState.orders[idx],
      writerId,
      status: 'Accepted',
      acceptedAt,
      updatedAt: acceptedAt,
    };
    persistLocalStore();
    return memoryState.orders[idx];
  },

  // ---- Order Activities ----
  async createOrderActivity(
    data: Omit<OrderActivityRecord, '_id' | 'createdAt'>
  ): Promise<OrderActivityRecord> {
    if (useMongo) {
      const doc = await OrderActivityModel.create(data);
      return normalizeDoc<OrderActivityRecord>(doc);
    }
    const rec: OrderActivityRecord = { ...data, _id: newId(), createdAt: nowIso() };
    memoryState.orderActivities.push(rec);
    persistLocalStore();
    return rec;
  },

  async listOrderActivities(orderId: string): Promise<OrderActivityRecord[]> {
    if (useMongo) {
      const docs = await OrderActivityModel.find({ orderId }).sort({ createdAt: 1 }).lean();
      return docs.map((d) => normalizeDoc<OrderActivityRecord>(d));
    }
    return memoryState.orderActivities
      .filter((a) => a.orderId === orderId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  // ---- Messages ----
  async createMessage(
    data: Omit<MessageRecord, '_id' | 'createdAt'>
  ): Promise<MessageRecord> {
    if (useMongo) {
      const doc = await MessageModel.create(data);
      return normalizeDoc<MessageRecord>(doc);
    }
    const rec: MessageRecord = { ...data, _id: newId(), createdAt: nowIso() };
    memoryState.messages.push(rec);
    persistLocalStore();
    return rec;
  },

  async listMessagesByOrder(orderId: string): Promise<MessageRecord[]> {
    if (useMongo) {
      const docs = await MessageModel.find({ orderId }).sort({ createdAt: 1 }).lean();
      return docs.map((d) => normalizeDoc<MessageRecord>(d));
    }
    return memoryState.messages
      .filter((m) => m.orderId === orderId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  async listAllMessages(): Promise<MessageRecord[]> {
    if (useMongo) {
      const docs = await MessageModel.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => normalizeDoc<MessageRecord>(d));
    }
    return [...memoryState.messages].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async markOrderMessagesRead(orderId: string, userId: string): Promise<void> {
    if (useMongo) {
      await MessageModel.updateMany(
        { orderId, readBy: { $ne: userId } },
        { $addToSet: { readBy: userId } }
      );
      return;
    }
    let changed = false;
    for (const msg of memoryState.messages) {
      if (msg.orderId === orderId && !msg.readBy.includes(userId)) {
        msg.readBy.push(userId);
        changed = true;
      }
    }
    if (changed) persistLocalStore();
  },

  // ---- Notifications ----
  async createNotification(
    data: Omit<NotificationRecord, '_id' | 'createdAt'>
  ): Promise<NotificationRecord> {
    if (useMongo) {
      const doc = await NotificationModel.create(data);
      return normalizeDoc<NotificationRecord>(doc);
    }
    const rec: NotificationRecord = { ...data, _id: newId(), createdAt: nowIso() };
    memoryState.notifications.push(rec);
    persistLocalStore();
    return rec;
  },

  async listNotifications(userId: string): Promise<NotificationRecord[]> {
    if (useMongo) {
      const docs = await NotificationModel.find({ userId }).sort({ createdAt: -1 }).limit(50).lean();
      return docs.map((d) => normalizeDoc<NotificationRecord>(d));
    }
    return memoryState.notifications
      .filter((n) => n.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 50);
  },

  async markNotificationRead(id: string, userId: string): Promise<void> {
    if (useMongo) {
      await NotificationModel.updateOne({ _id: id, userId }, { $set: { isRead: true } });
      return;
    }
    const n = memoryState.notifications.find((item) => item._id === id && item.userId === userId);
    if (n) {
      n.isRead = true;
      persistLocalStore();
    }
  },

  async markAllNotificationsRead(userId: string): Promise<void> {
    if (useMongo) {
      await NotificationModel.updateMany({ userId, isRead: false }, { $set: { isRead: true } });
      return;
    }
    let changed = false;
    for (const n of memoryState.notifications) {
      if (n.userId === userId && !n.isRead) {
        n.isRead = true;
        changed = true;
      }
    }
    if (changed) persistLocalStore();
  },

  // ---- Reviews ----
  async createReview(data: Omit<ReviewRecord, '_id' | 'createdAt'>): Promise<ReviewRecord> {
    if (useMongo) {
      const doc = await ReviewModel.create(data);
      return normalizeDoc<ReviewRecord>(doc);
    }
    const rec: ReviewRecord = { ...data, _id: newId(), createdAt: nowIso() };
    memoryState.reviews.push(rec);
    persistLocalStore();
    return rec;
  },

  async findReviewByOrder(orderId: string): Promise<ReviewRecord | null> {
    if (useMongo) {
      return normalizeDoc<ReviewRecord>(await ReviewModel.findOne({ orderId }).lean());
    }
    return memoryState.reviews.find((r) => r.orderId === orderId) || null;
  },

  async listReviews(): Promise<ReviewRecord[]> {
    if (useMongo) {
      const docs = await ReviewModel.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => normalizeDoc<ReviewRecord>(d));
    }
    return [...memoryState.reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async updateReview(id: string, patch: Partial<ReviewRecord>): Promise<ReviewRecord | null> {
    if (useMongo) {
      const doc = await ReviewModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      return normalizeDoc<ReviewRecord>(doc);
    }
    const idx = memoryState.reviews.findIndex((r) => r._id === id);
    if (idx === -1) return null;
    memoryState.reviews[idx] = { ...memoryState.reviews[idx], ...patch };
    persistLocalStore();
    return memoryState.reviews[idx];
  },

  async deleteReview(id: string): Promise<boolean> {
    if (useMongo) {
      const res = await ReviewModel.deleteOne({ _id: id });
      return (res.deletedCount || 0) > 0;
    }
    const before = memoryState.reviews.length;
    memoryState.reviews = memoryState.reviews.filter((r) => r._id !== id);
    if (memoryState.reviews.length !== before) {
      persistLocalStore();
      return true;
    }
    return false;
  },

  async recalculateWriterStats(writerId: string): Promise<void> {
    const reviews = (await this.listReviews()).filter(
      (r) => r.writerId === writerId && r.isVisible
    );
    const reviewCount = reviews.length;
    const ratingAverage =
      reviewCount > 0
        ? Number((reviews.reduce((acc, r) => acc + r.rating, 0) / reviewCount).toFixed(2))
        : 0;
    const completedOrdersCount = (await this.listOrders()).filter(
      (o) => o.writerId === writerId && o.status === 'Completed'
    ).length;

    await this.upsertWriterProfile(writerId, {
      reviewCount,
      ratingAverage,
      completedOrdersCount,
    });
  },

  // ---- Disputes ----
  async createDispute(
    data: Omit<DisputeRecord, '_id' | 'createdAt' | 'updatedAt'>
  ): Promise<DisputeRecord> {
    if (useMongo) {
      const doc = await DisputeModel.create(data);
      return normalizeDoc<DisputeRecord>(doc);
    }
    const ts = nowIso();
    const rec: DisputeRecord = { ...data, _id: newId(), createdAt: ts, updatedAt: ts };
    memoryState.disputes.push(rec);
    persistLocalStore();
    return rec;
  },

  async findDisputeById(id: string): Promise<DisputeRecord | null> {
    if (useMongo) {
      if (!mongoose.isValidObjectId(id)) return null;
      return normalizeDoc<DisputeRecord>(await DisputeModel.findById(id).lean());
    }
    return memoryState.disputes.find((d) => d._id === id) || null;
  },

  async listDisputes(): Promise<DisputeRecord[]> {
    if (useMongo) {
      const docs = await DisputeModel.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => normalizeDoc<DisputeRecord>(d));
    }
    return [...memoryState.disputes].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async updateDispute(id: string, patch: Partial<DisputeRecord>): Promise<DisputeRecord | null> {
    if (useMongo) {
      const doc = await DisputeModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      return normalizeDoc<DisputeRecord>(doc);
    }
    const idx = memoryState.disputes.findIndex((d) => d._id === id);
    if (idx === -1) return null;
    memoryState.disputes[idx] = { ...memoryState.disputes[idx], ...patch, updatedAt: nowIso() };
    persistLocalStore();
    return memoryState.disputes[idx];
  },

  // ---- Contact Inquiries ----
  async createContactInquiry(
    data: Omit<ContactInquiryRecord, '_id' | 'createdAt'>
  ): Promise<ContactInquiryRecord> {
    if (useMongo) {
      const doc = await ContactInquiryModel.create(data);
      return normalizeDoc<ContactInquiryRecord>(doc);
    }
    const rec: ContactInquiryRecord = { ...data, _id: newId(), createdAt: nowIso() };
    memoryState.contactInquiries.push(rec);
    persistLocalStore();
    return rec;
  },

  async listContactInquiries(): Promise<ContactInquiryRecord[]> {
    if (useMongo) {
      const docs = await ContactInquiryModel.find().sort({ createdAt: -1 }).lean();
      return docs.map((d) => normalizeDoc<ContactInquiryRecord>(d));
    }
    return [...memoryState.contactInquiries].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  },

  async updateContactInquiry(
    id: string,
    status: 'New' | 'Reviewed'
  ): Promise<ContactInquiryRecord | null> {
    if (useMongo) {
      const doc = await ContactInquiryModel.findByIdAndUpdate(
        id,
        { $set: { status } },
        { new: true }
      ).lean();
      return normalizeDoc<ContactInquiryRecord>(doc);
    }
    const item = memoryState.contactInquiries.find((c) => c._id === id);
    if (!item) return null;
    item.status = status;
    persistLocalStore();
    return item;
  },

  // ---- Helper: status transition guard ----
  isValidOrderStatus(status: string): status is OrderStatus {
    return [
      'Pending',
      'Available',
      'Accepted',
      'In Progress',
      'Submitted for Review',
      'Revision Requested',
      'Completed',
      'Cancelled',
      'Disputed',
    ].includes(status);
  },
};
