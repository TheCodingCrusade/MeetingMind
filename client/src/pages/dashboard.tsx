import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Mic, Upload, Video, FileText, CheckSquare, CheckCircle } from "lucide-react";
import RecordingInterface from "@/components/recording-interface";
import FileUpload from "@/components/file-upload";
import MeetingList from "@/components/meeting-list";
import TaskList from "@/components/task-list";
import AIChat from "@/components/ai-chat";
import type { Meeting, Task } from "@shared/schema";

export default function Dashboard() {
  const { data: meetings = [] } = useQuery<Meeting[]>({
    queryKey: ["/api/meetings"],
  });

  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/tasks"],
  });

  // Calculate stats
  const totalMeetings = meetings.length;
  const totalHours = meetings.reduce((sum, meeting) => sum + (meeting.duration || 0), 0) / 3600;
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(task => task.status === "completed").length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const handleRecordingComplete = async (audioData: string, duration: number) => {
    try {
      // Create meeting record first
      const meetingResponse = await fetch('/api/meetings/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `Recording ${new Date().toLocaleDateString()}`,
          duration,
        }),
      });

      if (!meetingResponse.ok) {
        throw new Error('Failed to create meeting record');
      }

      const meeting = await meetingResponse.json();

      // Then process the audio
      await fetch(`/api/meetings/${meeting.id}/transcribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioData }),
      });

      // Refresh meetings list
      window.location.reload();
    } catch (error) {
      console.error('Failed to process recording:', error);
    }
  };

  return (
    <main className="flex-1 flex flex-col overflow-hidden" data-testid="dashboard">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
            <p className="text-gray-600 mt-1">Manage your meetings and transcriptions</p>
          </div>
          <div className="flex items-center space-x-4">
            <Link href="/record">
              <Button className="bg-brand-blue hover:bg-blue-700" data-testid="button-start-recording">
                <Mic className="mr-2" size={16} />
                Start Recording
              </Button>
            </Link>
            <Link href="/upload">
              <Button variant="outline" data-testid="button-upload-file">
                <Upload className="mr-2" size={16} />
                Upload File
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Dashboard Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-7xl mx-auto">
          
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white p-6 rounded-xl border border-gray-200" data-testid="stat-total-meetings">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Meetings</p>
                  <p className="text-2xl font-bold text-gray-900">{totalMeetings}</p>
                </div>
                <div className="w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
                  <Video className="text-brand-blue text-xl" size={24} />
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-200" data-testid="stat-hours-transcribed">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Hours Transcribed</p>
                  <p className="text-2xl font-bold text-gray-900">{totalHours.toFixed(1)}</p>
                </div>
                <div className="w-12 h-12 bg-green-50 rounded-lg flex items-center justify-center">
                  <FileText className="text-green-500 text-xl" size={24} />
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-200" data-testid="stat-extracted-tasks">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Extracted Tasks</p>
                  <p className="text-2xl font-bold text-gray-900">{totalTasks}</p>
                </div>
                <div className="w-12 h-12 bg-amber-50 rounded-lg flex items-center justify-center">
                  <CheckSquare className="text-amber-500 text-xl" size={24} />
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-200" data-testid="stat-completed-tasks">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Completed Tasks</p>
                  <p className="text-2xl font-bold text-gray-900">{completedTasks}</p>
                </div>
                <div className="w-12 h-12 bg-emerald-50 rounded-lg flex items-center justify-center">
                  <CheckCircle className="text-emerald-500 text-xl" size={24} />
                </div>
              </div>
              <div className="mt-4">
                <span className="text-sm text-green-600">{completionRate}% completion rate</span>
              </div>
            </div>
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left Column */}
            <div className="lg:col-span-2 space-y-8">
              <RecordingInterface onRecordingComplete={handleRecordingComplete} />
              <FileUpload />
              <MeetingList />
            </div>

            {/* Right Sidebar */}
            <div className="space-y-6">
              <TaskList />
              <AIChat />
              
              {/* Integration Status */}
              <div className="bg-white rounded-xl border border-gray-200 p-6" data-testid="integration-status">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">Integrations</h3>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 border border-gray-100 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-black rounded flex items-center justify-center">
                        <span className="text-white text-xs font-bold">N</span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 text-sm">Notion</p>
                        <p className="text-xs text-gray-600">Task management</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-xs text-green-600">Connected</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 border border-gray-100 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center">
                        <span className="text-white text-xs font-bold">G</span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 text-sm">Google Calendar</p>
                        <p className="text-xs text-gray-600">Meeting scheduling</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-xs text-green-600">Connected</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 border border-gray-100 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-purple-600 rounded flex items-center justify-center">
                        <span className="text-white text-xs font-bold">S</span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 text-sm">Slack</p>
                        <p className="text-xs text-gray-600">Team notifications</p>
                      </div>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm"
                      data-testid="button-connect-slack"
                    >
                      Connect
                    </Button>
                  </div>
                </div>

                <Button 
                  variant="outline" 
                  className="w-full mt-4"
                  data-testid="button-add-integration"
                >
                  Add Integration
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
