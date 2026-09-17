import { getAccessToken } from '../lib/firebase';

export interface GoogleTaskList {
  id: string;
  title: string;
  updated?: string;
  selfLink?: string;
}

export interface GoogleTaskItem {
  id: string;
  title: string;
  notes?: string;
  status: 'needsAction' | 'completed';
  due?: string; // RFC 3339 timestamp (e.g. 2026-08-25T15:00:00.000Z)
  completed?: string;
  updated?: string;
}

export interface ExtractedAppointment {
  title: string;
  notes?: string;
  dueISO?: string;
  displayDate?: string;
  displayTime?: string;
  rawText: string;
}

/**
 * Service to interact with the Google Tasks REST API.
 */
class GoogleTasksService {
  private async getAuthHeaders(): Promise<HeadersInit> {
    const token = await getAccessToken();
    if (!token) {
      throw new Error('NOT_AUTHENTICATED: Please sign in with Google to access Google Tasks.');
    }
    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  }

  /**
   * Retrieves all Task Lists for the authenticated user.
   */
  public async getTaskLists(): Promise<GoogleTaskList[]> {
    const headers = await this.getAuthHeaders();
    const response = await fetch('https://tasks.googleapis.com/tasks/v1/users/@me/lists', {
      headers,
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || `Failed to fetch task lists (${response.status})`);
    }

    const data = await response.json();
    return data.items || [];
  }

  /**
   * Gets or creates a default "Appointments" or default task list.
   */
  public async getOrCreateDefaultList(): Promise<string> {
    const lists = await this.getTaskLists();
    
    // Look for dedicated Appointments or Sabrina list
    const appointmentList = lists.find(l => 
      l.title.toLowerCase().includes('appointment') || 
      l.title.toLowerCase().includes('sabrina') ||
      l.title.toLowerCase().includes('calendar')
    );
    
    if (appointmentList) {
      return appointmentList.id;
    }

    // Otherwise use the first list (usually "@default" or "My Tasks")
    if (lists.length > 0) {
      return lists[0].id;
    }

    // Or create a new "Appointments" list
    const headers = await this.getAuthHeaders();
    const createRes = await fetch('https://tasks.googleapis.com/tasks/v1/users/@me/lists', {
      method: 'POST',
      headers,
      body: JSON.stringify({ title: 'Sabrina & Appointments' }),
    });

    if (!createRes.ok) {
      return '@default';
    }

    const created = await createRes.json();
    return created.id;
  }

