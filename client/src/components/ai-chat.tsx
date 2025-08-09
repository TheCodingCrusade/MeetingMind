import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Bot, User } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { ChatMessage } from "@shared/schema";

export default function AIChat() {
  const [inputMessage, setInputMessage] = useState("");
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: messages, isLoading } = useQuery<ChatMessage[]>({
    queryKey: ["/api/chat"],
  });

  const sendMessageMutation = useMutation({
    mutationFn: (message: string) => apiRequest("POST", "/api/chat", { message }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat"] });
      setInputMessage("");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputMessage.trim() && !sendMessageMutation.isPending) {
      sendMessageMutation.mutate(inputMessage.trim());
    }
  };

  const askQuickQuestion = (question: string) => {
    setInputMessage(question);
    sendMessageMutation.mutate(question);
  };

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return "Just now";
    if (diffInMinutes < 60) return `${diffInMinutes} minutes ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)} hours ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6" data-testid="ai-chat">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">AI Assistant</h3>
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
          <span className="text-sm text-green-600">Online</span>
        </div>
      </div>

      {/* Chat Messages */}
      <ScrollArea 
        className="h-64 mb-4 pr-4" 
        ref={scrollAreaRef}
        data-testid="chat-messages"
      >
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : !messages || messages.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Bot className="text-gray-400" size={32} />
            </div>
            <h4 className="text-lg font-medium text-gray-900 mb-2">Welcome to AI Assistant</h4>
            <p className="text-gray-600">Ask me anything about your meetings and tasks.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => (
              <div key={message.id} className="space-y-3">
                {/* User Message */}
                <div className="flex items-start space-x-3" data-testid={`user-message-${message.id}`}>
                  <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <User className="text-gray-600" size={16} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-900 bg-gray-50 rounded-lg px-3 py-2">
                      {message.message}
                    </p>
                    <span className="text-xs text-gray-500 mt-1">
                      {formatDate(message.createdAt.toString())}
                    </span>
                  </div>
                </div>

                {/* AI Response */}
                {message.response && (
                  <div className="flex items-start space-x-3" data-testid={`ai-response-${message.id}`}>
                    <div className="w-8 h-8 bg-brand-blue rounded-full flex items-center justify-center flex-shrink-0">
                      <Bot className="text-white" size={16} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-900 bg-blue-50 rounded-lg px-3 py-2 whitespace-pre-wrap">
                        {message.response}
                      </p>
                      <span className="text-xs text-gray-500 mt-1">Just now</span>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {/* Loading indicator when sending message */}
            {sendMessageMutation.isPending && (
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-brand-blue rounded-full flex items-center justify-center flex-shrink-0">
                  <Bot className="text-white" size={16} />
                </div>
                <div className="flex-1">
                  <div className="text-sm text-gray-900 bg-blue-50 rounded-lg px-3 py-2">
                    <div className="flex items-center space-x-1">
                      <div className="w-2 h-2 bg-brand-blue rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-brand-blue rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-brand-blue rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </ScrollArea>

      {/* Chat Input */}
      <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
        <Input
          type="text"
          placeholder="Ask about your meetings..."
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          disabled={sendMessageMutation.isPending}
          className="flex-1"
          data-testid="input-chat-message"
        />
        <Button 
          type="submit" 
          disabled={!inputMessage.trim() || sendMessageMutation.isPending}
          className="bg-brand-blue hover:bg-blue-700"
          data-testid="button-send-message"
        >
          <Send size={16} />
        </Button>
      </form>

      {/* Quick Actions */}
      <div className="mt-4 pt-4 border-t border-gray-100">
        <p className="text-sm text-gray-600 mb-2">Quick questions:</p>
        <div className="space-y-1">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-left h-auto py-1"
            onClick={() => askQuickQuestion("Show me overdue tasks")}
            data-testid="button-quick-overdue-tasks"
          >
            Show me overdue tasks
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-left h-auto py-1"
            onClick={() => askQuickQuestion("What was discussed about the Q2 budget?")}
            data-testid="button-quick-q2-budget"
          >
            What was discussed about the Q2 budget?
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-left h-auto py-1"
            onClick={() => askQuickQuestion("Summarize this week's key decisions")}
            data-testid="button-quick-weekly-summary"
          >
            Summarize this week's key decisions
          </Button>
        </div>
      </div>
    </div>
  );
}
