import { relations } from 'drizzle-orm';
import { users, sessions, accounts } from './schema/auth';
import { profiles, taskerProfiles, addresses } from './schema/profiles';
import { categories } from './schema/categories';
import { tasks, taskImages, savedTasks } from './schema/tasks';
import { applications } from './schema/applications';
import { bookings, bookingEvents } from './schema/bookings';
import { conversations, conversationParticipants, messages, messageAttachments } from './schema/messaging';
import { notifications, notificationPreferences } from './schema/notifications';
import { walletAccounts, walletTransactions } from './schema/wallet';
import { payments, paymentAttempts, commissions, refunds } from './schema/payments';
import { payouts, payoutAttempts, bankAccounts } from './schema/payouts';
import { reviews } from './schema/reviews';
import { disputes, disputeEvidence, reports } from './schema/trust-safety';

export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(profiles, { fields: [users.id], references: [profiles.userId] }),
  taskerProfile: one(taskerProfiles, {
    fields: [users.id],
    references: [taskerProfiles.userId],
  }),
  sessions: many(sessions),
  accounts: many(accounts),
  addresses: many(addresses),
  tasks: many(tasks),
  applications: many(applications),
  walletAccounts: many(walletAccounts),
  notifications: many(notifications),
  notificationPreferences: one(notificationPreferences, {
    fields: [users.id],
    references: [notificationPreferences.userId],
  }),
  bankAccounts: many(bankAccounts),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
}));

export const profilesRelations = relations(profiles, ({ one }) => ({
  user: one(users, { fields: [profiles.userId], references: [users.id] }),
}));

export const taskerProfilesRelations = relations(taskerProfiles, ({ one }) => ({
  user: one(users, { fields: [taskerProfiles.userId], references: [users.id] }),
}));

export const addressesRelations = relations(addresses, ({ one }) => ({
  user: one(users, { fields: [addresses.userId], references: [users.id] }),
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  parent: one(categories, {
    fields: [categories.parentId],
    references: [categories.id],
    relationName: 'parent',
  }),
  children: many(categories, { relationName: 'parent' }),
  tasks: many(tasks),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  customer: one(users, { fields: [tasks.customerId], references: [users.id] }),
  category: one(categories, {
    fields: [tasks.categoryId],
    references: [categories.id],
  }),
  images: many(taskImages),
  applications: many(applications),
  savedBy: many(savedTasks),
}));

export const taskImagesRelations = relations(taskImages, ({ one }) => ({
  task: one(tasks, { fields: [taskImages.taskId], references: [tasks.id] }),
}));

export const savedTasksRelations = relations(savedTasks, ({ one }) => ({
  task: one(tasks, { fields: [savedTasks.taskId], references: [tasks.id] }),
  user: one(users, { fields: [savedTasks.userId], references: [users.id] }),
}));

export const applicationsRelations = relations(applications, ({ one }) => ({
  task: one(tasks, { fields: [applications.taskId], references: [tasks.id] }),
  tasker: one(users, {
    fields: [applications.taskerId],
    references: [users.id],
  }),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  task: one(tasks, { fields: [bookings.taskId], references: [tasks.id] }),
  application: one(applications, {
    fields: [bookings.applicationId],
    references: [applications.id],
  }),
  customer: one(users, {
    fields: [bookings.customerId],
    references: [users.id],
  }),
  tasker: one(users, { fields: [bookings.taskerId], references: [users.id] }),
  events: many(bookingEvents),
  payments: many(payments),
}));

export const bookingEventsRelations = relations(bookingEvents, ({ one }) => ({
  booking: one(bookings, {
    fields: [bookingEvents.bookingId],
    references: [bookings.id],
  }),
  actor: one(users, {
    fields: [bookingEvents.actorId],
    references: [users.id],
  }),
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  task: one(tasks, { fields: [conversations.taskId], references: [tasks.id] }),
  booking: one(bookings, {
    fields: [conversations.bookingId],
    references: [bookings.id],
  }),
  participants: many(conversationParticipants),
  messages: many(messages),
}));