  /**
   * Lists tasks from a specific task list.
   */
  public async getTasks(taskListId = '@default'): Promise<GoogleTaskItem[]> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${taskListId}/tasks?showCompleted=true&showHidden=true`, {
      headers,
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || `Failed to fetch tasks (${response.status})`);
    }

    const data = await response.json();
    return (data.items || []).map((item: any) => ({
      id: item.id,
      title: item.title,
      notes: item.notes,
      status: item.status,
      due: item.due,
      completed: item.completed,
      updated: item.updated,
    }));
  }

  /**
   * Creates a new task / appointment in Google Tasks.
   */
  public async createAppointmentTask(
    appointment: { title: string; notes?: string; dueISO?: string },
    taskListId = '@default'
  ): Promise<GoogleTaskItem> {
    const headers = await this.getAuthHeaders();

    const payload: { title: string; notes?: string; due?: string } = {
      title: appointment.title,
      notes: appointment.notes || 'Created via Sabrina Guarded Echoes interface.',
    };

    if (appointment.dueISO) {
      payload.due = appointment.dueISO;
    }

    const response = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${taskListId}/tasks`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || `Failed to create appointment in Google Tasks (${response.status})`);
    }

    const data = await response.json();
    return {
      id: data.id,
      title: data.title,
      notes: data.notes,
      status: data.status,
      due: data.due,
      updated: data.updated,
    };
  }

  /**
   * Updates task completion status.
   */
  public async toggleTaskStatus(taskId: string, currentStatus: 'needsAction' | 'completed', taskListId = '@default'): Promise<GoogleTaskItem> {
    const headers = await this.getAuthHeaders();
    const nextStatus = currentStatus === 'completed' ? 'needsAction' : 'completed';

    const response = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${taskListId}/tasks/${taskId}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        status: nextStatus,
        completed: nextStatus === 'completed' ? new Date().toISOString() : null,
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || `Failed to update task (${response.status})`);
    }

    return response.json();
  }

  /**
   * Deletes a task from Google Tasks.
   */
  public async deleteTask(taskId: string, taskListId = '@default'): Promise<void> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${taskListId}/tasks/${taskId}`, {
      method: 'DELETE',
      headers,
    });

    if (!response.ok && response.status !== 204) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || `Failed to delete task (${response.status})`);
    }
  }

  /**
   * Analyzes conversation text to detect if the user mentioned having an appointment.
   * Extracts title, datetime, and context.
   */
  public extractAppointmentFromText(text: string): ExtractedAppointment | null {
    if (!text || typeof text !== 'string') return null;

    const lower = text.toLowerCase();
    
    // Check for appointment keywords
    const appointmentTriggers = [
      'appointment', 'dentist', 'doctor', 'therapy', 'meeting with', 
      'scheduled with', 'consultation', 'checkup', 'session at', 
      'court date', 'interview at', 'visit with'
    ];

    const hasTrigger = appointmentTriggers.some(trigger => lower.includes(trigger));
    if (!hasTrigger) return null;

    // Filter out purely negative/denial phrases ("I don't have an appointment", etc.)
    if (lower.includes("don't have an appointment") || lower.includes("no appointment") || lower.includes("cancelled my appointment")) {
      return null;
    }

    // Try to extract date / time references
    let dueISO: string | undefined;
    let displayDate = 'Upcoming';
    let displayTime = '';

    const now = new Date();
    let targetDate = new Date();

    if (lower.includes('tomorrow')) {
      targetDate.setDate(now.getDate() + 1);
      displayDate = 'Tomorrow';
    } else if (lower.includes('today')) {
      displayDate = 'Today';
    } else if (lower.includes('next week')) {
      targetDate.setDate(now.getDate() + 7);
      displayDate = 'Next week';
    } else if (lower.includes('monday')) {
      targetDate = this.getNextDayOfWeek(1);
      displayDate = 'Monday';
    } else if (lower.includes('tuesday')) {
      targetDate = this.getNextDayOfWeek(2);
      displayDate = 'Tuesday';
    } else if (lower.includes('wednesday')) {
      targetDate = this.getNextDayOfWeek(3);
      displayDate = 'Wednesday';
    } else if (lower.includes('thursday')) {
      targetDate = this.getNextDayOfWeek(4);
      displayDate = 'Thursday';
    } else if (lower.includes('friday')) {
      targetDate = this.getNextDayOfWeek(5);
      displayDate = 'Friday';
    } else if (lower.includes('saturday')) {
      targetDate = this.getNextDayOfWeek(6);
      displayDate = 'Saturday';
    } else if (lower.includes('sunday')) {
      targetDate = this.getNextDayOfWeek(0);
      displayDate = 'Sunday';
    }

    // Time detection: e.g. "at 3pm", "at 3:30 pm", "at 10am", "at 14:00"
    const timeMatch = lower.match(/at\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i) || 
                      lower.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i);
    
    if (timeMatch) {
      let hours = parseInt(timeMatch[1], 10);
      const minutes = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
      const meridiem = timeMatch[3]?.toLowerCase();

      if (meridiem === 'pm' && hours < 12) hours += 12;
      if (meridiem === 'am' && hours === 12) hours = 0;

      targetDate.setHours(hours, minutes, 0, 0);
      displayTime = `${timeMatch[1]}${timeMatch[2] ? `:${timeMatch[2]}` : ''} ${meridiem || ''}`.trim();
    } else {
      // Default to 10:00 AM
      targetDate.setHours(10, 0, 0, 0);
    }

    dueISO = targetDate.toISOString();

    // Clean up title
    let title = 'Appointment';
    if (lower.includes('dentist')) title = 'Dentist Appointment';
    else if (lower.includes('doctor')) title = 'Doctor Appointment';
    else if (lower.includes('therapy')) title = 'Therapy Session';
    else if (lower.includes('court')) title = 'Court Hearing / Appointment';
    else if (lower.includes('interview')) title = 'Job Interview';
    else if (lower.includes('meeting')) title = 'Scheduled Meeting';
    else {
      // Clean snippet from user message
      const cleaned = text.replace(/^(i have an|i have a|there is an|got an|scheduled an)\s+/i, '').trim();
      title = cleaned.length > 50 ? `${cleaned.slice(0, 47)}...` : (cleaned || 'Appointment');
    }

    return {
      title,
      notes: `Mentioned in conversation with Sabrina: "${text}"`,
      dueISO,
      displayDate,
      displayTime,
      rawText: text,
    };
  }

  private getNextDayOfWeek(dayOfWeek: number): Date {
    const result = new Date();
    result.setDate(result.getDate() + ((7 + dayOfWeek - result.getDay()) % 7 || 7));
    return result;
  }
}

export const googleTasksService = new GoogleTasksService();
export default googleTasksService;
