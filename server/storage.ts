import { 
  users, meetings, transcriptions, summaries, tasks, chatMessages,
  type User, type InsertUser, type Meeting, type InsertMeeting,
  type Transcription, type InsertTranscription, type Summary, type InsertSummary,
  type Task, type InsertTask, type ChatMessage, type InsertChatMessage
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, ilike } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Meetings
  getMeeting(id: string): Promise<Meeting | undefined>;
  getMeetingsByUser(userId: string): Promise<Meeting[]>;
  createMeeting(meeting: InsertMeeting): Promise<Meeting>;
  updateMeeting(id: string, meeting: Partial<Meeting>): Promise<Meeting>;

  // Transcriptions
  getTranscriptionByMeeting(meetingId: string): Promise<Transcription | undefined>;
  createTranscription(transcription: InsertTranscription): Promise<Transcription>;

  // Summaries
  getSummaryByMeeting(meetingId: string): Promise<Summary | undefined>;
  createSummary(summary: InsertSummary): Promise<Summary>;

  // Tasks
  getTasksByMeeting(meetingId: string): Promise<Task[]>;
  getTasksByUser(userId: string): Promise<Task[]>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: string, task: Partial<Task>): Promise<Task>;

  // Chat
  getChatMessagesByUser(userId: string): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  updateChatMessage(id: string, response: string): Promise<ChatMessage>;

  // Search
  searchMeetings(userId: string, query: string): Promise<Meeting[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getMeeting(id: string): Promise<Meeting | undefined> {
    const [meeting] = await db.select().from(meetings).where(eq(meetings.id, id));
    return meeting || undefined;
  }

  async getMeetingsByUser(userId: string): Promise<Meeting[]> {
    return await db.select().from(meetings)
      .where(eq(meetings.userId, userId))
      .orderBy(desc(meetings.createdAt));
  }

  async createMeeting(meeting: InsertMeeting): Promise<Meeting> {
    const [newMeeting] = await db.insert(meetings).values(meeting).returning();
    return newMeeting;
  }

  async updateMeeting(id: string, meeting: Partial<Meeting>): Promise<Meeting> {
    const [updatedMeeting] = await db.update(meetings)
      .set(meeting)
      .where(eq(meetings.id, id))
      .returning();
    return updatedMeeting;
  }

  async getTranscriptionByMeeting(meetingId: string): Promise<Transcription | undefined> {
    const [transcription] = await db.select().from(transcriptions)
      .where(eq(transcriptions.meetingId, meetingId));
    return transcription || undefined;
  }

  async createTranscription(transcription: InsertTranscription): Promise<Transcription> {
    const [newTranscription] = await db.insert(transcriptions).values(transcription).returning();
    return newTranscription;
  }

  async getSummaryByMeeting(meetingId: string): Promise<Summary | undefined> {
    const [summary] = await db.select().from(summaries)
      .where(eq(summaries.meetingId, meetingId));
    return summary || undefined;
  }

  async createSummary(summary: InsertSummary): Promise<Summary> {
    const summaryData = {
      ...summary,
      keyPoints: summary.keyPoints as string[] || [],
      decisions: summary.decisions as string[] || []
    };
    const [newSummary] = await db.insert(summaries).values(summaryData).returning();
    return newSummary;
  }

  async getTasksByMeeting(meetingId: string): Promise<Task[]> {
    return await db.select().from(tasks)
      .where(eq(tasks.meetingId, meetingId))
      .orderBy(desc(tasks.createdAt));
  }

  async getTasksByUser(userId: string): Promise<Task[]> {
    const result = await db.select({ tasks: tasks })
      .from(tasks)
      .innerJoin(meetings, eq(tasks.meetingId, meetings.id))
      .where(eq(meetings.userId, userId))
      .orderBy(desc(tasks.createdAt));
    
    return result.map(row => row.tasks);
  }

  async createTask(task: InsertTask): Promise<Task> {
    const [newTask] = await db.insert(tasks).values(task).returning();
    return newTask;
  }

  async updateTask(id: string, task: Partial<Task>): Promise<Task> {
    const [updatedTask] = await db.update(tasks)
      .set(task)
      .where(eq(tasks.id, id))
      .returning();
    return updatedTask;
  }

  async getChatMessagesByUser(userId: string): Promise<ChatMessage[]> {
    return await db.select().from(chatMessages)
      .where(eq(chatMessages.userId, userId))
      .orderBy(desc(chatMessages.createdAt))
      .limit(50);
  }

  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const [newMessage] = await db.insert(chatMessages).values(message).returning();
    return newMessage;
  }

  async updateChatMessage(id: string, response: string): Promise<ChatMessage> {
    const [updatedMessage] = await db.update(chatMessages)
      .set({ response })
      .where(eq(chatMessages.id, id))
      .returning();
    return updatedMessage;
  }

  async searchMeetings(userId: string, query: string): Promise<Meeting[]> {
    return await db.select().from(meetings)
      .where(and(
        eq(meetings.userId, userId),
        or(
          ilike(meetings.title, `%${query}%`),
          ilike(meetings.description, `%${query}%`)
        )
      ))
      .orderBy(desc(meetings.createdAt));
  }
}

export const storage = new DatabaseStorage();
