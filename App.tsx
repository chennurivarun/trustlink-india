
import React, { useState, useMemo } from 'react';
import { 
  Search, ShieldCheck, User, Building2, FileText, History, Settings, Bell,
  CheckCircle2, AlertTriangle, ChevronRight, LogOut, Fingerprint, FileBadge2,
  CreditCard, MapPin, Star, PlusCircle, X, FileUp, Info, Activity, ShieldAlert,
  ArrowRight, Landmark, Store, ClipboardCheck, Scale, ExternalLink, Calendar,
  ShieldQuestion, Clock, UserCheck, ThumbsDown, Briefcase, Filter, ChevronDown,
  LineChart, TrendingUp, UserPlus, Users, FileBarChart, Tag, MessageSquare,
  AlertCircle, HandCoins, Check, Lock, Mail, Eye, EyeOff
} from 'lucide-react';
import { 
  UserRole, EmployeeProfile, VerificationStatus,
  Organization, EmployerReview, IncidentSeverity, IncidentReport, ReviewType,
  RosterEmployee, EmploymentLinkStatus, ExitReason, EmployeeToOrgReview
} from './types';
import { MOCK_EMPLOYEES, MOCK_REVIEWS, MOCK_ORGS, MOCK_ROSTER, MOCK_ORG_REVIEWS } from './mockData';
import { synthesizeTrustProfile } from './geminiService';

// --- Shared UI Components ---

