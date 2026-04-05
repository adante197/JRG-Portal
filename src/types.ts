export interface AbsenceNotification {
  id: string;
  fullName: string;
  voiceSection: 'Soprano' | 'Alto' | 'Tenor' | 'Bass';
  dateOfAbsence: string; // ISO 8601
  eventToMiss: 'Monthly Leave Credit' | 'Personal Emergency' | 'Health/Medical Reason' | 'Family Concern' | 'Work Conflict' | 'School Conflict' | 'Others';
  reasonForAbsence?: string;
  email: string;
  createdAt: string; // ISO 8601
  status: 'Pending' | 'Approved' | 'Rejected';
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
