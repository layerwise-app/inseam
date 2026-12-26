import { index, integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { LetterDoc, ResumeDoc } from '~/engine/types';
import type { Alt } from '~/model/records';

// Better Auth tables. After adding an auth plugin, run
// `pnpm run auth:generate --yes`, copy only its new tables and columns from the
// generated `auth-schema.ts` into this section, then delete that file.

export const user = sqliteTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: integer('email_verified', { mode: 'boolean' })
    .notNull()
    .default(false),
  image: text('image'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  role: text('role'),
  banned: integer('banned', { mode: 'boolean' }).default(false),
  banReason: text('ban_reason'),
  banExpires: integer('ban_expires', { mode: 'timestamp' })
});

export const session = sqliteTable('session', {
  id: text('id').primaryKey(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  token: text('token').notNull().unique(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  impersonatedBy: text('impersonated_by')
});

export const account = sqliteTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: integer('access_token_expires_at', {
    mode: 'timestamp'
  }),
  refreshTokenExpiresAt: integer('refresh_token_expires_at', {
    mode: 'timestamp'
  }),
  scope: text('scope'),
  password: text('password'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull()
});

export const verification = sqliteTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(
    () => new Date()
  ),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(
    () => new Date()
  )
});

// Inseam. Each table holds 1 kind of record from `src/model/records.ts`, and its
// columns have the same names as the record's fields. The key is the owner plus
// the record's id, so 1 person's id can never reach another person's row.

const owned = () => ({
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  id: text('id').notNull(),
  alts: text('alts', { mode: 'json' }).$type<Alt[]>().notNull().default([]),
  deleted: integer('deleted', { mode: 'boolean' }).notNull().default(false),
  /** Goes up by 1 on every save, so 2 saves at once can't overwrite each other. */
  rev: integer('rev').notNull().default(1)
});
const str = (name: string) => text(name).notNull().default('');
const num = (name: string) => real(name).notNull().default(0);
const flag = (name: string) => integer(name, { mode: 'boolean' }).notNull().default(false);
const list = (name: string) => text(name, { mode: 'json' }).$type<string[]>().notNull().default([]);
const mine = (t: { userId: any; id: any }) => [primaryKey({ columns: [t.userId, t.id] })];

export const profile = sqliteTable('profile', {
  ...owned(), name: str('name'), headline: str('headline'), city: str('city'), email: str('email'),
  phone: str('phone'), street: str('street'),
  links: text('links', { mode: 'json' }).$type<{ label: string; url: string }[]>().notNull().default([]),
  helpOff: list('help_off')
}, mine);

export const entry = sqliteTable('entry', {
  ...owned(), kind: str('kind'), title: str('title'), org: str('org'), place: str('place'),
  start: str('start'), end: str('end'), order: num('order'), prev: str('prev'), changedAt: num('changed_at')
}, mine);

export const line = sqliteTable('line', {
  ...owned(), entryId: str('entry_id'), text: str('text'), note: str('note'), order: num('order'),
  prev: str('prev'), changedAt: num('changed_at')
}, mine);

export const version = sqliteTable('version', {
  ...owned(), name: str('name'), headline: str('headline'), jobAdId: str('job_ad_id'), order: num('order'),
  tape: num('tape'), contacts: list('contacts'), sections: list('sections'), createdAt: num('created_at'),
  seenAt: num('seen_at'), letterDate: str('letter_date'), letterTo: str('letter_to'),
  letterBody: str('letter_body'), letterClosing: str('letter_closing')
}, mine);

export const style = sqliteTable('style', { ...owned(), style: str('style'), paper: str('paper') }, mine);

export const cut = sqliteTable('cut', {
  ...owned(), versionId: str('version_id'), itemId: str('item_id'), out: flag('out'),
  rank: real('rank'), pos: real('pos'), seenAt: num('seen_at')
}, mine);

export const jobAd = sqliteTable('job_ad', { ...owned(), title: str('title'), org: str('org'), text: str('text') }, mine);

export const sent = sqliteTable('sent_copy', {
  ...owned(), versionId: str('version_id'), to: str('to'), sentAt: num('sent_at'), style: str('style'),
  paper: str('paper'), doc: text('doc', { mode: 'json' }).$type<ResumeDoc>(),
  letter: text('letter', { mode: 'json' }).$type<LetterDoc>()
}, mine);

export const page = sqliteTable('page', {
  ...owned(), name: text('name').unique(), on: flag('on'), versionId: str('version_id'), style: str('style'),
  intro: str('intro'), shows: list('shows'), searchable: flag('searchable'), card: text('card')
}, mine);

export const photo = sqliteTable('photo', {
  ...owned(), role: str('role'), alt: str('alt'), caption: str('caption'), w: num('w'), h: num('h'),
  order: num('order'), src: str('src'), key: text('key'), smallKey: text('small_key')
}, mine);

/** A private address for 1 sent copy. Opens are only counted, never described. */
export const link = sqliteTable('link', {
  token: text('token').primaryKey(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  sentId: text('sent_id').notNull(),
  on: flag('on'),
  opens: integer('opens').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date())
}, (t) => [index('link_user_idx').on(t.userId)]);

/** How many emails the whole site sent on 1 day. */
export const emailDay = sqliteTable('email_day', { day: text('day').primaryKey(), count: integer('count').notNull().default(0) });
