import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  Search, 
  Filter, 
  Download, 
  CheckCircle2, 
  XCircle, 
  Clock,
  BarChart3,
  Users,
  Calendar as CalendarIcon,
  Lock,
  AlertCircle,
  MessageSquare,
  ClipboardCheck,
  Flag,
  Smile,
  Meh,
  Frown,
  AlertTriangle,
  Trash2,
  Package,
  Layers,
  Mail,
  ArrowRight
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { format } from 'date-fns';
import { AbsenceNotification, SpeakUpSubmission, LogisticsEntry } from '../types';
import { auth, db, logout, updateNotificationStatus, deleteNotification, deleteSpeakUp, deleteLogistics, handleFirestoreError, OperationType, loginAnonymously } from '../lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, orderBy, onSnapshot, Timestamp } from 'firebase/firestore';
import { cn } from '../lib/utils';
import { toast } from 'sonner';

const REASON_COLORS = {
  'Monthly Leave Credit': '#1e3a8a', // Primary Blue
  'Personal Emergency': '#d4af37', // Accent Gold
  'Health/Medical Reason': '#ef4444', // Keep Red for health
  'Family Concern': '#3b82f6', // Lighter Blue
  'Work Conflict': '#f59e0b', // Lighter Gold
  'School Conflict': '#6366f1',
  'Others': '#71717a'
};

