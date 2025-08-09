import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, FileText, List, Download, Clock, CheckCircle, XCircle } from "lucide-react";
import type { Meeting } from "@shared/schema";

export default function MeetingList() {
  const { data: meetings, isLoading } = useQuery<Meeting[]>({
    queryKey: ["/api/meetings"],
  });

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return "Unknown";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return (
          <Badge variant="secondary" className="bg-green-100 text-green-800">
            <CheckCircle className="w-3 h-3 mr-1" />
            Completed
          </Badge>
        );
      case "processing":
        return (
          <Badge variant="secondary" className="bg-blue-100 text-blue-800">
            <Clock className="w-3 h-3 mr-1" />
            Processing
          </Badge>
        );
      case "failed":
        return (
          <Badge variant="destructive">
            <XCircle className="w-3 h-3 mr-1" />
            Failed
          </Badge>
        );
      default:
        return (
          <Badge variant="outline">
            {status}
          </Badge>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Recent Meetings</h3>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="flex items-center justify-between p-4 border border-gray-100 rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gray-200 rounded-lg"></div>
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-48"></div>
                    <div className="h-3 bg-gray-200 rounded w-32"></div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6" data-testid="meeting-list">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Recent Meetings</h3>
        <Button variant="ghost" className="text-brand-blue hover:text-blue-700" data-testid="button-view-all">
          View All
        </Button>
      </div>

      {!meetings || meetings.length === 0 ? (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <FileText className="text-gray-400" size={32} />
          </div>
          <h4 className="text-lg font-medium text-gray-900 mb-2">No meetings yet</h4>
          <p className="text-gray-600">Start recording or upload audio files to get started.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {meetings.slice(0, 5).map((meeting) => (
            <div 
              key={meeting.id} 
              className="flex items-center justify-between p-4 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors"
              data-testid={`meeting-item-${meeting.id}`}
            >
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Users className="text-brand-blue" size={20} />
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">{meeting.title}</h4>
                  <p className="text-sm text-gray-600">
                    {formatDate(meeting.createdAt.toString())} • {formatDuration(meeting.duration)}
                  </p>
                  <div className="flex items-center space-x-2 mt-2">
                    {getStatusBadge(meeting.status)}
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Button 
                  variant="ghost" 
                  size="sm"
                  data-testid={`button-view-transcript-${meeting.id}`}
                  title="View Transcript"
                >
                  <FileText size={16} />
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm"
                  data-testid={`button-view-summary-${meeting.id}`}
                  title="View Summary"
                >
                  <List size={16} />
                </Button>
                {meeting.audioFilePath && (
                  <Button 
                    variant="ghost" 
                    size="sm"
                    data-testid={`button-download-audio-${meeting.id}`}
                    title="Download Audio"
                  >
                    <Download size={16} />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