const Badge = ({ children, variant = 'gray', className = "" }: { children?: React.ReactNode, variant?: string, className?: string }) => {
  const variants: any = {
    blue: 'bg-blue-100 text-blue-900 border border-blue-300',
    green: 'bg-green-100 text-green-900 border border-green-300',
    red: 'bg-red-100 text-red-900 border border-red-300',
    yellow: 'bg-yellow-100 text-yellow-900 border border-yellow-300',
    indigo: 'bg-indigo-100 text-indigo-900 border border-indigo-300',
    gray: 'bg-slate-200 text-slate-900 border border-slate-300'
  };
  return (
    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
};

const Card = ({ children, className = "", ...props }: { children?: React.ReactNode, className?: string, [key: string]: any }) => (
  <div {...props} className={`bg-white rounded-[32px] shadow-sm border border-slate-200 overflow-hidden ${className}`}>
    {children}
  </div>
);

const InputField = ({ label, icon: Icon, subLabel, ...props }: any) => (
  <div className="space-y-2">
    <div className="flex justify-between items-end">
      <label className="text-[11px] font-black text-slate-700 uppercase tracking-widest">{label}</label>
      {subLabel && <span className="text-[10px] font-bold text-slate-500 italic">{subLabel}</span>}
    </div>
    <div className="relative">
      {Icon && <Icon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />}
      <input 
        {...props}
        className={`w-full ${Icon ? 'pl-12' : 'px-5'} py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:ring-2 focus:ring-indigo-600 focus:border-transparent outline-none transition-all text-sm font-bold text-slate-900 placeholder:text-slate-400`}
      />
    </div>
  </div>
);

// --- New Core Components ---

const OrgProfileModal = ({ org, onClose }: { org: Organization, onClose: () => void }) => {
  const reviews = MOCK_ORG_REVIEWS[org.id] || [];
  
  const payoutCompliance = useMemo(() => {
    if (reviews.length === 0) return null;
    const onTime = reviews.filter(r => r.finalPayoutOnTime).length;
    return Math.round((onTime / reviews.length) * 100);
  }, [reviews]);

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xl z-[300] flex items-center justify-center p-4 md:p-8" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <Card className="max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200 shadow-2xl relative border-none rounded-[48px]">
        <div className="p-10 bg-indigo-950 text-white flex items-center gap-8 sticky top-0 z-10 shadow-2xl">
          <div className="h-24 w-24 bg-white rounded-3xl flex items-center justify-center text-indigo-950 text-5xl font-black shadow-2xl">
            {org.name[0]}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h3 className="text-4xl font-black leading-none tracking-tighter">{org.name}</h3>
              {org.verificationStatus === VerificationStatus.VERIFIED && <ShieldCheck size={28} className="text-blue-400" />}
            </div>
            <p className="text-indigo-200 font-bold text-sm uppercase tracking-[0.2em] flex items-center gap-2">
              <MapPin size={16} /> {org.branches[0]?.city || 'PAN India'} • {org.type}
            </p>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-white/10 rounded-full transition-all"><X size={32}/></button>
        </div>

        <div className="p-12 space-y-12">
          <div className="grid grid-cols-2 gap-8">
            <div className="p-6 bg-slate-50 rounded-3xl border border-slate-200">
              <p className="text-[11px] font-black text-slate-600 uppercase tracking-widest mb-3">Rater Credibility</p>
              <Badge variant={org.reputation.raterCredibility === 'HIGH' ? 'green' : 'yellow'}>{org.reputation.raterCredibility}</Badge>
            </div>
            <div className="p-6 bg-slate-50 rounded-3xl border border-slate-200">
              <p className="text-[11px] font-black text-slate-600 uppercase tracking-widest mb-3">Salary Score</p>
              <Badge variant="blue">{org.reputation.onTimeSalary}</Badge>
            </div>
          </div>

          <div className="space-y-8">
            <h4 className="text-[12px] font-black text-slate-800 uppercase tracking-[0.2em] border-b-2 border-slate-100 pb-3 flex justify-between items-center">
              Network Analytics <span>Verified: {org.reputation.verificationDate}</span>
            </h4>
            
            {payoutCompliance !== null && (
              <div className="p-6 bg-indigo-50 border-2 border-indigo-100 rounded-3xl flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-4">
                  <HandCoins size={28} className="text-indigo-600" />
                  <div>
                    <p className="text-[12px] font-black text-indigo-950 uppercase tracking-widest">F&F Punctuality</p>
                    <p className="text-xs font-bold text-indigo-700">Reporting Compliance Grade</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-4xl font-black text-indigo-950">{payoutCompliance}%</span>
                </div>
              </div>
            )}

            <div className="space-y-6">
              {[
                { label: 'Employee Satisfaction', score: org.reputation.employeeSatisfaction, max: 5 },
                { label: 'Incident Approval Rate', score: org.reputation.incidentApprovalRate, max: 100 },
                { label: 'Dispute Rate', score: org.reputation.disputeRate, max: 100, reverse: true },
              ].map((m, i) => (
                <div key={i} className="space-y-2.5">
                  <div className="flex justify-between text-sm font-black uppercase tracking-tight">
                    <span className="text-slate-700">{m.label}</span>
                    <span className="text-indigo-700">{m.score}{m.max === 100 ? '%' : ''}</span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden shadow-inner">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ${m.reverse ? (m.score > 20 ? 'bg-red-600' : 'bg-green-600') : 'bg-indigo-600 shadow-xl'}`} 
                      style={{ width: `${(m.score / m.max) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-8">
            <h4 className="text-[12px] font-black text-slate-800 uppercase tracking-[0.2em] border-b-2 border-slate-100 pb-3">Individual Member Reviews</h4>
            {reviews.length > 0 ? (
              <div className="space-y-6">
                {reviews.map(rev => (
                  <div key={rev.id} className="p-8 bg-slate-50 border-2 border-slate-100 rounded-[32px] group hover:border-indigo-300 transition-all shadow-sm">
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-xl font-black shadow-lg">
                          {rev.isAnonymous ? 'A' : rev.employeeName[0]}
                        </div>
                        <div>
                          <p className="text-sm font-black text-slate-900 uppercase tracking-widest leading-none">
                            {rev.isAnonymous ? 'Anonymous Employee' : rev.employeeName}
                          </p>
                          <p className="text-[11px] font-bold text-slate-500 mt-1 uppercase italic tracking-tighter">{rev.dateSubmitted}</p>
                        </div>
                      </div>
                      {rev.finalPayoutOnTime && <Badge variant="green">F&F ON-TIME</Badge>}
                    </div>
                    <p className="text-base text-slate-800 font-medium italic mb-6 leading-relaxed">"{rev.feedback}"</p>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-6 border-t-2 border-slate-200/50 pt-6">
                      {Object.entries(rev.ratings).slice(0, 3).map(([k, v]) => (
                        <div key={k}>
                           <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 truncate">{k.replace(/([A-Z])/g, ' $1')}</p>
                           <div className="flex gap-1">
                              {[1,2,3,4,5].map(s => <div key={s} className={`h-1 flex-1 rounded-full ${s <= (v as number) ? 'bg-indigo-600 shadow-sm' : 'bg-slate-200'}`}></div>)}
                           </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 font-bold italic text-center py-12 bg-slate-50 rounded-[32px] border-2 border-dashed border-slate-300">
                No individual verified reviews registered yet.
              </p>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};

const EmployerReviewCard: React.FC<{ review: EmployerReview; onOrgClick: (orgId: string) => void }> = ({ review, onOrgClick }) => {
  return (
    <Card className={`p-10 border-l-[12px] hover:shadow-2xl transition-all ${review.status === VerificationStatus.DISPUTED ? 'border-l-red-600 bg-red-50/20' : 'border-l-indigo-600'}`}>
      <div className="flex justify-between items-start mb-8">
        <div>
          <button onClick={() => onOrgClick(review.orgId)} className="group flex items-center gap-3 text-left hover:opacity-80 transition-opacity">
            <h5 className="text-3xl font-black text-slate-950 group-hover:underline underline-offset-8 tracking-tighter">{review.orgName}</h5>
            {review.orgVerified && <ShieldCheck size={24} className="text-blue-600" />}
            <ExternalLink size={20} className="text-slate-400" />
          </button>
          <p className="text-xs font-black uppercase text-slate-600 tracking-[0.2em] mt-3 flex items-center gap-2">
            <Calendar size={14} /> {review.startDate} — {review.endDate || 'Current'}
            <span className="ml-3 text-indigo-600/80">• {review.type}</span>
          </p>
        </div>
        <div className="text-right flex flex-col items-end gap-2.5">
          <Badge variant={review.status === VerificationStatus.DISPUTED ? 'red' : 'green'}>{review.status}</Badge>
          <span className={`text-[11px] font-black uppercase tracking-[0.1em] ${review.rehireEligible === 'YES' ? 'text-green-700' : 'text-red-700'}`}>
            Rehire Eligibility: {review.rehireEligible}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
        {(Object.entries(review.ratings) as [string, number][]).map(([key, val]) => (
          <div key={key} className="bg-slate-50 p-4 rounded-2xl border-2 border-slate-100 shadow-inner">
            <p className="text-[10px] uppercase font-black text-slate-600 tracking-widest mb-2.5 truncate">{key.replace(/([A-Z])/g, ' $1')}</p>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map(s => (
                <div key={s} className={`h-1.5 flex-1 rounded-full ${s <= val ? 'bg-indigo-600 shadow-lg shadow-indigo-600/30' : 'bg-slate-300'}`} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="p-8 bg-white border-2 border-slate-100 rounded-[32px] text-lg text-slate-900 font-medium italic leading-relaxed mb-6 relative shadow-sm">
        <span className="absolute -top-3.5 left-8 bg-white px-3 text-[11px] font-black text-slate-600 uppercase tracking-[0.2em]">Institutional Narrative</span>
        "{review.feedback}"
      </div>

      <div className="mt-8 pt-8 border-t-2 border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-slate-900 text-white flex items-center justify-center text-sm font-black shadow-xl">{review.reviewerName[0]}</div>
          <div>
            <p className="text-[11px] font-black text-slate-900 uppercase tracking-widest leading-none">
              Authenticated by {review.reviewerRole}
            </p>
            <p className="text-[10px] font-bold text-slate-500 mt-1 uppercase">Digital Ledger Commit: {review.dateSubmitted}</p>
          </div>
        </div>
        <button className="px-6 py-3 bg-slate-100 text-slate-900 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition-all">Audit Reference</button>
      </div>
    </Card>
  );
};

// --- Authentication Experience ---

const AuthScreen = ({ onLogin }: { onLogin: (role: UserRole) => void }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState<UserRole>(UserRole.EMPLOYEE);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      onLogin(role);
      setIsLoading(false);
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[1000px] h-[1000px] bg-indigo-600/30 rounded-full blur-[250px] animate-pulse"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[1000px] h-[1000px] bg-blue-600/30 rounded-full blur-[250px] animate-pulse"></div>
      </div>

      <div className="w-full max-w-2xl relative z-10 animate-in fade-in zoom-in-95 duration-1000">
        <div className="text-center mb-16">
          <div className="inline-flex p-10 bg-white/10 rounded-[48px] border-2 border-white/20 shadow-2xl backdrop-blur-3xl mb-12 transform hover:scale-110 transition-transform duration-500">
            <ShieldCheck size={80} className="text-indigo-400" />
          </div>
          <h1 className="text-7xl font-black text-white tracking-tighter mb-6 leading-none">TrustLink India</h1>
          <p className="text-2xl text-slate-400 font-bold uppercase tracking-[0.3em] opacity-80">Verified Workforce Terminal</p>
        </div>

        <Card className="border-none bg-white shadow-[0_64px_160px_-40px_rgba(0,0,0,0.8)] p-12 md:p-16 rounded-[64px] relative">
          <div className="flex bg-slate-100 p-2 rounded-[32px] mb-12 border-2 border-slate-200 shadow-inner">
            <button 
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-5 text-sm font-black uppercase tracking-[0.2em] rounded-[24px] transition-all duration-300 ${isLogin ? 'bg-indigo-600 text-white shadow-2xl scale-[1.02]' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Sign In
            </button>
            <button 
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-5 text-sm font-black uppercase tracking-[0.2em] rounded-[24px] transition-all duration-300 ${!isLogin ? 'bg-indigo-600 text-white shadow-2xl scale-[1.02]' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-2 gap-6 mb-4">
              <button 
                type="button"
                onClick={() => setRole(UserRole.EMPLOYEE)}
                className={`p-8 border-4 rounded-[40px] flex flex-col items-center gap-4 transition-all duration-500 ${role === UserRole.EMPLOYEE ? 'border-indigo-600 bg-indigo-50 shadow-xl' : 'border-slate-100 grayscale opacity-40 hover:opacity-100'}`}
              >
                <div className={`p-4 rounded-2xl ${role === UserRole.EMPLOYEE ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-500'}`}><User size={32} /></div>
                <span className="text-sm font-black uppercase tracking-widest">Candidate</span>
              </button>
              <button 
                type="button"
                onClick={() => setRole(UserRole.DEALERSHIP_OWNER)}
                className={`p-8 border-4 rounded-[40px] flex flex-col items-center gap-4 transition-all duration-500 ${role === UserRole.DEALERSHIP_OWNER ? 'border-indigo-600 bg-indigo-50 shadow-xl' : 'border-slate-100 grayscale opacity-40 hover:opacity-100'}`}
              >
                <div className={`p-4 rounded-2xl ${role === UserRole.DEALERSHIP_OWNER ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-500'}`}><Building2 size={32} /></div>
                <span className="text-sm font-black uppercase tracking-widest">Employer</span>
              </button>
            </div>

            <div className="space-y-6">
              {!isLogin && <InputField label="Full Legal Name" placeholder="E.g. Rahul Sharma" icon={User} />}
              
              <InputField 
                label={role === UserRole.EMPLOYEE ? "EUID Identity Code" : "Verified Corporate Email"} 
                placeholder={role === UserRole.EMPLOYEE ? "EUID-9F3K-27QX" : "admin@hyundai-blr.in"} 
                icon={role === UserRole.EMPLOYEE ? Fingerprint : Mail} 
              />

              <div className="relative">
                <InputField 
                  label="Private Security Key" 
                  type={showPassword ? "text" : "password"} 
                  placeholder="••••••••••••" 
                  icon={Lock} 
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-6 top-[46px] text-slate-400 hover:text-indigo-600 transition-colors"
                >
                  {showPassword ? <EyeOff size={24} /> : <Eye size={24} />}
                </button>
              </div>
            </div>

            <button 
              type="submit"
              disabled={isLoading}
              className="w-full py-8 bg-indigo-600 text-white rounded-[40px] font-black text-base uppercase tracking-[0.3em] shadow-[0_32px_80px_-20px_rgba(79,70,229,0.5)] hover:bg-indigo-700 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-6 group"
            >
              {isLoading ? (
                <Activity size={32} className="animate-spin" />
              ) : (
                <>
                  {isLogin ? 'Enter Secure Terminal' : 'Anchor New Identity'}
                  <ArrowRight size={24} className="group-hover:translate-x-3 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="mt-12 pt-12 border-t-2 border-slate-100 text-center">
            <p className="text-sm text-slate-500 font-bold uppercase tracking-wider">
              {isLogin ? "Lost your access key?" : "Already anchored?"} 
              <span className="text-indigo-600 font-black ml-2 cursor-pointer hover:underline underline-offset-4" onClick={() => setIsLogin(!isLogin)}>
                {isLogin ? "Contact HR Support" : "Sign In Here"}
              </span>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};

// --- View Containers (Screen-Fitted & High Contrast) ---

const OrgRosterView = () => {
  const [filter, setFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [showRateWizard, setShowRateWizard] = useState<string | null>(null);
  const [wizardType, setWizardType] = useState<ReviewType>(ReviewType.MONTHLY);

  const filteredRoster = MOCK_ROSTER.filter(emp => {
    const matchesSearch = emp.fullName.toLowerCase().includes(searchTerm.toLowerCase()) || emp.euid.includes(searchTerm);
    if (filter === 'ALL') return matchesSearch;
    return matchesSearch && emp.status === filter;
  });

  return (
    <div className="h-full flex flex-col space-y-10 animate-in fade-in duration-500 overflow-hidden">
      <div className="flex-shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-8 bg-white p-12 rounded-[56px] border-2 border-slate-100 shadow-xl">
        <div>
          <h2 className="text-5xl font-black text-slate-950 tracking-tighter leading-none mb-3">Institutional Roster</h2>
          <p className="text-slate-600 font-bold text-lg">Real-time verification status for all linked members.</p>
        </div>
        <div className="flex gap-4">
           <button className="flex items-center gap-3 px-10 py-5 bg-indigo-600 text-white rounded-[32px] font-black text-sm uppercase tracking-[0.2em] shadow-2xl hover:scale-105 transition-all"><UserPlus size={24}/> Add To Roster</button>
        </div>
      </div>

      <div className="flex-shrink-0 flex flex-col md:flex-row gap-8">
        <div className="flex-1 relative">
           <Search className="absolute left-10 top-1/2 -translate-y-1/2 text-slate-500" size={32} />
           <input 
             type="text" 
             placeholder="Search Member Identity..." 
             value={searchTerm} 
             onChange={(e) => setSearchTerm(e.target.value)} 
             className="w-full pl-24 pr-10 py-7 bg-white border-4 border-slate-100 rounded-[48px] focus:ring-4 focus:ring-indigo-600 focus:border-transparent outline-none text-2xl font-black text-slate-950 shadow-xl placeholder:text-slate-300" 
           />
        </div>
        <div className="flex bg-white p-2.5 rounded-[48px] border-4 border-slate-100 shadow-xl gap-2">
           {['ALL', 'ACTIVE', 'EXITED'].map(f => (
             <button 
               key={f} 
               onClick={() => setFilter(f)} 
               className={`px-10 py-5 rounded-[36px] text-xs font-black uppercase tracking-[0.2em] transition-all ${filter === f ? 'bg-indigo-600 text-white shadow-2xl scale-[1.05]' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'}`}
             >
               {f}
             </button>
           ))}
        </div>
      </div>

      <div className="flex-1 overflow-hidden bg-white shadow-2xl border-none rounded-[64px]">
        <div className="h-full overflow-auto custom-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-950 text-white z-10">
              <tr>
                <th className="px-14 py-8 text-xs font-black uppercase tracking-[0.3em]">Identity Anchor</th>
                <th className="px-14 py-8 text-xs font-black uppercase tracking-[0.3em]">Network Status</th>
                <th className="px-14 py-8 text-xs font-black uppercase tracking-[0.3em]">Trust Grade</th>
                <th className="px-14 py-8 text-xs font-black uppercase tracking-[0.3em] text-right">Ledger Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-slate-100">
              {filteredRoster.map(emp => (
                <tr key={emp.id} className="hover:bg-indigo-50 transition-all group">
                  <td className="px-14 py-10">
                    <div className="flex items-center gap-8">
                      <div className="h-16 w-16 rounded-[24px] bg-slate-100 border-2 border-slate-200 flex items-center justify-center font-black text-slate-950 text-2xl group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 transition-all shadow-xl">{emp.fullName[0]}</div>
                      <div>
                        <p className="text-2xl font-black text-slate-950 tracking-tighter mb-2 leading-none">{emp.fullName}</p>
                        <p className="text-xs font-mono font-bold text-slate-500 tracking-[0.2em] uppercase">{emp.euid}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-14 py-10"><Badge variant={emp.status === 'ACTIVE' ? 'green' : 'red'}>{emp.status}</Badge></td>
                  <td className="px-14 py-10">
                    <div className="flex items-center gap-3">
                      <Star size={24} className="text-yellow-500 fill-yellow-500" />
                      <span className="text-2xl font-black text-slate-950">{emp.averageScore.toFixed(1)}</span>
                    </div>
                  </td>
                  <td className="px-14 py-10 text-right">
                     <div className="flex items-center justify-end gap-4 opacity-0 group-hover:opacity-100 transition-all translate-x-12 group-hover:translate-x-0">
                       <button onClick={() => { setShowRateWizard(emp.euid); setWizardType(ReviewType.MONTHLY); }} className="px-8 py-4 bg-indigo-50 text-indigo-700 rounded-2xl text-[11px] font-black uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all shadow-md">Rate Cycle</button>
                       <button onClick={() => { setShowRateWizard(emp.euid); setWizardType(ReviewType.EXIT); }} className="px-8 py-4 bg-red-50 text-red-700 rounded-2xl text-[11px] font-black uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all shadow-md">Exit Clearance</button>
                       <button className="p-4 bg-slate-100 text-slate-400 rounded-2xl hover:text-slate-900 transition-all"><ChevronRight size={32} /></button>
                     </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const DealershipTerminal = () => {
  const [euid, setEuid] = useState('');
  const [profile, setProfile] = useState<any>(null);
  const [reviews, setReviews] = useState<EmployerReview[]>([]);
  const [loading, setLoading] = useState(false);
  const [synthesis, setSynthesis] = useState<any>(null);
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);

  const handleSearch = async () => {
    if (!euid.trim()) return;
    setLoading(true);
    setProfile(null);
    setReviews([]);
    setSynthesis(null);
    
    setTimeout(async () => {
      const found = MOCK_EMPLOYEES.find(e => e.euid === euid);
      if (found) {
        setProfile(found);
        const revs = MOCK_REVIEWS[found.id] || [];
        setReviews(revs);
        const summary = await synthesizeTrustProfile(found, [], revs);
        setSynthesis(summary);
      }
      setLoading(false);
    }, 1500);
  };

  return (
    <div className="h-full flex flex-col space-y-12 animate-in fade-in duration-700 overflow-hidden">
      <div className="flex-shrink-0 flex flex-col md:flex-row md:items-end justify-between gap-10 bg-white p-14 rounded-[64px] border-4 border-slate-100 shadow-2xl">
        <div className="space-y-8 flex-1">
          <h2 className="text-5xl font-black text-slate-950 tracking-tighter leading-none">Global Identity Lookup</h2>
          <div className="flex w-full max-w-3xl bg-slate-100 p-3 rounded-[48px] border-4 border-transparent focus-within:border-indigo-600 transition-all group shadow-inner">
            <div className="flex items-center pl-8 text-slate-500 group-focus-within:text-indigo-600"><Fingerprint size={48} /></div>
            <input 
              type="text" 
              placeholder="EUID-XXXX-XXXX" 
              value={euid} 
              onChange={(e) => setEuid(e.target.value.toUpperCase())} 
              className="flex-1 bg-transparent px-8 py-10 focus:outline-none text-4xl font-mono tracking-widest font-black text-slate-950 placeholder:text-slate-300" 
            />
            <button 
              onClick={handleSearch} 
              disabled={loading} 
              className="bg-indigo-600 text-white px-14 py-10 rounded-[40px] font-black text-base uppercase tracking-[0.3em] shadow-[0_32px_80px_-20px_rgba(79,70,229,0.5)] hover:bg-indigo-700 disabled:bg-indigo-300 transition-all flex items-center gap-6"
            >
              {loading ? <Activity size={40} className="animate-spin" /> : <Search size={40} />} Search Ledger
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto pr-6 custom-scrollbar">
        {selectedOrgId && <OrgProfileModal org={MOCK_ORGS.find(o => o.id === selectedOrgId)!} onClose={() => setSelectedOrgId(null)} />}
        {profile && (
          <div className="space-y-20 animate-in slide-in-from-bottom-20 pb-20">
            <Card className="p-20 border-t-[24px] border-t-indigo-600 shadow-2xl relative overflow-hidden rounded-[80px] border-none bg-white">
              <ShieldCheck size={600} className="absolute -top-40 -right-40 text-slate-100/50 rotate-12" />
              <div className="relative z-10 flex flex-wrap justify-between items-start gap-20">
                <div className="flex items-center gap-16">
                  <div className="h-48 w-48 bg-indigo-50 rounded-[56px] flex items-center justify-center border-8 border-white shadow-2xl text-8xl font-black text-indigo-300">{profile.fullName[0]}</div>
                  <div>
                    <h3 className="text-8xl font-black text-slate-950 tracking-tighter mb-8 leading-none">{profile.fullName}</h3>
                    <div className="flex items-center gap-8">
                      <span className="px-10 py-4 bg-slate-950 text-blue-400 font-mono font-black text-2xl rounded-3xl border-2 border-white/20 tracking-[0.2em] shadow-2xl">{profile.euid}</span>
                      <Badge variant="green" className="py-3 px-8 text-sm font-black tracking-[0.3em]">ANCHORED IDENTITY</Badge>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-8 bg-slate-100 p-10 rounded-[64px] min-w-[480px] shadow-inner">
                  <div className="text-center p-10 border-r-4 border-white"><p className="text-sm text-slate-500 font-black uppercase tracking-[0.3em] mb-4">Network Grade</p><p className="text-8xl font-black text-indigo-700 leading-none">{profile.overallRating.toFixed(1)}</p></div>
                  <div className="text-center p-10"><p className="text-sm text-slate-500 font-black uppercase tracking-[0.3em] mb-4">Risk Flags</p><p className={`text-8xl font-black leading-none ${profile.incidentCount > 0 ? 'text-red-600' : 'text-green-600'}`}>{profile.incidentCount}</p></div>
                </div>
              </div>
            </Card>

            {synthesis && (
              <Card className="p-20 bg-indigo-950 text-white shadow-2xl rounded-[80px] border-none relative overflow-hidden">
                <div className="absolute top-0 right-0 p-20 opacity-10 animate-pulse"><Activity size={400} /></div>
                <div className="relative z-10 space-y-20">
                  <div className="space-y-12 max-w-6xl">
                    <div className="inline-flex items-center gap-6 px-10 py-4 bg-white/10 rounded-full text-sm font-black uppercase tracking-[0.3em] border-2 border-white/10 backdrop-blur-3xl">GEN AI REASONING TERMINAL</div>
                    <h4 className="text-6xl font-black leading-[1.1] tracking-tighter">"{synthesis.executiveSummary}"</h4>
                  </div>
                </div>
              </Card>
            )}

            <div className="space-y-16">
              <h4 className="text-5xl font-black text-slate-950 px-12 flex justify-between items-center tracking-tighter"><span>History Ledger Ledger</span></h4>
              <div className="grid grid-cols-1 gap-16">{reviews.map(rev => <EmployerReviewCard key={rev.id} review={rev} onOrgClick={setSelectedOrgId} />)}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// --- Missing Wizard Component ---

const RateOrganizationWizard = ({ orgId, orgName, onCancel }: { orgId: string, orgName: string, onCancel: () => void }) => {
  const [ratings, setRatings] = useState({
    culture: 0,
    salaryPunctuality: 0,
    management: 0,
    workLifeBalance: 0,
    growth: 0
  });
  const [feedback, setFeedback] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [payoutOnTime, setPayoutOnTime] = useState(true);

  const handleSubmit = () => {
    // In a real app, this would call an API
    console.log('Submitting review for', orgName, { ratings, feedback, isAnonymous, payoutOnTime });
    onCancel();
  };

  const ratingKeys = Object.keys(ratings) as (keyof typeof ratings)[];

  return (
    <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-2xl z-[400] flex items-center justify-center p-6" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <Card className="max-w-4xl w-full p-16 space-y-12 animate-in zoom-in-95 duration-300 rounded-[64px] border-none shadow-[0_64px_128px_-32px_rgba(0,0,0,0.8)] max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-start">
          <div className="space-y-4">
            <h3 className="text-6xl font-black text-slate-950 tracking-tighter leading-none">Anchor Institutional Feedback</h3>
            <p className="text-2xl text-slate-500 font-bold uppercase tracking-[0.2em]">{orgName}</p>
          </div>
          <button onClick={onCancel} className="p-4 hover:bg-slate-100 rounded-full transition-all text-slate-400 hover:text-slate-950"><X size={48}/></button>
        </div>

        <div className="space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            {ratingKeys.map(key => (
              <div key={key} className="space-y-4">
                <label className="text-sm font-black text-slate-600 uppercase tracking-widest block">{key.replace(/([A-Z])/g, ' $1')}</label>
                <div className="flex gap-4">
                  {[1,2,3,4,5].map(s => (
                    <button 
                      key={s} 
                      onClick={() => setRatings(prev => ({ ...prev, [key]: s }))}
                      className={`h-16 flex-1 rounded-2xl transition-all ${s <= ratings[key] ? 'bg-indigo-600 shadow-[0_8px_20px_-4px_rgba(79,70,229,0.5)]' : 'bg-slate-100 border-2 border-slate-200'}`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            <label className="text-sm font-black text-slate-600 uppercase tracking-widest block">Qualitative Narrative</label>
            <textarea 
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Describe your institutional experience..."
              className="w-full h-40 p-8 bg-slate-50 border-4 border-slate-100 rounded-[32px] focus:ring-4 focus:ring-indigo-600 focus:border-transparent outline-none text-xl font-bold text-slate-950 placeholder:text-slate-300 resize-none transition-all"
            />
          </div>

          <div className="flex flex-wrap gap-8 items-center justify-between p-10 bg-slate-50 rounded-[40px] border-2 border-slate-100">
             <div className="flex items-center gap-6">
               <button 
                 onClick={() => setPayoutOnTime(!payoutOnTime)}
                 className={`h-12 w-12 rounded-xl flex items-center justify-center border-4 transition-all ${payoutOnTime ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-transparent'}`}
               >
                 <Check size={24} />
               </button>
               <span className="text-lg font-black text-slate-900 uppercase tracking-tight">Final Payout Processed On-Time</span>
             </div>
             <div className="flex items-center gap-6">
               <button 
                 onClick={() => setIsAnonymous(!isAnonymous)}
                 className={`h-12 w-12 rounded-xl flex items-center justify-center border-4 transition-all ${isAnonymous ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-transparent'}`}
               >
                 <Check size={24} />
               </button>
               <span className="text-lg font-black text-slate-900 uppercase tracking-tight">Post as Anonymous Entity</span>
             </div>
          </div>
        </div>

        <button 
          onClick={handleSubmit}
          className="w-full py-10 bg-indigo-600 text-white rounded-[40px] font-black text-xl uppercase tracking-[0.4em] shadow-[0_32px_64px_-16px_rgba(79,70,229,0.6)] hover:bg-indigo-700 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-8 group"
        >
          Commit Feedback to Ledger <ArrowRight size={32} className="group-hover:translate-x-4 transition-transform" />
        </button>
      </Card>
    </div>
  );
};

// --- Main Employee Dashboard ---

const EmployeeDashboard = ({ emp }: { emp: EmployeeProfile }) => {
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [showOrgRateWizard, setShowOrgRateWizard] = useState<{id: string, name: string} | null>(null);
  const reviews = MOCK_REVIEWS[emp.id] || [];

  return (
    <div className="h-full flex flex-col space-y-12 animate-in fade-in duration-700 overflow-hidden">
      <div className="flex-shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-12 bg-white p-14 rounded-[64px] border-4 border-slate-100 shadow-2xl">
        <div className="space-y-4">
          <h2 className="text-6xl font-black text-slate-950 tracking-tighter leading-none">Personal Identity Vault</h2>
          <p className="text-slate-600 text-2xl font-bold">Your verified history, fully portable and network-anchored.</p>
        </div>
        <div className="flex gap-8">
           <button className="px-14 py-6 bg-slate-950 text-white rounded-[40px] font-black text-sm uppercase tracking-[0.3em] shadow-2xl hover:scale-110 active:scale-95 transition-all">Audit Consent</button>
        </div>
      </div>

      <div className="flex-shrink-0 grid grid-cols-1 md:grid-cols-3 gap-12">
         <Card className="p-12 bg-slate-950 text-white relative overflow-hidden group shadow-[0_48px_100px_-20px_rgba(0,0,0,0.5)] flex flex-col justify-between rounded-[56px] border-none min-h-[400px]">
            <Fingerprint size={450} className="absolute -bottom-32 -right-32 text-white/5 rotate-12 transition-transform group-hover:scale-110 duration-1000" />
            <div className="relative z-10">
              <p className="text-sm font-black uppercase tracking-[0.4em] text-blue-400 mb-20">IDENTITY ANCHOR (EUID)</p>
              <h4 className="text-5xl font-mono font-black tracking-widest text-blue-400 mb-10">{emp.euid}</h4>
            </div>
            <button className="relative z-10 w-full py-7 bg-white text-slate-950 rounded-[32px] font-black text-base uppercase tracking-[0.3em] shadow-2xl hover:scale-105 transition-all">Copy Unique Identity</button>
         </Card>
         <Card className="p-12 flex flex-col justify-between shadow-2xl rounded-[56px] bg-white border-4 border-slate-50 min-h-[400px]">
            <p className="text-sm text-slate-500 font-black uppercase tracking-[0.3em] mb-12">Verification Trust Stack</p>
            <div className="space-y-10">
              {['PAN Identity Linked', 'Aadhaar Secure Handshake', 'Residential Verification'].map((it, i) => (
                <div key={i} className="flex justify-between items-center group cursor-default">
                  <span className="text-xl font-black text-slate-950 tracking-tighter group-hover:text-indigo-600 transition-colors">{it}</span>
                  <div className="h-12 w-12 bg-green-50 text-green-600 rounded-full flex items-center justify-center shadow-inner"><CheckCircle2 size={32} /></div>
                </div>
              ))}
            </div>
         </Card>
         <Card className="p-12 bg-indigo-50 border-4 border-indigo-100 flex flex-col justify-between shadow-2xl min-h-[400px] text-center rounded-[56px]">
            <p className="text-sm text-indigo-400 font-black uppercase tracking-[0.3em]">Live Trust Grade</p>
            <p className="text-[12rem] font-black text-indigo-950 tracking-tighter leading-none mb-4">{emp.overallRating.toFixed(1)}</p>
            <button className="w-full py-7 bg-indigo-600 text-white rounded-[32px] font-black text-base uppercase tracking-[0.2em] shadow-2xl hover:scale-105 transition-all">Detailed Analysis</button>
         </Card>
      </div>

      <div className="flex-1 overflow-auto pr-6 custom-scrollbar">
        <div className="space-y-20 pb-20">
          <Card className="bg-gradient-to-br from-indigo-700 to-indigo-600 border-none p-16 flex flex-col md:flex-row items-center justify-between gap-16 text-white rounded-[64px] shadow-[0_48px_100px_-20px_rgba(79,70,229,0.4)] relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-10">
               <HandCoins size={500} className="absolute -bottom-40 -left-40 rotate-12" />
            </div>
            <div className="flex items-center gap-12 relative z-10">
              <div className="h-32 w-32 bg-white/10 rounded-[40px] flex items-center justify-center border-4 border-white/20 backdrop-blur-3xl shadow-2xl"><HandCoins size={64} /></div>
              <div className="space-y-4"><h3 className="text-5xl font-black tracking-tighter leading-none">Rate Previous Showroom?</h3><p className="text-2xl text-indigo-100 font-bold opacity-90">Contribute to network accountability.</p></div>
            </div>
            <button 
              onClick={() => setShowOrgRateWizard({ id: 'org-1', name: 'Advaith Hyundai' })} 
              className="relative z-10 px-16 py-8 bg-white text-indigo-700 rounded-[40px] font-black text-base uppercase tracking-[0.3em] shadow-[0_24px_48px_-12px_rgba(255,255,255,0.3)] hover:scale-110 active:scale-95 transition-all"
            >
              Anchor Feedback
            </button>
          </Card>

          {selectedOrgId && <OrgProfileModal org={MOCK_ORGS.find(o => o.id === selectedOrgId)!} onClose={() => setSelectedOrgId(null)} />}
          {showOrgRateWizard && <RateOrganizationWizard orgId={showOrgRateWizard.id} orgName={showOrgRateWizard.name} onCancel={() => setShowOrgRateWizard(null)} />}

          <div className="space-y-16">
            <h4 className="text-5xl font-black text-slate-950 px-12 flex items-center gap-10 tracking-tighter"><History className="text-indigo-600" size={64} /> Experience Ledger</h4>
            <div className="grid grid-cols-1 gap-20">{reviews.map(rev => <div key={rev.id} className="group"><EmployerReviewCard review={rev} onOrgClick={setSelectedOrgId} /></div>)}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- App Orchestration ---

const NavItem = ({ id, label, icon: Icon, active, onClick }: any) => (
  <button 
    onClick={() => onClick(id)}
    className={`w-full flex items-center gap-10 px-10 py-7 rounded-[36px] text-lg font-black uppercase tracking-[0.3em] transition-all duration-500 ${active ? 'bg-indigo-600 text-white shadow-[0_32px_64px_-12px_rgba(79,70,229,0.5)] scale-110' : 'text-slate-500 hover:text-white hover:bg-white/5 hover:scale-105'}`}
  >
    <Icon size={32} /> {label}
  </button>
);

export default function App() {
  const [role, setRole] = useState<UserRole | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');

  if (!role) return <AuthScreen onLogin={setRole} />;

  return (
    <div className="h-screen flex bg-slate-50 font-inter overflow-hidden">
      <aside className="hidden md:flex flex-col w-[480px] bg-slate-950 text-white p-14 flex-shrink-0 relative z-30 shadow-[40px_0_120px_-20px_rgba(0,0,0,0.5)]">
        <div className="flex items-center gap-8 mb-40 group cursor-pointer transform hover:scale-105 transition-transform duration-500" onClick={() => setRole(null)}>
          <div className="bg-indigo-600 p-6 rounded-[32px] shadow-[0_24px_48px_-8px_rgba(79,70,229,0.6)] group-hover:rotate-12 transition-all duration-700"><ShieldCheck size={56} /></div>
          <span className="font-black text-5xl tracking-tighter">TrustLink</span>
        </div>
        <nav className="flex-1 space-y-10">
          <NavItem id="dashboard" label="The Hub" icon={Fingerprint} active={activeTab === 'dashboard'} onClick={setActiveTab} />
          {role === UserRole.DEALERSHIP_OWNER && (
            <NavItem id="roster" label="Roster" icon={Users} active={activeTab === 'roster'} onClick={setActiveTab} />
          )}
          <NavItem id="history" label="Timeline" icon={History} active={activeTab === 'history'} onClick={setActiveTab} />
          <NavItem id="reports" label="Analytics" icon={FileBarChart} active={activeTab === 'reports'} onClick={setActiveTab} />
        </nav>
        <div className="pt-14 border-t-4 border-white/5 space-y-14">
          <div className="flex items-center gap-8">
            <div className="h-20 w-20 bg-white/10 rounded-[32px] flex items-center justify-center font-black text-slate-400 text-3xl border-2 border-white/10 shadow-2xl">{role === UserRole.EMPLOYEE ? 'RS' : 'AH'}</div>
            <div>
              <p className="text-2xl font-black text-white leading-none mb-3 uppercase tracking-tighter">{role === UserRole.EMPLOYEE ? 'Rahul Sharma' : 'Advaith Hyundai'}</p>
              <p className="text-sm text-indigo-500 font-black uppercase tracking-[0.4em]">{role.replace('_', ' ')}</p>
            </div>
          </div>
          <button onClick={() => setRole(null)} className="w-full flex items-center gap-8 px-10 py-8 rounded-[40px] text-xs font-black tracking-[0.5em] text-red-500 hover:bg-red-500/10 transition-all border-4 border-transparent hover:border-red-500/20 active:scale-95"><LogOut size={32} /> EXIT VAULT</button>
        </div>
      </aside>

      <main className="flex-1 relative flex flex-col p-12 md:p-20 h-full overflow-hidden bg-slate-50">
        <div className="h-full w-full relative z-10">
          {activeTab === 'dashboard' && (role === UserRole.DEALERSHIP_OWNER ? <DealershipTerminal /> : <EmployeeDashboard emp={MOCK_EMPLOYEES[0]} />)}
          {activeTab === 'roster' && role === UserRole.DEALERSHIP_OWNER && <OrgRosterView />}
          
          {(activeTab === 'history' || activeTab === 'reports') && (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-16 animate-in fade-in zoom-in-95 duration-1000">
               <div className="h-48 w-48 bg-white border-8 border-slate-100 rounded-full flex items-center justify-center animate-pulse shadow-2xl"><Activity size={96} className="text-slate-200" /></div>
               <div className="space-y-6">
                 <h3 className="text-8xl font-black text-slate-950 tracking-tighter mb-4 leading-none">Identity Syncing...</h3>
                 <p className="text-2xl text-slate-500 font-bold max-w-2xl mx-auto">Establishing a secure DPDP-compliant handshake with the national identity vault.</p>
               </div>
               <button onClick={() => setActiveTab('dashboard')} className="px-20 py-8 bg-indigo-600 text-white rounded-[48px] font-black text-base uppercase tracking-[0.3em] shadow-[0_32px_80px_-20px_rgba(79,70,229,0.5)] hover:scale-110 active:scale-95 transition-all">Reboot Terminal</button>
            </div>
          )}
        </div>
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 12px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 20px; border: 4px solid #f8fafc; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
        body { overflow: hidden; height: 100vh; width: 100vw; }
      `}</style>
    </div>
  );
}
