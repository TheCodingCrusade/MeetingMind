import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, RefreshCw, Clock, AlertTriangle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Task } from "@shared/schema";

export default function TaskList() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: tasks, isLoading } = useQuery<Task[]>({
    queryKey: ["/api/tasks"],
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest("PATCH", `/api/tasks/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({
        title: "Task Updated",
        description: "Task status has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update task status. Please try again.",
        variant: "destructive",
      });
    },
  });

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "No due date";
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return "Overdue";
    } else if (diffDays === 0) {
      return "Due today";
    } else if (diffDays === 1) {
      return "Due tomorrow";
    } else {
      return `Due in ${diffDays} days`;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "urgent":
        return (
          <Badge variant="destructive">
            <AlertTriangle className="w-3 h-3 mr-1" />
            Urgent
          </Badge>
        );
      case "high":
        return (
          <Badge className="bg-orange-100 text-orange-800">
            High
          </Badge>
        );
      case "medium":
        return (
          <Badge className="bg-blue-100 text-blue-800">
            Medium
          </Badge>
        );
      case "low":
        return (
          <Badge variant="secondary">
            Low
          </Badge>
        );
      default:
        return (
          <Badge variant="outline">
            {priority}
          </Badge>
        );
    }
  };

  const getStatusColor = (status: string, dueDate: Date | null) => {
    if (status === "completed") return "text-green-600";
    
    if (dueDate) {
      const date = new Date(dueDate);
      const now = new Date();
      if (date < now) return "text-red-600"; // Overdue
    }
    
    return "text-gray-600";
  };

  const markComplete = (taskId: string) => {
    updateTaskMutation.mutate({ id: taskId, status: "completed" });
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Recent Tasks</h3>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="p-3 border border-gray-100 rounded-lg">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6" data-testid="task-list">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Recent Tasks</h3>
        <Button variant="ghost" className="text-brand-blue hover:text-blue-700" data-testid="button-view-all-tasks">
          View All
        </Button>
      </div>

      {!tasks || tasks.length === 0 ? (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Clock className="text-gray-400" size={32} />
          </div>
          <h4 className="text-lg font-medium text-gray-900 mb-2">No tasks yet</h4>
          <p className="text-gray-600">Tasks will appear here once meetings are processed.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {tasks.slice(0, 6).map((task) => (
            <div 
              key={task.id} 
              className={`p-3 border border-gray-100 rounded-lg ${
                task.status === "completed" ? "opacity-75" : ""
              }`}
              data-testid={`task-item-${task.id}`}
            >
              <div className="flex items-start justify-between mb-2">
                <h4 className={`font-medium text-sm ${
                  task.status === "completed" ? "line-through text-gray-500" : "text-gray-900"
                }`}>
                  {task.title}
                </h4>
                <div className="flex items-center space-x-1">
                  {getPriorityBadge(task.priority || "medium")}
                </div>
              </div>
              
              {task.assignee && (
                <p className="text-sm text-gray-600 mb-2">
                  Assigned to: <span className="font-medium">{task.assignee}</span>
                </p>
              )}
              
              <div className="flex items-center justify-between">
                <span className={`text-xs ${getStatusColor(task.status || "pending", task.dueDate)}`}>
                  {formatDate(task.dueDate?.toString() || null)}
                </span>
                <div className="flex items-center space-x-2">
                  {task.status !== "completed" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => markComplete(task.id)}
                      disabled={updateTaskMutation.isPending}
                      data-testid={`button-mark-complete-${task.id}`}
                      title="Mark Complete"
                    >
                      <Check size={14} />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    data-testid={`button-sync-notion-${task.id}`}
                    title="Sync to External App"
                  >
                    <RefreshCw size={14} />
                  </Button>
                </div>
              </div>
            </div>
          ))}
          
          <Button 
            variant="outline" 
            className="w-full"
            data-testid="button-extract-more-tasks"
          >
            <RefreshCw className="mr-2" size={16} />
            Extract More Tasks
          </Button>
        </div>
      )}
    </div>
  );
}
