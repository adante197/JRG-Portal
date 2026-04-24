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
  Send,
  ArrowRight,
  History,
  Eye,
  Truck,
  Plus,
  Minus,
  Save,
  Megaphone,
  Bell,
  BellOff,
  Info,
  Loader2,
  Music,
  Award,
  Shirt,
  Scissors,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight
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
import * as XLSX from 'xlsx';
import { AbsenceNotification, SpeakUpSubmission, LogisticsEntry, AuditLog, AssignmentPanel, AssignmentRow, Announcement, Member, OOTDConfig, CostumeRequest } from '../types';
import { auth, db, logout, updateNotificationStatus, deleteNotification, deleteSpeakUp, deleteLogistics, handleFirestoreError, OperationType, loginAnonymously, logAuditAction, bulkUpdateNotificationStatus, bulkDeleteNotifications, updateAssignmentPanel, updateAnnouncement, bulkUpdateMemberCredits, updateOOTD, deleteCostumeRequest, updateCostumeRequestStatus } from '../lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, orderBy, onSnapshot, Timestamp, doc } from 'firebase/firestore';
import { cn } from '../lib/utils';
import { toast } from 'sonner';

const REASON_COLORS = {
  'Monthly Leave Credits': '#1e3a8a', // Primary Blue
  'Personal Emergency': '#d4af37', // Accent Gold
  'Health/Medical Reason': '#ef4444', // Keep Red for health
  'Family Concern': '#3b82f6', // Lighter Blue
  'Work Conflict': '#f59e0b', // Lighter Gold
  'School Conflict': '#6366f1'
};

