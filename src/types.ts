export interface AbsenceNotification {
  id: string;
  fullName: string;
  voiceSection: 'Soprano' | 'Alto' | 'Tenor' | 'Bass';
  dateOfAbsence: string; // ISO 8601
  eventToMiss: string;
  reasonForAbsence: string;
  email: string;
  createdAt: string; // ISO 8601
  status: 'Pending' | 'Approved' | 'Rejected';
  adminRemarks?: string;
  reminderSent?: boolean;
}

export interface SpeakUpSubmission {
  id: string;
  name?: string;
  voicePart?: string;
  submissionType: 'Feedback' | 'Suggestion' | 'Concern' | 'Complaint';
  message: string;
  urgency?: 'Not urgent' | 'Needs attention soon' | 'Urgent';
  wantsResponse?: 'Yes, please contact me' | 'No, just sharing';
  contactDetails?: string;
  feeling?: 'Good' | 'Neutral' | 'Concerned' | 'Frustrated';
  submittedAt: string; // ISO 8601
}

export interface LogisticsEntry {
  id: string;
  itemName: string;
  serialNumber?: string;
  quantity: number;
  isDamaged: boolean;
  itemDescription?: string;
  submittedAt: string; // ISO 8601
}

export interface AuditLog {
  id: string;
  adminEmail: string;
  adminUid: string;
  action: string;
  targetId?: string;
  targetCollection?: string;
  timestamp: string; // ISO 8601
  details?: any;
}

export interface AssignmentRow {
  person: string;
  item: string;
}

export interface AssignmentPanel {
  id: string;
  venue: string;
  callTime: string;
  moveOutTime: string;
  date: string;
  pickup: string;
  goingTo: AssignmentRow[];
  goingBack: AssignmentRow[];
  updatedAt: any; // Firestore Timestamp
}

export interface Announcement {
  id: string;
  enabled: boolean;
  message: string;
  priority: 'info' | 'warning' | 'critical';
  size: 'small' | 'medium' | 'large';
  startDate?: string; // ISO 8601
  endDate?: string; // ISO 8601
  updatedAt: any; // Firestore Timestamp
}

export interface OOTDConfig {
  id: string;
  enabled: boolean;
  boysImage: string;
  girlsImage: string;
  description?: string;
  updatedAt: any; // Firestore Timestamp
}

export interface Member {
  id: string;
  fullName: string;
  email: string;
  voiceGroup: 'Soprano' | 'Alto' | 'Tenor' | 'Bass';
  role: 'Trainee' | 'Regular';
  leaveCredits: number;
  lastCreditUpdate?: any; // Firestore Timestamp
}

export interface CostumeRequest {
  id: string;
  requestDate: string; // ISO 8601
  fullName: string;
  voiceSection: 'Soprano' | 'Alto' | 'Tenor' | 'Bass' | 'Conductor';
  email: string;
  
  eventName: string;
  eventType: 'Concert' | 'Mass Service' | 'Performance/Gig' | 'Others';
  eventTypeSpecify?: string;
  eventDate: string; // ISO 8601
  venue: string;
  
  category: 'Uniform' | 'Costume';
  costumeNeeds: string;
  preferredSize: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'Others';
  preferredSizeSpecify?: string;
  
  accessories: boolean;
  footwear: boolean;
  additionalRequirementSpecify: string;
  
  status: 'Pending' | 'Approved' | 'Rejected';
  submittedAt: string; // ISO 8601
}
