
export enum UserRole {
  EMPLOYEE = 'EMPLOYEE',
  DEALERSHIP_OWNER = 'DEALERSHIP_OWNER',
  VERIFIER = 'VERIFIER',
  AUDITOR = 'AUDITOR',
  TRUSTLINK_ADMIN = 'TRUSTLINK_ADMIN'
}

export enum VerificationStatus {
  DRAFT = 'DRAFT',
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
  CLAIMED = 'CLAIMED',
  DISPUTED = 'DISPUTED',
  UNDER_REVIEW = 'UNDER_REVIEW'
}

export enum OrgStatus {
  ACTIVE = 'ACTIVE',
  CLOSING = 'CLOSING',
  CLOSED = 'CLOSED',
  BANNED = 'BANNED',
  ARCHIVED = 'ARCHIVED'
}

export enum EmploymentLinkStatus {
  PENDING_EMPLOYEE_CONFIRMATION = 'PENDING_EMPLOYEE_CONFIRMATION',
  PENDING_HR_EVIDENCE = 'PENDING_HR_EVIDENCE',
  VERIFIED_ACTIVE = 'VERIFIED_ACTIVE',
  EXITED = 'EXITED',
  EXITED_SYSTEM_CLOSED = 'EXITED_SYSTEM_CLOSED',
  ORPHANED_CLOSED = 'ORPHANED_CLOSED',
  ORPHANED_SUPPORT = 'ORPHANED_SUPPORT'
}

export enum ReviewType {
  EXIT = 'EXIT',
  MILESTONE = 'MILESTONE',
  INCIDENT = 'INCIDENT'
}

export enum MilestoneType {
  PROBATION = 'PROBATION',
  PROMOTION = 'PROMOTION',
  PIP = 'PIP',
  DISCIPLINARY = 'DISCIPLINARY',
  TRANSFER = 'TRANSFER'
}

export enum IncidentSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export enum ExitReason {
  RESIGNATION = 'RESIGNATION',
  PERFORMANCE = 'PERFORMANCE',
  DISCIPLINARY = 'DISCIPLINARY',
  BETTER_OPPORTUNITY = 'BETTER_OPPORTUNITY',
  ABSCONDING = 'ABSCONDING',
  RETIREMENT = 'RETIREMENT'
}

export interface Address {
  house: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
}

export interface Organization {
  id: string;
  name: string;
  type: 'DEALER' | 'WORKSHOP' | 'BOTH';
  gstin?: string;
  dealerCode?: string;
  verificationStatus: VerificationStatus;
  status: OrgStatus;
  trustScore: number;
  branches: Branch[];
  reputation: OrgReputation;
}

export interface OrgReputation {
  employeeSatisfaction: number; // 1-5
  onTimeSalary: 'ALWAYS' | 'USUALLY' | 'SOMETIMES' | 'POOR';
  disputeRate: number; // Percentage
  incidentApprovalRate: number; // Percentage
  raterCredibility: 'HIGH' | 'MEDIUM' | 'LOW';
  verificationDate: string;
}

export interface Branch {
  id: string;
  name: string;
  address: string;
  city: string;
}

export interface EmployeeProfile {
  id: string;
  euid: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  summary: string;
  onboardingComplete: boolean;
  skills: string[];
  panVerified: boolean;
  panLast4: string;
  panName: string;
  aadhaarVerified: boolean;
  aadhaarName: string;
  addressVerified: boolean;
  currentAddress: Address;
  overallRating: number;
  incidentCount: number;
  onboardingStep: number;
  status: EmploymentLinkStatus;
}

export interface EmployerReview {
  id: string;
  employeeId: string;
  orgId: string;
  orgName: string;
  orgVerified: boolean;
  reviewerName: string;
  reviewerRole: string;
  reviewerVerified: boolean;
  role: string;
  startDate: string;
  endDate: string | null;
  type: ReviewType;
  ratings: {
    attendance: number;
    sopCompliance: number;
    workQuality: number;
    customerHandling: number;
    integrity: number;
  };
  rehireEligible: 'YES' | 'NO' | 'CONDITIONAL';
  feedback: string;
  milestoneType?: MilestoneType;
  reasonTags?: string[];
  actionPlan?: string;
  exitReason?: ExitReason;
  status: VerificationStatus;
  incident?: IncidentReport;
  employeeResponse?: string;
  dateSubmitted: string;
}

export interface EmployeeToOrgReview {
  id: string;
  employeeId: string;
  employeeName: string;
  orgId: string;
  ratings: {
    culture: number;
    salaryPunctuality: number;
    management: number;
    workLifeBalance: number;
    growth: number;
  };
  feedback: string;
  finalPayoutOnTime?: boolean;
  isAnonymous: boolean;
  dateSubmitted: string;
}