export const conversationParticipantsRelations = relations(
  conversationParticipants,
  ({ one }) => ({
    conversation: one(conversations, {
      fields: [conversationParticipants.conversationId],
      references: [conversations.id],
    }),
    user: one(users, {
      fields: [conversationParticipants.userId],
      references: [users.id],
    }),
  })
);

export const messagesRelations = relations(messages, ({ one, many }) => ({
  conversation: one(conversations, {
    fields: [messages.conversationId],
    references: [conversations.id],
  }),
  sender: one(users, { fields: [messages.senderId], references: [users.id] }),
  attachments: many(messageAttachments),
}));

export const messageAttachmentsRelations = relations(messageAttachments, ({ one }) => ({
  message: one(messages, {
    fields: [messageAttachments.messageId],
    references: [messages.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, { fields: [notifications.userId], references: [users.id] }),
}));

export const walletAccountsRelations = relations(
  walletAccounts,
  ({ one, many }) => ({
    user: one(users, {
      fields: [walletAccounts.userId],
      references: [users.id],
    }),
    transactions: many(walletTransactions),
  })
);

export const walletTransactionsRelations = relations(
  walletTransactions,
  ({ one }) => ({
    walletAccount: one(walletAccounts, {
      fields: [walletTransactions.walletAccountId],
      references: [walletAccounts.id],
    }),
    task: one(tasks, {
      fields: [walletTransactions.taskId],
      references: [tasks.id],
    }),
    booking: one(bookings, {
      fields: [walletTransactions.bookingId],
      references: [bookings.id],
    }),
  })
);

export const paymentsRelations = relations(payments, ({ one, many }) => ({
  booking: one(bookings, {
    fields: [payments.bookingId],
    references: [bookings.id],
  }),
  customer: one(users, {
    fields: [payments.customerId],
    references: [users.id],
  }),
  attempts: many(paymentAttempts),
  commissions: many(commissions),
  refunds: many(refunds),
}));

export const paymentAttemptsRelations = relations(paymentAttempts, ({ one }) => ({
  payment: one(payments, {
    fields: [paymentAttempts.paymentId],
    references: [payments.id],
  }),
}));

export const commissionsRelations = relations(commissions, ({ one }) => ({
  payment: one(payments, {
    fields: [commissions.paymentId],
    references: [payments.id],
  }),
  booking: one(bookings, {
    fields: [commissions.bookingId],
    references: [bookings.id],
  }),
}));

export const refundsRelations = relations(refunds, ({ one }) => ({
  payment: one(payments, {
    fields: [refunds.paymentId],
    references: [payments.id],
  }),
}));

export const payoutsRelations = relations(payouts, ({ one, many }) => ({
  user: one(users, { fields: [payouts.userId], references: [users.id] }),
  attempts: many(payoutAttempts),
}));

export const payoutAttemptsRelations = relations(payoutAttempts, ({ one }) => ({
  payout: one(payouts, {
    fields: [payoutAttempts.payoutId],
    references: [payouts.id],
  }),
}));

export const bankAccountsRelations = relations(bankAccounts, ({ one }) => ({
  user: one(users, { fields: [bankAccounts.userId], references: [users.id] }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  booking: one(bookings, {
    fields: [reviews.bookingId],
    references: [bookings.id],
  }),
  author: one(users, { fields: [reviews.authorId], references: [users.id] }),
  target: one(users, { fields: [reviews.targetId], references: [users.id] }),
}));

export const disputesRelations = relations(disputes, ({ one, many }) => ({
  booking: one(bookings, {
    fields: [disputes.bookingId],
    references: [bookings.id],
  }),
  raisedByUser: one(users, {
    fields: [disputes.raisedBy],
    references: [users.id],
  }),
  evidence: many(disputeEvidence),
}));

export const disputeEvidenceRelations = relations(disputeEvidence, ({ one }) => ({
  dispute: one(disputes, {
    fields: [disputeEvidence.disputeId],
    references: [disputes.id],
  }),
  uploadedByUser: one(users, {
    fields: [disputeEvidence.uploadedBy],
    references: [users.id],
  }),
}));
