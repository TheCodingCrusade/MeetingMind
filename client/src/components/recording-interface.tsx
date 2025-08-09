import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Mic, Square, Settings, Volume2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface RecordingInterfaceProps {
  onRecordingComplete?: (audioData: string, duration: number) => void;
}

export default function RecordingInterface({ onRecordingComplete }: RecordingInterfaceProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [status, setStatus] = useState<"ready" | "recording" | "processing">("ready");
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  const formatDuration = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100
        } 
      });

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });

      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          const audioData = reader.result as string;
          onRecordingComplete?.(audioData, duration);
        };
        reader.readAsDataURL(audioBlob);
        
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start(1000); // Collect data every second

      setIsRecording(true);
      setStatus("recording");
      setDuration(0);

      intervalRef.current = setInterval(() => {
        setDuration(prev => prev + 1);
      }, 1000);

      toast({
        title: "Recording Started",
        description: "Your meeting is now being recorded.",
      });
    } catch (error) {
      console.error("Error starting recording:", error);
      toast({
        title: "Recording Failed",
        description: "Unable to access microphone. Please check permissions.",
        variant: "destructive",
      });
    }
  }, [duration, onRecordingComplete, toast]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setStatus("processing");

      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }

      toast({
        title: "Recording Stopped",
        description: "Processing your recording...",
      });
    }
  }, [isRecording, toast]);

  const testMicrophone = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      toast({
        title: "Microphone Test",
        description: "Your microphone is working correctly!",
      });
      stream.getTracks().forEach(track => track.stop());
    } catch (error) {
      toast({
        title: "Microphone Test Failed",
        description: "Unable to access microphone. Please check permissions.",
        variant: "destructive",
      });
    }
  }, [toast]);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6" data-testid="recording-interface">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Quick Recording</h3>
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-500">Status:</span>
          <span 
            className={`px-2 py-1 rounded-full text-xs font-medium ${
              status === "ready" ? "bg-gray-100 text-gray-700" :
              status === "recording" ? "bg-red-100 text-red-700" :
              "bg-blue-100 text-blue-700"
            }`}
            data-testid="recording-status"
          >
            {status === "ready" ? "Ready" : status === "recording" ? "Recording" : "Processing"}
          </span>
        </div>
      </div>

      {!isRecording && status !== "processing" ? (
        <div className="text-center py-8">
          <button
            onClick={startRecording}
            className="w-24 h-24 bg-brand-blue rounded-full flex items-center justify-center mx-auto mb-4 transition-all duration-300 hover:bg-blue-700 cursor-pointer"
            data-testid="button-start-recording"
          >
            <Mic className="text-white text-2xl" size={32} />
          </button>
          <h4 className="text-xl font-semibold text-gray-900 mb-2">Start Recording</h4>
          <p className="text-gray-600 mb-6">Click the microphone to begin recording your meeting</p>
          
          <div className="flex items-center justify-center space-x-4">
            <Button 
              variant="outline" 
              onClick={() => {}} 
              data-testid="button-audio-settings"
            >
              <Settings className="mr-2" size={16} />
              Audio Settings
            </Button>
            <Button 
              variant="outline" 
              onClick={testMicrophone}
              data-testid="button-test-mic"
            >
              <Volume2 className="mr-2" size={16} />
              Test Mic
            </Button>
          </div>
        </div>
      ) : isRecording ? (
        <div className="border-t border-gray-100 pt-4 mt-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
              <span className="text-red-600 font-medium">Recording in progress</span>
            </div>
            <div className="text-xl font-mono text-gray-900" data-testid="recording-duration">
              {formatDuration(duration)}
            </div>
          </div>
          <div className="flex space-x-3">
            <Button 
              onClick={stopRecording} 
              className="flex-1 bg-red-500 hover:bg-red-600"
              data-testid="button-stop-recording"
            >
              <Square className="mr-2" size={16} />
              Stop Recording
            </Button>
          </div>
        </div>
      ) : (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-blue"></div>
          </div>
          <h4 className="text-xl font-semibold text-gray-900 mb-2">Processing Recording</h4>
          <p className="text-gray-600">Please wait while we process your recording...</p>
        </div>
      )}
    </div>
  );
}