export interface IncidentReport {
  id: string;
  category: 'THEFT' | 'FRAUD' | 'HARASSMENT' | 'ABSCONDING' | 'BEHAVIORAL' | 'OTHER';
  severity: IncidentSeverity;
  description: string;
  date: string;
  actionTaken: string;
  evidenceProvided: boolean;
  internalApprover: string;
  status: 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'DISPUTED';
}

export enum EmploymentType {
  FULL_TIME = 'FULL_TIME',
  PART_TIME = 'PART_TIME',
  CONTRACT = 'CONTRACT',
  CONSULTANT = 'CONSULTANT',
  INTERN = 'INTERN'
}

export interface RosterEmployee {
  id: string;
  employeeId: string;
  euid: string;
  fullName: string;
  role: string;
  employmentType?: EmploymentType; // Default to FULL_TIME if undefined
  branchId: string;
  startDate: string;
  status: EmploymentLinkStatus;
  lastReviewDate?: string;
  averageScore: number;
}

export interface EmploymentRecord {
  id: string;
  orgId: string;
  companyName: string;
  role: string;
  startDate: string;
  endDate: string | null;
  status: VerificationStatus;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'ALERT';
  date: string;
  read: boolean;
  link?: string;
}

export interface DisputeRecord {
  id: string;
  reviewId: string;
  employeeId: string;
  orgId: string;
  reason: string;
  evidence?: string;
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'REJECTED';
  dateSubmitted: string;
}

export enum SupportTicketType {
  RELEASE_REQUEST = 'RELEASE_REQUEST',
  ORG_CLOSURE = 'ORG_CLOSURE',
  TRANSFER_VERIFICATION = 'TRANSFER_VERIFICATION',
  DISPUTE = 'DISPUTE'
}

export enum TicketStatus {
  OPEN = 'OPEN',
  IN_REVIEW = 'IN_REVIEW',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED'
}

export interface SupportTicket {
  id: string;
  type: SupportTicketType;
  subjectId: string; // Employee ID or Org ID
  subjectName: string;
  requesterId: string;
  requesterName: string;
  reason: string;
  evidence: string[]; // Hashes or URLs
  status: TicketStatus;
  priority: 'NORMAL' | 'HIGH' | 'CRITICAL';
  createdAt: string;
  updatedAt: string;
  auditLog: {
    adminId: string;
    action: string;
    timestamp: string;
    comment: string;
  }[];
}

// Admin-specific types
export interface AdminAction {
  id: string;
  adminId: string;
  adminName: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'VERIFY' | 'SUSPEND' | 'RESTORE';
  entityType: 'EMPLOYEE' | 'ORGANIZATION' | 'REVIEW' | 'TICKET';
  entityId: string;
  timestamp: string;
  details: string;
  metadata?: Record<string, any>;
}

export interface SystemStats {
  totalEmployees: number;
  activeEmployees: number;
  totalOrganizations: number;
  activeOrganizations: number;
  totalReviews: number;
  pendingTickets: number;
  averageTrustScore: number;
  lastUpdated: string;
}

export enum AdminViewTab {
  DASHBOARD = 'DASHBOARD',
  EMPLOYEES = 'EMPLOYEES',
  ORGANIZATIONS = 'ORGANIZATIONS',
  REVIEWS = 'REVIEWS',
  TICKETS = 'TICKETS',
  ANALYTICS = 'ANALYTICS',
  AUDIT_LOG = 'AUDIT_LOG',
  SETTINGS = 'SETTINGS'
}

// Hiring Manager specific types
export interface SavedCandidate {
  id: string;
  employeeId: string;
  savedBy: string;
  savedAt: string;
  notes: string;
  stage: CandidateStage;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
}

export enum CandidateStage {
  IDENTIFIED = 'IDENTIFIED',
  SCREENING = 'SCREENING',
  INTERVIEW_SCHEDULED = 'INTERVIEW_SCHEDULED',
  INTERVIEWED = 'INTERVIEWED',
  OFFER_EXTENDED = 'OFFER_EXTENDED',
  HIRED = 'HIRED',
  REJECTED = 'REJECTED'
}

export interface CandidateNote {
  id: string;
  candidateId: string;
  authorName: string;
  note: string;
  timestamp: string;
}

export interface AdvancedSearchFilters {
  minRating?: number;
  maxRating?: number;
  skills?: string[];
  city?: string;
  maxIncidents?: number;
  verificationStatus?: ('PAN' | 'AADHAAR' | 'ADDRESS')[];
  employmentStatus?: EmploymentLinkStatus[];
}

// System Verifier specific types
export interface TicketAssignment {
  ticketId: string;
  assignedTo: string;
  assignedBy: string;
  assignedAt: string;
}

export interface TicketSLA {
  ticketId: string;
  createdAt: string;
  targetResolutionTime: number; // in hours
  isOverdue: boolean;
  hoursRemaining: number;
}

export interface VerificationReport {
  period: string;
  totalTickets: number;
  approvedTickets: number;
  rejectedTickets: number;
  averageResolutionTime: number;
  overdueTickets: number;
}
