import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import path from "path";
import fs from "fs";
import { transcribeAudio, validateAudioFile } from "./services/transcription";
import { generateMeetingSummary, extractTasks, answerQuestion } from "./services/analysis";
import { 
  insertMeetingSchema, insertTranscriptionSchema, insertSummarySchema, 
  insertTaskSchema, insertChatMessageSchema 
} from "@shared/schema";

// Configure multer for file uploads
const upload = multer({
  storage: multer.diskStorage({
    destination: 'uploads/',
    filename: (req, file, cb) => {
      // Keep original extension for easier processing
      const ext = path.extname(file.originalname);
      const name = path.basename(file.originalname, ext);
      const timestamp = Date.now();
      cb(null, `${name}-${timestamp}${ext}`);
    }
  }),
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      'audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/m4a', 
      'video/mp4', 'audio/webm', 'audio/ogg'
    ];
    
    console.log('File upload attempt:', {
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size
    });
    
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type: ${file.mimetype}. Only audio and video files are allowed.`));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Mock user for demo - in production this would come from authentication
  const DEMO_USER_ID = "demo-user-123";

  // Get user meetings
  app.get("/api/meetings", async (req, res) => {
    try {
      const meetings = await storage.getMeetingsByUser(DEMO_USER_ID);
      res.json(meetings);
    } catch (error) {
      console.error("Error fetching meetings:", error);
      res.status(500).json({ error: "Failed to fetch meetings" });
    }
  });

  // Get specific meeting with details
  app.get("/api/meetings/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const meeting = await storage.getMeeting(id);
      
      if (!meeting) {
        return res.status(404).json({ error: "Meeting not found" });
      }

      const transcription = await storage.getTranscriptionByMeeting(id);
      const summary = await storage.getSummaryByMeeting(id);
      const tasks = await storage.getTasksByMeeting(id);

      res.json({
        meeting,
        transcription,
        summary,
        tasks
      });
    } catch (error) {
      console.error("Error fetching meeting details:", error);
      res.status(500).json({ error: "Failed to fetch meeting details" });
    }
  });

  // Upload and process audio file
  app.post("/api/meetings/upload", upload.single('audio'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No audio file provided" });
      }

      const { title, description } = req.body;
      
      // Validate file (now that we properly store files with extensions)
      if (!validateAudioFile(req.file.path)) {
        fs.unlinkSync(req.file.path); // Clean up invalid file
        return res.status(400).json({ error: "Invalid audio file format. Supported formats: .mp3, .wav, .m4a, .mp4, .webm, .ogg" });
      }
      
      console.log('File validation passed:', {
        originalname: req.file.originalname,
        storedPath: req.file.path,
        mimetype: req.file.mimetype
      });

      // Create meeting record
      const meetingData = insertMeetingSchema.parse({
        title: title || `Meeting ${new Date().toLocaleDateString()}`,
        description: description || "",
        audioFilePath: req.file.path,
        userId: DEMO_USER_ID,
        status: "processing"
      });

      const meeting = await storage.createMeeting(meetingData);

      // Start background processing
      processAudioFile(meeting.id, req.file.path);

      res.json({ 
        meetingId: meeting.id,
        message: "File uploaded successfully. Processing started." 
      });
    } catch (error) {
      console.error("Error uploading file:", error);
      if (req.file) {
        fs.unlinkSync(req.file.path); // Clean up on error
      }
      res.status(500).json({ error: "Failed to upload file" });
    }
  });

  // Create meeting from recording
  app.post("/api/meetings/record", async (req, res) => {
    try {
      const { title, description, duration } = req.body;

      const meetingData = insertMeetingSchema.parse({
        title: title || `Recording ${new Date().toLocaleDateString()}`,
        description: description || "",
        duration: duration || 0,
        userId: DEMO_USER_ID,
        status: "completed"
      });

      const meeting = await storage.createMeeting(meetingData);
      res.json(meeting);
    } catch (error) {
      console.error("Error creating meeting record:", error);
      res.status(500).json({ error: "Failed to create meeting record" });
    }
  });

  // Process transcription for recording
  app.post("/api/meetings/:id/transcribe", async (req, res) => {
    try {
      const { id } = req.params;
      const { audioData } = req.body; // Base64 audio data from frontend

      if (!audioData) {
        return res.status(400).json({ error: "No audio data provided" });
      }

      // Save audio data to temporary file
      const audioBuffer = Buffer.from(audioData.split(',')[1], 'base64');
      const tempPath = path.join('uploads', `recording-${id}.webm`);
      fs.writeFileSync(tempPath, audioBuffer);

      // Start processing
      processAudioFile(id, tempPath);

      res.json({ message: "Transcription started" });
    } catch (error) {
      console.error("Error processing recording:", error);
      res.status(500).json({ error: "Failed to process recording" });
    }
  });

  // Get user tasks
  app.get("/api/tasks", async (req, res) => {
    try {
      const tasks = await storage.getTasksByUser(DEMO_USER_ID);
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      res.status(500).json({ error: "Failed to fetch tasks" });
    }
  });

  // Update task status
  app.patch("/api/tasks/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const task = await storage.updateTask(id, { status });
      res.json(task);
    } catch (error) {
      console.error("Error updating task:", error);
      res.status(500).json({ error: "Failed to update task" });
    }
  });

  // Chat with AI assistant
  app.post("/api/chat", async (req, res) => {
    try {
      const { message } = req.body;

      if (!message) {
        return res.status(400).json({ error: "Message is required" });
      }

      // Save user message
      const chatMessage = await storage.createChatMessage({
        userId: DEMO_USER_ID,
        message,
        response: ""
      });

      // Get user's meeting context for AI
      const meetings = await storage.getMeetingsByUser(DEMO_USER_ID);
      const meetingContext: string[] = [];

      for (const meeting of meetings.slice(0, 10)) { // Limit context to recent meetings
        const transcription = await storage.getTranscriptionByMeeting(meeting.id);
        const summary = await storage.getSummaryByMeeting(meeting.id);
        
        if (transcription || summary) {
          meetingContext.push(`
Meeting: ${meeting.title} (${meeting.createdAt})
${summary ? `Summary: ${summary.content}` : ''}
${transcription ? `Transcription: ${transcription.content.substring(0, 1000)}...` : ''}
          `);
        }
      }

      // Get AI response
      const response = await answerQuestion(message, meetingContext);

      // Update chat message with response
      await storage.updateChatMessage(chatMessage.id, response);

      res.json({ response });
    } catch (error) {
      console.error("Error in chat:", error);
      res.status(500).json({ error: "Failed to process chat message" });
    }
  });

  // Get chat history
  app.get("/api/chat", async (req, res) => {
    try {
      const messages = await storage.getChatMessagesByUser(DEMO_USER_ID);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching chat history:", error);
      res.status(500).json({ error: "Failed to fetch chat history" });
    }
  });

  // Search meetings
  app.get("/api/search", async (req, res) => {
    try {
      const { q } = req.query;
      
      if (!q || typeof q !== 'string') {
        return res.status(400).json({ error: "Search query is required" });
      }

      const meetings = await storage.searchMeetings(DEMO_USER_ID, q);
      res.json(meetings);
    } catch (error) {
      console.error("Error searching meetings:", error);
      res.status(500).json({ error: "Failed to search meetings" });
    }
  });

  // Background processing function
  async function processAudioFile(meetingId: string, audioFilePath: string) {
    try {
      console.log(`Processing audio file for meeting ${meetingId}`);

      // Transcribe audio
      const transcriptionResult = await transcribeAudio(audioFilePath);
      
      // Save transcription
      await storage.createTranscription({
        meetingId,
        content: transcriptionResult.text,
        confidence: transcriptionResult.confidence || 85
      });

      // Generate summary
      const summaryResult = await generateMeetingSummary(transcriptionResult.text);
      
      // Save summary
      await storage.createSummary({
        meetingId,
        content: summaryResult.summary,
        keyPoints: summaryResult.keyPoints,
        decisions: summaryResult.decisions
      });

      // Extract tasks
      const extractedTasks = await extractTasks(transcriptionResult.text);
      
      // Save tasks
      for (const taskData of extractedTasks) {
        await storage.createTask({
          meetingId,
          title: taskData.title,
          description: taskData.description,
          assignee: taskData.assignee,
          dueDate: taskData.dueDate ? new Date(taskData.dueDate) : null,
          priority: taskData.priority
        });
      }

      // Update meeting status
      await storage.updateMeeting(meetingId, { 
        status: "completed",
        duration: transcriptionResult.duration || 0
      });

      console.log(`Completed processing for meeting ${meetingId}`);
    } catch (error) {
      console.error(`Error processing meeting ${meetingId}:`, error);
      
      // Update meeting status to failed
      await storage.updateMeeting(meetingId, { status: "failed" });
    } finally {
      // Clean up temporary file
      if (fs.existsSync(audioFilePath)) {
        fs.unlinkSync(audioFilePath);
      }
    }
  }

  const httpServer = createServer(app);
  return httpServer;
}
