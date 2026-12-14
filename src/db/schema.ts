import {
  pgTable,
  pgEnum,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const skillLevelEnum = pgEnum("skill_level", [
  "Beginner",
  "Intermediate",
  "Pro",
]);

export const globalRoleEnum = pgEnum("global_role", ["user", "superadmin"]);

export const communityRoleEnum = pgEnum("community_role", ["member", "admin"]);

export const sessionStatusEnum = pgEnum("session_status", [
  "open",
  "ongoing",
  "completed",
  "cancelled",
]);

export const matchStatusEnum = pgEnum("match_status", ["ongoing", "completed"]);

export const teamSideEnum = pgEnum("team_side", ["A", "B"]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  displayName: text("display_name"),
  image: text("image"),
  skillLevel: skillLevelEnum("skill_level"),
  skillUpdatedAt: timestamp("skill_updated_at", { withTimezone: true }),
  globalRole: globalRoleEnum("global_role").notNull().default("user"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const communities = pgTable("communities", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  city: text("city").notNull(),
  defaultVenue: text("default_venue"),
  createdById: uuid("created_by_id").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const communityMembers = pgTable(
  "community_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    communityId: uuid("community_id")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: communityRoleEnum("role").notNull().default("member"),
    joinedAt: timestamp("joined_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("community_members_community_user_idx").on(
      table.communityId,
      table.userId
    ),
  ]
);

export const mabarSessions = pgTable("mabar_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  communityId: uuid("community_id")
    .notNull()
    .references(() => communities.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  sessionDate: timestamp("session_date", { withTimezone: true }).notNull(),
  location: text("location").notNull(),
  maxPlayers: integer("max_players").notNull().default(24),
  notes: text("notes"),
  courtCount: integer("court_count"),
  status: sessionStatusEnum("status").notNull().default("open"),
  createdById: uuid("created_by_id").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sessionRegistrations = pgTable(
  "session_registrations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => mabarSessions.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    checked: boolean("checked").notNull().default(false),
    checkedAt: timestamp("checked_at", { withTimezone: true }),
    registeredAt: timestamp("registered_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("session_registrations_session_user_idx").on(
      table.sessionId,
      table.userId
    ),
  ]
);

export const matches = pgTable("matches", {
  id: uuid("id").defaultRandom().primaryKey(),
  sessionId: uuid("session_id")
    .notNull()
    .references(() => mabarSessions.id, { onDelete: "cascade" }),
  roundNumber: integer("round_number").notNull().default(1),
  courtNumber: integer("court_number").notNull(),
  status: matchStatusEnum("status").notNull().default("ongoing"),
  scoreDiff: integer("score_diff").notNull().default(0),
  teamAScore: integer("team_a_score"),
  teamBScore: integer("team_b_score"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const matchPlayers = pgTable(
  "match_players",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    matchId: uuid("match_id")
      .notNull()
      .references(() => matches.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    team: teamSideEnum("team").notNull(),
    slot: integer("slot").notNull(),
  },
  (table) => [
    uniqueIndex("match_players_match_user_idx").on(table.matchId, table.userId),
    uniqueIndex("match_players_match_team_slot_idx").on(
      table.matchId,
      table.team,
      table.slot
    ),
  ]
);

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  memberships: many(communityMembers),
  registrations: many(sessionRegistrations),
  matchAppearances: many(matchPlayers),
}));

export const communitiesRelations = relations(communities, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [communities.createdById],
    references: [users.id],
  }),
  members: many(communityMembers),
  sessions: many(mabarSessions),
}));

export const communityMembersRelations = relations(
  communityMembers,
  ({ one }) => ({
    community: one(communities, {
      fields: [communityMembers.communityId],
      references: [communities.id],
    }),
    user: one(users, {
      fields: [communityMembers.userId],
      references: [users.id],
    }),
  })
);

export const mabarSessionsRelations = relations(
  mabarSessions,
  ({ one, many }) => ({
    community: one(communities, {
      fields: [mabarSessions.communityId],
      references: [communities.id],
    }),
    createdBy: one(users, {
      fields: [mabarSessions.createdById],
      references: [users.id],
    }),
    registrations: many(sessionRegistrations),
    matches: many(matches),
  })
);

export const sessionRegistrationsRelations = relations(
  sessionRegistrations,
  ({ one }) => ({
    session: one(mabarSessions, {
      fields: [sessionRegistrations.sessionId],
      references: [mabarSessions.id],
    }),
    user: one(users, {
      fields: [sessionRegistrations.userId],
      references: [users.id],
    }),
  })
);

export const matchesRelations = relations(matches, ({ one, many }) => ({
  session: one(mabarSessions, {
    fields: [matches.sessionId],
    references: [mabarSessions.id],
  }),
  players: many(matchPlayers),
}));

export const matchPlayersRelations = relations(matchPlayers, ({ one }) => ({
  match: one(matches, {
    fields: [matchPlayers.matchId],
    references: [matches.id],
  }),
  user: one(users, {
    fields: [matchPlayers.userId],
    references: [users.id],
  }),
}));

export type SkillLevel = "Beginner" | "Intermediate" | "Pro";
export type CommunityRole = "member" | "admin";
export type SessionStatus = "open" | "ongoing" | "completed" | "cancelled";
export type MatchStatus = "ongoing" | "completed";
export type TeamSide = "A" | "B";
