# MeetingMind - AI-Powered Meeting Analysis Platform

## Overview

MeetingMind is a full-stack web application that transforms meeting recordings into actionable insights. The platform allows users to record or upload audio/video files, automatically transcribes them using OpenAI's Whisper API, and leverages Google's Gemini AI to generate summaries, extract action items, and provide an intelligent chat interface for querying meeting content.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript in a Single Page Application (SPA) architecture
- **Routing**: Wouter for lightweight client-side routing
- **UI Components**: Radix UI primitives with shadcn/ui component system for consistent design
- **Styling**: Tailwind CSS with CSS custom properties for theming
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Build Tool**: Vite for fast development and optimized production builds

### Backend Architecture
- **Runtime**: Node.js with Express.js REST API server
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Database**: PostgreSQL with Neon serverless connection pooling
- **File Processing**: Multer for handling multipart file uploads with validation
- **Session Management**: Express session middleware with PostgreSQL session store

### Database Design
The application uses a relational PostgreSQL schema with the following core entities:
- **Users**: Authentication and user management
- **Meetings**: Core meeting records with metadata and file paths
- **Transcriptions**: AI-generated text from audio with confidence scores
- **Summaries**: AI-generated meeting summaries with key points and decisions
- **Tasks**: Extracted action items with assignees and priorities
- **Chat Messages**: Conversational AI interface for querying meeting data

### Authentication & Authorization
- Demo user system currently implemented for development
- Session-based authentication ready for production implementation
- User-scoped data access with foreign key relationships

### AI Integration Services
- **Speech-to-Text**: Local Whisper (small.en model) for offline transcription without API costs
  - Fallback gracefully handles missing Python/Whisper dependencies
  - No OpenAI API key required for transcription functionality
- **Natural Language Processing**: Google Gemini 2.5 Pro for:
  - Meeting summarization with key points extraction
  - Action item identification and categorization
  - Conversational AI for meeting content queries
- **Structured Output**: JSON-formatted responses for consistent data parsing

### File Management
- Local file storage with configurable upload directory
- File validation for audio/video formats (MP3, WAV, MP4, M4A, WebM, OGG)
- 500MB file size limit with progress tracking
- Temporary file cleanup after processing

### Development & Deployment
- **Development**: Hot module replacement with Vite dev server
- **Production Build**: Optimized static assets with server-side bundle
- **Database Migrations**: Drizzle Kit for schema management
- **Environment Configuration**: Environment variables for API keys and database connections

## External Dependencies

### Core Infrastructure
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **WebSocket Support**: Real-time capabilities through ws package

### AI & Machine Learning APIs
- **OpenAI API**: Whisper model for audio transcription
- **Google Generative AI**: Gemini 2.5 Pro for text analysis and conversation

### Development Tools
- **Replit Integration**: Development environment with cartographer and error overlay plugins
- **TypeScript**: Full type safety across frontend and backend
- **ESLint/Prettier**: Code quality and formatting (implied by project structure)

### Third-Party Libraries
- **UI Framework**: Comprehensive Radix UI component library
- **Styling**: Tailwind CSS with PostCSS processing
- **Utilities**: date-fns for date manipulation, clsx for conditional classes
- **File Handling**: Multer for multipart uploads, connect-pg-simple for session storage