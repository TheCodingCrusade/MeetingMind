import { GoogleGenerativeAI } from "@google/generative-ai";
import type { Task } from "@shared/schema";

const genAI = new GoogleGenerativeAI(
  process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY_ENV_VAR || "default_key"
);

export interface MeetingSummary {
  summary: string;
  keyPoints: string[];
  decisions: string[];
}

export interface ExtractedTask {
  title: string;
  description?: string;
  assignee?: string;
  dueDate?: string;
  priority: "low" | "medium" | "high" | "urgent";
}

export async function generateMeetingSummary(transcription: string): Promise<MeetingSummary> {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-pro" });

    const prompt = `
Analyze the following meeting transcription and provide a structured summary.

Transcription:
${transcription}

Please provide your response in JSON format with the following structure:
{
  "summary": "A concise summary of the meeting (2-3 sentences)",
  "keyPoints": ["List of key discussion points"],
  "decisions": ["List of decisions made during the meeting"]
}

Focus on:
- Main topics discussed
- Decisions made
- Important outcomes
- Action items mentioned
`;

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const response = result.response;
    const text = response.text();
    
    if (!text) {
      throw new Error("Empty response from Gemini");
    }

    const parsed = JSON.parse(text);
    
    return {
      summary: parsed.summary || "No summary available",
      keyPoints: parsed.keyPoints || [],
      decisions: parsed.decisions || []
    };
  } catch (error: any) {
    console.error("Summary generation error:", error);
    throw new Error(`Failed to generate summary: ${error.message}`);
  }
}

export async function extractTasks(transcription: string): Promise<ExtractedTask[]> {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-pro" });

    const prompt = `
Analyze the following meeting transcription and extract all tasks, action items, and assignments mentioned.

Transcription:
${transcription}

Please provide your response in JSON format as an array of tasks:
[
  {
    "title": "Task title",
    "description": "Optional detailed description",
    "assignee": "Person assigned (if mentioned)",
    "dueDate": "Due date in ISO format (if mentioned)",
    "priority": "low|medium|high|urgent"
  }
]

Look for:
- Action items and assignments
- Deadlines and due dates
- Responsibilities assigned to specific people
- Tasks that need to be completed
- Follow-up actions

If no tasks are found, return an empty array.
`;

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const response = result.response;
    const text = response.text();
    
    if (!text) {
      return [];
    }

    const parsed = JSON.parse(text);
    
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.map(task => ({
      title: task.title || "Untitled Task",
      description: task.description,
      assignee: task.assignee,
      dueDate: task.dueDate,
      priority: task.priority || "medium"
    }));
  } catch (error: any) {
    console.error("Task extraction error:", error);
    throw new Error(`Failed to extract tasks: ${error.message}`);
  }
}

export async function answerQuestion(question: string, meetingContext: string[]): Promise<string> {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const context = meetingContext.join("\n\n---\n\n");
    
    const prompt = `
You are an AI assistant that helps users understand their meeting data. Answer the following question based on the provided meeting transcriptions and summaries.

Meeting Context:
${context}

Question: ${question}

Please provide a helpful and accurate answer based on the meeting data. If the information isn't available in the provided context, say so clearly.
`;

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    });

    const response = result.response;
    const text = response.text();
    
    return text || "I couldn't process your question. Please try again.";
  } catch (error: any) {
    console.error("Question answering error:", error);
    throw new Error(`Failed to answer question: ${error.message}`);
  }
}