export default function Admin() {
  const [user, setUser] = useState<User | null>(null);
  const [isLocalAdmin, setIsLocalAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<AbsenceNotification[]>([]);
  const [speakUpSubmissions, setSpeakUpSubmissions] = useState<SpeakUpSubmission[]>([]);
  const [logisticsEntries, setLogisticsEntries] = useState<LogisticsEntry[]>([]);
  const [activeTab, setActiveTab] = useState<'notifications' | 'speakup' | 'logistics'>('notifications');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  
  // Universal Login State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [sessionEmail, setSessionEmail] = useState<string | null>(sessionStorage.getItem('jrgvc_admin_email'));
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; type: 'notification' | 'speakup' | 'logistics' } | null>(null);

  // Custom Report State
  const [reportRange, setReportRange] = useState({ start: '', end: '' });
  const [reportType, setReportType] = useState<'notifications' | 'speakup' | 'logistics'>('notifications');
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      // Check for local session as well
      if (localStorage.getItem('admin_session') === 'active') {
        setIsLocalAdmin(true);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user && !isLocalAdmin) return;

    const qNotifications = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'));
    const unsubscribeNotifications = onSnapshot(qNotifications, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
      })) as AbsenceNotification[];
      setNotifications(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notifications');
    });

    const qSpeakUp = query(collection(db, 'speak_up_submissions'), orderBy('submittedAt', 'desc'));
    const unsubscribeSpeakUp = onSnapshot(qSpeakUp, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        submittedAt: doc.data().submittedAt?.toDate?.()?.toISOString() || new Date().toISOString()
      })) as SpeakUpSubmission[];
      setSpeakUpSubmissions(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'speak_up_submissions');
    });

    const qLogistics = query(collection(db, 'logistics_entries'), orderBy('submittedAt', 'desc'));
    const unsubscribeLogistics = onSnapshot(qLogistics, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        submittedAt: doc.data().submittedAt?.toDate?.()?.toISOString() || new Date().toISOString()
      })) as LogisticsEntry[];
      setLogisticsEntries(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'logistics_entries');
    });

    return () => {
      unsubscribeNotifications();
      unsubscribeSpeakUp();
      unsubscribeLogistics();
    };
  }, [user, isLocalAdmin]);

  const handleUniversalLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);

    if (username === 'Admin' && password === 'JRGAdmin26') {
      try {
        await loginAnonymously();
        toast.success('Credentials verified');
      } catch (error: any) {
        console.warn('Firebase Auth failed, falling back to local session:', error.message);
        // Fallback to client-side session for any Auth error (e.g. Anonymous Auth disabled)
        setIsLocalAdmin(true);
        localStorage.setItem('admin_session', 'active');
        toast.success('Credentials verified (Local Session)');
      }
    } else {
      setLoginError('Invalid username or password');
    }
    setIsLoggingIn(false);
  };

  const handleEmailVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminEmail || !adminEmail.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }

    setIsVerifying(true);
    console.log('[Admin] Starting identity verification for:', adminEmail);
    
    try {
      // Send login notification
      const response = await fetch('/api/notify-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'login',
          data: { 
            email: adminEmail,
            timestamp: new Date().toISOString()
          }
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('[Admin] Notification failed:', errorData);
        throw new Error(errorData.error || 'Failed to send notification');
      }

      const result = await response.json();
      console.log('[Admin] Notification sent successfully:', result);

      sessionStorage.setItem('jrgvc_admin_email', adminEmail);
      setSessionEmail(adminEmail);
      toast.success('Identity verified. Welcome, Admin!');
    } catch (error: any) {
      console.error('[Admin] Verification error:', error);
      toast.error(`Verification failed: ${error.message}. Please check your connection.`);
    } finally {
      setIsVerifying(false);
    }
  };

  const filteredNotifications = notifications.filter(n => {
    const name = n.fullName || 'Anonymous';
    const email = n.email || '';
    const matchesSearch = name.toLowerCase().includes(search.toLowerCase()) || 
                         email.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'All' || n.status === filter;
    return matchesSearch && matchesFilter;
  });

  const filteredSpeakUp = speakUpSubmissions.filter(s => {
    const name = s.name || 'Anonymous';
    const message = s.message || '';
    const contact = s.contactDetails || '';
    const matchesSearch = name.toLowerCase().includes(search.toLowerCase()) || 
                         message.toLowerCase().includes(search.toLowerCase()) ||
                         contact.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'All' || s.submissionType === filter;
    return matchesSearch && matchesFilter;
  });

  const filteredLogistics = logisticsEntries.filter(l => {
    const itemName = l.itemName || '';
    const serialNumber = l.serialNumber || '';
    const description = l.itemDescription || '';
    const matchesSearch = itemName.toLowerCase().includes(search.toLowerCase()) || 
                         serialNumber.toLowerCase().includes(search.toLowerCase()) ||
                         description.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'All' || (filter === 'Damaged' ? l.isDamaged : !l.isDamaged);
    return matchesSearch && matchesFilter;
  });

  const statsData = [
    { name: 'Monthly Leave Credit', count: notifications.filter(n => n.eventToMiss === 'Monthly Leave Credit').length },
    { name: 'Personal Emergency', count: notifications.filter(n => n.eventToMiss === 'Personal Emergency').length },
    { name: 'Health/Medical Reason', count: notifications.filter(n => n.eventToMiss === 'Health/Medical Reason').length },
    { name: 'Family Concern', count: notifications.filter(n => n.eventToMiss === 'Family Concern').length },
    { name: 'Work Conflict', count: notifications.filter(n => n.eventToMiss === 'Work Conflict').length },
    { name: 'School Conflict', count: notifications.filter(n => n.eventToMiss === 'School Conflict').length },
    { name: 'Others', count: notifications.filter(n => n.eventToMiss === 'Others').length },
  ];

  const handleStatusUpdate = async (id: string, status: 'Approved' | 'Rejected') => {
    try {
      await updateNotificationStatus(id, status);
      toast.success(`Notification ${status.toLowerCase()} successfully`);
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleDeleteNotification = (id: string) => {
    setDeleteConfirm({ id, type: 'notification' });
  };

  const handleDeleteSpeakUp = (id: string) => {
    setDeleteConfirm({ id, type: 'speakup' });
  };

  const handleDeleteLogistics = (id: string) => {
    setDeleteConfirm({ id, type: 'logistics' });
  };

  const confirmDelete = async () => {
    if (!deleteConfirm) return;
    
    const { id, type } = deleteConfirm;
    setDeleteConfirm(null);

    // Find the item data before deleting
    let itemData: any = null;
    let itemType = "";

    if (type === 'notification') {
      itemData = notifications.find(n => n.id === id);
      itemType = "Absence Notification";
    } else if (type === 'speakup') {
      itemData = speakUpSubmissions.find(s => s.id === id);
      itemType = "Speak-Up Submission";
    } else {
      itemData = logisticsEntries.find(l => l.id === id);
      itemType = "Logistics Entry";
    }

    try {
      if (type === 'notification') {
        await deleteNotification(id);
        toast.success('Notification deleted');
      } else if (type === 'speakup') {
        await deleteSpeakUp(id);
        toast.success('Submission deleted');
      } else {
        await deleteLogistics(id);
        toast.success('Logistics entry deleted');
      }

      // Send deletion notification
      if (itemData) {
        fetch('/api/notify-admin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'deletion',
            data: {
              itemType,
              itemId: id,
              itemData
            }
          })
        }).catch(err => console.error('Failed to send deletion notification:', err));
      }
    } catch (error) {
      console.error(`Delete ${type} error:`, error);
      toast.error(`Failed to delete ${type}`);
    }
  };

  const exportCSV = () => {
    if (activeTab === 'notifications') {
      const headers = ['Full Name', 'Voice/Section', 'Email', 'Date of Absence', 'Event/Activity', 'Reason (If Others)', 'Status', 'Submitted At'];
      const rows = filteredNotifications.map(n => [
        n.fullName || 'N/A',
        n.voiceSection || 'N/A',
        n.email,
        n.dateOfAbsence,
        n.eventToMiss,
        n.reasonForAbsence || 'N/A',
        n.status,
        n.createdAt
      ]);
      downloadCSV(headers, rows, 'attendance_report');
    } else if (activeTab === 'speakup') {
      const headers = ['Name', 'Voice Part', 'Type', 'Message', 'Urgency', 'Wants Response', 'Contact Details', 'Feeling', 'Submitted At'];
      const rows = filteredSpeakUp.map(s => [
        s.name || 'Anonymous',
        s.voicePart || 'N/A',
        s.submissionType,
        s.message,
        s.urgency || 'N/A',
        s.wantsResponse || 'N/A',
        s.contactDetails || 'N/A',
        s.feeling || 'N/A',
        s.submittedAt
      ]);
      downloadCSV(headers, rows, 'speak_up_report');
    } else {
      const headers = ['Item Name', 'Serial No.', 'Quantity', 'Damaged', 'Description', 'Submitted At'];
      const rows = filteredLogistics.map(l => [
        l.itemName,
        l.serialNumber || 'N/A',
        l.quantity,
        l.isDamaged ? 'Yes' : 'No',
        l.itemDescription || 'N/A',
        l.submittedAt
      ]);
      downloadCSV(headers, rows, 'logistics_report');
    }
  };

  const generateCustomReport = () => {
    if (!reportRange.start || !reportRange.end) {
      toast.error('Please select a date range');
      return;
    }

    setIsGenerating(true);

    try {
      const start = new Date(reportRange.start);
      const end = new Date(reportRange.end);
      end.setHours(23, 59, 59, 999);

      if (reportType === 'notifications') {
        const filtered = notifications.filter(n => {
          const date = new Date(n.createdAt);
          return date >= start && date <= end;
        });

        if (filtered.length === 0) {
          toast.info('No notifications found for the selected range');
          return;
        }

        const headers = ['Full Name', 'Voice/Section', 'Email', 'Date of Absence', 'Event/Activity', 'Reason (If Others)', 'Status', 'Submitted At'];
        const rows = filtered.map(n => [
          n.fullName || 'N/A',
          n.voiceSection || 'N/A',
          n.email,
          n.dateOfAbsence,
          n.eventToMiss,
          n.reasonForAbsence || 'N/A',
          n.status,
          n.createdAt
        ]);
        downloadCSV(headers, rows, `custom_attendance_report_${reportRange.start}_to_${reportRange.end}`);
      } else if (reportType === 'speakup') {
        const filtered = speakUpSubmissions.filter(s => {
          const date = new Date(s.submittedAt);
          return date >= start && date <= end;
        });

        if (filtered.length === 0) {
          toast.info('No speak-up submissions found for the selected range');
          return;
        }

        const headers = ['Name', 'Voice Part', 'Type', 'Message', 'Urgency', 'Wants Response', 'Contact Details', 'Feeling', 'Submitted At'];
        const rows = filtered.map(s => [
          s.name || 'Anonymous',
          s.voicePart || 'N/A',
          s.submissionType,
          s.message,
          s.urgency || 'N/A',
          s.wantsResponse || 'N/A',
          s.contactDetails || 'N/A',
          s.feeling || 'N/A',
          s.submittedAt
        ]);
        downloadCSV(headers, rows, `custom_speak_up_report_${reportRange.start}_to_${reportRange.end}`);
      } else {
        const filtered = logisticsEntries.filter(l => {
          const date = new Date(l.submittedAt);
          return date >= start && date <= end;
        });

        if (filtered.length === 0) {
          toast.info('No logistics entries found for the selected range');
          return;
        }

        const headers = ['Item Name', 'Serial No.', 'Quantity', 'Damaged', 'Description', 'Submitted At'];
        const rows = filtered.map(l => [
          l.itemName,
          l.serialNumber || 'N/A',
          l.quantity,
          l.isDamaged ? 'Yes' : 'No',
          l.itemDescription || 'N/A',
          l.submittedAt
        ]);
        downloadCSV(headers, rows, `custom_logistics_report_${reportRange.start}_to_${reportRange.end}`);
      }
      toast.success('Custom report generated!');
    } catch (error) {
      console.error('Report generation error:', error);
      toast.error('Failed to generate report');
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadCSV = (headers: string[], rows: any[][], filename: string) => {
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${filename}_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleLogout = async () => {
    await logout();
    setIsLocalAdmin(false);
    localStorage.removeItem('admin_session');
    sessionStorage.removeItem('jrgvc_admin_email');
    setSessionEmail(null);
    toast.success('Logged out');
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-zinc-900/10 border-t-zinc-900 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user && !isLocalAdmin) {
    return (
      <div className="max-w-md mx-auto py-20 space-y-8">
        <div className="text-center space-y-2">
          <div className="p-4 bg-primary rounded-3xl w-fit mx-auto mb-4">
            <Lock className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-zinc-900">Admin Login</h1>
          <p className="text-zinc-500 font-medium">Enter universal credentials to manage records</p>
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-8 shadow-sm space-y-6"
        >
          <form onSubmit={handleUniversalLogin} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-bold text-zinc-700">Username</label>
              <input 
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all text-zinc-900 placeholder-zinc-400"
                placeholder="Enter username"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-zinc-700">Password</label>
              <input 
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all text-zinc-900 placeholder-zinc-400"
                placeholder="Enter password"
                required
              />
            </div>

            {loginError && (
              <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-xl text-xs font-bold">
                <AlertCircle className="w-4 h-4" />
                <span>{loginError}</span>
              </div>
            )}

            <button 
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-4 bg-primary text-white font-bold rounded-2xl hover:bg-primary/90 transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-primary/20"
            >
              {isLoggingIn ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  Login to Dashboard
                </>
              )}
            </button>
          </form>

          <p className="text-xs text-center text-zinc-400">
            Access is restricted to authorized administrators.
          </p>
        </motion.div>
      </div>
    );
  }

  // Identity Verification Modal (Post-Login)
  if (!sessionEmail) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-900/60 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-2xl max-w-md w-full space-y-8 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <Mail className="w-32 h-32 text-primary" />
          </div>

          <div className="space-y-4 relative z-10">
            <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center">
              <Mail className="w-8 h-8 text-primary" />
            </div>
            <div className="space-y-2">
              <h2 className="text-3xl font-bold text-zinc-900 tracking-tight">Identity Verification</h2>
              <p className="text-zinc-500 font-medium leading-relaxed">
                Credentials verified. Please enter your email to complete the login process and notify the board.
              </p>
            </div>
          </div>

          <form onSubmit={handleEmailVerification} className="space-y-6 relative z-10">
            <div className="space-y-2">
              <label className="text-sm font-bold text-zinc-700 ml-1">Admin Email Address</label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full px-6 py-4 bg-zinc-50 border border-zinc-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-zinc-900 font-medium"
              />
            </div>
            <button
              type="submit"
              disabled={isVerifying}
              className="w-full py-4 bg-primary text-white font-bold rounded-2xl hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2 group disabled:opacity-50"
            >
              {isVerifying ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Confirm Identity
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>
        </motion.div>
      </div>
    );
  }


  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-4xl font-bold tracking-tight text-zinc-900">Admin Dashboard</h1>
          <p className="text-zinc-500 font-medium">Manage and monitor attendance notifications</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={exportCSV}
            className="px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-sm font-bold text-zinc-700 hover:border-primary transition-all flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button 
            onClick={handleLogout}
            className="px-4 py-2.5 bg-zinc-100 text-zinc-900 rounded-xl text-sm font-bold hover:bg-zinc-200 transition-all"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 p-1 bg-zinc-100 rounded-2xl w-fit">
        <button
          onClick={() => { setActiveTab('notifications'); setFilter('All'); setSearch(''); }}
          className={cn(
            "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all",
            activeTab === 'notifications' ? "bg-white text-primary shadow-sm" : "text-zinc-500 hover:text-primary"
          )}
        >
          <ClipboardCheck className="w-4 h-4" />
          Absence Notifications
        </button>
        <button
          onClick={() => { setActiveTab('speakup'); setFilter('All'); setSearch(''); }}
          className={cn(
            "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all",
            activeTab === 'speakup' ? "bg-white text-primary shadow-sm" : "text-zinc-500 hover:text-primary"
          )}
        >
          <MessageSquare className="w-4 h-4" />
          Speak-Up Space
        </button>
        <button
          onClick={() => { setActiveTab('logistics'); setFilter('All'); setSearch(''); }}
          className={cn(
            "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all",
            activeTab === 'logistics' ? "bg-white text-primary shadow-sm" : "text-zinc-500 hover:text-primary"
          )}
        >
          <Package className="w-4 h-4" />
          Logistics Hub
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {activeTab === 'notifications' ? (
          <>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <Users className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Total Notifications</p>
                <p className="text-3xl font-bold text-zinc-900">{notifications.length}</p>
              </div>
            </div>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <Clock className="w-6 h-6 text-primary" />
                </div>
                <span className="text-xs font-bold text-accent bg-accent/10 px-2 py-1 rounded-full">
                  {notifications.filter(n => n.status === 'Pending').length} Pending
                </span>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Pending Review</p>
                <p className="text-3xl font-bold text-zinc-900">
                  {notifications.filter(n => n.status === 'Pending').length}
                </p>
              </div>
            </div>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <BarChart3 className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Approval Rate</p>
                <p className="text-3xl font-bold text-zinc-900">
                  {notifications.length > 0 
                    ? ((notifications.filter(n => n.status === 'Approved').length / notifications.length) * 100).toFixed(1)
                    : '0.0'}%
                </p>
              </div>
            </div>
          </>
        ) : activeTab === 'speakup' ? (
          <>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <MessageSquare className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Total Submissions</p>
                <p className="text-3xl font-bold text-zinc-900">{speakUpSubmissions.length}</p>
              </div>
            </div>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <AlertTriangle className="w-6 h-6 text-primary" />
                </div>
                <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-1 rounded-full">
                  {speakUpSubmissions.filter(s => s.urgency === 'Urgent').length} Urgent
                </span>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Urgent Matters</p>
                <p className="text-3xl font-bold text-zinc-900">
                  {speakUpSubmissions.filter(s => s.urgency === 'Urgent').length}
                </p>
              </div>
            </div>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <Flag className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Response Requested</p>
                <p className="text-3xl font-bold text-zinc-900">
                  {speakUpSubmissions.filter(s => s.wantsResponse === 'Yes, please contact me').length}
                </p>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <Package className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Total Items</p>
                <p className="text-3xl font-bold text-zinc-900">{logisticsEntries.length}</p>
              </div>
            </div>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <AlertTriangle className="w-6 h-6 text-primary" />
                </div>
                <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-full">
                  {logisticsEntries.filter(l => l.isDamaged).length} Damaged
                </span>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Damaged Items</p>
                <p className="text-3xl font-bold text-zinc-900">
                  {logisticsEntries.filter(l => l.isDamaged).length}
                </p>
              </div>
            </div>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <Layers className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Total Quantity</p>
                <p className="text-3xl font-bold text-zinc-900">
                  {logisticsEntries.reduce((acc, curr) => acc + curr.quantity, 0)}
                </p>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-zinc-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input 
                  type="text"
                  placeholder={activeTab === 'notifications' ? "Search by name or email..." : "Search by name or message..."}
                  className="w-full pl-10 pr-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all text-zinc-900 placeholder-zinc-400"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-zinc-400" />
                <select 
                  className="bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-sm font-medium focus:outline-none text-zinc-900"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  {activeTab === 'notifications' ? (
                    <>
                      <option value="All">All Status</option>
                      <option value="Pending">Pending</option>
                      <option value="Approved">Approved</option>
                      <option value="Rejected">Rejected</option>
                    </>
                  ) : activeTab === 'speakup' ? (
                    <>
                      <option value="All">All Types</option>
                      <option value="Feedback">Feedback</option>
                      <option value="Suggestion">Suggestion</option>
                      <option value="Concern">Concern</option>
                      <option value="Complaint">Complaint</option>
                    </>
                  ) : (
                    <>
                      <option value="All">All Items</option>
                      <option value="Damaged">Damaged</option>
                      <option value="Good Condition">Good Condition</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              {activeTab === 'notifications' ? (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-50/50">
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Member</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Date</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Event/Activity</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {filteredNotifications.map((notif) => (
                      <tr key={notif.id} className="hover:bg-zinc-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-zinc-900">{notif.fullName || 'Anonymous'}</span>
                            <span className="text-xs text-zinc-500">{notif.voiceSection ? `${notif.voiceSection} • ` : ''}{notif.email}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-sm text-zinc-600 font-medium">
                            <CalendarIcon className="w-4 h-4 text-zinc-400" />
                            {format(new Date(notif.dateOfAbsence), 'MMM dd, yyyy')}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-semibold text-zinc-700">{notif.eventToMiss}</span>
                            {notif.reasonForAbsence && (
                              <span className="text-xs text-zinc-500 truncate max-w-[200px]">{notif.reasonForAbsence}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold",
                            notif.status === 'Approved' && "bg-green-50 text-green-700",
                            notif.status === 'Pending' && "bg-amber-50 text-amber-700",
                            notif.status === 'Rejected' && "bg-red-50 text-red-700"
                          )}>
                            {notif.status === 'Approved' && <CheckCircle2 className="w-3 h-3" />}
                            {notif.status === 'Pending' && <Clock className="w-3 h-3" />}
                            {notif.status === 'Rejected' && <XCircle className="w-3 h-3" />}
                            {notif.status}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => handleStatusUpdate(notif.id, 'Approved')}
                              disabled={notif.status === 'Approved'}
                              className="p-2 hover:bg-zinc-100 rounded-lg transition-colors text-zinc-400 hover:text-green-600 disabled:opacity-30"
                              title="Approve"
                            >
                              <CheckCircle2 className="w-5 h-5" />
                            </button>
                            <button 
                              onClick={() => handleStatusUpdate(notif.id, 'Rejected')}
                              disabled={notif.status === 'Rejected'}
                              className="p-2 hover:bg-zinc-100 rounded-lg transition-colors text-zinc-400 hover:text-red-600 disabled:opacity-30"
                              title="Reject"
                            >
                              <XCircle className="w-5 h-5" />
                            </button>
                            <button 
                              onClick={() => handleDeleteNotification(notif.id)}
                              className="p-2 hover:bg-zinc-100 rounded-lg transition-colors text-zinc-400 hover:text-red-600"
                              title="Delete"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredNotifications.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-zinc-500 font-medium">
                          No notifications found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              ) : activeTab === 'speakup' ? (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-50/50">
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Member</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Type</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Message</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Urgency</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Feeling</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {filteredSpeakUp.map((sub) => (
                      <tr key={sub.id} className="hover:bg-zinc-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-zinc-900">{sub.name || 'Anonymous'}</span>
                            <span className="text-xs text-zinc-500">{sub.voicePart || 'N/A'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            "px-2 py-1 rounded-lg text-xs font-bold",
                            sub.submissionType === 'Feedback' && "bg-blue-50 text-blue-700",
                            sub.submissionType === 'Suggestion' && "bg-green-50 text-green-700",
                            sub.submissionType === 'Concern' && "bg-amber-50 text-amber-700",
                            sub.submissionType === 'Complaint' && "bg-red-50 text-red-700"
                          )}>
                            {sub.submissionType}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="max-w-[300px]">
                            <p className="text-sm text-zinc-700 line-clamp-2">{sub.message}</p>
                            {sub.wantsResponse === 'Yes, please contact me' && (
                              <span className="text-[10px] font-bold text-zinc-400 uppercase mt-1 block">
                                Response Requested: {sub.contactDetails}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            "text-xs font-bold",
                            sub.urgency === 'Urgent' ? "text-red-600" : "text-zinc-500"
                          )}>
                            {sub.urgency}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          {sub.feeling === 'Good' && <Smile className="w-5 h-5 text-green-500" />}
                          {sub.feeling === 'Neutral' && <Meh className="w-5 h-5 text-zinc-400" />}
                          {sub.feeling === 'Concerned' && <Meh className="w-5 h-5 text-amber-500" />}
                          {sub.feeling === 'Frustrated' && <Frown className="w-5 h-5 text-red-500" />}
                        </td>
                        <td className="px-6 py-4">
                          <button 
                            onClick={() => handleDeleteSpeakUp(sub.id)}
                            className="p-2 hover:bg-zinc-100 rounded-lg transition-colors text-zinc-400 hover:text-red-600"
                            title="Delete"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredSpeakUp.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-zinc-500 font-medium">
                          No submissions found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-50/50">
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Submission Date</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Item Name</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Serial No.</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Quantity</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Damaged</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Description</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {filteredLogistics.map((item) => (
                      <tr key={item.id} className="hover:bg-zinc-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-sm text-zinc-600 font-medium">
                            <Clock className="w-4 h-4 text-zinc-400" />
                            {format(new Date(item.submittedAt), 'MMM dd, yyyy HH:mm')}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-bold text-zinc-900">{item.itemName}</span>
                        </td>
                        <td className="px-6 py-4 text-sm text-zinc-600 font-medium">
                          {item.serialNumber || 'N/A'}
                        </td>
                        <td className="px-6 py-4 text-sm text-zinc-600 font-bold">
                          {item.quantity}
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            "px-2 py-1 rounded-lg text-xs font-bold",
                            item.isDamaged ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
                          )}>
                            {item.isDamaged ? 'Yes' : 'No'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="max-w-[200px]">
                            <p className="text-sm text-zinc-600 font-medium line-clamp-2" title={item.itemDescription}>
                              {item.itemDescription || 'N/A'}
                            </p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <button 
                            onClick={() => handleDeleteLogistics(item.id)}
                            className="p-2 hover:bg-zinc-100 rounded-lg transition-colors text-zinc-400 hover:text-red-600"
                            title="Delete"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredLogistics.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-6 py-12 text-center text-zinc-500 font-medium">
                          No logistics entries found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>


        <div className="space-y-6">
          <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-6">
            <h3 className="text-lg font-bold text-zinc-900">
              {activeTab === 'notifications' ? 'Reason Distribution' : 'Submission Types'}
            </h3>
            <div className="h-[300px] w-full min-h-[300px]">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart 
                  data={activeTab === 'notifications' ? statsData : activeTab === 'speakup' ? [
                    { name: 'Feedback', count: speakUpSubmissions.filter(s => s.submissionType === 'Feedback').length },
                    { name: 'Suggestion', count: speakUpSubmissions.filter(s => s.submissionType === 'Suggestion').length },
                    { name: 'Concern', count: speakUpSubmissions.filter(s => s.submissionType === 'Concern').length },
                    { name: 'Complaint', count: speakUpSubmissions.filter(s => s.submissionType === 'Complaint').length },
                  ] : [
                    { name: 'Good Condition', count: logisticsEntries.filter(l => !l.isDamaged).length },
                    { name: 'Damaged', count: logisticsEntries.filter(l => l.isDamaged).length },
                  ]} 
                  layout="vertical" 
                  margin={{ left: -20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f4f4f5" />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false}
                    tick={{ fontSize: 12, fontWeight: 600, fill: '#71717a' }}
                  />
                  <Tooltip 
                    cursor={{ fill: '#f4f4f5' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', backgroundColor: '#000000', color: '#f4f4f5' }}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={20}>
                    {(activeTab === 'notifications' ? statsData : activeTab === 'speakup' ? [
                      { name: 'Feedback', count: 0 },
                      { name: 'Suggestion', count: 0 },
                      { name: 'Concern', count: 0 },
                      { name: 'Complaint', count: 0 },
                    ] : [
                      { name: 'Good Condition', count: 0 },
                      { name: 'Damaged', count: 0 },
                    ]).map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={activeTab === 'notifications' 
                          ? REASON_COLORS[entry.name as keyof typeof REASON_COLORS]
                          : activeTab === 'speakup'
                            ? ['#1e3a8a', '#d4af37', '#3b82f6', '#f59e0b'][index % 4]
                            : ['#10b981', '#ef4444'][index % 2]
                        } 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-primary rounded-3xl p-6 text-white space-y-4 relative overflow-hidden group shadow-lg shadow-primary/20">
            <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white/5 rounded-full group-hover:scale-150 transition-transform duration-700" />
            <h3 className="text-lg font-bold">Quick Export</h3>
            <p className="text-white/70 text-sm leading-relaxed">
              Generate a detailed report of all {activeTab === 'notifications' ? 'attendance notifications' : activeTab === 'speakup' ? 'speak-up submissions' : 'logistics entries'} for the current month in CSV format.
            </p>
            <button 
              onClick={exportCSV}
              className="w-full py-3 bg-white text-primary font-bold rounded-xl hover:bg-zinc-100 transition-colors flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download Report
            </button>
          </div>

          <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-6">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-primary/10 rounded-xl">
                <BarChart3 className="w-4 h-4 text-primary" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900">Custom Reports</h3>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Data Type</label>
                <div className="flex p-1 bg-zinc-100 rounded-xl">
                  <button
                    onClick={() => setReportType('notifications')}
                    className={cn(
                      "flex-1 py-2 text-xs font-bold rounded-lg transition-all",
                      reportType === 'notifications' ? "bg-white text-primary shadow-sm" : "text-zinc-500"
                    )}
                  >
                    Absence
                  </button>
                  <button
                    onClick={() => setReportType('speakup')}
                    className={cn(
                      "flex-1 py-2 text-xs font-bold rounded-lg transition-all",
                      reportType === 'speakup' ? "bg-white text-primary shadow-sm" : "text-zinc-500"
                    )}
                  >
                    Speak-Up
                  </button>
                  <button
                    onClick={() => setReportType('logistics')}
                    className={cn(
                      "flex-1 py-2 text-xs font-bold rounded-lg transition-all",
                      reportType === 'logistics' ? "bg-white text-primary shadow-sm" : "text-zinc-500"
                    )}
                  >
                    Logistics
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Start Date</label>
                  <input 
                    type="date"
                    value={reportRange.start}
                    onChange={(e) => setReportRange(prev => ({ ...prev, start: e.target.value }))}
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/10 text-zinc-900"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">End Date</label>
                  <input 
                    type="date"
                    value={reportRange.end}
                    onChange={(e) => setReportRange(prev => ({ ...prev, end: e.target.value }))}
                    className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-primary/10 text-zinc-900"
                  />
                </div>
              </div>

              <button 
                onClick={generateCustomReport}
                disabled={isGenerating}
                className="w-full py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-primary/20"
              >
                {isGenerating ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    Generate Report
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {deleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeleteConfirm(null)}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl space-y-6"
            >
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="p-4 bg-red-50 rounded-full">
                  <AlertTriangle className="w-8 h-8 text-red-600" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-zinc-900">Confirm Deletion</h3>
                  <p className="text-zinc-500 text-sm leading-relaxed">
                    Are you sure you want to delete this {deleteConfirm.type === 'notification' ? 'absence notification' : deleteConfirm.type === 'speakup' ? 'speak-up submission' : 'logistics entry'}? This action cannot be undone.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 py-3 px-4 bg-zinc-100 text-zinc-900 font-bold rounded-2xl hover:bg-zinc-200 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="flex-1 py-3 px-4 bg-red-600 text-white font-bold rounded-2xl hover:bg-red-700 transition-all shadow-lg shadow-red-600/20"
                >
                  Delete Permanently
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