export default function Admin() {
  const [user, setUser] = useState<User | null>(null);
  const [isLocalAdmin, setIsLocalAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<AbsenceNotification[]>([]);
  const [speakUpSubmissions, setSpeakUpSubmissions] = useState<SpeakUpSubmission[]>([]);
  const [logisticsEntries, setLogisticsEntries] = useState<LogisticsEntry[]>([]);
  const [costumeRequests, setCostumeRequests] = useState<CostumeRequest[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [activeTab, setActiveTab] = useState<'notifications' | 'speakup' | 'logistics' | 'audit' | 'assignments' | 'announcements' | 'members' | 'ootd' | 'costumerequests'>('notifications');
  const [members, setMembers] = useState<Member[]>([]);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [isUpdatingMember, setIsUpdatingMember] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  
  // Pagination State for Notifications
  const [notifPage, setNotifPage] = useState(1);
  const [notifItemsPerPage] = useState(10);
  const [notifSortOrder, setNotifSortOrder] = useState<'asc' | 'desc'>('desc');
  
  // Universal Login State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [adminEmail, setAdminEmail] = useState(localStorage.getItem('jrgvc_admin_email') || '');
  const [sessionEmail, setSessionEmail] = useState<string | null>(localStorage.getItem('jrgvc_admin_email'));
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; type: 'notification' | 'speakup' | 'logistics' | 'member' } | null>(null);
  const [reviewingNotification, setReviewingNotification] = useState<{ id: string; status: 'Approved' | 'Rejected'; notification: AbsenceNotification } | null>(null);
  const [viewingNotification, setViewingNotification] = useState<AbsenceNotification | null>(null);
  const [viewingSpeakUp, setViewingSpeakUp] = useState<SpeakUpSubmission | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [adminRemarks, setAdminRemarks] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [newMember, setNewMember] = useState<Partial<Member>>({
    fullName: '',
    email: '',
    voiceGroup: 'Soprano',
    role: 'Regular',
    leaveCredits: 0
  });

  // Bulk Edit Credits State
  const [bulkCreditAdjustment, setBulkCreditAdjustment] = useState<number>(1);
  const [bulkCreditMode, setBulkCreditMode] = useState<'add' | 'set'>('add');
  const [showBulkCreditModal, setShowBulkCreditModal] = useState(false);
  const [isBulkUpdatingCredits, setIsBulkUpdatingCredits] = useState(false);

  // Assignment Panel State
  const [assignmentData, setAssignmentData] = useState<Partial<AssignmentPanel>>({
    venue: '',
    callTime: '',
    moveOutTime: '',
    date: '',
    pickup: '',
    goingTo: [{ person: '', item: '' }],
    goingBack: [{ person: '', item: '' }]
  });
  const [isSavingAssignment, setIsSavingAssignment] = useState(false);

  // Announcement State
  const [announcementData, setAnnouncementData] = useState<Partial<Announcement>>({
    enabled: false,
    message: '',
    priority: 'info',
    size: 'medium',
    startDate: '',
    endDate: ''
  });
  const [isSavingAnnouncement, setIsSavingAnnouncement] = useState(false);
  
  // OOTD State
  const [ootdData, setOotdData] = useState<Partial<OOTDConfig>>({
    enabled: false,
    boysImage: '',
    girlsImage: '',
    description: ''
  });
  const [isSavingOOTD, setIsSavingOOTD] = useState(false);

  const ITEM_OPTIONS = [
    'Piano',
    'Piano Stand',
    'Music Stand',
    'Speaker',
    'Tripod for Docu',
    'Extension wire'
  ];

  const NAME_OPTIONS = [
    'Takashi', 'Dugz', 'Jacob', 'Jerome', 'Scott', 'Vince', 'Marty', 'Guti',
    'Jayford', 'Rovic', 'Jhon', 'Rondoe', 'Kirby', 'Kaine', 'Rey', 'Wilson',
    'Val', 'Mark'
  ];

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
    
    const qCostume = query(collection(db, 'costume_requests'), orderBy('submittedAt', 'desc'));
    const unsubscribeCostume = onSnapshot(qCostume, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        submittedAt: doc.data().submittedAt?.toDate?.()?.toISOString() || new Date().toISOString()
      })) as CostumeRequest[];
      setCostumeRequests(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'costume_requests');
    });

    const qAuditLogs = query(collection(db, 'audit_logs'), orderBy('timestamp', 'desc'));
    const unsubscribeAuditLogs = onSnapshot(qAuditLogs, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate?.()?.toISOString() || new Date().toISOString()
      })) as AuditLog[];
      setAuditLogs(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'audit_logs');
    });

    const unsubscribeAssignment = onSnapshot(doc(db, 'assignments', 'current'), (doc) => {
      if (doc.exists()) {
        setAssignmentData(doc.data() as AssignmentPanel);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'assignments/current');
    });

    const unsubscribeAnnouncement = onSnapshot(doc(db, 'announcements', 'current'), (doc) => {
      if (doc.exists()) {
        setAnnouncementData(doc.data() as Announcement);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'announcements/current');
    });

    const unsubscribeOOTD = onSnapshot(doc(db, 'settings', 'ootd'), (doc) => {
      if (doc.exists()) {
        setOotdData(doc.data() as OOTDConfig);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'settings/ootd');
    });

    const qMembers = query(collection(db, 'members'), orderBy('fullName', 'asc'));
    const unsubscribeMembers = onSnapshot(qMembers, (snapshot) => {
      const allData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Member[];
      
      // Deduplicate by email just in case
      const uniqueData: Member[] = [];
      const seenEmails = new Set();
      
      allData.forEach(member => {
        const email = member.email?.toLowerCase().trim();
        if (email && !seenEmails.has(email)) {
          seenEmails.add(email);
          uniqueData.push(member);
        } else if (!email) {
          uniqueData.push(member);
        }
      });
      
      setMembers(uniqueData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'members');
    });

    return () => {
      unsubscribeNotifications();
      unsubscribeSpeakUp();
      unsubscribeLogistics();
      unsubscribeCostume();
      unsubscribeAuditLogs();
      unsubscribeAssignment();
      unsubscribeAnnouncement();
      unsubscribeOOTD();
      unsubscribeMembers();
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
        const message = error.message === 'Failed to fetch' 
          ? 'Network error: Please check your internet connection.' 
          : error.message;
        // Fallback to client-side session for any Auth error (e.g. Anonymous Auth disabled)
        setIsLocalAdmin(true);
        localStorage.setItem('admin_session', 'active');
        toast.success(`Credentials verified (Local Session). ${message}`);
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

      localStorage.setItem('jrgvc_admin_email', adminEmail);
      setSessionEmail(adminEmail);
      toast.success('Identity verified. Welcome, Admin!');
    } catch (error: any) {
      console.error('[Admin] Verification error:', error);
      const message = error.message === 'Failed to fetch' 
        ? 'Network error: Please check your internet connection.' 
        : error.message;
      toast.error(`Verification failed: ${message}`);
    } finally {
      setIsVerifying(false);
    }
  };

  const filteredNotifications = notifications
    .filter(n => {
      const searchTerms = search.toLowerCase().split(' ').filter(term => term.length > 0);
      if (searchTerms.length === 0) return filter === 'All' || n.status === filter;

      const searchableText = [
        n.fullName || 'Anonymous',
        n.email || '',
        n.voiceSection || '',
        n.eventToMiss || '',
        n.reasonForAbsence || '',
        n.status || '',
        n.dateOfAbsence || '',
        n.adminRemarks || ''
      ].join(' ').toLowerCase();

      const matchesSearch = searchTerms.every(term => searchableText.includes(term));
      const matchesFilter = filter === 'All' || n.status === filter;
      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => {
      const dateA = new Date(a.dateOfAbsence).getTime();
      const dateB = new Date(b.dateOfAbsence).getTime();
      return notifSortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    });

  const totalNotifPages = Math.ceil(filteredNotifications.length / notifItemsPerPage);
  const paginatedNotifications = filteredNotifications.slice(
    (notifPage - 1) * notifItemsPerPage,
    notifPage * notifItemsPerPage
  );

  const filteredSpeakUp = speakUpSubmissions.filter(s => {
    const searchTerms = search.toLowerCase().split(' ').filter(term => term.length > 0);
    if (searchTerms.length === 0) return filter === 'All' || s.submissionType === filter;

    const searchableText = [
      s.name || 'Anonymous',
      s.message || '',
      s.contactDetails || '',
      s.submissionType || '',
      s.urgency || '',
      s.wantsResponse || '',
      s.feeling || ''
    ].join(' ').toLowerCase();

    const matchesSearch = searchTerms.every(term => searchableText.includes(term));
    const matchesFilter = filter === 'All' || s.submissionType === filter;
    return matchesSearch && matchesFilter;
  });

  const filteredLogistics = logisticsEntries.filter(l => {
    const searchTerms = search.toLowerCase().split(' ').filter(term => term.length > 0);
    if (searchTerms.length === 0) return filter === 'All' || (filter === 'Damaged' ? l.isDamaged : !l.isDamaged);

    const searchableText = [
      l.itemName || '',
      l.serialNumber || '',
      l.itemDescription || '',
      l.isDamaged ? 'damaged' : 'good condition'
    ].join(' ').toLowerCase();

    const matchesSearch = searchTerms.every(term => searchableText.includes(term));
    const matchesFilter = filter === 'All' || (filter === 'Damaged' ? l.isDamaged : !l.isDamaged);
    return matchesSearch && matchesFilter;
  });

  const filteredCostumeRequests = costumeRequests.filter(c => {
    const searchTerms = search.toLowerCase().split(' ').filter(term => term.length > 0);
    if (searchTerms.length === 0) return filter === 'All' || c.status === filter;

    const searchableText = [
      c.fullName || '',
      c.email || '',
      c.voiceSection || '',
      c.eventName || '',
      c.eventType || '',
      c.category || '',
      c.costumeNeeds || '',
      c.status || ''
    ].join(' ').toLowerCase();

    const matchesSearch = searchTerms.every(term => searchableText.includes(term));
    const matchesFilter = filter === 'All' || c.status === filter;
    return matchesSearch && matchesFilter;
  });

  const filteredAuditLogs = auditLogs.filter(log => {
    const searchTerms = search.toLowerCase().split(' ').filter(term => term.length > 0);
    if (searchTerms.length === 0) return true;

    const searchableText = [
      log.action || '',
      log.adminEmail || '',
      log.targetId || '',
      log.targetCollection || '',
      format(new Date(log.timestamp), 'yyyy-MM-dd HH:mm:ss')
    ].join(' ').toLowerCase();

    const matchesSearch = searchTerms.every(term => searchableText.includes(term));
    return matchesSearch;
  });

  const filteredMembers = members.filter(m => {
    const searchTerms = search.toLowerCase().split(' ').filter(term => term.length > 0);
    const matchesFilter = filter === 'All' || m.voiceGroup === filter;
    
    if (searchTerms.length === 0) return matchesFilter;

    const searchableText = [
      m.fullName || '',
      m.email || '',
      m.voiceGroup || '',
      m.role || ''
    ].join(' ').toLowerCase();

    const matchesSearch = searchTerms.every(term => searchableText.includes(term));
    return matchesSearch && matchesFilter;
  });

  const statsData = [
    { name: 'Monthly Leave Credits', count: notifications.filter(n => n.reasonForAbsence === 'Monthly Leave Credits').length },
    { name: 'Personal Emergency', count: notifications.filter(n => n.reasonForAbsence === 'Personal Emergency').length },
    { name: 'Health/Medical Reason', count: notifications.filter(n => n.reasonForAbsence === 'Health/Medical Reason').length },
    { name: 'Family Concern', count: notifications.filter(n => n.reasonForAbsence === 'Family Concern').length },
    { name: 'Work Conflict', count: notifications.filter(n => n.reasonForAbsence === 'Work Conflict').length },
    { name: 'School Conflict', count: notifications.filter(n => n.reasonForAbsence === 'School Conflict').length },
  ];

  useEffect(() => {
    setSelectedIds([]);
    setNotifPage(1);
  }, [activeTab, filter, search]);

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      if (activeTab === 'notifications') {
        setSelectedIds(filteredNotifications.map(n => n.id));
      } else if (activeTab === 'members') {
        setSelectedIds(filteredMembers.map(m => m.id));
      }
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectId = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleBulkStatusUpdate = async (status: 'Approved' | 'Rejected') => {
    if (selectedIds.length === 0) return;
    
    setIsUpdatingStatus(true);
    try {
      await bulkUpdateNotificationStatus(selectedIds, status, "Bulk processed by admin");
      toast.success(`Successfully ${status.toLowerCase()} ${selectedIds.length} notifications`);
      
      // Log the action
      if (sessionEmail || user) {
        logAuditAction({
          adminEmail: sessionEmail || user?.email || 'Unknown',
          adminUid: user?.uid || 'local-session',
          action: `Bulk ${status.toLowerCase()} notifications`,
          details: { count: selectedIds.length, ids: selectedIds }
        });
      }
      
      setSelectedIds([]);
    } catch (error) {
      toast.error('Failed to update notifications');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleBulkCostumeStatusUpdate = async (status: 'Approved' | 'Rejected') => {
    if (selectedIds.length === 0) return;
    
    setIsUpdatingStatus(true);
    try {
      await Promise.all(selectedIds.map(id => updateCostumeRequestStatus(id, status)));
      toast.success(`Successfully ${status.toLowerCase()} ${selectedIds.length} costume requests`);
      
      if (sessionEmail || user) {
        logAuditAction({
          adminEmail: sessionEmail || user?.email || 'Unknown',
          adminUid: user?.uid || 'local-session',
          action: `Bulk ${status.toLowerCase()} costume requests`,
          details: { count: selectedIds.length, ids: selectedIds }
        });
      }
      
      setSelectedIds([]);
    } catch (error) {
      toast.error('Failed to update costume requests');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleBulkCreditUpdate = async () => {
    if (selectedIds.length === 0) return;
    
    setIsBulkUpdatingCredits(true);
    try {
      await bulkUpdateMemberCredits(selectedIds, bulkCreditAdjustment, bulkCreditMode);
      toast.success(`Successfully updated credits for ${selectedIds.length} members`);
      
      // Log the action
      if (sessionEmail || user) {
        logAuditAction({
          adminEmail: sessionEmail || user?.email || 'Unknown',
          adminUid: user?.uid || 'local-session',
          action: 'Bulk credit adjustment',
          details: { count: selectedIds.length, adjustment: bulkCreditAdjustment, mode: bulkCreditMode, ids: selectedIds }
        });
      }
      
      setSelectedIds([]);
      setShowBulkCreditModal(false);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update credits');
    } finally {
      setIsBulkUpdatingCredits(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`Are you sure you want to delete ${selectedIds.length} notifications?`)) return;

    try {
      await bulkDeleteNotifications(selectedIds);
      toast.success(`Successfully deleted ${selectedIds.length} notifications`);
      
      // Log the action
      if (sessionEmail || user) {
        logAuditAction({
          adminEmail: sessionEmail || user?.email || 'Unknown',
          adminUid: user?.uid || 'local-session',
          action: `Bulk deleted notifications`,
          details: { count: selectedIds.length, ids: selectedIds }
        });
      }
      
      setSelectedIds([]);
    } catch (error) {
      toast.error('Failed to delete notifications');
    }
  };

  const handleAssignmentSave = async () => {
    setIsSavingAssignment(true);
    try {
      await updateAssignmentPanel(assignmentData);
      toast.success('Assignment panel updated successfully');
      
      if (sessionEmail || user) {
        logAuditAction({
          adminEmail: sessionEmail || user?.email || 'Unknown',
          adminUid: user?.uid || 'local-session',
          action: 'Updated Assignment Panel',
          details: { venue: assignmentData.venue }
        });
      }
    } catch (error) {
      toast.error('Failed to update assignment panel');
    } finally {
      setIsSavingAssignment(false);
    }
  };

  const handleAnnouncementSave = async () => {
    setIsSavingAnnouncement(true);
    try {
      await updateAnnouncement(announcementData);
      toast.success('Announcement updated successfully');
      
      if (sessionEmail || user) {
        logAuditAction({
          adminEmail: sessionEmail || user?.email || 'Unknown',
          adminUid: user?.uid || 'local-session',
          action: 'Updated Global Announcement',
          details: { enabled: announcementData.enabled, priority: announcementData.priority }
        });
      }
    } catch (error) {
      toast.error('Failed to update announcement');
    } finally {
      setIsSavingAnnouncement(false);
    }
  };

  const handleOOTDSave = async () => {
    setIsSavingOOTD(true);
    try {
      await updateOOTD(ootdData);
      toast.success('OOTD settings updated successfully');
      
      if (sessionEmail || user) {
        logAuditAction({
          adminEmail: sessionEmail || user?.email || 'Unknown',
          adminUid: user?.uid || 'local-session',
          action: 'Updated OOTD Settings',
          details: { enabled: ootdData.enabled }
        });
      }
    } catch (error) {
      toast.error('Failed to update OOTD settings');
    } finally {
      setIsSavingOOTD(false);
    }
  };

  const handleImageDrop = (e: React.DragEvent, type: 'boys' | 'girls') => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    processImageFile(file, type);
  };

  const handleImageFileSelect = (e: React.ChangeEvent<HTMLInputElement>, type: 'boys' | 'girls') => {
    const file = e.target.files?.[0];
    if (file) {
      processImageFile(file, type);
    }
  };

  const processImageFile = (file: File, type: 'boys' | 'girls') => {
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          // Canvas compression
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          
          // Max dimensions for OOTD preview
          const MAX_SIZE = 800;
          if (width > height) {
            if (width > MAX_SIZE) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }
          }
          
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          // Compress to JPEG with 0.7 quality
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
          
          // Each image should be under 400KB to allow two + metadata in 1MB
          if (compressedBase64.length > 450000) {
            toast.error("Even compressed, this image is too large. Please use a smaller file.");
            return;
          }
          
          setOotdData(prev => ({ 
            ...prev, 
            [type === 'boys' ? 'boysImage' : 'girlsImage']: compressedBase64 
          }));
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    } else {
      toast.error("Please drop a valid image file.");
    }
  };

  const handleMemberUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;

    setIsUpdatingMember(true);
    try {
      const response = await fetch(`/api/members/${editingMember.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingMember)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update member');
      }

      toast.success('Member updated successfully');
      
      if (sessionEmail || user) {
        logAuditAction({
          adminEmail: sessionEmail || user?.email || 'Unknown',
          adminUid: user?.uid || 'local-session',
          action: 'Updated Member Info',
          details: { memberId: editingMember.id, fullName: editingMember.fullName }
        });
      }
      
      setEditingMember(null);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsUpdatingMember(false);
    }
  };

  const handleMemberCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdatingMember(true);
    try {
      const response = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMember)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create member');
      }

      toast.success('Member added successfully');
      
      if (sessionEmail || user) {
        logAuditAction({
          adminEmail: sessionEmail || user?.email || 'Unknown',
          adminUid: user?.uid || 'local-session',
          action: 'Added New Member',
          details: { fullName: newMember.fullName, email: newMember.email }
        });
      }
      
      setIsAddingMember(false);
      setNewMember({
        fullName: '',
        email: '',
        voiceGroup: 'Soprano',
        role: 'Regular',
        leaveCredits: 0
      });
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsUpdatingMember(false);
    }
  };

  const handleClearAssignments = () => {
    setAssignmentData({
      venue: '',
      callTime: '',
      moveOutTime: '',
      date: '',
      pickup: '',
      goingTo: [{ person: '', item: '' }],
      goingBack: [{ person: '', item: '' }]
    });
    toast.success('Assignment panel cleared (unsaved)');
  };

  const addAssignmentRow = (type: 'goingTo' | 'goingBack') => {
    setAssignmentData(prev => ({
      ...prev,
      [type]: [...(prev[type] || []), { person: '', item: '' }]
    }));
  };

  const removeAssignmentRow = (type: 'goingTo' | 'goingBack', index: number) => {
    setAssignmentData(prev => ({
      ...prev,
      [type]: (prev[type] || []).filter((_, i) => i !== index)
    }));
  };

  const updateAssignmentRow = (type: 'goingTo' | 'goingBack', index: number, field: keyof AssignmentRow, value: string) => {
    setAssignmentData(prev => {
      const newRows = [...(prev[type] || [])];
      newRows[index] = { ...newRows[index], [field]: value };
      return { ...prev, [type]: newRows };
    });
  };

  const handleStatusUpdate = async (id: string, status: 'Approved' | 'Rejected', remarks?: string) => {
    setIsUpdatingStatus(true);
    try {
      const notification = notifications.find(n => n.id === id);
      if (!notification) throw new Error('Notification not found');

      await updateNotificationStatus(id, status, remarks);
      
      toast.success(`Notification ${status.toLowerCase()} successfully`);
      setReviewingNotification(null);
      setAdminRemarks('');
    } catch (error) {
      toast.error('Failed to update status');
    } finally {
      setIsUpdatingStatus(false);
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
    } else if (type === 'member') {
      itemData = members.find(m => m.id === id);
      itemType = "Chorale Member";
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
      } else if (type === 'member') {
        const response = await fetch(`/api/members/${id}`, { method: 'DELETE' });
        if (!response.ok) throw new Error('Failed to delete member');
        toast.success('Member deleted successfully');
      } else {
        await deleteLogistics(id);
        toast.success('Logistics entry deleted');
      }

      // Log the action
      if (sessionEmail || user) {
        logAuditAction({
          adminEmail: sessionEmail || user?.email || 'Unknown',
          adminUid: user?.uid || 'local-session',
          action: `Deleted ${type}`,
          targetId: id,
          targetCollection: type === 'notification' ? 'notifications' : type === 'speakup' ? 'speak_up_submissions' : 'logistics_entries',
          details: { itemData }
        });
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

  const exportExcel = () => {
    if (activeTab === 'notifications') {
      const headers = ['Full Name', 'Voice/Section', 'Email', 'Date of Absence', 'Event/Activity', 'Reason (If Others)', 'Status', 'Admin Remarks', 'Submitted At'];
      const rows = filteredNotifications.map(n => [
        n.fullName || 'N/A',
        n.voiceSection || 'N/A',
        n.email,
        n.dateOfAbsence,
        n.eventToMiss,
        n.reasonForAbsence || 'N/A',
        n.status,
        n.adminRemarks || 'N/A',
        n.createdAt
      ]);
      downloadExcel(headers, rows, 'attendance_report');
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
      downloadExcel(headers, rows, 'speak_up_report');
    } else if (activeTab === 'members') {
      const headers = ['Full Name', 'Email', 'Voice Group', 'Role', 'Leave Credits'];
      const rows = filteredMembers.map(m => [
        m.fullName,
        m.email,
        m.voiceGroup,
        m.role,
        m.leaveCredits
      ]);
      downloadExcel(headers, rows, 'members_list');
    } else if (activeTab === 'costumerequests') {
      const headers = ['Full Name', 'Voice Section', 'Email', 'Event Name', 'Event Type', 'Event Date', 'Venue', 'Category', 'Needs', 'Size', 'Accessories', 'Footwear', 'Specs', 'Status', 'Submitted At'];
      const rows = filteredCostumeRequests.map(c => [
        c.fullName,
        c.voiceSection,
        c.email,
        c.eventName,
        c.eventType === 'Others' ? c.eventTypeSpecify : c.eventType,
        c.eventDate,
        c.venue,
        c.category,
        c.costumeNeeds,
        c.preferredSize === 'Others' ? c.preferredSizeSpecify : c.preferredSize,
        c.accessories ? 'Yes' : 'No',
        c.footwear ? 'Yes' : 'No',
        c.additionalRequirementSpecify,
        c.status,
        c.submittedAt
      ]);
      downloadExcel(headers, rows, 'costume_requests_report');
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
      downloadExcel(headers, rows, 'logistics_report');
    }

    // Log the action
    if (sessionEmail || user) {
      logAuditAction({
        adminEmail: sessionEmail || user?.email || 'Unknown',
        adminUid: user?.uid || 'local-session',
        action: `Exported ${activeTab} report`,
        details: { activeTab }
      });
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

        const headers = ['Full Name', 'Voice/Section', 'Email', 'Date of Absence', 'Event/Activity', 'Reason (If Others)', 'Status', 'Admin Remarks', 'Submitted At'];
        const rows = filtered.map(n => [
          n.fullName || 'N/A',
          n.voiceSection || 'N/A',
          n.email,
          n.dateOfAbsence,
          n.eventToMiss,
          n.reasonForAbsence || 'N/A',
          n.status,
          n.adminRemarks || 'N/A',
          n.createdAt
        ]);
        downloadExcel(headers, rows, `custom_attendance_report_${reportRange.start}_to_${reportRange.end}`);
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
        downloadExcel(headers, rows, `custom_speak_up_report_${reportRange.start}_to_${reportRange.end}`);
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
        downloadExcel(headers, rows, `custom_logistics_report_${reportRange.start}_to_${reportRange.end}`);
      }
      toast.success('Custom report generated!');

      // Log the action
      if (sessionEmail || user) {
        logAuditAction({
          adminEmail: sessionEmail || user?.email || 'Unknown',
          adminUid: user?.uid || 'local-session',
          action: `Generated custom ${reportType} report`,
          details: { reportRange, reportType }
        });
      }
    } catch (error) {
      console.error('Report generation error:', error);
      toast.error('Failed to generate report');
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadExcel = (headers: string[], rows: any[][], filename: string) => {
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Report");
    XLSX.writeFile(workbook, `${filename}_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
  };

  const handleLogout = async () => {
    await logout();
    setIsLocalAdmin(false);
    localStorage.removeItem('admin_session');
    // We keep jrgvc_admin_email in localStorage to "remember" it for next time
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
            onClick={exportExcel}
            className="px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-sm font-bold text-zinc-700 hover:border-primary transition-all flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export Excel
          </button>
          <button 
            onClick={handleLogout}
            className="px-4 py-2.5 bg-zinc-100 text-zinc-900 rounded-xl text-sm font-bold hover:bg-zinc-200 transition-all"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="max-w-full overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
        <div className="flex items-center gap-2 p-1 bg-zinc-100 rounded-2xl w-max md:w-fit">
          <button
            onClick={() => { setActiveTab('notifications'); setFilter('All'); setSearch(''); }}
            className={cn(
              "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap",
              activeTab === 'notifications' ? "bg-white text-primary shadow-sm" : "text-zinc-500 hover:text-primary"
            )}
          >
            <ClipboardCheck className="w-4 h-4" />
            Absence Notifications
          </button>
          <button
            onClick={() => { setActiveTab('speakup'); setFilter('All'); setSearch(''); }}
            className={cn(
              "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap",
              activeTab === 'speakup' ? "bg-white text-primary shadow-sm" : "text-zinc-500 hover:text-primary"
            )}
          >
            <MessageSquare className="w-4 h-4" />
            Speak-Up Space
          </button>
          <button
            onClick={() => { setActiveTab('logistics'); setFilter('All'); setSearch(''); }}
            className={cn(
              "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap",
              activeTab === 'logistics' ? "bg-white text-primary shadow-sm" : "text-zinc-500 hover:text-primary"
            )}
          >
            <Package className="w-4 h-4" />
            Logistics Hub
          </button>
          <button
            onClick={() => { setActiveTab('audit'); setFilter('All'); setSearch(''); }}
            className={cn(
              "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap",
              activeTab === 'audit' ? "bg-white text-primary shadow-sm" : "text-zinc-500 hover:text-primary"
            )}
          >
            <History className="w-4 h-4" />
            Audit Logs
          </button>
          <button
            onClick={() => { setActiveTab('assignments'); setFilter('All'); setSearch(''); }}
            className={cn(
              "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap",
              activeTab === 'assignments' ? "bg-white text-primary shadow-sm" : "text-zinc-500 hover:text-primary"
            )}
          >
            <Truck className="w-4 h-4" />
            Assignments
          </button>
          <button
            onClick={() => { setActiveTab('announcements'); setFilter('All'); setSearch(''); }}
            className={cn(
              "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap",
              activeTab === 'announcements' ? "bg-white text-primary shadow-sm" : "text-zinc-500 hover:text-primary"
            )}
          >
            <Megaphone className="w-4 h-4" />
            Announcements
          </button>
          <button
            onClick={() => { setActiveTab('ootd'); setFilter('All'); setSearch(''); }}
            className={cn(
              "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap",
              activeTab === 'ootd' ? "bg-white text-primary shadow-sm" : "text-zinc-500 hover:text-primary"
            )}
          >
            <Shirt className="w-4 h-4" />
            OOTD
          </button>
          <button
            onClick={() => { setActiveTab('costumerequests'); setFilter('All'); setSearch(''); }}
            className={cn(
              "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap",
              activeTab === 'costumerequests' ? "bg-white text-primary shadow-sm" : "text-zinc-500 hover:text-primary"
            )}
          >
            <Scissors className="w-4 h-4" />
            Costume Requests
          </button>
          <button
            onClick={() => { setActiveTab('members'); setFilter('All'); setSearch(''); }}
            className={cn(
              "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap",
              activeTab === 'members' ? "bg-white text-primary shadow-sm" : "text-zinc-500 hover:text-primary"
            )}
          >
            <Users className="w-4 h-4" />
            Members
          </button>
        </div>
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
        ) : activeTab === 'members' ? (
          <>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <Users className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Total Members</p>
                <p className="text-3xl font-bold text-zinc-900">{members.length}</p>
              </div>
            </div>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <Music className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Total Leave Credits</p>
                <p className="text-3xl font-bold text-zinc-900">
                  {members.reduce((acc, current) => acc + (current.leaveCredits || 0), 0)}
                </p>
              </div>
            </div>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <Award className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Trainees</p>
                <p className="text-3xl font-bold text-zinc-900">
                  {members.filter(m => m.role === 'Trainee').length}
                </p>
              </div>
            </div>
          </>
        ) : activeTab === 'logistics' ? (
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
        ) : activeTab === 'costumerequests' ? (
          <>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <Scissors className="w-6 h-6 text-primary" />
                </div>
                <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-full">
                  {costumeRequests.filter(c => c.status === 'Pending').length} Pending
                </span>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Total Requests</p>
                <p className="text-3xl font-bold text-zinc-900">{costumeRequests.length}</p>
              </div>
            </div>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <CheckCircle2 className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Approved</p>
                <p className="text-3xl font-bold text-zinc-900">
                  {costumeRequests.filter(c => c.status === 'Approved').length}
                </p>
              </div>
            </div>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <Users className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Unique Requesters</p>
                <p className="text-3xl font-bold text-zinc-900">
                  {new Set(costumeRequests.map(c => c.email)).size}
                </p>
              </div>
            </div>
          </>
        ) : activeTab === 'assignments' ? (
          <>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <Truck className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Last Updated</p>
                <p className="text-3xl font-bold text-zinc-900">
                  {assignmentData.updatedAt ? new Date(assignmentData.updatedAt.toDate()).toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' }) : 'Never'}
                </p>
              </div>
            </div>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <Users className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Total Assignments</p>
                <p className="text-3xl font-bold text-zinc-900">
                  {(assignmentData.goingTo?.length || 0) + (assignmentData.goingBack?.length || 0)}
                </p>
              </div>
            </div>
          </>
        ) : activeTab === 'audit' ? (
          <>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <History className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Total Logs</p>
                <p className="text-3xl font-bold text-zinc-900">{auditLogs.length}</p>
              </div>
            </div>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <Users className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Active Admins</p>
                <p className="text-3xl font-bold text-zinc-900">
                  {new Set(auditLogs.map(l => l.adminEmail)).size}
                </p>
              </div>
            </div>
            <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-primary/10 rounded-2xl">
                  <Clock className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Last Action</p>
                <p className="text-lg font-bold text-zinc-900 truncate">
                  {auditLogs[0]?.action || 'None'}
                </p>
              </div>
            </div>
          </>
        ) : null}
      </div>

      <div className="space-y-8">
        <div className="space-y-6">
          <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-zinc-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-col md:flex-row md:items-center gap-4 flex-1">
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
                {activeTab === 'notifications' && selectedIds.length > 0 && (
                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-2 px-4 py-2 bg-primary/5 border border-primary/10 rounded-xl"
                  >
                    <span className="text-xs font-bold text-primary whitespace-nowrap">
                      {selectedIds.length} selected
                    </span>
                    <div className="h-4 w-px bg-primary/20 mx-2" />
                    <button 
                      onClick={() => handleBulkStatusUpdate('Approved')}
                      disabled={isUpdatingStatus}
                      className="text-xs font-bold text-green-600 hover:text-green-700 transition-colors disabled:opacity-50"
                    >
                      Approve
                    </button>
                    <button 
                      onClick={() => handleBulkStatusUpdate('Rejected')}
                      disabled={isUpdatingStatus}
                      className="text-xs font-bold text-red-600 hover:text-red-700 transition-colors disabled:opacity-50"
                    >
                      Reject
                    </button>
                    <button 
                      onClick={handleBulkDelete}
                      className="text-xs font-bold text-zinc-500 hover:text-red-600 transition-colors"
                    >
                      Delete
                    </button>
                  </motion.div>
                )}
                {activeTab === 'members' && (
                  <button 
                    onClick={() => setIsAddingMember(true)}
                    className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
                  >
                    <Plus className="w-4 h-4" />
                    Add Member
                  </button>
                )}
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
                  ) : activeTab === 'members' ? (
                    <>
                      <option value="All">All Voice Groups</option>
                      <option value="Soprano">Soprano</option>
                      <option value="Alto">Alto</option>
                      <option value="Tenor">Tenor</option>
                      <option value="Bass">Bass</option>
                    </>
                  ) : activeTab === 'costumerequests' ? (
                    <>
                      <option value="All">All Status</option>
                      <option value="Pending">Pending</option>
                      <option value="Approved">Approved</option>
                      <option value="Rejected">Rejected</option>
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

            {selectedIds.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mx-6 mb-6 p-4 bg-primary/5 border border-primary/10 rounded-2xl flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="bg-primary text-white text-xs font-black px-2 py-1 rounded-md">
                    {selectedIds.length}
                  </div>
                  <span className="text-sm font-bold text-primary">items selected</span>
                </div>
                <div className="flex items-center gap-2">
                  {activeTab === 'notifications' ? (
                    <>
                      <button 
                        onClick={() => handleBulkStatusUpdate('Approved')}
                        disabled={isUpdatingStatus}
                        className="px-4 py-2 bg-green-600 text-white text-xs font-bold rounded-xl hover:bg-green-700 transition-colors flex items-center gap-2 disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve Selected
                      </button>
                      <button 
                        onClick={() => handleBulkStatusUpdate('Rejected')}
                        disabled={isUpdatingStatus}
                        className="px-4 py-2 bg-red-600 text-white text-xs font-bold rounded-xl hover:bg-red-700 transition-colors flex items-center gap-2 disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject Selected
                      </button>
                      <button 
                        onClick={handleBulkDelete}
                        className="p-2 text-zinc-400 hover:text-red-600 transition-colors hover:bg-red-50 rounded-xl"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </>
                  ) : activeTab === 'members' ? (
                    <>
                      <button 
                        onClick={() => setShowBulkCreditModal(true)}
                        className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary/90 transition-colors flex items-center gap-2"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Adjust Credits
                      </button>
                    </>
                  ) : activeTab === 'costumerequests' ? (
                    <>
                      <button 
                        onClick={() => handleBulkCostumeStatusUpdate('Approved')}
                        className="px-4 py-2 bg-green-600 text-white text-xs font-bold rounded-xl hover:bg-green-700 transition-colors flex items-center gap-2"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve Selected
                      </button>
                      <button 
                        onClick={() => handleBulkCostumeStatusUpdate('Rejected')}
                        className="px-4 py-2 bg-red-600 text-white text-xs font-bold rounded-xl hover:bg-red-700 transition-colors flex items-center gap-2"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject Selected
                      </button>
                    </>
                  ) : null}
                  <button 
                    onClick={() => setSelectedIds([])}
                    className="ml-4 text-xs font-bold text-zinc-400 hover:text-zinc-600 underline"
                  >
                    Clear Selection
                  </button>
                </div>
              </motion.div>
            )}

            <div className="overflow-x-auto">
              {activeTab === 'notifications' ? (
                <>
                  <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-50/50">
                      <th className="px-6 py-4 w-10">
                        <input 
                          type="checkbox" 
                          className="w-4 h-4 rounded border-zinc-300 text-primary focus:ring-primary"
                          checked={selectedIds.length === filteredNotifications.length && filteredNotifications.length > 0}
                          onChange={handleSelectAll}
                        />
                      </th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Member</th>
                      <th 
                        className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider cursor-pointer hover:text-primary transition-colors group"
                        onClick={() => setNotifSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                      >
                        <div className="flex items-center gap-1">
                          Date
                          {notifSortOrder === 'desc' ? (
                            <ChevronDown className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronUp className="w-3.5 h-3.5" />
                          )}
                        </div>
                      </th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Event/Activity</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {paginatedNotifications.map((notif) => (
                      <tr key={notif.id} className={cn(
                        "hover:bg-zinc-50 transition-colors",
                        selectedIds.includes(notif.id) && "bg-primary/5"
                      )}>
                        <td className="px-6 py-4">
                          <input 
                            type="checkbox" 
                            className="w-4 h-4 rounded border-zinc-300 text-primary focus:ring-primary"
                            checked={selectedIds.includes(notif.id)}
                            onChange={() => handleSelectId(notif.id)}
                          />
                        </td>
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
                              onClick={() => setViewingNotification(notif)}
                              className="p-2 hover:bg-zinc-100 rounded-lg transition-colors text-zinc-400 hover:text-primary"
                              title="View Details"
                            >
                              <Eye className="w-5 h-5" />
                            </button>
                            <button 
                              onClick={() => {
                                setAdminRemarks(notif.adminRemarks || '');
                                setReviewingNotification({ id: notif.id, status: 'Approved', notification: notif });
                              }}
                              disabled={notif.status === 'Approved'}
                              className="p-2 hover:bg-zinc-100 rounded-lg transition-colors text-zinc-400 hover:text-green-600 disabled:opacity-30"
                              title="Approve"
                            >
                              <CheckCircle2 className="w-5 h-5" />
                            </button>
                            <button 
                              onClick={() => {
                                setAdminRemarks(notif.adminRemarks || '');
                                setReviewingNotification({ id: notif.id, status: 'Rejected', notification: notif });
                              }}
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
                    {paginatedNotifications.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-zinc-500 font-medium">
                          No notifications found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {filteredNotifications.length > 0 && (
                  <div className="px-6 py-4 border-t border-zinc-100 flex flex-col sm:flex-row items-center justify-between gap-4 bg-zinc-50/30">
                    <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest text-center sm:text-left">
                      Showing {(notifPage - 1) * notifItemsPerPage + 1} - {Math.min(notifPage * notifItemsPerPage, filteredNotifications.length)} of {filteredNotifications.length} notifications
                    </p>
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={() => setNotifPage(prev => Math.max(1, prev - 1))}
                        disabled={notifPage === 1}
                        className="p-2 text-zinc-400 hover:text-primary hover:bg-primary/5 rounded-xl transition-all disabled:opacity-30 disabled:hover:bg-transparent"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      
                      {Array.from({ length: totalNotifPages }, (_, i) => i + 1)
                        .filter(p => p === 1 || p === totalNotifPages || Math.abs(p - notifPage) <= 1)
                        .map((p, i, arr) => (
                          <div key={p} className="flex items-center gap-1">
                            {i > 0 && arr[i-1] !== p - 1 && (
                              <span className="text-zinc-300 px-1">...</span>
                            )}
                            <button 
                              onClick={() => setNotifPage(p)}
                              className={cn(
                                "w-8 h-8 text-xs font-bold rounded-lg transition-all",
                                notifPage === p 
                                  ? "bg-primary text-white shadow-lg shadow-primary/20" 
                                  : "text-zinc-500 hover:text-primary hover:bg-primary/5"
                              )}
                            >
                              {p}
                            </button>
                          </div>
                        ))}

                      <button 
                        onClick={() => setNotifPage(prev => Math.min(totalNotifPages, prev + 1))}
                        disabled={notifPage === totalNotifPages}
                        className="p-2 text-zinc-400 hover:text-primary hover:bg-primary/5 rounded-xl transition-all disabled:opacity-30 disabled:hover:bg-transparent"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                )}
              </>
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
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => setViewingSpeakUp(sub)}
                              className="p-2 hover:bg-zinc-100 rounded-lg transition-colors text-zinc-400 hover:text-primary"
                              title="View Details"
                            >
                              <Eye className="w-5 h-5" />
                            </button>
                            <button 
                              onClick={() => handleDeleteSpeakUp(sub.id)}
                              className="p-2 hover:bg-zinc-100 rounded-lg transition-colors text-zinc-400 hover:text-red-600"
                              title="Delete"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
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
              ) : activeTab === 'logistics' ? (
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
              ) : activeTab === 'costumerequests' ? (
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-zinc-100 italic">
                      <th className="px-6 py-4">
                        <input 
                          type="checkbox" 
                          onChange={handleSelectAll}
                          checked={selectedIds.length === filteredCostumeRequests.length && filteredCostumeRequests.length > 0}
                          className="rounded border-zinc-300 text-primary focus:ring-primary"
                        />
                      </th>
                      <th className="px-4 py-4 text-left text-xs font-bold text-zinc-400 uppercase tracking-wider">Requester</th>
                      <th className="px-4 py-4 text-left text-xs font-bold text-zinc-400 uppercase tracking-wider">Event Details</th>
                      <th className="px-4 py-4 text-left text-xs font-bold text-zinc-400 uppercase tracking-wider">Costume Needs</th>
                      <th className="px-4 py-4 text-left text-xs font-bold text-zinc-400 uppercase tracking-wider">Size</th>
                      <th className="px-4 py-4 text-left text-xs font-bold text-zinc-400 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-right text-xs font-bold text-zinc-400 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-50">
                    {filteredCostumeRequests.map((request) => (
                      <tr key={request.id} className="group hover:bg-zinc-50/50 transition-colors">
                        <td className="px-6 py-4 text-center">
                          <input 
                            type="checkbox" 
                            checked={selectedIds.includes(request.id)}
                            onChange={() => handleSelectId(request.id)}
                            className="rounded border-zinc-300 text-primary focus:ring-primary"
                          />
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-zinc-100 rounded-full flex items-center justify-center text-xs font-bold text-zinc-600">
                              {request.fullName.split(' ').pop()?.charAt(0)}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-zinc-900">{request.fullName}</p>
                              <p className="text-xs text-zinc-500">{request.voiceSection}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-sm font-medium text-zinc-900 truncate max-w-[150px]">{request.eventName}</p>
                          <p className="text-[10px] text-zinc-400 uppercase font-bold">{request.eventDate}</p>
                        </td>
                        <td className="px-4 py-4 text-sm text-zinc-600">
                          <p className="truncate max-w-[200px]" title={request.costumeNeeds}>{request.costumeNeeds}</p>
                          <p className="text-[10px] text-primary font-bold uppercase">{request.category}</p>
                        </td>
                        <td className="px-4 py-4">
                          <span className="px-2 py-1 bg-zinc-100 text-zinc-600 rounded text-[10px] font-black uppercase">
                            {request.preferredSize === 'Others' ? request.preferredSizeSpecify : request.preferredSize}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className={cn(
                            "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider",
                            request.status === 'Approved' ? "bg-green-50 text-green-600" :
                            request.status === 'Rejected' ? "bg-red-50 text-red-600" :
                            "bg-amber-50 text-amber-600"
                          )}>
                            {request.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {request.status === 'Pending' && (
                              <>
                                <button 
                                  onClick={() => updateCostumeRequestStatus(request.id, 'Approved')}
                                  className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                  title="Approve"
                                >
                                  <CheckCircle2 className="w-5 h-5" />
                                </button>
                                <button 
                                  onClick={() => updateCostumeRequestStatus(request.id, 'Rejected')}
                                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                  title="Reject"
                                >
                                  <XCircle className="w-5 h-5" />
                                </button>
                              </>
                            )}
                            <button 
                              onClick={() => deleteCostumeRequest(request.id)}
                              className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredCostumeRequests.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-6 py-24 text-center">
                          <div className="flex flex-col items-center gap-4 text-zinc-400">
                            <Scissors className="w-12 h-12 opacity-20" />
                            <p className="font-medium">No costume requests found</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              ) : activeTab === 'assignments' ? (
                <div className="p-8 space-y-10">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold text-zinc-900">Manage Assignment Panel</h2>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={handleClearAssignments}
                        className="px-6 py-2.5 bg-zinc-100 text-zinc-600 rounded-xl font-bold hover:bg-zinc-200 transition-all flex items-center gap-2"
                      >
                        <Trash2 className="w-4 h-4" />
                        Clear All
                      </button>
                      <button
                        onClick={handleAssignmentSave}
                        disabled={isSavingAssignment}
                        className="px-6 py-2.5 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 flex items-center gap-2 disabled:opacity-50"
                      >
                        {isSavingAssignment ? (
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <Save className="w-4 h-4" />
                        )}
                        Save Changes
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Venue</label>
                      <input 
                        type="text"
                        value={assignmentData.venue}
                        onChange={(e) => setAssignmentData(prev => ({ ...prev, venue: e.target.value }))}
                        className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all"
                        placeholder="Enter venue name"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Date</label>
                      <input 
                        type="date"
                        value={assignmentData.date}
                        onChange={(e) => setAssignmentData(prev => ({ ...prev, date: e.target.value }))}
                        className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Call Time</label>
                      <input 
                        type="time"
                        list="time-options"
                        value={assignmentData.callTime}
                        onChange={(e) => setAssignmentData(prev => ({ ...prev, callTime: e.target.value }))}
                        className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Move Out Time</label>
                      <input 
                        type="time"
                        list="time-options"
                        value={assignmentData.moveOutTime}
                        onChange={(e) => setAssignmentData(prev => ({ ...prev, moveOutTime: e.target.value }))}
                        className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all"
                      />
                      <datalist id="time-options">
                        <option value="06:00" />
                        <option value="06:30" />
                        <option value="07:00" />
                        <option value="07:30" />
                        <option value="08:00" />
                        <option value="08:30" />
                        <option value="09:00" />
                        <option value="09:30" />
                        <option value="10:00" />
                        <option value="13:00" />
                        <option value="14:00" />
                        <option value="15:00" />
                        <option value="16:00" />
                        <option value="17:00" />
                        <option value="18:00" />
                        <option value="19:00" />
                        <option value="20:00" />
                      </datalist>
                    </div>
                    <div className="space-y-2 lg:col-span-2">
                      <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Pick-up Details</label>
                      <input 
                        type="text"
                        value={assignmentData.pickup}
                        onChange={(e) => setAssignmentData(prev => ({ ...prev, pickup: e.target.value }))}
                        className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all"
                        placeholder="Enter pick-up location or details"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                    {/* Going To Section */}
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
                          <ArrowRight className="w-5 h-5 text-primary" />
                          Assigned (Going to)
                        </h3>
                        <button 
                          onClick={() => addAssignmentRow('goingTo')}
                          className="p-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="space-y-3">
                        {assignmentData.goingTo?.map((row, idx) => (
                          <div key={idx} className="flex items-center gap-3">
                            <select 
                              value={row.person}
                              onChange={(e) => updateAssignmentRow('goingTo', idx, 'person', e.target.value)}
                              className="flex-1 px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all"
                            >
                              <option value="">Select Person</option>
                              {NAME_OPTIONS.map(name => <option key={name} value={name}>{name}</option>)}
                            </select>
                            <select 
                              value={row.item}
                              onChange={(e) => updateAssignmentRow('goingTo', idx, 'item', e.target.value)}
                              className="flex-1 px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all"
                            >
                              <option value="">Select Item</option>
                              {ITEM_OPTIONS.map(item => <option key={item} value={item}>{item}</option>)}
                            </select>
                            <button 
                              onClick={() => removeAssignmentRow('goingTo', idx)}
                              className="p-2.5 text-zinc-400 hover:text-red-500 transition-colors"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                        {(!assignmentData.goingTo || assignmentData.goingTo.length === 0) && (
                          <p className="text-sm text-zinc-400 italic text-center py-4">No assignments added yet.</p>
                        )}
                      </div>
                    </div>

                    {/* Going Back Section */}
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
                          <ArrowRight className="w-5 h-5 text-primary rotate-180" />
                          Assigned (Going back)
                        </h3>
                        <button 
                          onClick={() => addAssignmentRow('goingBack')}
                          className="p-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="space-y-3">
                        {assignmentData.goingBack?.map((row, idx) => (
                          <div key={idx} className="flex items-center gap-3">
                            <select 
                              value={row.person}
                              onChange={(e) => updateAssignmentRow('goingBack', idx, 'person', e.target.value)}
                              className="flex-1 px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all"
                            >
                              <option value="">Select Person</option>
                              {NAME_OPTIONS.map(name => <option key={name} value={name}>{name}</option>)}
                            </select>
                            <select 
                              value={row.item}
                              onChange={(e) => updateAssignmentRow('goingBack', idx, 'item', e.target.value)}
                              className="flex-1 px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all"
                            >
                              <option value="">Select Item</option>
                              {ITEM_OPTIONS.map(item => <option key={item} value={item}>{item}</option>)}
                            </select>
                            <button 
                              onClick={() => removeAssignmentRow('goingBack', idx)}
                              className="p-2.5 text-zinc-400 hover:text-red-500 transition-colors"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                        {(!assignmentData.goingBack || assignmentData.goingBack.length === 0) && (
                          <p className="text-sm text-zinc-400 italic text-center py-4">No assignments added yet.</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : activeTab === 'announcements' ? (
                <div className="p-8 space-y-10">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <h2 className="text-2xl font-bold text-zinc-900">Announcement Configuration</h2>
                      <p className="text-sm text-zinc-500">Manage the global announcement banner visible to all users.</p>
                    </div>
                    <button
                      onClick={handleAnnouncementSave}
                      disabled={isSavingAnnouncement}
                      className="px-6 py-2.5 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 flex items-center gap-2 disabled:opacity-50"
                    >
                      {isSavingAnnouncement ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      Save Configuration
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                    <div className="lg:col-span-2 space-y-8">
                      {/* Status & Priority */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="p-6 bg-zinc-50 rounded-3xl border border-zinc-100 space-y-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              {announcementData.enabled ? <Bell className="w-5 h-5 text-primary" /> : <BellOff className="w-5 h-5 text-zinc-400" />}
                              <span className="font-bold text-zinc-900">Banner Status</span>
                            </div>
                            <button
                              onClick={() => setAnnouncementData(prev => ({ ...prev, enabled: !prev.enabled }))}
                              className={cn(
                                "relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none",
                                announcementData.enabled ? "bg-primary" : "bg-zinc-300"
                              )}
                            >
                              <span
                                className={cn(
                                  "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                                  announcementData.enabled ? "translate-x-6" : "translate-x-1"
                                )}
                              />
                            </button>
                          </div>
                          <p className="text-xs text-zinc-500">When enabled, the banner will be visible to all users based on the schedule below.</p>
                        </div>

                        <div className="p-6 bg-zinc-50 rounded-3xl border border-zinc-100 space-y-4">
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="w-5 h-5 text-primary" />
                            <span className="font-bold text-zinc-900">Priority Level</span>
                          </div>
                          <div className="flex gap-2">
                            {(['info', 'warning', 'critical'] as const).map((p) => (
                              <button
                                key={p}
                                onClick={() => setAnnouncementData(prev => ({ ...prev, priority: p }))}
                                className={cn(
                                  "flex-1 py-2 px-3 rounded-xl text-xs font-bold capitalize transition-all border",
                                  announcementData.priority === p 
                                    ? p === 'info' ? "bg-blue-50 border-blue-200 text-blue-700"
                                      : p === 'warning' ? "bg-amber-50 border-amber-200 text-amber-700"
                                      : "bg-red-50 border-red-200 text-red-700"
                                    : "bg-white border-zinc-200 text-zinc-500 hover:border-primary/30"
                                )}
                              >
                                {p}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="p-6 bg-zinc-50 rounded-3xl border border-zinc-100 space-y-4">
                          <div className="flex items-center gap-2">
                            <Layers className="w-5 h-5 text-primary" />
                            <span className="font-bold text-zinc-900">Banner Size</span>
                          </div>
                          <div className="flex gap-2">
                            {(['small', 'medium', 'large'] as const).map((s) => (
                              <button
                                key={s}
                                onClick={() => setAnnouncementData(prev => ({ ...prev, size: s }))}
                                className={cn(
                                  "flex-1 py-2 px-3 rounded-xl text-xs font-bold capitalize transition-all border",
                                  announcementData.size === s 
                                    ? "bg-primary/10 border-primary/20 text-primary"
                                    : "bg-white border-zinc-200 text-zinc-500 hover:border-primary/30"
                                )}
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Message */}
                      <div className="space-y-3">
                        <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Announcement Message</label>
                        <textarea
                          value={announcementData.message}
                          onChange={(e) => setAnnouncementData(prev => ({ ...prev, message: e.target.value }))}
                          className="w-full px-4 py-4 bg-zinc-50 border border-zinc-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all min-h-[120px] font-medium"
                          placeholder="Type your announcement here..."
                        />
                        <div className="flex justify-between items-center">
                          <p className="text-[10px] text-zinc-400 font-bold uppercase">Max 2000 characters</p>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase">{announcementData.message?.length || 0} / 2000</p>
                        </div>
                      </div>

                      {/* Schedule */}
                      <div className="p-8 bg-zinc-50 rounded-[2rem] border border-zinc-100 space-y-6">
                        <div className="flex items-center gap-2">
                          <CalendarIcon className="w-5 h-5 text-primary" />
                          <h3 className="font-bold text-zinc-900">Visibility Schedule</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Start Date & Time</label>
                            <input 
                              type="datetime-local"
                              value={announcementData.startDate || ''}
                              onChange={(e) => setAnnouncementData(prev => ({ ...prev, startDate: e.target.value }))}
                              className="w-full px-4 py-3 bg-white border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">End Date & Time</label>
                            <input 
                              type="datetime-local"
                              value={announcementData.endDate || ''}
                              onChange={(e) => setAnnouncementData(prev => ({ ...prev, endDate: e.target.value }))}
                              className="w-full px-4 py-3 bg-white border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all"
                            />
                          </div>
                        </div>
                        <p className="text-xs text-zinc-400 italic">Leave blank to show immediately or indefinitely.</p>
                      </div>
                    </div>

                    {/* Preview */}
                    <div className="space-y-6">
                      <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Live Preview</h3>
                      <div className="p-6 bg-white border border-zinc-100 rounded-[2rem] shadow-sm space-y-6">
                        <div className="space-y-4">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Desktop View</p>
                          <div className={cn(
                            "rounded-xl flex items-center gap-3 text-white transition-all",
                            announcementData.priority === 'info' ? "bg-blue-600" : announcementData.priority === 'warning' ? "bg-amber-500" : "bg-red-600",
                            announcementData.size === 'small' ? "p-2 text-[10px]" : announcementData.size === 'large' ? "p-4 text-base" : "p-3 text-xs"
                          )}>
                            {announcementData.priority === 'info' ? <Info className="w-4 h-4" /> : announcementData.priority === 'warning' ? <AlertTriangle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                            <p className="font-bold truncate">{announcementData.message || 'Announcement message preview...'}</p>
                          </div>
                        </div>
                        
                        <div className="pt-6 border-t border-zinc-100 space-y-4">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Status Summary</p>
                          <div className="space-y-3">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-zinc-500">Enabled</span>
                              <span className={cn("font-bold", announcementData.enabled ? "text-green-600" : "text-red-600")}>{announcementData.enabled ? 'Yes' : 'No'}</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-zinc-500">Priority</span>
                              <span className="font-bold capitalize">{announcementData.priority}</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-zinc-500">Size</span>
                              <span className="font-bold capitalize">{announcementData.size}</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-zinc-500">Scheduled</span>
                              <span className="font-bold">{(announcementData.startDate || announcementData.endDate) ? 'Yes' : 'No'}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : activeTab === 'members' ? (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-50/50">
                      <th className="px-6 py-4 w-10">
                        <input 
                          type="checkbox" 
                          className="w-4 h-4 rounded border-zinc-300 text-primary focus:ring-primary"
                          checked={selectedIds.length === filteredMembers.length && filteredMembers.length > 0}
                          onChange={handleSelectAll}
                        />
                      </th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Member</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Voice Group</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Role</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider text-center">Leave Credits</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {filteredMembers.map((m) => (
                      <tr key={m.id} className={cn(
                        "hover:bg-zinc-50 transition-colors group",
                        selectedIds.includes(m.id) && "bg-primary/5"
                      )}>
                        <td className="px-6 py-4">
                          <input 
                            type="checkbox" 
                            className="w-4 h-4 rounded border-zinc-300 text-primary focus:ring-primary"
                            checked={selectedIds.includes(m.id)}
                            onChange={() => handleSelectId(m.id)}
                          />
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-zinc-900 group-hover:text-primary transition-colors">{m.fullName}</span>
                            <span className="text-xs text-zinc-500">{m.email}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border",
                            m.voiceGroup === 'Soprano' ? "bg-rose-50 border-rose-100 text-rose-700" :
                            m.voiceGroup === 'Alto' ? "bg-amber-50 border-amber-100 text-amber-700" :
                            m.voiceGroup === 'Tenor' ? "bg-emerald-50 border-emerald-100 text-emerald-700" :
                            "bg-blue-50 border-blue-100 text-blue-700"
                          )}>
                            <Music className="w-3 h-3" />
                            {m.voiceGroup}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            "px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all",
                            m.role === 'Trainee' ? "bg-accent/5 text-accent border-accent/20" : "bg-primary/5 text-primary border-primary/20"
                          )}>
                            {m.role}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className={cn(
                            "text-xl font-black tabular-nums",
                            m.leaveCredits > 0 ? "text-primary" : "text-zinc-300"
                          )}>
                            {m.leaveCredits}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <button 
                              onClick={() => setEditingMember(m)}
                              className="px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/5 rounded-lg transition-all"
                            >
                              Edit
                            </button>
                            <button 
                              onClick={() => setDeleteConfirm({ id: m.id, type: 'member' })}
                              className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredMembers.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-zinc-500 font-medium">
                          No members found matching your search.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              ) : activeTab === 'ootd' ? (
                <div className="p-8 space-y-12">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold text-zinc-900 italic">OOTD Settings</h2>
                      <p className="text-sm text-zinc-500 font-medium tracking-wide">Configure Outfit Of The Day requirements</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 bg-zinc-100 p-1.5 rounded-2xl border border-zinc-200">
                        <button
                          onClick={() => setOotdData(prev => ({ ...prev, enabled: true }))}
                          className={cn(
                            "px-4 py-2 rounded-xl text-xs font-black uppercase transition-all",
                            ootdData.enabled ? "bg-white text-emerald-600 shadow-sm" : "text-zinc-400"
                          )}
                        >
                          Visible
                        </button>
                        <button
                          onClick={() => setOotdData(prev => ({ ...prev, enabled: false }))}
                          className={cn(
                            "px-4 py-2 rounded-xl text-xs font-black uppercase transition-all",
                            !ootdData.enabled ? "bg-white text-zinc-600 shadow-sm" : "text-zinc-400"
                          )}
                        >
                          Hidden
                        </button>
                      </div>
                      <button 
                        onClick={handleOOTDSave}
                        disabled={isSavingOOTD}
                        className="px-6 py-3 bg-primary text-white font-bold rounded-2xl hover:bg-primary/90 transition-all flex items-center gap-2 shadow-lg shadow-primary/20 disabled:opacity-50"
                      >
                        {isSavingOOTD ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        Save OOTD
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                    <div className="space-y-8">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-blue-50 rounded-[1.5rem]">
                          <Users className="w-6 h-6 text-blue-600" />
                        </div>
                        <h3 className="text-xl font-bold text-zinc-900 italic">For Boys</h3>
                      </div>
                      <div className="space-y-4">
                        <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-1">Outfit Image URL or Upload</label>
                        <div className="flex gap-2">
                          <input 
                            type="url"
                            value={ootdData.boysImage}
                            onChange={(e) => setOotdData(prev => ({ ...prev, boysImage: e.target.value }))}
                            className="flex-1 px-6 py-4 bg-zinc-50 border border-zinc-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all font-medium text-sm"
                            placeholder="https://example.com/boys-outfit.jpg"
                          />
                          {ootdData.boysImage && (
                            <button 
                              onClick={() => setOotdData(prev => ({ ...prev, boysImage: '' }))}
                              className="px-4 py-2 bg-zinc-100 text-zinc-500 rounded-2xl hover:bg-zinc-200 transition-colors"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                        <div 
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => handleImageDrop(e, 'boys')}
                          onClick={() => document.getElementById('boys-file-input')?.click()}
                          className="aspect-[4/5] bg-zinc-100 rounded-3xl border-2 border-dashed border-zinc-200 flex items-center justify-center overflow-hidden hover:border-primary transition-colors cursor-pointer group relative"
                        >
                          <input 
                            id="boys-file-input"
                            type="file" 
                            accept="image/*"
                            onChange={(e) => handleImageFileSelect(e, 'boys')}
                            className="hidden"
                          />
                          {ootdData.boysImage ? (
                            <>
                              <img 
                                src={ootdData.boysImage} 
                                alt="Boys Outfit" 
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <p className="text-white text-xs font-bold uppercase tracking-widest">Change Image</p>
                              </div>
                            </>
                          ) : (
                            <div className="text-center space-y-2 p-6">
                              <Shirt className="w-12 h-12 text-zinc-300 mx-auto" />
                              <p className="text-xs text-zinc-400 font-bold uppercase tracking-widest leading-relaxed">Drag & Drop or Click to Upload</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-8">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-rose-50 rounded-[1.5rem]">
                          <Users className="w-6 h-6 text-rose-600" />
                        </div>
                        <h3 className="text-xl font-bold text-zinc-900 italic">For Girls</h3>
                      </div>
                      <div className="space-y-4">
                        <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-1">Outfit Image URL or Upload</label>
                        <div className="flex gap-2">
                          <input 
                            type="url"
                            value={ootdData.girlsImage}
                            onChange={(e) => setOotdData(prev => ({ ...prev, girlsImage: e.target.value }))}
                            className="flex-1 px-6 py-4 bg-zinc-50 border border-zinc-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all font-medium text-sm"
                            placeholder="https://example.com/girls-outfit.jpg"
                          />
                          {ootdData.girlsImage && (
                            <button 
                              onClick={() => setOotdData(prev => ({ ...prev, girlsImage: '' }))}
                              className="px-4 py-2 bg-zinc-100 text-zinc-500 rounded-2xl hover:bg-zinc-200 transition-colors"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                        <div 
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => handleImageDrop(e, 'girls')}
                          onClick={() => document.getElementById('girls-file-input')?.click()}
                          className="aspect-[4/5] bg-zinc-100 rounded-3xl border-2 border-dashed border-zinc-200 flex items-center justify-center overflow-hidden hover:border-primary transition-colors cursor-pointer group relative"
                        >
                          <input 
                            id="girls-file-input"
                            type="file" 
                            accept="image/*"
                            onChange={(e) => handleImageFileSelect(e, 'girls')}
                            className="hidden"
                          />
                          {ootdData.girlsImage ? (
                            <>
                              <img 
                                src={ootdData.girlsImage} 
                                alt="Girls Outfit" 
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <p className="text-white text-xs font-bold uppercase tracking-widest">Change Image</p>
                              </div>
                            </>
                          ) : (
                            <div className="text-center space-y-2 p-6">
                              <Shirt className="w-12 h-12 text-zinc-300 mx-auto" />
                              <p className="text-xs text-zinc-400 font-bold uppercase tracking-widest leading-relaxed">Drag & Drop or Click to Upload</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 pt-6">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-1">Optional Description / Notes</label>
                    <textarea 
                      value={ootdData.description}
                      onChange={(e) => setOotdData(prev => ({ ...prev, description: e.target.value }))}
                      className="w-full px-6 py-4 bg-zinc-50 border border-zinc-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all font-medium min-h-[100px]"
                      placeholder="e.g. Wear black shoes and long socks..."
                    />
                  </div>
                </div>
              ) : activeTab === 'audit' ? (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-50/50">
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Timestamp</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Admin</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Action</th>
                      <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {filteredAuditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-zinc-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-sm text-zinc-600 font-medium">
                            <Clock className="w-4 h-4 text-zinc-400" />
                            {format(new Date(log.timestamp), 'MMM dd, HH:mm:ss')}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-zinc-900">{log.adminEmail}</span>
                            <span className="text-[10px] text-zinc-400 font-mono uppercase tracking-tighter">{log.adminUid}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm font-bold text-zinc-700">{log.action}</span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">{log.targetCollection || 'N/A'}</span>
                            <span className="text-[10px] text-zinc-400 font-mono">{log.targetId || 'N/A'}</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredAuditLogs.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-6 py-12 text-center text-zinc-500 font-medium">
                          No audit logs found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              ) : null}
            </div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-8 shadow-sm space-y-6">
          <h3 className="text-xl font-bold text-zinc-900">
            {activeTab === 'notifications' ? 'Absence Reason Distribution' : activeTab === 'speakup' ? 'Submission Types' : activeTab === 'logistics' ? 'Item Condition' : activeTab === 'assignments' ? 'Assignment Status' : activeTab === 'members' ? 'Role Distribution' : 'Admin Activity'}
          </h3>
          <div className="h-[350px] w-full min-h-[350px]">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart 
                data={activeTab === 'notifications' ? statsData : activeTab === 'speakup' ? [
                  { name: 'Feedback', count: speakUpSubmissions.filter(s => s.submissionType === 'Feedback').length },
                  { name: 'Suggestion', count: speakUpSubmissions.filter(s => s.submissionType === 'Suggestion').length },
                  { name: 'Concern', count: speakUpSubmissions.filter(s => s.submissionType === 'Concern').length },
                  { name: 'Complaint', count: speakUpSubmissions.filter(s => s.submissionType === 'Complaint').length },
                ] : activeTab === 'logistics' ? [
                  { name: 'Good Condition', count: logisticsEntries.filter(l => !l.isDamaged).length },
                  { name: 'Damaged', count: logisticsEntries.filter(l => l.isDamaged).length },
                ] : activeTab === 'members' ? [
                  { name: 'Regular', count: members.filter(m => m.role === 'Regular').length },
                  { name: 'Trainee', count: members.filter(m => m.role === 'Trainee').length },
                ] : [
                  { name: 'Status Updates', count: auditLogs.filter(l => l.action.includes('Status')).length },
                  { name: 'Deletions', count: auditLogs.filter(l => l.action.includes('Deleted')).length },
                  { name: 'Exports', count: auditLogs.filter(l => l.action.includes('Exported') || l.action.includes('Generated')).length },
                ]} 
                layout="vertical" 
                margin={{ left: 10, right: 30 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f4f4f5" />
                <XAxis type="number" hide />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  axisLine={false} 
                  tickLine={false}
                  width={150}
                  tick={{ fontSize: 13, fontWeight: 600, fill: '#71717a' }}
                />
                <Tooltip 
                  cursor={{ fill: '#f4f4f5' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', backgroundColor: '#000000', color: '#f4f4f5' }}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={24}>
                  {(activeTab === 'notifications' ? statsData : activeTab === 'speakup' ? [
                    { name: 'Feedback', count: 0 },
                    { name: 'Suggestion', count: 0 },
                    { name: 'Concern', count: 0 },
                    { name: 'Complaint', count: 0 },
                  ] : activeTab === 'logistics' ? [
                    { name: 'Good Condition', count: 0 },
                    { name: 'Damaged', count: 0 },
                  ] : activeTab === 'members' ? [
                    { name: 'Regular', count: 0 },
                    { name: 'Trainee', count: 0 },
                  ] : [
                    { name: 'Status Updates', count: 0 },
                    { name: 'Deletions', count: 0 },
                    { name: 'Exports', count: 0 },
                  ]).map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={activeTab === 'notifications' 
                        ? REASON_COLORS[entry.name as keyof typeof REASON_COLORS]
                        : activeTab === 'speakup'
                          ? ['#1e3a8a', '#d4af37', '#3b82f6', '#f59e0b'][index % 4]
                          : activeTab === 'logistics'
                            ? ['#10b981', '#ef4444'][index % 2]
                            : activeTab === 'members'
                              ? ['#3b82f6', '#d4af37'][index % 2]
                              : ['#6366f1', '#f43f5e', '#10b981'][index % 3]
                      } 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-8 shadow-sm space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-amber-50 rounded-2xl">
                <Mail className="w-5 h-5 text-amber-600" />
              </div>
              <h3 className="text-xl font-bold text-zinc-900">Email Reminders</h3>
            </div>
            
            <p className="text-zinc-500 leading-relaxed font-medium">
              Send a general reminder to all members to submit an absence notification.
            </p>

            <button 
              onClick={async () => {
                const toastId = toast.loading('Sending reminders...');
                try {
                  const response = await fetch('/api/trigger-reminders', { method: 'POST' });
                  if (!response.ok) throw new Error('Reminder trigger failed');
                  const result = await response.json();
                  toast.success(result.message || 'Reminders sent successfully', { id: toastId });
                } catch (err) {
                  toast.error('Failed to trigger reminders', { id: toastId });
                }
              }}
              className="w-full py-4 bg-amber-600 text-white font-bold rounded-2xl hover:bg-amber-700 transition-all flex items-center justify-center gap-3 shadow-xl shadow-amber-600/20 active:scale-[0.98]"
            >
              <Send className="w-5 h-5" />
              Trigger Now
            </button>
          </div>

          <div className="bg-primary rounded-3xl p-8 text-white space-y-6 relative overflow-hidden group shadow-xl shadow-primary/20">
            <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-white/5 rounded-full group-hover:scale-150 transition-transform duration-700" />
            <div className="relative space-y-4">
              <h3 className="text-xl font-bold">Quick Export</h3>
              <p className="text-white/80 leading-relaxed font-medium">
                Generate a report {activeTab === 'notifications' ? 'attendance notifications' : activeTab === 'speakup' ? 'speak-up submissions' : activeTab === 'logistics' ? 'logistics entries' : activeTab === 'members' ? 'chorale members' : 'system records'}.
              </p>
              <button 
                onClick={exportExcel}
                className="w-full py-4 bg-white text-primary font-bold rounded-2xl hover:bg-zinc-100 transition-all flex items-center justify-center gap-3 active:scale-[0.98]"
              >
                <Download className="w-5 h-5" />
                Download Report
              </button>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-sm border border-zinc-200 rounded-3xl p-8 shadow-sm space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-primary/10 rounded-2xl">
                <BarChart3 className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-xl font-bold text-zinc-900">Custom Reports</h3>
            </div>
            
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex p-1.5 bg-zinc-100 rounded-2xl">
                  <button onClick={() => setReportType('notifications')} className={cn("flex-1 py-2 text-xs font-bold rounded-xl transition-all", reportType === 'notifications' ? "bg-white text-primary shadow-sm" : "text-zinc-500")}>Absence</button>
                  <button onClick={() => setReportType('speakup')} className={cn("flex-1 py-2 text-xs font-bold rounded-xl transition-all", reportType === 'speakup' ? "bg-white text-primary shadow-sm" : "text-zinc-500")}>Speak-Up</button>
                  <button onClick={() => setReportType('logistics')} className={cn("flex-1 py-2 text-xs font-bold rounded-xl transition-all", reportType === 'logistics' ? "bg-white text-primary shadow-sm" : "text-zinc-500")}>Logistics</button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <input type="date" value={reportRange.start} onChange={(e) => setReportRange(prev => ({ ...prev, start: e.target.value }))} className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs" />
                <input type="date" value={reportRange.end} onChange={(e) => setReportRange(prev => ({ ...prev, end: e.target.value }))} className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs" />
              </div>

              <button 
                onClick={generateCustomReport}
                disabled={isGenerating}
                className="w-full py-4 bg-primary text-white font-bold rounded-2xl hover:bg-primary/90 transition-all flex items-center justify-center gap-3 disabled:opacity-50 active:scale-[0.98]"
              >
                <Download className="w-4 h-4" />
                Generate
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
                    Are you sure you want to delete this {deleteConfirm.type === 'notification' ? 'absence notification' : deleteConfirm.type === 'speakup' ? 'speak-up submission' : deleteConfirm.type === 'member' ? 'chorale member' : 'logistics entry'}? This action cannot be undone.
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

        {viewingNotification && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setViewingNotification(null)}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-3xl p-8 shadow-2xl space-y-6 overflow-y-auto max-h-[90vh]"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-zinc-900">Notification Details</h3>
                <button 
                  onClick={() => setViewingNotification(null)}
                  className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                >
                  <XCircle className="w-6 h-6 text-zinc-400" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Member Name</p>
                  <p className="text-zinc-900 font-bold">{viewingNotification.fullName}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Voice Section</p>
                  <p className="text-zinc-900 font-bold">{viewingNotification.voiceSection}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Email Address</p>
                  <p className="text-zinc-900 font-bold">{viewingNotification.email}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Status</p>
                  <span className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold",
                    viewingNotification.status === 'Approved' && "bg-green-50 text-green-700",
                    viewingNotification.status === 'Pending' && "bg-amber-50 text-amber-700",
                    viewingNotification.status === 'Rejected' && "bg-red-50 text-red-700"
                  )}>
                    {viewingNotification.status}
                  </span>
                </div>
              </div>

              <div className="p-6 bg-zinc-50 rounded-2xl space-y-4">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Event / Activity</p>
                  <p className="text-zinc-900 font-bold">{viewingNotification.eventToMiss}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Date of Absence</p>
                  <p className="text-zinc-900 font-bold">{format(new Date(viewingNotification.dateOfAbsence), 'MMMM dd, yyyy')}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Reason for Absence</p>
                  <p className="text-zinc-900 font-medium leading-relaxed">{viewingNotification.reasonForAbsence || 'No reason provided'}</p>
                </div>
              </div>

              {viewingNotification.adminRemarks && (
                <div className="p-6 bg-primary/5 border border-primary/10 rounded-2xl space-y-2">
                  <p className="text-[10px] font-bold text-primary uppercase tracking-widest">Admin Remarks</p>
                  <p className="text-zinc-900 font-medium italic">"{viewingNotification.adminRemarks}"</p>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button 
                  onClick={() => setViewingNotification(null)}
                  className="w-full py-4 bg-zinc-900 text-white font-bold rounded-2xl hover:bg-zinc-800 transition-all"
                >
                  Close Details
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {viewingSpeakUp && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setViewingSpeakUp(null)}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-3xl p-8 shadow-2xl space-y-6 overflow-y-auto max-h-[90vh]"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-zinc-900">Submission Details</h3>
                <button 
                  onClick={() => setViewingSpeakUp(null)}
                  className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                >
                  <XCircle className="w-6 h-6 text-zinc-400" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Submitter Name</p>
                  <p className="text-zinc-900 font-bold">{viewingSpeakUp.name || 'Anonymous'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Submission Type</p>
                  <span className={cn(
                    "inline-flex px-2 py-1 rounded-lg text-xs font-bold",
                    viewingSpeakUp.submissionType === 'Feedback' && "bg-blue-50 text-blue-700",
                    viewingSpeakUp.submissionType === 'Suggestion' && "bg-green-50 text-green-700",
                    viewingSpeakUp.submissionType === 'Concern' && "bg-amber-50 text-amber-700",
                    viewingSpeakUp.submissionType === 'Complaint' && "bg-red-50 text-red-700"
                  )}>
                    {viewingSpeakUp.submissionType}
                  </span>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Urgency</p>
                  <p className={cn(
                    "text-zinc-900 font-bold",
                    viewingSpeakUp.urgency === 'Urgent' ? "text-red-600" : "text-zinc-900"
                  )}>{viewingSpeakUp.urgency}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Feeling</p>
                  <div className="flex items-center gap-2">
                    {viewingSpeakUp.feeling === 'Good' && <><Smile className="w-5 h-5 text-green-500" /> <span className="text-sm font-bold text-zinc-900">Good</span></>}
                    {viewingSpeakUp.feeling === 'Neutral' && <><Meh className="w-5 h-5 text-zinc-400" /> <span className="text-sm font-bold text-zinc-900">Neutral</span></>}
                    {viewingSpeakUp.feeling === 'Concerned' && <><Meh className="w-5 h-5 text-amber-500" /> <span className="text-sm font-bold text-zinc-900">Concerned</span></>}
                    {viewingSpeakUp.feeling === 'Frustrated' && <><Frown className="w-5 h-5 text-red-500" /> <span className="text-sm font-bold text-zinc-900">Frustrated</span></>}
                  </div>
                </div>
              </div>

              <div className="p-6 bg-zinc-50 rounded-2xl space-y-4">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Message Content</p>
                  <p className="text-zinc-900 font-medium leading-relaxed whitespace-pre-wrap">{viewingSpeakUp.message}</p>
                </div>
              </div>

              {viewingSpeakUp.wantsResponse === 'Yes, please contact me' && (
                <div className="p-6 bg-primary/5 border border-primary/10 rounded-2xl space-y-2">
                  <p className="text-[10px] font-bold text-primary uppercase tracking-widest">Contact Information</p>
                  <p className="text-zinc-900 font-medium">Please response to: <span className="font-bold">{viewingSpeakUp.contactDetails}</span></p>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button 
                  onClick={() => setViewingSpeakUp(null)}
                  className="w-full py-4 bg-zinc-900 text-white font-bold rounded-2xl hover:bg-zinc-800 transition-all font-sans"
                >
                  Close Submission
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {reviewingNotification && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setReviewingNotification(null)}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl space-y-6"
            >
              <div className="flex flex-col items-center text-center space-y-4">
                <div className={cn(
                  "p-4 rounded-full",
                  reviewingNotification.status === 'Approved' ? "bg-green-50" : "bg-red-50"
                )}>
                  {reviewingNotification.status === 'Approved' ? (
                    <CheckCircle2 className="w-8 h-8 text-green-600" />
                  ) : (
                    <XCircle className="w-8 h-8 text-red-600" />
                  )}
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-zinc-900">
                    {reviewingNotification.status === 'Approved' ? 'Approve' : 'Reject'} Absence Request
                  </h3>
                  <p className="text-sm text-zinc-500">
                    Reviewing request for <strong>{reviewingNotification.notification.fullName}</strong>. 
                    An email notification will be sent to <strong>{reviewingNotification.notification.email}</strong>.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-zinc-50 rounded-2xl space-y-2 text-sm">
                  <p className="text-zinc-500 font-medium uppercase text-[10px] tracking-wider">Request Details</p>
                  <p className="text-zinc-900"><strong>Event:</strong> {reviewingNotification.notification.eventToMiss}</p>
                  <p className="text-zinc-900"><strong>Date:</strong> {format(new Date(reviewingNotification.notification.dateOfAbsence), 'MMMM dd, yyyy')}</p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-zinc-700 ml-1">Admin Remarks (Optional)</label>
                  <textarea
                    value={adminRemarks}
                    onChange={(e) => setAdminRemarks(e.target.value)}
                    placeholder="Add a reason or additional instructions..."
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all text-zinc-900 placeholder-zinc-400 min-h-[100px] resize-none"
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <button 
                  onClick={() => setReviewingNotification(null)}
                  className="flex-1 py-3 bg-zinc-100 text-zinc-600 font-bold rounded-xl hover:bg-zinc-200 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => handleStatusUpdate(reviewingNotification.id, reviewingNotification.status, adminRemarks)}
                  disabled={isUpdatingStatus}
                  className={cn(
                    "flex-1 py-3 text-white font-bold rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50",
                    reviewingNotification.status === 'Approved' ? "bg-green-600 hover:bg-green-700 shadow-green-200" : "bg-red-600 hover:bg-red-700 shadow-red-200"
                  )}
                >
                  {isUpdatingStatus ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      Confirm {reviewingNotification.status}
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
        {editingMember && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingMember(null)}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl space-y-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-zinc-900">Edit Member</h3>
                <button 
                  onClick={() => setEditingMember(null)}
                  className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                >
                  <XCircle className="w-6 h-6 text-zinc-400" />
                </button>
              </div>

              <form onSubmit={handleMemberUpdate} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Full Name</label>
                  <input 
                    type="text"
                    required
                    value={editingMember.fullName}
                    onChange={(e) => setEditingMember({...editingMember, fullName: e.target.value})}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all font-medium"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Email Address</label>
                  <input 
                    type="email"
                    required
                    value={editingMember.email}
                    onChange={(e) => setEditingMember({...editingMember, email: e.target.value})}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Voice Group</label>
                    <select 
                      value={editingMember.voiceGroup}
                      onChange={(e) => setEditingMember({...editingMember, voiceGroup: e.target.value as any})}
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 transition-all font-bold"
                    >
                      <option value="Soprano">Soprano</option>
                      <option value="Alto">Alto</option>
                      <option value="Tenor">Tenor</option>
                      <option value="Bass">Bass</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Role</label>
                    <select 
                      value={editingMember.role}
                      onChange={(e) => setEditingMember({...editingMember, role: e.target.value as any})}
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 transition-all font-bold"
                    >
                      <option value="Regular">Regular</option>
                      <option value="Trainee">Trainee</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Leave Credit Balance</label>
                  <div className="relative">
                    <input 
                      type="number"
                      required
                      min="0"
                      value={editingMember.leaveCredits}
                      onChange={(e) => setEditingMember({...editingMember, leaveCredits: parseInt(e.target.value) || 0})}
                      className="w-full pl-4 pr-12 py-3 bg-primary/5 border border-primary/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all font-black text-xl text-primary"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-primary/40 font-bold">cr</span>
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setEditingMember(null)}
                    className="flex-1 py-3 px-4 bg-zinc-100 text-zinc-900 font-bold rounded-2xl hover:bg-zinc-200 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdatingMember}
                    className="flex-1 py-3 px-4 bg-primary text-white font-bold rounded-2xl hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isUpdatingMember && <Loader2 className="w-4 h-4 animate-spin" />}
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {showBulkCreditModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowBulkCreditModal(false)}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl space-y-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-primary/10 rounded-2xl">
                    <Plus className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-zinc-900">Adjust Credits</h3>
                    <p className="text-xs text-zinc-500 font-medium">Updating {selectedIds.length} members</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowBulkCreditModal(false)}
                  className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                >
                  <XCircle className="w-6 h-6 text-zinc-400" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="flex p-1 bg-zinc-100 rounded-xl">
                  <button
                    onClick={() => setBulkCreditMode('add')}
                    className={cn(
                      "flex-1 py-2 text-xs font-bold rounded-lg transition-all",
                      bulkCreditMode === 'add' ? "bg-white text-primary shadow-sm" : "text-zinc-500 hover:text-zinc-700"
                    )}
                  >
                    Add Credits
                  </button>
                  <button
                    onClick={() => setBulkCreditMode('set')}
                    className={cn(
                      "flex-1 py-2 text-xs font-bold rounded-lg transition-all",
                      bulkCreditMode === 'set' ? "bg-white text-primary shadow-sm" : "text-zinc-500 hover:text-zinc-700"
                    )}
                  >
                    Set Exactly
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">
                      {bulkCreditMode === 'add' ? 'Increase/Decrease by' : 'Set credits to'}
                    </label>
                    <div className="flex items-center gap-4">
                      <button 
                        onClick={() => setBulkCreditAdjustment(prev => prev - 1)}
                        className="p-3 bg-zinc-100 rounded-xl hover:bg-zinc-200 transition-colors"
                      >
                        <Minus className="w-5 h-5 text-zinc-600" />
                      </button>
                      <input 
                        type="number"
                        value={bulkCreditAdjustment}
                        onChange={(e) => setBulkCreditAdjustment(Number(e.target.value))}
                        className="flex-1 px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-center text-xl font-black text-primary focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all"
                      />
                      <button 
                        onClick={() => setBulkCreditAdjustment(prev => prev + 1)}
                        className="p-3 bg-zinc-100 rounded-xl hover:bg-zinc-200 transition-colors"
                      >
                        <Plus className="w-5 h-5 text-zinc-600" />
                      </button>
                    </div>
                  </div>

                  <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-800 font-medium leading-relaxed">
                      This will {bulkCreditMode === 'add' ? `add ${bulkCreditAdjustment}` : `set credits to ${bulkCreditAdjustment}`} for all {selectedIds.length} selected members. This action cannot be easily undone.
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button 
                    onClick={() => setShowBulkCreditModal(false)}
                    className="flex-1 py-4 bg-zinc-100 text-zinc-600 font-bold rounded-2xl hover:bg-zinc-200 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleBulkCreditUpdate}
                    disabled={isBulkUpdatingCredits}
                    className="flex-1 py-4 bg-primary text-white font-bold rounded-2xl hover:bg-primary/90 transition-all shadow-xl shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isBulkUpdatingCredits ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>Apply to {selectedIds.length} Members</>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {isAddingMember && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddingMember(false)}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl space-y-6"
            >
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <h3 className="text-2xl font-bold text-zinc-900">Add New Member</h3>
                  <p className="text-sm text-zinc-500">Create a new record in the chorale directory.</p>
                </div>
                <button 
                  onClick={() => setIsAddingMember(false)}
                  className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                >
                  <XCircle className="w-6 h-6 text-zinc-400" />
                </button>
              </div>

              <form onSubmit={handleMemberCreate} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Full Name</label>
                  <input 
                    type="text"
                    required
                    value={newMember.fullName}
                    onChange={(e) => setNewMember({...newMember, fullName: e.target.value})}
                    placeholder="Enter full name"
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all font-medium"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Email Address</label>
                  <input 
                    type="email"
                    required
                    value={newMember.email}
                    onChange={(e) => setNewMember({...newMember, email: e.target.value})}
                    placeholder="example@email.com"
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Voice Group</label>
                    <select 
                      value={newMember.voiceGroup}
                      onChange={(e) => setNewMember({...newMember, voiceGroup: e.target.value as any})}
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none font-bold"
                    >
                      <option value="Soprano">Soprano</option>
                      <option value="Alto">Alto</option>
                      <option value="Tenor">Tenor</option>
                      <option value="Bass">Bass</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Role</label>
                    <select 
                      value={newMember.role}
                      onChange={(e) => setNewMember({...newMember, role: e.target.value as any})}
                      className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none font-bold"
                    >
                      <option value="Regular">Regular</option>
                      <option value="Trainee">Trainee</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Initial Leave Credits</label>
                  <input 
                    type="number"
                    required
                    min="0"
                    value={newMember.leaveCredits}
                    onChange={(e) => setNewMember({...newMember, leaveCredits: parseInt(e.target.value) || 0})}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none font-bold"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsAddingMember(false)}
                    className="flex-1 py-3 px-4 bg-zinc-100 text-zinc-900 font-bold rounded-2xl hover:bg-zinc-200 transition-all font-sans"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdatingMember}
                    className="flex-1 py-3 px-4 bg-primary text-white font-bold rounded-2xl hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 disabled:opacity-50 flex items-center justify-center gap-2 font-sans"
                  >
                    {isUpdatingMember && <Loader2 className="w-4 h-4 animate-spin" />}
                    Create Member
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
