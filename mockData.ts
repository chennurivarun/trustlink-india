
import { 
  EmployeeProfile, 
  VerificationStatus, 
  Organization, 
  EmployerReview, 
  IncidentSeverity, 
  ReviewType,
  RosterEmployee,
  EmploymentLinkStatus,
  EmployeeToOrgReview
} from './types';

export const MOCK_ORGS: Organization[] = [
  {
    id: 'org-1',
    name: 'Advaith Hyundai',
    type: 'BOTH',
    gstin: '29AAACA1234E1Z1',
    dealerCode: 'H-BLR-04',
    verificationStatus: VerificationStatus.VERIFIED,
    trustScore: 88,
    branches: [{ id: 'br-1', name: 'Indiranagar Showroom', address: '100ft Road', city: 'Bengaluru' }],
    reputation: {
      employeeSatisfaction: 4.2,
      onTimeSalary: 'ALWAYS',
      disputeRate: 2,
      incidentApprovalRate: 98,
      raterCredibility: 'HIGH',
      verificationDate: '2024-01-15'
    }
  },
  {
    id: 'org-2',
    name: 'Bimal Maruti',
    type: 'DEALER',
    gstin: '29AABCB5678A1Z5',
    dealerCode: 'M-BLR-12',
    verificationStatus: VerificationStatus.VERIFIED,
    trustScore: 76,
    branches: [{ id: 'br-3', name: 'Airport Road', address: 'Yelahanka', city: 'Bengaluru' }],
    reputation: {
      employeeSatisfaction: 3.5,
      onTimeSalary: 'USUALLY',
      disputeRate: 12,
      incidentApprovalRate: 85,
      raterCredibility: 'MEDIUM',
      verificationDate: '2023-11-20'
    }
  }
];

export const MOCK_ORG_REVIEWS: Record<string, EmployeeToOrgReview[]> = {
  'org-1': [
    {
      id: 'or-1',
      employeeId: 'emp-4',
      employeeName: 'Amit Verma',
      orgId: 'org-1',
      ratings: { culture: 4, salaryPunctuality: 5, management: 4, workLifeBalance: 4, growth: 4 },
      feedback: 'Very professional environment. Salaries are always on time.',
      isAnonymous: false,
      dateSubmitted: '2023-12-20'
    }
  ]
};

export const MOCK_ROSTER: RosterEmployee[] = [
  {
    id: 'link-1',
    employeeId: 'emp-1',
    euid: 'EUID-9F3K-27QX',
    fullName: 'Rahul Sharma',
    role: 'Senior Sales Executive',
    branchId: 'br-1',
    startDate: '2022-01-10',
    status: EmploymentLinkStatus.ACTIVE,
    lastReviewDate: '2024-04-01',
    averageScore: 4.8
  },
  {
    id: 'link-2',
    employeeId: 'emp-3',
    euid: 'EUID-7V9M-11WP',
    fullName: 'Kiran Das',
    role: 'Service Advisor',
    branchId: 'br-1',
    startDate: '2023-05-15',
    status: EmploymentLinkStatus.PENDING_CONFIRMATION,
    averageScore: 0
  },
  {
    id: 'link-3',
    employeeId: 'emp-4',
    euid: 'EUID-2R5X-88KY',
    fullName: 'Amit Verma',
    role: 'Technician',
    branchId: 'br-1',
    startDate: '2021-06-01',
    status: EmploymentLinkStatus.EXITED,
    lastReviewDate: '2023-12-15',
    averageScore: 4.2
  }
];

