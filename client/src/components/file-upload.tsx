import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CloudUpload, File, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface UploadFile {
  id: string;
  file: File;
  progress: number;
  status: "pending" | "uploading" | "completed" | "error";
}

export default function FileUpload() {
  const [uploadQueue, setUploadQueue] = useState<UploadFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const { toast } = useToast();

  const validateFile = (file: File): boolean => {
    const allowedTypes = [
      'audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/m4a', 
      'video/mp4', 'audio/webm', 'audio/ogg'
    ];
    const maxSize = 500 * 1024 * 1024; // 500MB

    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Invalid File Type",
        description: "Please upload audio or video files only (MP3, WAV, MP4, M4A, WebM, OGG).",
        variant: "destructive",
      });
      return false;
    }

    if (file.size > maxSize) {
      toast({
        title: "File Too Large",
        description: "Please upload files smaller than 500MB.",
        variant: "destructive",
      });
      return false;
    }

    return true;
  };

  const addFilesToQueue = useCallback((files: File[]) => {
    const validFiles = files.filter(validateFile);
    
    const newUploads: UploadFile[] = validFiles.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      progress: 0,
      status: "pending"
    }));

    setUploadQueue(prev => [...prev, ...newUploads]);

    // Start uploading files
    newUploads.forEach(uploadFile => {
      uploadFileToServer(uploadFile);
    });
  }, []);

  const uploadFileToServer = async (uploadFile: UploadFile) => {
    try {
      setUploadQueue(prev => 
        prev.map(item => 
          item.id === uploadFile.id 
            ? { ...item, status: "uploading" } 
            : item
        )
      );

      const formData = new FormData();
      formData.append('audio', uploadFile.file);
      formData.append('title', uploadFile.file.name.replace(/\.[^/.]+$/, ""));
      formData.append('description', `Uploaded file: ${uploadFile.file.name}`);

      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadQueue(prev => 
          prev.map(item => 
            item.id === uploadFile.id 
              ? { ...item, progress: Math.min(item.progress + 10, 90) } 
              : item
          )
        );
      }, 200);

      const response = await fetch('/api/meetings/upload', {
        method: 'POST',
        body: formData,
      });

      clearInterval(progressInterval);

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const result = await response.json();

      setUploadQueue(prev => 
        prev.map(item => 
          item.id === uploadFile.id 
            ? { ...item, progress: 100, status: "completed" } 
            : item
        )
      );

      toast({
        title: "Upload Successful",
        description: `${uploadFile.file.name} has been uploaded and is being processed.`,
      });

    } catch (error) {
      setUploadQueue(prev => 
        prev.map(item => 
          item.id === uploadFile.id 
            ? { ...item, status: "error" } 
            : item
        )
      );

      toast({
        title: "Upload Failed",
        description: `Failed to upload ${uploadFile.file.name}. Please try again.`,
        variant: "destructive",
      });
    }
  };

  const removeFromQueue = useCallback((id: string) => {
    setUploadQueue(prev => prev.filter(item => item.id !== id));
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    addFilesToQueue(files);
  }, [addFilesToQueue]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      addFilesToQueue(files);
      e.target.value = ''; // Reset input
    }
  }, [addFilesToQueue]);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6" data-testid="file-upload">
      <h3 className="text-lg font-semibold text-gray-900 mb-6">Upload Audio/Video Files</h3>
      
      <div
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
          isDragOver 
            ? "border-brand-blue bg-blue-50" 
            : "border-gray-300 hover:border-brand-blue"
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => document.getElementById('file-input')?.click()}
        data-testid="drop-zone"
      >
        <div className="mx-auto w-16 h-16 bg-gray-50 rounded-lg flex items-center justify-center mb-4">
          <CloudUpload className="text-gray-400 text-2xl" size={32} />
        </div>
        <h4 className="text-lg font-medium text-gray-900 mb-2">Drop files here to upload</h4>
        <p className="text-gray-600 mb-4">Supports MP3, MP4, WAV, M4A files up to 500MB</p>
        <Button 
          className="bg-brand-blue hover:bg-blue-700"
          data-testid="button-browse-files"
        >
          Choose Files
        </Button>
        <Input
          id="file-input"
          type="file"
          multiple
          accept="audio/*,video/*"
          onChange={handleFileSelect}
          className="hidden"
          data-testid="input-file"
        />
      </div>

      {/* File Processing Queue */}
      {uploadQueue.length > 0 && (
        <div className="mt-6 space-y-3">
          <h4 className="text-sm font-medium text-gray-900">Upload Queue</h4>
          {uploadQueue.map(uploadFile => (
            <div 
              key={uploadFile.id} 
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              data-testid={`upload-item-${uploadFile.id}`}
            >
              <div className="flex items-center space-x-3 flex-1">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <File className="text-brand-blue" size={20} />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900 text-sm">{uploadFile.file.name}</p>
                  <p className="text-sm text-gray-600">
                    {formatFileSize(uploadFile.file.size)} • {
                      uploadFile.status === "pending" ? "Pending..." :
                      uploadFile.status === "uploading" ? "Uploading..." :
                      uploadFile.status === "completed" ? "Completed" :
                      "Error"
                    }
                  </p>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                {uploadFile.status === "uploading" && (
                  <div className="flex items-center space-x-2">
                    <div className="w-24 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-brand-blue h-2 rounded-full transition-all duration-300" 
                        style={{ width: `${uploadFile.progress}%` }}
                      ></div>
                    </div>
                    <span className="text-sm text-gray-600">{uploadFile.progress}%</span>
                  </div>
                )}
                
                <button
                  onClick={() => removeFromQueue(uploadFile.id)}
                  className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                  data-testid={`button-remove-${uploadFile.id}`}
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
