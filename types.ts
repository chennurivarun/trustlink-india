
export enum UserRole {
  EMPLOYEE = 'EMPLOYEE',
  DEALERSHIP_OWNER = 'DEALERSHIP_OWNER',
  HR_ADMIN = 'HR_ADMIN',
  HIRING_MANAGER = 'HIRING_MANAGER',
  VERIFIER = 'VERIFIER',
  AUDITOR = 'AUDITOR'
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

export enum EmploymentLinkStatus {
  PENDING_CONFIRMATION = 'PENDING_CONFIRMATION',
  ACTIVE = 'ACTIVE',
  EXITED = 'EXITED'
}

export enum ReviewType {
  MONTHLY = 'MONTHLY',
  EXIT = 'EXIT',
  QUARTERLY = 'QUARTERLY'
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
  panVerified: boolean;
  panLast4: string;
  aadhaarVerified: boolean;
  addressVerified: boolean;
  currentAddress: Address;
  overallRating: number;
  incidentCount: number;
  onboardingStep: number;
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
  status: 'PENDING_VALIDATION' | 'VALIDATED' | 'REJECTED';
}

export interface RosterEmployee {
  id: string;
  employeeId: string;
  euid: string;
  fullName: string;
  role: string;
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