export const MOCK_REVIEWS: Record<string, EmployerReview[]> = {
  'emp-1': [
    {
      id: 'rev-m1',
      employeeId: 'emp-1',
      orgId: 'org-1',
      orgName: 'Advaith Hyundai',
      orgVerified: true,
      reviewerName: 'Suresh Kumar',
      reviewerRole: 'HR Head',
      reviewerVerified: true,
      role: 'Senior Sales Executive',
      startDate: '2024-03-01',
      endDate: '2024-03-31',
      type: ReviewType.MONTHLY,
      ratings: { attendance: 5, sopCompliance: 5, workQuality: 5, customerHandling: 4, integrity: 5 },
      rehireEligible: 'YES',
      feedback: 'Outstanding sales performance in March. 120% target achievement.',
      status: VerificationStatus.VERIFIED,
      dateSubmitted: '2024-04-02'
    },
    {
      id: 'rev-m2',
      employeeId: 'emp-1',
      orgId: 'org-1',
      orgName: 'Advaith Hyundai',
      orgVerified: true,
      reviewerName: 'Suresh Kumar',
      reviewerRole: 'HR Head',
      reviewerVerified: true,
      role: 'Senior Sales Executive',
      startDate: '2024-02-01',
      endDate: '2024-02-29',
      type: ReviewType.MONTHLY,
      ratings: { attendance: 4, sopCompliance: 5, workQuality: 4, customerHandling: 5, integrity: 5 },
      rehireEligible: 'YES',
      feedback: 'Consistent performer. Handled customer complaints exceptionally well.',
      status: VerificationStatus.VERIFIED,
      dateSubmitted: '2024-03-05'
    },
    {
      id: 'rev-1',
      employeeId: 'emp-1',
      orgId: 'org-1',
      orgName: 'Advaith Hyundai',
      orgVerified: true,
      reviewerName: 'Suresh Kumar',
      reviewerRole: 'HR Head',
      reviewerVerified: true,
      role: 'Senior Sales Executive',
      startDate: '2022-01-10',
      endDate: null,
      type: ReviewType.QUARTERLY,
      ratings: { attendance: 5, sopCompliance: 5, workQuality: 4, customerHandling: 5, integrity: 5 },
      rehireEligible: 'YES',
      feedback: 'Excellent sales performance. Very disciplined with showroom SOPs.',
      status: VerificationStatus.VERIFIED,
      dateSubmitted: '2024-02-15'
    }
  ],
  'emp-2': [
    {
      id: 'rev-2',
      employeeId: 'emp-2',
      orgId: 'org-2',
      orgName: 'Bimal Maruti',
      orgVerified: true,
      reviewerName: 'Anita Rao',
      reviewerRole: 'General Manager',
      reviewerVerified: true,
      role: 'Service Advisor',
      startDate: '2021-02-01',
      endDate: '2023-01-15',
      type: ReviewType.EXIT,
      ratings: { attendance: 3, sopCompliance: 2, workQuality: 4, customerHandling: 3, integrity: 2 },
      rehireEligible: 'NO',
      feedback: 'Frequent unexcused absences. Disciplinary action was taken regarding inventory.',
      status: VerificationStatus.DISPUTED,
      dateSubmitted: '2023-01-20',
      incident: {
        id: 'inc-1',
        category: 'THEFT',
        severity: IncidentSeverity.HIGH,
        description: 'Spare parts inventory missing during shift handover.',
        date: '2022-12-10',
        actionTaken: 'Final Warning & Deductions',
        evidenceProvided: true,
        internalApprover: 'Finance Director',
        status: 'VALIDATED'
      },
      employeeResponse: 'The inventory discrepancy was a clerical error in the old system which has since been rectified.'
    }
  ]
};

export const MOCK_EMPLOYEES: EmployeeProfile[] = [
  {
    id: 'emp-1',
    euid: 'EUID-9F3K-27QX',
    fullName: 'Rahul Sharma',
    panVerified: true,
    panLast4: '8821',
    aadhaarVerified: true,
    addressVerified: true,
    currentAddress: { house: '201', street: 'MG Road', area: 'Indiranagar', city: 'Bengaluru', state: 'Karnataka', pincode: '560038' },
    overallRating: 4.8,
    incidentCount: 0,
    onboardingStep: 5
  },
  {
    id: 'emp-2',
    euid: 'EUID-4B1L-99ZT',
    fullName: 'Sunita Mehra',
    panVerified: true,
    panLast4: '1209',
    aadhaarVerified: false,
    addressVerified: true,
    currentAddress: { house: '12', street: 'Palm St', area: 'Sec 45', city: 'Gurgaon', state: 'Haryana', pincode: '122003' },
    overallRating: 2.9,
    incidentCount: 1,
    onboardingStep: 5
  }
];
