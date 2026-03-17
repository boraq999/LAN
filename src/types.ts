export interface User {
  id: number;
  username: string;
  display_name: string;
  department_id?: number;
  department_name?: string;
  role: string;
  status: 'online' | 'offline' | 'busy';
  last_seen: string;
}

export interface Message {
  id: number;
  sender_id: number;
  receiver_id?: number;
  group_id?: number;
  content: string;
  type: 'text' | 'file' | 'voice';
  file_path?: string;
  timestamp: string;
  status: string;
}

export interface Department {
  id: number;
  name: string;
}

export interface AuthState {
  token: string | null;
  user: User | null;
}
