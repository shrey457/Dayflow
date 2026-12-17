export interface UserProfile {
  id: string;
  employeeId: string;
  email: string;
  role: 'Admin' | 'Employee' | string;
  name: string;
  companyName?: string | null;
  phone?: string | null;
  address?: string | null;
  profilePicture?: string | null;
  department?: string | null;
  managerId?: string | null;
  location?: string | null;
  about?: string | null;
  skills?: string | null;
  loveAboutJob?: string | null;
  interests?: string | null;
  certifications?: string | null;
  dob?: string | null;
  nationality?: string | null;
  gender?: string | null;
  maritalStatus?: string | null;
  dateOfJoining?: string | null;
  bankAccountNumber?: string | null;
  bankName?: string | null;
  ifscCode?: string | null;
  panNo?: string | null;
  uanNo?: string | null;
  monthlyWage?: number | null;
  yearlyWage?: number | null;
  workingDaysPerWeek?: number | null;
  breakTime?: number | null;
  basicSalaryPct?: number | null;
  hraPct?: number | null;
  pfEmployeePct?: number | null;
  pfEmployerPct?: number | null;
  professionalTax?: number | null;
  standardAllowancePct?: number | null;
  performanceBonusPct?: number | null;
  ltaPct?: number | null;
  fixedAllowancePct?: number | null;
  createdAt?: string;
  updatedAt?: string;
  attendances?: Array<{
    status: string;
    checkOutTime: string | null;
  }>;
  statusIndicator?: 'present' | 'checkedOut' | 'leave' | 'absent';
}

export interface CompanySettingsData {
  id?: string;
  name: string;
  logoUrl?: string | null;
  primaryColor?: string | null;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  date: string;
  status: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  user?: {
    name: string;
    employeeId: string;
    role: string;
  };
}

export interface AttendanceSummary {
  daysPresent: number;
  leavesCount: number;
  totalWorkingDays: number;
  payableDays: number;
}

export interface LeaveRecord {
  id: string;
  userId: string;
  type: 'Paid' | 'Sick' | 'Unpaid' | string;
  startDate: string;
  endDate: string;
  remarks?: string | null;
  status: 'Pending' | 'Approved' | 'Rejected' | string;
  adminComments?: string | null;
  createdAt?: string;
  user?: {
    name: string;
    employeeId: string;
  };
}

export interface LeaveAllocation {
  id: string;
  name: string;
  employeeId: string;
  paidTotal: number;
  paidTaken: number;
  paidAvailable: number;
  sickTotal: number;
  sickTaken: number;
  sickAvailable: number;
}
