import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, 
  Users, 
  Phone, 
  Settings, 
  LogOut, 
  Send, 
  Paperclip, 
  Search, 
  User as UserIcon,
  PhoneCall,
  PhoneOff,
  Mic,
  MicOff,
  Check,
  CheckCheck,
  Clock,
  LayoutDashboard,
  Menu,
  X,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { socketService } from './socket';
import { User, Message, Department } from './types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- API Service ---
const API_URL = '/api';

const api = {
  async get(endpoint: string, token?: string) {
    const res = await fetch(`${API_URL}${endpoint}`, {
      headers: token ? { 'Authorization': `Bearer ${token}` } : {}
    });
    if (!res.ok) throw new Error('API Error');
    return res.json();
  },
  async post(endpoint: string, data: any, token?: string) {
    const res = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'API Error');
    }
    return res.json();
  },
  async delete(endpoint: string, token: string) {
    const res = await fetch(`${API_URL}${endpoint}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('API Error');
    return res.status === 204 ? null : res.json();
  },
  async upload(file: File, token: string) {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_URL}/upload`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData
    });
    if (!res.ok) throw new Error('Upload Error');
    return res.json();
  }
};

// --- Components ---

const Login = ({ onLogin }: { onLogin: (data: any) => void }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [departments, setDepartments] = useState<Department[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/departments').then(setDepartments).catch(console.error);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (isRegister) {
        await api.post('/auth/register', { username, password, display_name: displayName, department_id: parseInt(departmentId) });
        setIsRegister(false);
        setUsername('');
        setPassword('');
      } else {
        const data = await api.post('/auth/login', { username, password });
        onLogin(data);
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-100 p-4 font-sans" dir="rtl">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-zinc-200"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-emerald-500 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-emerald-200">
            <MessageSquare className="text-white w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-zinc-900">LAN Messenger</h1>
          <p className="text-zinc-500 text-sm mt-1">نظام التواصل الداخلي للمؤسسات</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div className="p-3 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100">{error}</div>}
          
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">اسم المستخدم</label>
            <input 
              type="text" 
              value={username} 
              onChange={e => setUsername(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">كلمة المرور</label>
            <input 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
              required
            />
          </div>

          {isRegister && (
            <>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">الاسم الكامل</label>
                <input 
                  type="text" 
                  value={displayName} 
                  onChange={e => setDisplayName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">القسم</label>
                <select 
                  value={departmentId} 
                  onChange={e => setDepartmentId(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
                  required
                >
                  <option value="">اختر القسم</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
            </>
          )}

          <button 
            type="submit"
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-emerald-100 mt-4"
          >
            {isRegister ? 'إنشاء حساب' : 'تسجيل الدخول'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={() => setIsRegister(!isRegister)}
            className="text-emerald-600 text-sm font-medium hover:underline"
          >
            {isRegister ? 'لديك حساب بالفعل؟ سجل دخولك' : 'ليس لديك حساب؟ سجل الآن'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const CallModal = ({ 
  isIncoming, 
  callerName, 
  onAccept, 
  onReject, 
  onEnd, 
  localStream, 
  remoteStream 
}: { 
  isIncoming: boolean;
  callerName?: string;
  onAccept?: () => void;
  onReject?: () => void;
  onEnd?: () => void;
  localStream?: MediaStream | null;
  remoteStream?: MediaStream | null;
}) => {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (localVideoRef.current && localStream) localVideoRef.current.srcObject = localStream;
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) remoteVideoRef.current.srcObject = remoteStream;
  }, [remoteStream]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" dir="rtl">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-zinc-900 w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl border border-zinc-800"
      >
        <div className="p-8 flex flex-col items-center text-center">
          <div className="w-24 h-24 bg-zinc-800 rounded-full flex items-center justify-center mb-6 ring-4 ring-emerald-500/20 animate-pulse">
            <UserIcon className="text-zinc-400 w-12 h-12" />
          </div>
          
          <h2 className="text-2xl font-bold text-white mb-2">
            {isIncoming ? `اتصال وارد من ${callerName}` : `جاري الاتصال بـ ${callerName}...`}
          </h2>
          <p className="text-zinc-400 mb-8">مكالمة صوتية داخلية</p>

          <div className="flex gap-6">
            {isIncoming ? (
              <>
                <button 
                  onClick={onAccept}
                  className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20"
                >
                  <PhoneCall className="text-white w-8 h-8" />
                </button>
                <button 
                  onClick={onReject}
                  className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center hover:bg-red-600 transition-all shadow-lg shadow-red-500/20"
                >
                  <PhoneOff className="text-white w-8 h-8" />
                </button>
              </>
            ) : (
              <button 
                onClick={onEnd}
                className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center hover:bg-red-600 transition-all shadow-lg shadow-red-500/20"
              >
                <PhoneOff className="text-white w-8 h-8" />
              </button>
            )}
          </div>
        </div>

        {/* Hidden video elements for audio stream handling */}
        <video ref={localVideoRef} autoPlay muted className="hidden" />
        <video ref={remoteVideoRef} autoPlay className="hidden" />
      </motion.div>
    </div>
  );
};

const AdminDashboard = ({ auth, users, groups, setUsers, setGroups }: any) => {
  const [showUserForm, setShowUserForm] = useState(false);
  const [showGroupForm, setShowGroupForm] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  
  // User Form State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [deptId, setDeptId] = useState('');
  const [role, setRole] = useState('user');

  // Group Form State
  const [groupName, setGroupName] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);

  useEffect(() => {
    api.get('/departments').then(setDepartments).catch(console.error);
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/users', { username, password, display_name: displayName, department_id: parseInt(deptId), role }, auth.token);
      const updatedUsers = await api.get('/users', auth.token);
      setUsers(updatedUsers);
      setShowUserForm(false);
      setUsername(''); setPassword(''); setDisplayName(''); setDeptId('');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/groups', { name: groupName, type: 'custom', userIds: selectedUserIds }, auth.token);
      const updatedGroups = await api.get('/groups', auth.token);
      setGroups(updatedGroups);
      setShowGroupForm(false);
      setGroupName(''); setSelectedUserIds([]);
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-6">
      <div className="bg-zinc-50 p-4 rounded-2xl border border-zinc-100">
        <h3 className="font-bold text-sm mb-4 flex items-center gap-2">
          <LayoutDashboard size={16} /> لوحة الإدارة
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white p-3 rounded-xl border border-zinc-100 text-center">
            <div className="text-xl font-bold text-emerald-600">{users.length}</div>
            <div className="text-[10px] text-zinc-500">موظف</div>
          </div>
          <div className="bg-white p-3 rounded-xl border border-zinc-100 text-center">
            <div className="text-xl font-bold text-emerald-600">{groups.length}</div>
            <div className="text-[10px] text-zinc-500">مجموعة</div>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <button 
          onClick={() => setShowUserForm(!showUserForm)}
          className="flex-1 bg-emerald-600 text-white py-2.5 rounded-xl text-xs font-bold hover:bg-emerald-700 transition-all"
        >
          إضافة موظف
        </button>
        <button 
          onClick={() => setShowGroupForm(!showGroupForm)}
          className="flex-1 bg-zinc-800 text-white py-2.5 rounded-xl text-xs font-bold hover:bg-zinc-900 transition-all"
        >
          إنشاء مجموعة
        </button>
      </div>

      {showUserForm && (
        <form onSubmit={handleCreateUser} className="bg-white p-4 rounded-2xl border border-zinc-100 space-y-3 shadow-sm">
          <h4 className="font-bold text-sm">إضافة موظف جديد</h4>
          <input type="text" placeholder="اسم المستخدم" value={username} onChange={e => setUsername(e.target.value)} className="w-full p-2 text-sm border border-zinc-200 rounded-lg" required />
          <input type="password" placeholder="كلمة المرور" value={password} onChange={e => setPassword(e.target.value)} className="w-full p-2 text-sm border border-zinc-200 rounded-lg" required />
          <input type="text" placeholder="الاسم الكامل" value={displayName} onChange={e => setDisplayName(e.target.value)} className="w-full p-2 text-sm border border-zinc-200 rounded-lg" required />
          <select value={deptId} onChange={e => setDeptId(e.target.value)} className="w-full p-2 text-sm border border-zinc-200 rounded-lg" required>
            <option value="">اختر القسم</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select value={role} onChange={e => setRole(e.target.value)} className="w-full p-2 text-sm border border-zinc-200 rounded-lg">
            <option value="user">موظف</option>
            <option value="admin">مدير</option>
          </select>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 bg-emerald-600 text-white py-2 rounded-lg text-xs">حفظ</button>
            <button type="button" onClick={() => setShowUserForm(false)} className="flex-1 bg-zinc-100 text-zinc-600 py-2 rounded-lg text-xs">إلغاء</button>
          </div>
        </form>
      )}

      {showGroupForm && (
        <form onSubmit={handleCreateGroup} className="bg-white p-4 rounded-2xl border border-zinc-100 space-y-3 shadow-sm">
          <h4 className="font-bold text-sm">إنشاء مجموعة جديدة</h4>
          <input type="text" placeholder="اسم المجموعة" value={groupName} onChange={e => setGroupName(e.target.value)} className="w-full p-2 text-sm border border-zinc-200 rounded-lg" required />
          <div className="max-h-40 overflow-y-auto border border-zinc-100 rounded-lg p-2 space-y-1">
            <p className="text-[10px] text-zinc-400 mb-1">اختر الأعضاء:</p>
            {users.map((u: any) => (
              <label key={u.id} className="flex items-center gap-2 text-xs p-1 hover:bg-zinc-50 rounded">
                <input 
                  type="checkbox" 
                  checked={selectedUserIds.includes(u.id)}
                  onChange={e => {
                    if(e.target.checked) setSelectedUserIds([...selectedUserIds, u.id]);
                    else setSelectedUserIds(selectedUserIds.filter(id => id !== u.id));
                  }}
                />
                {u.display_name}
              </label>
            ))}
          </div>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 bg-emerald-600 text-white py-2 rounded-lg text-xs">إنشاء</button>
            <button type="button" onClick={() => setShowGroupForm(false)} className="flex-1 bg-zinc-100 text-zinc-600 py-2 rounded-lg text-xs">إلغاء</button>
          </div>
        </form>
      )}
      
      <div className="space-y-2">
        <h4 className="text-xs font-bold text-zinc-400 px-2 uppercase">إدارة الموظفين</h4>
        {users.map((u: any) => (
          <div key={u.id} className="flex items-center justify-between p-3 bg-white rounded-xl border border-zinc-100 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-zinc-100 rounded-lg flex items-center justify-center text-[10px] font-bold">{u.display_name[0]}</div>
              <div>
                <div className="font-bold text-xs">{u.display_name}</div>
                <div className="text-[10px] text-zinc-400">{u.username} • {u.role === 'admin' ? 'مدير' : 'موظف'}</div>
              </div>
            </div>
            {u.id !== auth.user.id && (
              <button 
                onClick={() => {
                  if(confirm('هل أنت متأكد من حذف هذا المستخدم؟')) {
                    api.delete(`/users/${u.id}`, auth.token).then(() => setUsers(users.filter((user: any) => user.id !== u.id)));
                  }
                }}
                className="text-red-500 hover:bg-red-50 p-1.5 rounded-lg"
              >
                <X size={14} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default function App() {
  const [auth, setAuth] = useState<{ token: string; user: User } | null>(() => {
    const saved = localStorage.getItem('lan_messenger_auth');
    return saved ? JSON.parse(saved) : null;
  });
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<any | null>(null);
  const [isAdminView, setIsAdminView] = useState(false);
  const [view, setView] = useState<'chat' | 'admin'>('chat');
  const [input, setInput] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Call State
  const [callStatus, setCallStatus] = useState<'idle' | 'calling' | 'incoming' | 'active'>('idle');
  const [caller, setCaller] = useState<{ id: number; name: string; offer?: any } | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const pc = useRef<RTCPeerConnection | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (auth) {
      localStorage.setItem('lan_messenger_auth', JSON.stringify(auth));
      const socket = socketService.connect();
      socketService.identify(auth.user.id);

      api.get('/users', auth.token).then(setUsers).catch(console.error);
      api.get('/groups', auth.token).then(setGroups).catch(console.error);

      socket.on('new_message', (msg: Message) => {
        if (selectedUser && (msg.sender_id === selectedUser.id || msg.receiver_id === selectedUser.id)) {
          setMessages(prev => [...prev, msg]);
        }
        // Notification logic could go here
      });

      socket.on('user_status_change', ({ userId, status }: { userId: number, status: string }) => {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: status as any } : u));
      });

      // WebRTC Listeners
      socket.on('incoming_call', ({ from, offer, fromName }) => {
        setCaller({ id: from, name: fromName, offer });
        setCallStatus('incoming');
      });

      socket.on('call_answered', async ({ answer }) => {
        if (pc.current) {
          await pc.current.setRemoteDescription(new RTCSessionDescription(answer));
          setCallStatus('active');
        }
      });

      socket.on('ice_candidate', async ({ candidate }) => {
        if (pc.current) {
          await pc.current.addIceCandidate(new RTCIceCandidate(candidate));
        }
      });

      socket.on('call_ended', () => {
        endCall();
      });

      return () => {
        socketService.disconnect();
      };
    }
  }, [auth]);

  useEffect(() => {
    if (auth) {
      if (selectedUser) {
        api.get(`/messages/${selectedUser.id}`, auth.token).then(setMessages).catch(console.error);
        setSelectedGroup(null);
      } else if (selectedGroup) {
        api.get(`/messages/group/${selectedGroup.id}`, auth.token).then(setMessages).catch(console.error);
        setSelectedUser(null);
      }
    }
  }, [selectedUser, selectedGroup, auth]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || !selectedUser || !auth) return;

    const msgData = {
      senderId: auth.user.id,
      receiverId: selectedUser?.id,
      groupId: selectedGroup?.id,
      content: input,
      type: 'text'
    };

    socketService.sendMessage(msgData);
    
    // Optimistic update
    const tempMsg: Message = {
      id: Date.now(),
      sender_id: auth.user.id,
      receiver_id: selectedUser.id,
      content: input,
      type: 'text',
      timestamp: new Date().toISOString(),
      status: 'sending'
    };
    setMessages(prev => [...prev, tempMsg]);
    setInput('');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !auth || !selectedUser) return;

    try {
      const { filePath, fileName } = await api.upload(file, auth.token);
      socketService.sendMessage({
        senderId: auth.user.id,
        receiverId: selectedUser.id,
        content: fileName,
        type: 'file',
        filePath
      });
    } catch (err) {
      console.error('Upload failed', err);
    }
  };

  // --- WebRTC Logic ---

  const setupPeerConnection = (targetId: number) => {
    const peer = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socketService.getSocket()?.emit('ice_candidate', { to: targetId, candidate: event.candidate });
      }
    };

    peer.ontrack = (event) => {
      setRemoteStream(event.streams[0]);
    };

    pc.current = peer;
    return peer;
  };

  const startCall = async (targetUser: User) => {
    if (!auth) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setLocalStream(stream);
      
      const peer = setupPeerConnection(targetUser.id);
      stream.getTracks().forEach(track => peer.addTrack(track, stream));

      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);

      socketService.getSocket()?.emit('call_user', { 
        to: targetUser.id, 
        offer, 
        from: auth.user.id, 
        fromName: auth.user.display_name 
      });

      setCaller({ id: targetUser.id, name: targetUser.display_name });
      setCallStatus('calling');
    } catch (err) {
      console.error('Failed to start call', err);
    }
  };

  const acceptCall = async () => {
    if (!caller || !auth) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setLocalStream(stream);

      const peer = setupPeerConnection(caller.id);
      stream.getTracks().forEach(track => peer.addTrack(track, stream));

      await peer.setRemoteDescription(new RTCSessionDescription(caller.offer));
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);

      socketService.getSocket()?.emit('answer_call', { to: caller.id, answer });
      setCallStatus('active');
    } catch (err) {
      console.error('Failed to accept call', err);
    }
  };

  const endCall = () => {
    if (pc.current) {
      pc.current.close();
      pc.current = null;
    }
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
      setLocalStream(null);
    }
    setRemoteStream(null);
    
    if (caller) {
      socketService.getSocket()?.emit('end_call', { to: caller.id });
    }
    
    setCallStatus('idle');
    setCaller(null);
  };

  const logout = () => {
    localStorage.removeItem('lan_messenger_auth');
    setAuth(null);
    socketService.disconnect();
  };

  if (!auth) return <Login onLogin={setAuth} />;

  const filteredUsers = users.filter(u => 
    u.id !== auth.user.id && 
    (u.display_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
     u.department_name?.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="flex h-screen bg-zinc-50 font-sans text-zinc-900 overflow-hidden" dir="rtl">
      {/* Sidebar */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.aside 
            initial={{ x: 300 }}
            animate={{ x: 0 }}
            exit={{ x: 300 }}
            className="w-80 bg-white border-l border-zinc-200 flex flex-col z-20 shadow-xl lg:shadow-none"
          >
            {/* User Profile Header */}
            <div className="p-6 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-700 font-bold">
                  {auth.user.display_name[0]}
                </div>
                <div>
                  <h3 className="font-bold text-sm leading-tight">{auth.user.display_name}</h3>
                  <p className="text-xs text-zinc-500">متصل الآن</p>
                </div>
              </div>
              <button 
                onClick={logout}
                className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                title="تسجيل الخروج"
              >
                <LogOut size={18} />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-zinc-100">
              <button 
                onClick={() => setView('chat')}
                className={cn(
                  "flex-1 py-3 text-sm font-medium transition-all border-b-2",
                  view === 'chat' ? "border-emerald-500 text-emerald-600" : "border-transparent text-zinc-500 hover:text-zinc-700"
                )}
              >
                المحادثات
              </button>
              {auth.user.role === 'admin' && (
                <button 
                  onClick={() => setView('admin')}
                  className={cn(
                    "flex-1 py-3 text-sm font-medium transition-all border-b-2",
                    view === 'admin' ? "border-emerald-500 text-emerald-600" : "border-transparent text-zinc-500 hover:text-zinc-700"
                  )}
                >
                  الإدارة
                </button>
              )}
            </div>

            {view === 'chat' ? (
              <>
                {/* Search */}
                <div className="p-4">
                  <div className="relative">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                    <input 
                      type="text" 
                      placeholder="بحث عن موظف أو قسم..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className="w-full pr-10 pl-4 py-2.5 bg-zinc-100 border-transparent focus:bg-white focus:ring-2 focus:ring-emerald-500 rounded-xl text-sm outline-none transition-all"
                    />
                  </div>
                </div>

                {/* User List */}
                <div className="flex-1 overflow-y-auto p-2 space-y-1">
                  <div className="px-3 py-2 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">الموظفين</div>
                  {filteredUsers.map(user => (
                    <button
                      key={user.id}
                      onClick={() => { setSelectedUser(user); setSelectedGroup(null); }}
                      className={cn(
                        "w-full flex items-center gap-3 p-3 rounded-xl transition-all group text-right",
                        selectedUser?.id === user.id ? "bg-emerald-50 text-emerald-900" : "hover:bg-zinc-100"
                      )}
                    >
                      <div className="relative">
                        <div className={cn(
                          "w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm",
                          selectedUser?.id === user.id ? "bg-emerald-200 text-emerald-800" : "bg-zinc-200 text-zinc-600"
                        )}>
                          {user.display_name[0]}
                        </div>
                        <div className={cn(
                          "absolute -bottom-0.5 -left-0.5 w-3.5 h-3.5 border-2 border-white rounded-full",
                          user.status === 'online' ? "bg-emerald-500" : "bg-zinc-300"
                        )} />
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-center">
                          <h4 className="font-bold text-sm">{user.display_name}</h4>
                          <span className="text-[10px] text-zinc-400 group-hover:text-zinc-500">
                            {user.department_name}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 truncate mt-0.5">
                          {user.status === 'online' ? 'متاح للتواصل' : 'غير متصل'}
                        </p>
                      </div>
                    </button>
                  ))}

                  {groups.length > 0 && (
                    <>
                      <div className="px-3 py-4 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">المجموعات</div>
                      {groups.map(group => (
                        <button
                          key={group.id}
                          onClick={() => { setSelectedGroup(group); setSelectedUser(null); }}
                          className={cn(
                            "w-full flex items-center gap-3 p-3 rounded-xl transition-all group text-right",
                            selectedGroup?.id === group.id ? "bg-emerald-50 text-emerald-900" : "hover:bg-zinc-100"
                          )}
                        >
                          <div className={cn(
                            "w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm",
                            selectedGroup?.id === group.id ? "bg-emerald-200 text-emerald-800" : "bg-zinc-200 text-zinc-600"
                          )}>
                            <Users size={20} />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-bold text-sm">{group.name}</h4>
                            <p className="text-xs text-zinc-500 truncate mt-0.5">مجموعة عمل</p>
                          </div>
                        </button>
                      ))}
                    </>
                  )}
                </div>
              </>
            ) : (
              <AdminDashboard 
                auth={auth} 
                users={users} 
                groups={groups} 
                setUsers={setUsers} 
                setGroups={setGroups} 
              />
            )}
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col relative bg-white">
        {selectedUser || selectedGroup ? (
          <>
            {/* Chat Header */}
            <header className="h-20 border-b border-zinc-100 flex items-center justify-between px-6 bg-white/80 backdrop-blur-md sticky top-0 z-10">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                  className="lg:hidden p-2 hover:bg-zinc-100 rounded-lg"
                >
                  <Menu size={20} />
                </button>
                <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-700 font-bold">
                  {selectedUser ? selectedUser.display_name[0] : selectedGroup.name[0]}
                </div>
                <div>
                  <h3 className="font-bold text-zinc-900">{selectedUser ? selectedUser.display_name : selectedGroup.name}</h3>
                  <p className="text-xs text-emerald-600 font-medium">
                    {selectedUser ? (selectedUser.status === 'online' ? 'متصل الآن' : 'غير متصل') : 'مجموعة'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {selectedUser && (
                  <button 
                    onClick={() => startCall(selectedUser)}
                    className="p-3 text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
                    title="اتصال صوتي"
                  >
                    <Phone size={20} />
                  </button>
                )}
                <button className="p-3 text-zinc-400 hover:bg-zinc-100 rounded-xl transition-all">
                  <Search size={20} />
                </button>
                <button className="p-3 text-zinc-400 hover:bg-zinc-100 rounded-xl transition-all">
                  <Settings size={20} />
                </button>
              </div>
            </header>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-zinc-50/50">
              {messages.map((msg, idx) => {
                const isMe = msg.sender_id === auth.user.id;
                return (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    key={msg.id || idx}
                    className={cn(
                      "flex group",
                      isMe ? "justify-start" : "justify-end"
                    )}
                  >
                    <div className={cn(
                      "max-w-[70%] p-4 rounded-2xl shadow-sm relative",
                      isMe 
                        ? "bg-emerald-600 text-white rounded-tr-none" 
                        : "bg-white text-zinc-800 border border-zinc-100 rounded-tl-none"
                    )}>
                      {msg.type === 'file' ? (
                        <a 
                          href={msg.file_path} 
                          target="_blank" 
                          rel="noreferrer"
                          className="flex items-center gap-3 hover:underline"
                        >
                          <div className={cn("p-2 rounded-lg", isMe ? "bg-emerald-500" : "bg-zinc-100")}>
                            <Paperclip size={18} />
                          </div>
                          <span className="text-sm font-medium">{msg.content}</span>
                        </a>
                      ) : (
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      )}
                      <div className={cn(
                        "flex items-center gap-1 mt-1.5",
                        isMe ? "text-emerald-100" : "text-zinc-400"
                      )}>
                        <span className="text-[10px]">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {isMe && (
                          msg.status === 'sending' ? <Clock size={10} /> : <CheckCheck size={10} />
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <footer className="p-4 bg-white border-t border-zinc-100">
              <form 
                onSubmit={handleSendMessage}
                className="max-w-4xl mx-auto flex items-center gap-3 bg-zinc-100 p-2 rounded-2xl focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-500 transition-all"
              >
                <label className="p-2 text-zinc-500 hover:text-emerald-600 cursor-pointer transition-all">
                  <Paperclip size={20} />
                  <input type="file" className="hidden" onChange={handleFileUpload} />
                </label>
                <input 
                  type="text" 
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder="اكتب رسالتك هنا..."
                  className="flex-1 bg-transparent border-none outline-none py-2 px-2 text-sm"
                />
                <button 
                  type="submit"
                  disabled={!input.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:hover:bg-emerald-600 text-white p-2.5 rounded-xl transition-all shadow-lg shadow-emerald-100"
                >
                  <Send size={20} className="rotate-180" />
                </button>
              </form>
            </footer>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-zinc-50/30">
            <div className="w-24 h-24 bg-emerald-50 rounded-3xl flex items-center justify-center mb-6">
              <MessageSquare className="text-emerald-500 w-12 h-12" />
            </div>
            <h2 className="text-2xl font-bold text-zinc-900 mb-2">مرحباً بك في LAN Messenger</h2>
            <p className="text-zinc-500 max-w-sm">
              اختر أحد الزملاء من القائمة الجانبية لبدء المحادثة أو إجراء مكالمة صوتية آمنة داخل الشبكة.
            </p>
          </div>
        )}
      </main>

      {/* Call Modal */}
      {callStatus !== 'idle' && (
        <CallModal 
          isIncoming={callStatus === 'incoming'}
          callerName={caller?.name}
          onAccept={acceptCall}
          onReject={endCall}
          onEnd={endCall}
          localStream={localStream}
          remoteStream={remoteStream}
        />
      )}
    </div>
  );
}
