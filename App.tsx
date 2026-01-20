import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, ShieldCheck, User, Building2, FileText, History, Settings, Bell,
  CheckCircle2, AlertTriangle, ChevronRight, LogOut, Fingerprint, FileBadge2,
  CreditCard, MapPin, Star, PlusCircle, X, FileUp, Info, Activity, ShieldAlert,
  ArrowRight, Landmark, Store, ClipboardCheck, Scale, ExternalLink, Calendar,
  ShieldQuestion, Clock, UserCheck, ThumbsDown, Briefcase, Filter, ChevronDown,
  LineChart, TrendingUp, Users, FileBarChart, Tag, MessageSquare,
  AlertCircle, HandCoins, Check, Lock, Mail, Eye, EyeOff, BarChart3, UserPlus, Phone, ChevronLeft
} from 'lucide-react';
import {
  UserRole, EmployeeProfile, VerificationStatus,
  Organization, EmployerReview, IncidentSeverity, IncidentReport, ReviewType,
  RosterEmployee, EmploymentLinkStatus, ExitReason, EmployeeToOrgReview, EmploymentType,
  MilestoneType
} from './types';
import { MOCK_EMPLOYEES, MOCK_REVIEWS, MOCK_ORGS, MOCK_ROSTER, MOCK_ORG_REVIEWS } from './mockData';
import { synthesizeTrustProfile } from './geminiService';

// --- Shared UI Components ---

const Badge = ({ children, variant = 'gray', className = "" }: { children?: React.ReactNode, variant?: string, className?: string }) => {
  const variants: any = {
    blue: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    green: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    red: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    yellow: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    indigo: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    gray: 'bg-slate-500/10 text-slate-400 border-slate-500/20'
  };
  return (
    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border backdrop-blur-md transition-all hover:scale-105 ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
};

const Card = ({ children, className = "", noPadding = false, hover = true, ...props }: any) => (
  <motion.div
    whileHover={hover ? { y: -5, transition: { duration: 0.2 } } : {}}
    className={`bg-white/80 backdrop-blur-xl border border-white/40 rounded-[32px] shadow-[0_20px_50px_-15px_rgba(0,0,0,0.05)] overflow-hidden ${noPadding ? '' : 'p-6'} ${className}`}
    {...props}
  >
    {children}
  </motion.div>
);

const InputField = ({ label, icon: Icon, subLabel, ...props }: any) => (
  <div className="space-y-2">
    <div className="flex justify-between items-center px-1">
      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{label}</label>
      {subLabel && <span className="text-[9px] font-bold text-indigo-500/60 uppercase">{subLabel}</span>}
    </div>
    <div className="relative group">
      {Icon && <Icon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors" size={18} />}
      <input
        {...props}
        className={`w-full ${Icon ? 'pl-12' : 'px-5'} py-4 bg-slate-50/50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-600/10 focus:border-indigo-600 outline-none transition-all text-sm font-bold text-slate-950 placeholder:text-slate-300 shadow-inner`}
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
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[300] flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <Card className="max-w-xl w-full max-h-[85vh] overflow-y-auto animate-in zoom-in-95 duration-200 shadow-2xl relative border-none rounded-3xl">
        <div className="p-6 bg-indigo-950 text-white flex items-center gap-4 sticky top-0 z-10">
          <div className="h-14 w-14 bg-white rounded-xl flex items-center justify-center text-indigo-950 text-2xl font-black shadow-lg">
            {org.name[0]}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-0.5">
              <h3 className="text-xl font-black leading-tight tracking-tight">{org.name}</h3>
              {org.verificationStatus === VerificationStatus.VERIFIED && <ShieldCheck size={18} className="text-blue-400" />}
            </div>
            <p className="text-indigo-200 font-bold text-[10px] uppercase tracking-wider flex items-center gap-1.5">
              <MapPin size={12} /> {org.branches[0]?.city || 'PAN India'} • {org.type}
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-all"><X size={24} /></button>
        </div>

        <div className="p-6 space-y-8">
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
                            {[1, 2, 3, 4, 5].map(s => <div key={s} className={`h-1 flex-1 rounded-full ${s <= (v as number) ? 'bg-indigo-600 shadow-sm' : 'bg-slate-200'}`}></div>)}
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
  const ratingEntries = Object.entries(review.ratings) as [string, number][];

  return (
    <Card className="overflow-hidden hover:shadow-2xl transition-all duration-300 border border-slate-200/80 rounded-[32px] bg-white">
      {/* Header */}
      <div className="p-8 bg-gradient-to-r from-slate-50 to-white border-b border-slate-100">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-6">
            <div className="h-16 w-16 rounded-[20px] bg-indigo-600 text-white flex items-center justify-center text-3xl font-black shadow-xl shadow-indigo-600/20">
              {review.orgName[0]}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <button onClick={() => onOrgClick(review.orgId)} className="group flex items-center gap-2 text-left hover:opacity-80 transition-opacity">
                  <h5 className="text-2xl font-black text-slate-950 group-hover:text-indigo-600 transition-colors tracking-tight">{review.orgName}</h5>
                  {review.orgVerified && <ShieldCheck size={20} className="text-emerald-500" />}
                </button>
                <div className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${review.type === ReviewType.EXIT ? 'bg-rose-100 text-rose-700' : review.type === ReviewType.INCIDENT ? 'bg-slate-900 text-white' : 'bg-indigo-100 text-indigo-700'}`}>
                  {review.type === ReviewType.MILESTONE ? `Milestone: ${review.milestoneType}` : review.type === ReviewType.EXIT ? 'Exit clearance' : 'Incident Report'}
                </div>
              </div>
              <p className="text-sm font-bold text-slate-500 mt-2 flex items-center gap-2">
                <Briefcase size={14} className="text-indigo-400" />
                <span>{review.role}</span>
                <span className="text-slate-300 mx-2">•</span>
                <Calendar size={14} className="text-indigo-400" />
                <span>{review.startDate} — {review.endDate || 'Present'}</span>
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-3">
            <Badge
              variant={
                review.status === VerificationStatus.DISPUTED ? 'red' :
                  review.status === VerificationStatus.UNDER_REVIEW ? 'indigo' : 'green'
              }
            >
              {review.status.replace(/_/g, ' ')}
            </Badge>
            {review.type === ReviewType.EXIT && (
              <div className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shadow-sm ${review.rehireEligible === 'YES' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'}`}>
                {review.rehireEligible === 'YES' ? <Check size={14} /> : <X size={14} />}
                Rehire: {review.rehireEligible}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Ratings Grid */}
      {review.type !== ReviewType.INCIDENT && (
        <div className="px-8 py-6 bg-slate-50/30">
          <div className="grid grid-cols-5 gap-4">
            {ratingEntries.map(([key, val]) => (
              <div key={key} className="text-center group">
                <p className="text-[10px] uppercase font-black text-slate-400 tracking-wider mb-2">
                  {String(key).replace(/([A-Z])/g, ' $1').trim()}
                </p>
                <div className="flex justify-center gap-1 mb-2">
                  {[1, 2, 3, 4, 5].map(s => (
                    <div key={s} className={`h-1.5 w-3 rounded-full transition-all ${s <= val ? 'bg-indigo-500' : 'bg-slate-200'}`} />
                  ))}
                </div>
                <p className="text-sm font-black text-slate-900">{val}/5</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Narrative */}
      <div className="px-8 py-8">
        <div className="flex items-start gap-4">
          <MessageSquare className="text-slate-300 mt-1" size={24} />
          <div>
            <p className="text-[10px] uppercase font-black text-slate-400 tracking-[0.2em] mb-3">Institutional Ledger Note</p>
            <p className="text-base text-slate-700 font-medium leading-relaxed italic">"{review.feedback}"</p>
            {review.reasonTags && review.reasonTags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-4">
                {review.reasonTags.map(tag => (
                  <span key={tag} className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-black uppercase tracking-widest">#{tag}</span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-8 py-6 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-slate-900 text-white flex items-center justify-center text-xs font-black shadow-lg">
            {review.reviewerName[0]}
          </div>
          <div>
            <p className="text-[11px] font-black text-slate-950 uppercase tracking-widest">Signed: {review.reviewerName}</p>
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tight">{review.reviewerRole} • {review.dateSubmitted}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {review.incident && <Badge variant="red" className="animate-pulse">Active Incident Report</Badge>}
          <button className="px-6 py-3 bg-white border border-slate-200 text-slate-950 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:border-indigo-600 hover:text-indigo-600 transition-all shadow-sm">
            Audit Thread
          </button>
        </div>
      </div>
    </Card>
  );
};

// --- Authentication Experience ---

const AuthScreen = ({ onLogin }: { onLogin: (role: UserRole) => void }) => {
  const [roleSelection, setRoleSelection] = useState<UserRole | null>(null);
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      if (roleSelection) onLogin(roleSelection);
      setIsLoading(false);
    }, 2000);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden bg-slate-950 font-inter">
      {/* Decorative Background Blobs */}
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.1, 0.2, 0.1]
        }}
        transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
        className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600 rounded-full blur-[120px]"
      />
      <motion.div
        animate={{
          scale: [1.2, 1, 1.2],
          opacity: [0.1, 0.2, 0.1]
        }}
        transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
        className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-violet-600 rounded-full blur-[120px]"
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-lg p-4"
      >
        <div className="text-center mb-10 space-y-4">
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            className="inline-flex p-4 rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-700 shadow-2xl shadow-indigo-500/20"
          >
            <ShieldCheck size={48} className="text-white" />
          </motion.div>
          <h1 className="text-5xl font-black text-white tracking-tighter">TrustLink India</h1>
          <p className="text-slate-400 font-medium text-lg max-w-xs mx-auto text-balance">Verified Employee History Platform</p>
        </div>

        <Card className="bg-white/[0.03] border-white/10 backdrop-blur-3xl shadow-2xl p-8" hover={false}>
          {!roleSelection ? (
            <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
              <div className="text-center mb-8">
                <h2 className="text-xl font-black text-white uppercase tracking-widest leading-none">Select Your Role</h2>
              </div>
              <div className="grid grid-cols-1 gap-6">
                {/* Employee Card */}
                <div className="group p-6 rounded-3xl bg-white/5 border border-white/10 hover:border-indigo-500/50 hover:bg-white/10 transition-all">
                  <div className="flex items-center gap-6 mb-6">
                    <div className="p-4 rounded-2xl bg-indigo-500/20 text-indigo-400 group-hover:scale-110 transition-transform"><User size={32} /></div>
                    <div><p className="text-lg font-black text-white">Employee</p><p className="text-xs text-slate-500 font-bold uppercase tracking-wider">View your work history</p></div>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => { setRoleSelection(UserRole.EMPLOYEE); setIsLogin(true); }}
                      className="flex-1 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg hover:bg-indigo-500 transition-all flex items-center justify-center gap-2"
                    >
                      <Lock size={14} /> Sign In
                    </button>
                    <button
                      onClick={() => { setRoleSelection(UserRole.EMPLOYEE); setIsLogin(false); }}
                      className="flex-1 py-3 bg-white/10 text-white border border-white/20 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-white/20 transition-all flex items-center justify-center gap-2"
                    >
                      <UserPlus size={14} /> Sign Up
                    </button>
                  </div>
                </div>

                {/* Organization Card */}
                <div className="group p-6 rounded-3xl bg-white/5 border border-white/10 hover:border-violet-500/50 hover:bg-white/10 transition-all">
                  <div className="flex items-center gap-6 mb-6">
                    <div className="p-4 rounded-2xl bg-violet-500/20 text-violet-400 group-hover:scale-110 transition-transform"><Building2 size={32} /></div>
                    <div><p className="text-lg font-black text-white">Organization</p><p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Manage employees & reviews</p></div>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => { setRoleSelection(UserRole.DEALERSHIP_OWNER); setIsLogin(true); }}
                      className="flex-1 py-3 bg-violet-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg hover:bg-violet-500 transition-all flex items-center justify-center gap-2"
                    >
                      <Lock size={14} /> Sign In
                    </button>
                    <button
                      onClick={() => { setRoleSelection(UserRole.DEALERSHIP_OWNER); setIsLogin(false); }}
                      className="flex-1 py-3 bg-white/10 text-white border border-white/20 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-white/20 transition-all flex items-center justify-center gap-2"
                    >
                      <UserPlus size={14} /> Sign Up
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
              <div className="flex items-center justify-between mb-4">
                <button type="button" onClick={() => setRoleSelection(null)} className="text-[10px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-2 hover:text-indigo-300 transition-colors"><ChevronRight size={14} className="rotate-180" /> Back</button>
                <div className="flex flex-col items-end">
                  <Badge variant="indigo" className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30 font-black tracking-widest">{roleSelection.replace('_', ' ')}</Badge>
                  <span className="text-[10px] font-bold text-slate-500 mt-1 uppercase tracking-wider">{isLogin ? 'Login' : 'Registration'}</span>
                </div>
              </div>

              {isLogin ? (
                <div className="space-y-4">
                  <InputField label="Identity Key (EUID/Email)" icon={Fingerprint} placeholder={roleSelection === UserRole.EMPLOYEE ? "EUID-XXXX-XXXX" : "admin@company.com"} required />
                  <InputField label="Master Key (PIN)" icon={Lock} type="password" placeholder="••••••" required />
                </div>
              ) : (
                <div className="space-y-4">
                  {roleSelection === UserRole.EMPLOYEE ? (
                    <>
                      <InputField label="Full Name" icon={User} placeholder="Rahul Sharma" required />
                      <InputField label="Email Address" icon={Mail} type="email" placeholder="rahul@example.com" required />
                      <div className="grid grid-cols-2 gap-4">
                        <InputField label="Phone" icon={Fingerprint} placeholder="+91 98765..." required />
                        <InputField label="Create PIN" icon={Lock} type="password" placeholder="••••••" required />
                      </div>
                    </>
                  ) : (
                    <>
                      <InputField label="Organization Name" icon={Building2} placeholder="Advaith Hyundai" required />
                      <div className="grid grid-cols-2 gap-4">
                        <InputField label="GSTIN" icon={FileBadge2} placeholder="29AAACA1234E1Z1" required />
                        <InputField label="Dealer Code" icon={Tag} placeholder="KA-BLR-01" />
                      </div>
                      <InputField label="Corporate Email" icon={Mail} type="email" placeholder="admin@advaith.com" required />
                      <InputField label="Create Password" icon={Lock} type="password" placeholder="••••••••" required />
                    </>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-5 bg-gradient-to-r from-indigo-600 to-violet-700 text-white rounded-[24px] font-black text-sm uppercase tracking-[0.2em] shadow-xl shadow-indigo-600/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 group relative overflow-hidden"
              >
                {isLoading ? (
                  <Activity size={20} className="animate-spin" />
                ) : (
                  <>
                    <span>{isLogin ? 'Establish Handshake' : 'Anchor Identity'}</span>
                    <ArrowRight size={18} className="group-hover:translate-x-1.5 transition-transform" />
                  </>
                )}
                <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent group-hover:left-[100%] transition-all duration-1000" />
              </button>
            </form>
          )}

          <div className="mt-8 pt-6 border-t border-white/10 text-center">
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
              {isLogin ? "Key Lost?" : "Already Anchored?"}
              <button type="button" className="text-indigo-400 font-black ml-1.5 hover:underline" onClick={() => setIsLogin(!isLogin)}>
                {isLogin ? "Digital Support" : "Sign In"}
              </button>
            </p>
          </div>
        </Card>
      </motion.div>
    </div>
  );
};

// --- View Containers (Screen-Fitted & High Contrast) ---

const OrgRosterView = () => {
  const [filter, setFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [showRateWizard, setShowRateWizard] = useState<string | null>(null);
  const [wizardType, setWizardType] = useState<ReviewType>(ReviewType.MILESTONE);
  const [showAddMember, setShowAddMember] = useState(false);

  const filteredRoster = MOCK_ROSTER.filter(emp => {
    const matchesSearch = emp.fullName.toLowerCase().includes(searchTerm.toLowerCase()) || emp.euid.includes(searchTerm);
    if (filter === 'ALL') return matchesSearch;
    if (filter === 'ACTIVE') return matchesSearch && emp.status === EmploymentLinkStatus.VERIFIED_ACTIVE;
    if (filter === 'EXITED') return matchesSearch && emp.status === EmploymentLinkStatus.EXITED;
    if (filter === 'PENDING') return matchesSearch && (emp.status === EmploymentLinkStatus.PENDING_EMPLOYEE_CONFIRMATION || emp.status === EmploymentLinkStatus.PENDING_HR_EVIDENCE);
    return matchesSearch;
  });

  return (
    <div className="h-full flex flex-col space-y-6 animate-in fade-in duration-500 overflow-hidden relative z-10">
      <div className="flex-shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white/60 backdrop-blur-xl p-6 rounded-[32px] border border-white/40 shadow-xl">
        <div>
          <h2 className="text-3xl font-black text-slate-950 tracking-tight leading-none mb-1.5">Employee Roster</h2>
          <p className="text-slate-500 font-bold text-sm uppercase tracking-wide">Manage your team</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setShowAddMember(true)} className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg hover:shadow-indigo-500/30 hover:scale-105 transition-all"><UserPlus size={18} /> Add Member</button>
        </div>
      </div>

      <div className="flex-shrink-0 flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative group">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors" size={20} />
          <input
            type="text"
            placeholder="Search Member Identity..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-14 pr-6 py-4 bg-white/80 backdrop-blur-md border border-white/50 rounded-3xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500/50 outline-none text-lg font-black text-slate-950 shadow-sm placeholder:text-slate-300 transition-all"
          />
        </div>
        <div className="flex bg-white/60 backdrop-blur-md p-1.5 rounded-3xl border border-white/40 shadow-sm gap-1">
          {['ALL', 'ACTIVE', 'EXITED', 'PENDING'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${filter === f ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-900 hover:bg-white/50'}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <Card className="flex-1 border-none shadow-2xl bg-white/40 backdrop-blur-xl" noPadding={true}>
        <div className="h-full overflow-auto custom-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-950/95 backdrop-blur-md text-white z-10">
              <tr>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Identity Anchor</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Status</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Trust Score</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/50">
              {filteredRoster.map(emp => (
                <tr key={emp.id} className="hover:bg-white/50 transition-all group">
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-2xl bg-white border border-slate-100 flex items-center justify-center font-black text-slate-950 text-sm group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 transition-all shadow-sm">{emp.fullName[0]}</div>
                      <div>
                        <p className="text-base font-black text-slate-950 tracking-tight leading-none mb-1">{emp.fullName}</p>
                        <Badge variant="indigo" className="text-[8px] py-0.5 px-2 border-none bg-indigo-50 text-indigo-600">{emp.euid}</Badge>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <Badge
                      variant={
                        emp.status === EmploymentLinkStatus.VERIFIED_ACTIVE ? 'green' :
                          emp.status === EmploymentLinkStatus.EXITED ? 'red' :
                            'indigo'
                      }
                    >
                      {emp.status.replace(/_/g, ' ')}
                    </Badge>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-xl font-black text-slate-950">{emp.averageScore.toFixed(1)}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <div className="flex items-center justify-end gap-3 translate-y-2 group-hover:translate-y-0 transition-all">
                      <button onClick={() => { setShowRateWizard(emp.euid); setWizardType(ReviewType.MILESTONE); }} className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-indigo-600 hover:text-white transition-all">+ Milestone</button>
                      <button onClick={() => { setShowRateWizard(emp.euid); setWizardType(ReviewType.EXIT); }} className="px-4 py-2 bg-rose-50 text-rose-600 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-rose-600 hover:text-white transition-all">Exit Review</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {showAddMember && <AddMemberModal onClose={() => setShowAddMember(false)} />}
      {showRateWizard && <UnifiedReviewModal euid={showRateWizard} type={wizardType} onCancel={() => setShowRateWizard(null)} />}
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
      const searchTerm = euid.trim().toUpperCase();
      const found = MOCK_EMPLOYEES.find(e =>
        e.euid.toUpperCase() === searchTerm ||
        e.panName.toUpperCase().includes(searchTerm) ||
        e.aadhaarName.toUpperCase().includes(searchTerm) ||
        e.fullName.toUpperCase().includes(searchTerm)
      );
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
    <div className="space-y-8 animate-in fade-in duration-700 relative z-10">
      <div className="flex-shrink-0 flex flex-col md:flex-row md:items-end justify-between gap-6 bg-white/60 backdrop-blur-xl p-8 rounded-[40px] border border-white/40 shadow-xl">
        <div className="space-y-4 flex-1">
          <h2 className="text-3xl font-black text-slate-950 tracking-tight leading-none">Employee Lookup</h2>
          <div className="flex w-full max-w-2xl bg-white p-2 rounded-3xl border border-indigo-100 focus-within:ring-4 focus-within:ring-indigo-100 transition-all shadow-sm">
            <div className="flex items-center pl-6 text-indigo-500"><Fingerprint size={32} /></div>
            <input
              type="text"
              placeholder="Search by EUID, PAN Name, or Aadhaar Name..."
              value={euid}
              onChange={(e) => setEuid(e.target.value)}
              className="flex-1 bg-transparent px-6 py-4 focus:outline-none text-3xl font-mono tracking-widest font-black text-slate-950 placeholder:text-slate-200"
            />
            <button
              onClick={handleSearch}
              disabled={loading}
              className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg hover:bg-indigo-600 disabled:bg-slate-100 disabled:text-slate-300 transition-all flex items-center gap-3"
            >
              {loading ? <Activity size={24} className="animate-spin" /> : <Search size={24} />} Search
            </button>
          </div>
        </div>
      </div>

      <div>
        {selectedOrgId && <OrgProfileModal org={MOCK_ORGS.find(o => o.id === selectedOrgId)!} onClose={() => setSelectedOrgId(null)} />}
        {profile && (
          <div className="space-y-10 animate-in slide-in-from-bottom-10 pb-10">
            <Card className="p-10 border-t-[8px] border-t-indigo-500 shadow-2xl relative overflow-hidden rounded-[40px] bg-white/80 backdrop-blur-xl">
              <div className="absolute top-0 right-0 p-10 opacity-5"><ShieldCheck size={300} /></div>
              <div className="relative z-10 flex flex-wrap justify-between items-start gap-10">
                <div className="flex items-center gap-8">
                  <div className="h-28 w-28 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-[32px] flex items-center justify-center shadow-2xl text-5xl font-black text-white">{profile.fullName[0]}</div>
                  <div>
                    <h3 className="text-5xl font-black text-slate-950 tracking-tighter mb-4 leading-none">{profile.fullName}</h3>
                    <div className="flex items-center gap-4">
                      <span className="px-6 py-2 bg-slate-100 text-slate-600 font-mono font-bold text-xl rounded-xl border border-slate-200 tracking-widest">{profile.euid}</span>
                      <Badge variant="green" className="py-2.5 px-6 text-[11px] bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 border-none">VERIFIED IDENTITY</Badge>
                    </div>
                  </div>
                </div>
                <div className="flex gap-6">
                  <div className="text-center p-6 bg-white rounded-3xl border border-slate-100 shadow-xl">
                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Trust Score</p>
                    <p className="text-6xl font-black text-indigo-600 leading-none tracking-tighter">{profile.overallRating.toFixed(1)}</p>
                  </div>
                  <div className="text-center p-6 bg-white rounded-3xl border border-slate-100 shadow-xl">
                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Risk Events</p>
                    <p className={`text-6xl font-black leading-none tracking-tighter ${profile.incidentCount > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>{profile.incidentCount}</p>
                  </div>
                </div>
              </div>
            </Card>

            {synthesis && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <Card className="md:col-span-2 p-10 bg-slate-950 text-white rounded-[40px] border-none flex flex-col justify-center relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-10 opacity-10"><Activity size={200} /></div>
                  <div className="relative z-10 space-y-4">
                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-indigo-400">AI Trust Synthesis</p>
                    <h4 className="text-3xl font-medium tracking-tight leading-tight text-indigo-100">"{synthesis.executiveSummary}"</h4>
                  </div>
                </Card>
                <div className="space-y-4">
                  {/* Ratings by Org Summary */}
                  <div className="p-8 bg-indigo-50 border border-indigo-100 rounded-[40px] h-full flex flex-col justify-between">
                    <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-4">Organizational Footprint</p>
                    <div className="space-y-4">
                      {Array.from(new Set(reviews.map(r => r.orgId))).map(orgId => {
                        const orgRevs = reviews.filter(r => r.orgId === orgId);
                        const exitRev = orgRevs.find(r => r.type === ReviewType.EXIT);
                        return (
                          <div key={orgId} className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-black text-xs">{orgRevs[0].orgName[0]}</div>
                              <p className="text-sm font-black text-slate-800">{orgRevs[0].orgName}</p>
                            </div>
                            <div className="flex gap-2">
                              <Badge variant="indigo" className="text-[8px] py-0.5">{orgRevs.length} Reviews</Badge>
                              {exitRev && <Badge variant={exitRev.rehireEligible === 'YES' ? 'green' : 'red'} className="text-[8px] py-0.5">EXITED</Badge>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Milestone Timeline */}
            <div className="space-y-8">
              <div className="flex items-center justify-between px-4">
                <h4 className="text-2xl font-black text-slate-400 uppercase tracking-[0.2em]">Milestone Timeline</h4>
                <div className="flex gap-4">
                  <div className="flex items-center gap-2"><div className="h-2 w-2 rounded-full bg-indigo-500" /> <span className="text-[10px] font-black text-slate-500 uppercase">Milestone</span></div>
                  <div className="flex items-center gap-2"><div className="h-2 w-2 rounded-full bg-rose-500" /> <span className="text-[10px] font-black text-slate-500 uppercase">Exit</span></div>
                  <div className="flex items-center gap-2"><div className="h-2 w-2 rounded-full bg-slate-900" /> <span className="text-[10px] font-black text-slate-500 uppercase">Incident</span></div>
                </div>
              </div>

              <div className="relative">
                <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-slate-100 -translate-x-1/2" />
                <div className="space-y-12 relative z-10">
                  {reviews.sort((a, b) => new Date(b.dateSubmitted).getTime() - new Date(a.dateSubmitted).getTime()).map((rev, idx) => (
                    <motion.div
                      key={rev.id}
                      initial={{ opacity: 0, x: idx % 2 === 0 ? -20 : 20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      className={`flex items-center gap-8 ${idx % 2 === 0 ? 'flex-row' : 'flex-row-reverse'}`}
                    >
                      <div className={`flex-1 ${idx % 2 === 0 ? 'text-right' : 'text-left'}`}>
                        <div className={`p-6 bg-white rounded-3xl border border-slate-100 shadow-sm inline-block max-w-sm ${idx % 2 === 0 ? 'rounded-tr-none' : 'rounded-tl-none'}`}>
                          <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-1">{rev.type === ReviewType.MILESTONE ? rev.milestoneType : rev.type.replace(/_/g, ' ')}</p>
                          <p className="text-sm font-black text-slate-800 mb-2">{rev.orgName}</p>
                          <p className="text-xs text-slate-500 font-medium line-clamp-2 leading-relaxed italic">"{rev.feedback}"</p>
                        </div>
                      </div>
                      <div className={`h-12 w-12 rounded-full border-4 border-white shadow-xl flex items-center justify-center shrink-0 z-20 ${rev.type === ReviewType.EXIT ? 'bg-rose-500 text-white' : rev.type === ReviewType.INCIDENT ? 'bg-slate-950 text-white' : 'bg-indigo-600 text-white'}`}>
                        {rev.type === ReviewType.EXIT ? <LogOut size={20} /> : rev.type === ReviewType.INCIDENT ? <ShieldAlert size={20} /> : <Check size={20} />}
                      </div>
                      <div className="flex-1 opacity-40">
                        <p className="text-xs font-black text-slate-400 mt-1 uppercase tracking-widest">{rev.dateSubmitted}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-8">
              <h4 className="text-2xl font-black text-slate-400 uppercase tracking-[0.2em] px-4">Career Ledger</h4>
              <div className="grid grid-cols-1 gap-8">{reviews.map(rev => <EmployerReviewCard key={rev.id} review={rev} onOrgClick={setSelectedOrgId} />)}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// --- Settings Modal ---

const SettingsModal = ({ emp, onClose }: { emp: EmployeeProfile, onClose: () => void }) => {
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [smsNotifications, setSmsNotifications] = useState(true);
  const [profileVisibility, setProfileVisibility] = useState('public');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => { setSaved(false); onClose(); }, 1500);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-[400] flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="max-w-lg w-full bg-white rounded-3xl shadow-2xl overflow-hidden">
        <div className="p-6 bg-gradient-to-r from-slate-800 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-4"><Settings size={24} /><h3 className="text-xl font-black tracking-tight">Settings</h3></div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-xl transition-all"><X size={24} /></button>
        </div>
        <div className="p-6 space-y-6">
          <div className="space-y-4">
            <h4 className="text-sm font-black text-slate-500 uppercase tracking-widest">Profile Information</h4>
            <div className="p-4 bg-slate-50 rounded-2xl space-y-3">
              <div className="flex justify-between items-center"><span className="text-sm font-bold text-slate-700">Name</span><span className="text-sm font-medium text-slate-900">{emp.fullName}</span></div>
              <div className="flex justify-between items-center"><span className="text-sm font-bold text-slate-700">Email</span><span className="text-sm font-medium text-slate-900">{emp.email}</span></div>
              <div className="flex justify-between items-center"><span className="text-sm font-bold text-slate-700">Phone</span><span className="text-sm font-medium text-slate-900">{emp.phone}</span></div>
              <div className="flex justify-between items-center"><span className="text-sm font-bold text-slate-700">Employee ID</span><span className="text-sm font-mono font-bold text-indigo-600">{emp.euid}</span></div>
            </div>
          </div>
          <div className="space-y-4">
            <h4 className="text-sm font-black text-slate-500 uppercase tracking-widest">Notifications</h4>
            <button onClick={() => setEmailNotifications(!emailNotifications)} className="w-full flex items-center justify-between p-4 bg-slate-50 rounded-2xl hover:bg-slate-100 transition-all">
              <span className="text-sm font-bold text-slate-700">Email Notifications</span>
              <div className={`w-12 h-7 rounded-full p-1 transition-all ${emailNotifications ? 'bg-emerald-500' : 'bg-slate-300'}`}><div className={`w-5 h-5 bg-white rounded-full shadow transition-all ${emailNotifications ? 'translate-x-5' : 'translate-x-0'}`} /></div>
            </button>
            <button onClick={() => setSmsNotifications(!smsNotifications)} className="w-full flex items-center justify-between p-4 bg-slate-50 rounded-2xl hover:bg-slate-100 transition-all">
              <span className="text-sm font-bold text-slate-700">SMS Notifications</span>
              <div className={`w-12 h-7 rounded-full p-1 transition-all ${smsNotifications ? 'bg-emerald-500' : 'bg-slate-300'}`}><div className={`w-5 h-5 bg-white rounded-full shadow transition-all ${smsNotifications ? 'translate-x-5' : 'translate-x-0'}`} /></div>
            </button>
          </div>
          <div className="space-y-4">
            <h4 className="text-sm font-black text-slate-500 uppercase tracking-widest">Privacy</h4>
            <div className="flex gap-3">
              {['public', 'private', 'connections'].map(opt => (
                <button key={opt} onClick={() => setProfileVisibility(opt)} className={`flex-1 py-3 px-4 rounded-xl text-sm font-bold transition-all ${profileVisibility === opt ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{opt.charAt(0).toUpperCase() + opt.slice(1)}</button>
              ))}
            </div>
          </div>
        </div>
        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-6 py-3 text-slate-600 font-bold text-sm rounded-xl hover:bg-slate-100 transition-all">Cancel</button>
          <button onClick={handleSave} className={`px-8 py-3 rounded-xl font-bold text-sm shadow-lg transition-all flex items-center gap-2 ${saved ? 'bg-emerald-500 text-white' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}>{saved ? <><Check size={16} /> Saved!</> : 'Save Changes'}</button>
        </div>
      </motion.div>
    </div>
  );
};

// --- Add Member Modal ---

const AddMemberModal = ({ onClose }: { onClose: () => void }) => {
  const [method, setMethod] = useState<'EUID' | 'INVITE' | 'BULK' | null>(null);
  const [formData, setFormData] = useState({
    euid: '',
    name: '',
    role: '',
    email: '',
    phone: '',
    startDate: '',
    employmentType: 'FULL_TIME' as EmploymentType
  });
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    setError(null);
    if (method === 'EUID' && formData.euid) {
      const activeEmployment = MOCK_ROSTER.find(
        r => r.euid === formData.euid && r.status === EmploymentLinkStatus.VERIFIED_ACTIVE
      );
      if (activeEmployment && formData.employmentType === 'FULL_TIME' && activeEmployment.employmentType === 'FULL_TIME') {
        setError(`Action Blocked: Employee is currently ACTIVE Full-Time at another organization. Exit clearance required.`);
        return;
      }
    }
    setSuccess(true);
    setTimeout(() => onClose(), 2000);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-[400] flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="max-w-xl w-full bg-white rounded-[40px] shadow-2xl overflow-hidden">
        <div className="p-8 bg-gradient-to-r from-indigo-600 to-violet-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-4"><UserPlus size={28} /><h3 className="text-2xl font-black tracking-tight">Add Member</h3></div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-xl transition-all"><X size={24} /></button>
        </div>

        {success ? (
          <div className="p-16 text-center">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-24 h-24 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-xl shadow-emerald-500/20"><Check size={48} className="text-white" /></motion.div>
            <h3 className="text-3xl font-black text-slate-900 mb-3">Initiated!</h3>
            <p className="text-slate-500 font-medium text-lg">{method === 'EUID' ? 'Connection request sent to employee.' : 'Invitation link generated.'}</p>
          </div>
        ) : !method ? (
          <div className="p-10 grid grid-cols-1 gap-4">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2 text-center">Select Onboarding Way</h4>
            <button onClick={() => setMethod('EUID')} className="group p-6 bg-slate-50 border-2 border-transparent hover:border-indigo-500 hover:bg-indigo-50/50 rounded-3xl transition-all flex items-center gap-6">
              <div className="p-4 bg-indigo-500/10 text-indigo-600 rounded-2xl group-hover:scale-110 transition-transform"><Fingerprint size={32} /></div>
              <div className="text-left">
                <p className="font-black text-slate-900 text-lg">By EUID (Best)</p>
                <p className="text-slate-500 font-bold text-sm">Directly link via employee ID</p>
              </div>
            </button>
            <button onClick={() => setMethod('INVITE')} className="group p-6 bg-slate-50 border-2 border-transparent hover:border-violet-500 hover:bg-violet-50/50 rounded-3xl transition-all flex items-center gap-6">
              <div className="p-4 bg-violet-500/10 text-violet-600 rounded-2xl group-hover:scale-110 transition-transform"><Mail size={32} /></div>
              <div className="text-left">
                <p className="font-black text-slate-900 text-lg">Invite New</p>
                <p className="text-slate-500 font-bold text-sm">Send onboarding link via Email/SMS</p>
              </div>
            </button>
            <button onClick={() => setMethod('BULK')} className="group p-6 bg-slate-50 border-2 border-transparent hover:border-emerald-500 hover:bg-emerald-50/50 rounded-3xl transition-all flex items-center gap-6">
              <div className="p-4 bg-emerald-500/10 text-emerald-600 rounded-2xl group-hover:scale-110 transition-transform"><FileBarChart size={32} /></div>
              <div className="text-left">
                <p className="font-black text-slate-900 text-lg">Bulk Upload CSV</p>
                <p className="text-slate-500 font-bold text-sm">Onboard entire team in one click</p>
              </div>
            </button>
          </div>
        ) : (
          <div className="p-8 space-y-6">
            <button onClick={() => setMethod(null)} className="text-[10px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-2 hover:underline"><ChevronLeft size={14} /> Back to Methods</button>

            {error && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-4">
                <AlertTriangle className="text-rose-600 shrink-0 mt-1" size={20} />
                <p className="text-sm font-bold text-rose-700 leading-tight">{error}</p>
              </div>
            )}

            <div className="space-y-5">
              {method === 'EUID' && (
                <InputField label="Employee EUID" icon={Fingerprint} placeholder="EUID-XXXX-XXXX" value={formData.euid} onChange={(e) => setFormData({ ...formData, euid: e.target.value })} required />
              )}
              {method === 'INVITE' && (
                <>
                  <InputField label="Full Name" icon={User} placeholder="Rahul Sharma" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
                  <div className="grid grid-cols-2 gap-4">
                    <InputField label="Email" icon={Mail} placeholder="rahul@example.com" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
                    <InputField label="Phone" icon={Phone} placeholder="+91..." value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} required />
                  </div>
                </>
              )}
              {method === 'BULK' && (
                <div className="p-12 border-4 border-dashed border-slate-100 rounded-[32px] text-center space-y-4 hover:border-indigo-100 transition-colors cursor-pointer group">
                  <div className="h-16 w-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-400 group-hover:text-indigo-500 group-hover:bg-indigo-50 transition-all"><FileBarChart size={32} /></div>
                  <div>
                    <p className="text-sm font-black text-slate-950">Click to Select CSV</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Format: Name, Identity, Role, StartDate</p>
                  </div>
                </div>
              )}

              {(method === 'EUID' || method === 'INVITE') && (
                <div className="grid grid-cols-2 gap-4">
                  <InputField label="Designation" icon={Briefcase} placeholder="Sales Manager" value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })} required />
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block px-1">Employment Type</label>
                    <select value={formData.employmentType} onChange={(e) => setFormData({ ...formData, employmentType: e.target.value as EmploymentType })} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500/50 outline-none text-sm font-black text-slate-950 transition-all appearance-none">
                      <option value="FULL_TIME">Full-Time</option>
                      <option value="PART_TIME">Part-Time</option>
                      <option value="CONTRACT">Contract</option>
                      <option value="CONSULTANT">Consultant</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={handleSubmit}
              className="w-full py-5 bg-slate-950 text-white rounded-3xl font-black text-sm uppercase tracking-[0.2em] shadow-xl hover:bg-slate-900 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3"
            >
              {method === 'BULK' ? 'Verify & Upload' : (method === 'EUID' ? 'Link Identity' : 'Send Invitation')}
              <ArrowRight size={18} />
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};

// --- Trust Score Analysis Modal ---

const TrustScoreAnalysisModal = ({ emp, reviews, onClose }: { emp: EmployeeProfile, reviews: EmployerReview[], onClose: () => void }) => {
  const avgRatings = reviews.length > 0 ? {
    attendance: reviews.reduce((sum, r) => sum + r.ratings.attendance, 0) / reviews.length,
    sopCompliance: reviews.reduce((sum, r) => sum + r.ratings.sopCompliance, 0) / reviews.length,
    workQuality: reviews.reduce((sum, r) => sum + r.ratings.workQuality, 0) / reviews.length,
    customerHandling: reviews.reduce((sum, r) => sum + r.ratings.customerHandling, 0) / reviews.length,
    integrity: reviews.reduce((sum, r) => sum + r.ratings.integrity, 0) / reviews.length
  } : { attendance: 0, sopCompliance: 0, workQuality: 0, customerHandling: 0, integrity: 0 };

  const ratingLabels: Record<string, string> = { attendance: 'Attendance', sopCompliance: 'SOP Compliance', workQuality: 'Work Quality', customerHandling: 'Customer Handling', integrity: 'Integrity' };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-[400] flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="max-w-2xl w-full bg-white rounded-3xl shadow-2xl overflow-hidden">
        <div className="p-6 bg-gradient-to-r from-indigo-600 to-violet-700 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4"><BarChart3 size={24} /><h3 className="text-xl font-black tracking-tight">Trust Score Analysis</h3></div>
            <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-xl transition-all"><X size={24} /></button>
          </div>
          <div className="mt-6 flex items-center gap-8">
            <div className="text-center"><p className="text-7xl font-black">{emp.overallRating.toFixed(1)}</p><p className="text-white/70 font-bold text-sm uppercase tracking-wider">Overall Score</p></div>
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-3"><ShieldCheck size={20} className="text-emerald-300" /><span className="text-sm font-bold">{reviews.length} Verified Reviews</span></div>
              <div className="flex items-center gap-3"><CheckCircle2 size={20} className="text-emerald-300" /><span className="text-sm font-bold">{emp.incidentCount === 0 ? 'No Incidents' : `${emp.incidentCount} Incident(s)`}</span></div>
            </div>
          </div>
        </div>
        <div className="p-6 space-y-6">
          <div>
            <h4 className="text-sm font-black text-slate-500 uppercase tracking-widest mb-4">Performance Breakdown</h4>
            <div className="space-y-4">
              {Object.entries(avgRatings).map(([key, value]) => (
                <div key={key} className="space-y-2">
                  <div className="flex justify-between items-center"><span className="text-sm font-bold text-slate-700">{ratingLabels[key]}</span><span className={`text-sm font-black ${value >= 4 ? 'text-emerald-600' : value >= 3 ? 'text-amber-600' : 'text-rose-600'}`}>{value.toFixed(1)}/5</span></div>
                  <div className="h-3 bg-slate-100 rounded-full overflow-hidden"><motion.div initial={{ width: 0 }} animate={{ width: `${(value / 5) * 100}%` }} transition={{ duration: 0.8, ease: 'easeOut' }} className={`h-full rounded-full ${value >= 4 ? 'bg-emerald-500' : value >= 3 ? 'bg-amber-500' : 'bg-rose-500'}`} /></div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h4 className="text-sm font-black text-slate-500 uppercase tracking-widest mb-4">Review History</h4>
            <div className="space-y-3 max-h-48 overflow-y-auto">
              {reviews.map(rev => (
                <div key={rev.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                  <div><p className="text-sm font-bold text-slate-900">{rev.orgName}</p><p className="text-xs text-slate-500">{rev.role} • {rev.startDate}</p></div>
                  <div className={`px-3 py-1 rounded-full text-xs font-black ${rev.status === VerificationStatus.VERIFIED ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{rev.status}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end"><button onClick={onClose} className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm shadow-lg hover:bg-indigo-700 transition-all">Close</button></div>
      </motion.div>
    </div>
  );
};

// --- Rate Organization Wizard ---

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
  const [success, setSuccess] = useState(false);

  const handleSubmit = () => {
    setSuccess(true);
    setTimeout(() => onCancel(), 1500);
  };

  const ratingLabels: Record<string, string> = {
    culture: 'Work Culture',
    salaryPunctuality: 'Salary On Time',
    management: 'Management',
    workLifeBalance: 'Work-Life Balance',
    growth: 'Growth Opportunities'
  };

  const ratingKeys = Object.keys(ratings) as (keyof typeof ratings)[];

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-[400] flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="max-w-2xl w-full bg-white rounded-3xl shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-indigo-600 to-violet-700 text-white flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-black tracking-tight">Rate Organization</h3>
            <p className="text-white/70 font-bold text-sm">{orgName}</p>
          </div>
          <button onClick={onCancel} className="p-2 hover:bg-white/20 rounded-xl transition-all"><X size={24} /></button>
        </div>

        {success ? (
          <div className="p-12 text-center">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-20 h-20 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <Check size={40} className="text-white" />
            </motion.div>
            <h3 className="text-2xl font-black text-slate-900 mb-2">Review Submitted!</h3>
            <p className="text-slate-500">The organization's record has been updated.</p>
          </div>
        ) : (
          <>
            {/* Content */}
            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-6">
              {/* Rating Grid */}
              <div className="space-y-5">
                {ratingKeys.map(key => (
                  <div key={key} className="flex items-center justify-between gap-4 p-4 bg-slate-50 rounded-2xl">
                    <span className="text-sm font-bold text-slate-700 min-w-[140px]">{ratingLabels[key as string]}</span>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map(s => (
                        <button
                          key={s}
                          onClick={() => setRatings(prev => ({ ...prev, [key]: s }))}
                          className={`h-10 w-10 rounded-xl font-black text-sm transition-all ${s <= ratings[key] ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'bg-white border-2 border-slate-200 text-slate-400 hover:border-indigo-300'}`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Feedback */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700">Your Feedback (Optional)</label>
                <textarea
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Share your experience working here..."
                  className="w-full h-28 p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-sm font-medium text-slate-900 placeholder:text-slate-400 resize-none transition-all"
                />
              </div>

              {/* Checkboxes */}
              <div className="flex flex-wrap gap-4">
                <button
                  onClick={() => setPayoutOnTime(!payoutOnTime)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all ${payoutOnTime ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'bg-white border-slate-200 text-slate-600'}`}
                >
                  <div className={`h-5 w-5 rounded-md flex items-center justify-center ${payoutOnTime ? 'bg-emerald-500 text-white' : 'bg-slate-200'}`}>
                    {payoutOnTime && <Check size={14} strokeWidth={3} />}
                  </div>
                  <span className="text-sm font-bold">Salary paid on time</span>
                </button>
                <button
                  onClick={() => setIsAnonymous(!isAnonymous)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all ${isAnonymous ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'bg-white border-slate-200 text-slate-600'}`}
                >
                  <div className={`h-5 w-5 rounded-md flex items-center justify-center ${isAnonymous ? 'bg-indigo-500 text-white' : 'bg-slate-200'}`}>
                    {isAnonymous && <Check size={14} strokeWidth={3} />}
                  </div>
                  <span className="text-sm font-bold">Submit anonymously</span>
                </button>
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
              <button onClick={onCancel} className="px-6 py-3 text-slate-600 font-bold text-sm rounded-xl hover:bg-slate-100 transition-all">
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition-all flex items-center gap-2"
              >
                Submit Review <ArrowRight size={16} />
              </button>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
};

// --- Rate Employee Modal ---

const UnifiedReviewModal = ({ euid, type: initialType, onCancel, currentStatus }: { euid: string, type: ReviewType, onCancel: () => void, currentStatus?: EmploymentLinkStatus }) => {
  const [type, setType] = useState<ReviewType>(initialType);
  const [step, setStep] = useState(1);
  const [ratings, setRatings] = useState({
    attendance: 0,
    sopCompliance: 0,
    workQuality: 0,
    customerHandling: 0,
    integrity: 0
  });
  const [milestoneType, setMilestoneType] = useState<MilestoneType>(MilestoneType.PROBATION);
  const [rehireEligible, setRehireEligible] = useState<'YES' | 'NO' | 'CONDITIONAL'>('YES');
  const [feedback, setFeedback] = useState('');
  const [incidentCategory, setIncidentCategory] = useState<'THEFT' | 'FRAUD' | 'HARASSMENT' | 'ABSCONDING' | 'BEHAVIORAL' | 'OTHER'>('BEHAVIORAL');
  const [severity, setSeverity] = useState<IncidentSeverity>(IncidentSeverity.MEDIUM);
  const [evidenceProvided, setEvidenceProvided] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = () => {
    setSuccess(true);
    setTimeout(() => onCancel(), 1500);
  };

  const ratingLabels: Record<string, string> = {
    attendance: 'Attendance',
    sopCompliance: 'SOP Compliance',
    workQuality: 'Work Quality',
    customerHandling: 'Customer Handling',
    integrity: 'Integrity'
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-3xl z-[400] flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="max-w-2xl w-full bg-white rounded-[40px] shadow-2xl overflow-hidden border border-white/20">
        <div className={`p-8 bg-gradient-to-r ${type === ReviewType.EXIT ? 'from-rose-600 to-pink-700' : type === ReviewType.INCIDENT ? 'from-slate-900 to-slate-800' : 'from-indigo-600 to-violet-700'} text-white flex items-center justify-between`}>
          <div>
            <div className="flex items-center gap-3 mb-1">
              {type === ReviewType.EXIT ? <LogOut size={24} /> : type === ReviewType.INCIDENT ? <ShieldAlert size={24} /> : <ClipboardCheck size={24} />}
              <h3 className="text-2xl font-black tracking-tight">
                {type === ReviewType.EXIT ? 'Exit clearance' : type === ReviewType.INCIDENT ? 'Incident Report' : 'Milestone Review'}
              </h3>
            </div>
            <p className="text-white/70 font-bold text-xs uppercase tracking-widest">Employee: {euid}</p>
          </div>
          <button onClick={onCancel} className="p-2 hover:bg-white/20 rounded-2xl transition-all"><X size={24} /></button>
        </div>

        {success ? (
          <div className="p-16 text-center">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className={`w-24 h-24 ${type === ReviewType.EXIT ? 'bg-rose-500' : type === ReviewType.INCIDENT ? 'bg-slate-900' : 'bg-emerald-500'} rounded-full flex items-center justify-center mx-auto mb-8 shadow-2xl`}>
              <Check size={48} className="text-white" />
            </motion.div>
            <h3 className="text-3xl font-black text-slate-900 mb-3">Record Anchored!</h3>
            <p className="text-slate-500 font-medium text-lg">Identity ledger has been updated successfully.</p>
          </div>
        ) : (
          <div className="p-8">
            <div className="max-h-[60vh] overflow-y-auto custom-scrollbar pr-4 space-y-8">
              {type === ReviewType.INCIDENT ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Category</label>
                      <select value={incidentCategory} onChange={(e: any) => setIncidentCategory(e.target.value)} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-black text-sm outline-none focus:border-indigo-500 transition-all appearance-none">
                        <option value="THEFT">Theft</option>
                        <option value="FRAUD">Fraud</option>
                        <option value="HARASSMENT">Harassment</option>
                        <option value="ABSCONDING">Absconding</option>
                        <option value="BEHAVIORAL">Behavioral</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Severity</label>
                      <select value={severity} onChange={(e: any) => setSeverity(e.target.value)} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-black text-sm outline-none focus:border-indigo-500 transition-all appearance-none">
                        <option value={IncidentSeverity.LOW}>Low</option>
                        <option value={IncidentSeverity.MEDIUM}>Medium</option>
                        <option value={IncidentSeverity.HIGH}>High</option>
                        <option value={IncidentSeverity.CRITICAL}>Critical</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Describe the incident in detail..." className="w-full h-32 p-5 bg-slate-50 border border-slate-200 rounded-3xl font-bold text-sm outline-none focus:border-indigo-500 transition-all resize-none" />
                    <button onClick={() => setEvidenceProvided(!evidenceProvided)} className={`w-full p-5 rounded-3xl border-2 flex items-center gap-4 transition-all ${evidenceProvided ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'bg-slate-50 border-slate-100 text-slate-500 hover:border-slate-200'}`}>
                      <div className={`h-6 w-6 rounded-lg flex items-center justify-center ${evidenceProvided ? 'bg-emerald-500 text-white' : 'bg-slate-200'}`}>{evidenceProvided && <Check size={16} />}</div>
                      <span className="font-black text-sm uppercase tracking-widest">Confirm Evidence Attached</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {type === ReviewType.MILESTONE && (
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Milestone Type</label>
                      <div className="flex flex-wrap gap-2">
                        {Object.values(MilestoneType).map(m => (
                          <button key={m} onClick={() => setMilestoneType(m)} className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${milestoneType === m ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}>{m}</button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-4">
                    {Object.keys(ratings).map(key => (
                      <div key={key} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl group hover:bg-indigo-50/30 transition-all">
                        <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest">{ratingLabels[key]}</span>
                        <div className="flex gap-1.5">
                          {[1, 2, 3, 4, 5].map(s => (
                            <button key={s} onClick={() => setRatings(prev => ({ ...prev, [key]: s }))} className={`h-9 w-9 rounded-xl font-black text-xs transition-all ${s <= (ratings as any)[key] ? (type === ReviewType.EXIT ? 'bg-rose-500 text-white shadow-lg' : 'bg-indigo-600 text-white shadow-lg') : 'bg-white text-slate-300 border border-slate-100 hover:border-slate-300'}`}>{s}</button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {type === ReviewType.EXIT && (
                    <div className="p-6 bg-rose-50 rounded-3xl border border-rose-100 space-y-4">
                      <h4 className="text-xs font-black text-rose-600 uppercase tracking-widest">Clearance Protocol</h4>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-rose-900">Rehire Eligibility</span>
                        <div className="flex gap-2">
                          {['YES', 'NO', 'CONDITIONAL'].map(opt => (
                            <button key={opt} onClick={() => setRehireEligible(opt as any)} className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${rehireEligible === opt ? 'bg-rose-600 text-white shadow-lg' : 'bg-white/50 text-rose-400 hover:bg-white'}`}>{opt}</button>
                          ))}
                        </div>
                      </div>
                      {(ratings.integrity < 3 || rehireEligible === 'NO') && (
                        <div className="flex gap-3 p-4 bg-white/50 rounded-2xl border border-rose-200 animate-pulse">
                          <AlertTriangle className="text-rose-600" size={18} />
                          <p className="text-[10px] font-bold text-rose-700 leading-tight">SEVERE: Low integrity or non-rehireable status triggers mandatory incident reporting.</p>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Subjective Feedback</label>
                    <textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Details..." className="w-full h-24 p-5 bg-slate-50 border border-slate-200 rounded-3xl font-bold text-sm outline-none focus:border-indigo-500 transition-all resize-none" />
                  </div>
                </>
              )}
            </div>

            <div className="mt-8 pt-8 border-t border-slate-100 flex justify-end gap-4">
              <button onClick={onCancel} className="px-8 py-4 text-slate-400 font-extrabold text-[11px] uppercase tracking-widest hover:text-slate-600 transition-all">Dismiss</button>
              {type !== ReviewType.INCIDENT && (ratings.integrity < 3 || rehireEligible === 'NO') ? (
                <button onClick={() => { setType(ReviewType.INCIDENT); setStep(1); }} className="px-8 py-4 bg-rose-600 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-xl shadow-rose-600/20 hover:scale-105 transition-all flex items-center gap-3">Continue to Incident <ArrowRight size={16} /></button>
              ) : (
                <button onClick={handleSubmit} className={`px-10 py-4 ${type === ReviewType.EXIT ? 'bg-rose-600 shadow-rose-600/20' : type === ReviewType.INCIDENT ? 'bg-slate-950 shadow-slate-900/20' : 'bg-indigo-600 shadow-indigo-600/20'} text-white rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-xl hover:scale-105 transition-all flex items-center gap-3`}>
                  {type === ReviewType.EXIT ? 'Finalize Exit' : type === ReviewType.INCIDENT ? 'Submit Incident' : 'Record Milestone'}
                  <CheckCircle2 size={16} />
                </button>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};


// --- Employee Onboarding Wizard ---

const EmployeeOnboardingWizard = ({ onComplete }: { onComplete: () => void }) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    emailVerified: false,
    pan: '',
    panVerified: false,
    aadhaarVerified: false,
    address: ''
  });
  const [loading, setLoading] = useState(false);

  const steps = [
    { title: 'Verify Anchor', icon: Mail, description: 'Confirm your primary digital handshake.' },
    { title: 'Identity Link', icon: CreditCard, description: 'Connect your PAN for official ledger anchoring.' },
    { title: 'Trust Handshake', icon: ShieldCheck, description: 'Connect Aadhaar for advanced trust status.' },
    { title: 'Final Anchor', icon: MapPin, description: 'Verify your current residential node.' }
  ];

  const handleNext = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      if (step < 4) setStep(step + 1);
      else onComplete();
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-violet-600/20 rounded-full blur-[120px]" />
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 w-full max-w-2xl bg-white/[0.03] border border-white/10 backdrop-blur-3xl rounded-[48px] overflow-hidden shadow-2xl">
        <div className="p-10">
          <div className="flex justify-between items-center mb-12">
            <div>
              <h2 className="text-3xl font-black text-white tracking-tight mb-2">Setup Your Profile</h2>
              <p className="text-slate-400 font-medium">Step {step} of 4: {steps[step - 1].title}</p>
            </div>
            <div className="flex gap-2">
              {[1, 2, 3, 4].map(s => (
                <div key={s} className={`h-1.5 w-8 rounded-full transition-all duration-500 ${step >= s ? 'bg-indigo-500' : 'bg-white/10'}`} />
              ))}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="flex items-center gap-6 p-8 bg-white/5 rounded-[32px] border border-white/10">
                <div className="p-5 bg-indigo-500/20 text-indigo-400 rounded-2xl">
                  {React.createElement(steps[step - 1].icon, { size: 40 })}
                </div>
                <div>
                  <h3 className="text-xl font-black text-white mb-1">{steps[step - 1].title}</h3>
                  <p className="text-slate-400 text-sm font-medium">{steps[step - 1].description}</p>
                </div>
              </div>

              <div className="space-y-4">
                {step === 1 && (
                  <div className="space-y-4">
                    <p className="text-slate-400 text-sm font-bold text-center mb-4">A verification link has been sent to your email.</p>
                    <button onClick={() => setFormData({ ...formData, emailVerified: true })} className={`w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${formData.emailVerified ? 'bg-emerald-500 text-white' : 'bg-white/10 text-white border border-white/20 hover:bg-white/20'}`}>
                      {formData.emailVerified ? '✓ Email Verified' : 'Verify Email'}
                    </button>
                  </div>
                )}
                {step === 2 && (
                  <div className="space-y-4">
                    <InputField label="Enter PAN Number" icon={CreditCard} placeholder="ABCDE1234F" value={formData.pan} onChange={(e) => setFormData({ ...formData, pan: e.target.value })} darkMode />
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest text-center mt-2">Mandatory for identity anchoring</p>
                  </div>
                )}
                {step === 3 && (
                  <div className="space-y-4">
                    <div className="p-6 bg-indigo-500/10 rounded-[32px] border border-indigo-500/20 text-center">
                      <ShieldCheck size={48} className="text-indigo-400 mx-auto mb-4" />
                      <p className="text-sm text-slate-300 font-bold mb-6">Linking Aadhaar establishes a Grade-L3 trust score, significantly increasing profile credibility.</p>
                      <button onClick={() => setFormData({ ...formData, aadhaarVerified: true })} className={`px-8 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all ${formData.aadhaarVerified ? 'bg-emerald-500 text-white' : 'bg-white text-indigo-600'}`}>
                        {formData.aadhaarVerified ? '✓ Linked' : 'Link via Digilocker'}
                      </button>
                    </div>
                  </div>
                )}
                {step === 4 && (
                  <div className="space-y-4">
                    <InputField label="Confirm current Address" icon={MapPin} placeholder="B-12, Green Park, New Delhi" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} darkMode />
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-12 flex justify-between items-center">
            <button
              onClick={() => step > 1 && setStep(step - 1)}
              className={`text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-colors ${step === 1 ? 'invisible' : ''}`}
            >
              Back
            </button>
            <button
              onClick={handleNext}
              disabled={loading || (step === 2 && !formData.pan)}
              className="px-10 py-5 bg-gradient-to-r from-indigo-600 to-violet-700 text-white rounded-[24px] font-black text-xs uppercase tracking-[0.2em] shadow-2xl shadow-indigo-500/20 hover:scale-[1.05] active:scale-[0.95] transition-all flex items-center gap-3 disabled:opacity-50"
            >
              {loading ? <Activity className="animate-spin" size={20} /> : (step === 4 ? 'Complete Onboarding' : 'Next Step')}
              {!loading && <ArrowRight size={18} />}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};


// --- Main Employee Dashboard ---

const EmployeeDashboard = ({ emp }: { emp: EmployeeProfile }) => {
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [showOrgRateWizard, setShowOrgRateWizard] = useState<{ id: string, name: string } | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const reviews = MOCK_REVIEWS[emp.id] || [];

  const generateResume = () => {
    const calculateAge = (dob: string) => {
      const birthDate = new Date(dob);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
      return age;
    };

    const formatDate = (dateStr: string) => {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
    };

    const resumeHTML = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${emp.fullName} - Professional Resume</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Inter', 'Segoe UI', Arial, sans-serif; max-width: 850px; margin: 0 auto; color: #1e293b; background: #fff; line-height: 1.5; }
          
          .resume-header { background: linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4f46e5 100%); color: white; padding: 50px 60px; }
          .name { font-size: 42px; font-weight: 900; letter-spacing: -1px; margin-bottom: 8px; }
          .title { font-size: 18px; font-weight: 600; opacity: 0.9; margin-bottom: 20px; }
          .contact-row { display: flex; flex-wrap: wrap; gap: 25px; font-size: 14px; margin-bottom: 15px; }
          .contact-item { display: flex; align-items: center; gap: 8px; opacity: 0.9; }
          .trust-badge { display: inline-flex; align-items: center; gap: 8px; background: rgba(255,255,255,0.15); backdrop-filter: blur(10px); padding: 10px 20px; border-radius: 30px; font-size: 13px; font-weight: 700; margin-top: 10px; border: 1px solid rgba(255,255,255,0.2); }
          .trust-score { background: #10b981; padding: 4px 12px; border-radius: 15px; font-weight: 800; }
          
          .resume-body { padding: 40px 60px; }
          .section { margin-bottom: 35px; }
          .section-title { font-size: 13px; font-weight: 800; color: #4f46e5; text-transform: uppercase; letter-spacing: 3px; margin-bottom: 18px; display: flex; align-items: center; gap: 10px; }
          .section-title::after { content: ''; flex: 1; height: 2px; background: linear-gradient(90deg, #e0e7ff, transparent); }
          
          .summary { font-size: 15px; color: #475569; line-height: 1.8; background: #f8fafc; padding: 25px; border-radius: 12px; border-left: 4px solid #4f46e5; }
          
          .skills-container { display: flex; flex-wrap: wrap; gap: 10px; }
          .skill-tag { background: linear-gradient(135deg, #eef2ff, #e0e7ff); color: #3730a3; padding: 8px 18px; border-radius: 25px; font-size: 13px; font-weight: 600; border: 1px solid #c7d2fe; }
          
          .experience-item { background: #fff; padding: 25px 30px; border-radius: 16px; margin-bottom: 20px; border: 1px solid #e2e8f0; box-shadow: 0 4px 15px rgba(0,0,0,0.03); position: relative; }
          .experience-item::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: linear-gradient(180deg, #4f46e5, #7c3aed); border-radius: 4px 0 0 4px; }
          .exp-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; }
          .exp-role { font-size: 18px; font-weight: 800; color: #0f172a; }
          .exp-company { font-size: 15px; color: #4f46e5; font-weight: 600; display: flex; align-items: center; gap: 6px; }
          .verified-icon { background: #10b981; color: white; padding: 2px 8px; border-radius: 10px; font-size: 10px; font-weight: 700; }
          .exp-date { font-size: 13px; color: #64748b; font-weight: 600; background: #f1f5f9; padding: 6px 14px; border-radius: 8px; }
          .exp-ratings { display: flex; flex-wrap: wrap; gap: 8px; margin: 15px 0; }
          .rating-pill { display: flex; align-items: center; gap: 5px; background: #f0fdf4; color: #166534; padding: 5px 12px; border-radius: 8px; font-size: 12px; font-weight: 600; border: 1px solid #bbf7d0; }
          .rating-pill.warning { background: #fef3c7; color: #92400e; border-color: #fde68a; }
          .exp-feedback { font-size: 14px; color: #475569; background: #f8fafc; padding: 15px 20px; border-radius: 10px; margin-top: 15px; font-style: italic; }
          .exp-feedback::before { content: '"'; font-size: 28px; color: #4f46e5; font-weight: 900; line-height: 0; vertical-align: -8px; margin-right: 5px; }
          
          .identity-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; }
          .id-card { background: #f8fafc; padding: 20px; border-radius: 12px; text-align: center; border: 1px solid #e2e8f0; }
          .id-label { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; font-weight: 600; }
          .id-value { font-size: 16px; font-weight: 800; color: #0f172a; margin: 8px 0 4px; }
          .id-status { font-size: 11px; font-weight: 700; }
          .id-status.verified { color: #10b981; }
          .id-status.pending { color: #f59e0b; }
          
          .resume-footer { background: #f8fafc; padding: 30px 60px; text-align: center; border-top: 1px solid #e2e8f0; }
          .footer-logo { font-size: 16px; font-weight: 800; color: #4f46e5; margin-bottom: 8px; }
          .footer-text { font-size: 12px; color: #64748b; }
          .qr-note { background: #eef2ff; padding: 12px 20px; border-radius: 8px; display: inline-block; margin-top: 15px; font-size: 11px; color: #4f46e5; font-weight: 600; }
          
          @media print { 
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .resume-header { -webkit-print-color-adjust: exact; }
          }
        </style>
      </head>
      <body>
        <div class="resume-header">
          <div class="name">${emp.fullName}</div>
          <div class="title">${reviews[0]?.role || 'Professional'}</div>
          <div class="contact-row">
            <div class="contact-item">📧 ${emp.email}</div>
            <div class="contact-item">📱 ${emp.phone}</div>
            <div class="contact-item">📍 ${emp.currentAddress.city}, ${emp.currentAddress.state}</div>
          </div>
          <div class="trust-badge">
            🛡️ TrustLink Verified • <span class="trust-score">${emp.overallRating.toFixed(1)} ★</span> Trust Score • ID: ${emp.euid}
          </div>
        </div>
        
        <div class="resume-body">
          <div class="section">
            <div class="section-title">Professional Summary</div>
            <div class="summary">${emp.summary}</div>
          </div>

          <div class="section">
            <div class="section-title">Key Skills</div>
            <div class="skills-container">
              ${emp.skills.map(skill => `<span class="skill-tag">${skill}</span>`).join('')}
            </div>
          </div>

          <div class="section">
            <div class="section-title">Work Experience</div>
            ${reviews.map(rev => `
              <div class="experience-item">
                <div class="exp-header">
                  <div>
                    <div class="exp-role">${rev.role}</div>
                    <div class="exp-company">${rev.orgName} ${rev.orgVerified ? '<span class="verified-icon">✓ Verified</span>' : ''}</div>
                  </div>
                  <div class="exp-date">${formatDate(rev.startDate)} - ${rev.endDate ? formatDate(rev.endDate) : 'Present'}</div>
                </div>
                <div class="exp-ratings">
                  <span class="rating-pill ${rev.ratings.attendance >= 4 ? '' : 'warning'}">Attendance: ${rev.ratings.attendance}/5</span>
                  <span class="rating-pill ${rev.ratings.workQuality >= 4 ? '' : 'warning'}">Work Quality: ${rev.ratings.workQuality}/5</span>
                  <span class="rating-pill ${rev.ratings.customerHandling >= 4 ? '' : 'warning'}">Customer Handling: ${rev.ratings.customerHandling}/5</span>
                  <span class="rating-pill ${rev.ratings.integrity >= 4 ? '' : 'warning'}">Integrity: ${rev.ratings.integrity}/5</span>
                </div>
                <div class="exp-feedback">${rev.feedback}</div>
              </div>
            `).join('')}
          </div>

          <div class="section">
            <div class="section-title">Verified Identity</div>
            <div class="identity-grid">
              <div class="id-card">
                <div class="id-label">PAN Card</div>
                <div class="id-value">XXXX-XXXX-${emp.panLast4}</div>
                <div class="id-status ${emp.panVerified ? 'verified' : 'pending'}">${emp.panVerified ? '✓ Verified' : '○ Pending'}</div>
              </div>
              <div class="id-card">
                <div class="id-label">Aadhaar Card</div>
                <div class="id-value">XXXX-XXXX-XXXX</div>
                <div class="id-status ${emp.aadhaarVerified ? 'verified' : 'pending'}">${emp.aadhaarVerified ? '✓ Verified' : '○ Pending'}</div>
              </div>
              <div class="id-card">
                <div class="id-label">Address</div>
                <div class="id-value">${emp.currentAddress.city}</div>
                <div class="id-status ${emp.addressVerified ? 'verified' : 'pending'}">${emp.addressVerified ? '✓ Verified' : '○ Pending'}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="resume-footer">
          <div class="footer-logo">🛡️ TrustLink India</div>
          <div class="footer-text">This resume contains verified employment history from the TrustLink Verified Employee Platform</div>
          <div class="qr-note">📋 Resume generated on ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} • Verify at trustlink.in/verify/${emp.euid}</div>
        </div>
      </body>
      </html>
    `;

    const newWindow = window.open('', '_blank');
    if (newWindow) {
      newWindow.document.write(resumeHTML);
      newWindow.document.close();
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700 relative z-10">
      <div className="flex-shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white/60 backdrop-blur-xl p-8 rounded-[40px] border border-white/40 shadow-xl">
        <div className="space-y-2">
          <h2 className="text-4xl font-black text-slate-950 tracking-tight leading-none">My Profile</h2>
          <p className="text-slate-500 text-lg font-bold">Your verified work history</p>
        </div>
        <div className="flex gap-3">
          <button onClick={generateResume} className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg hover:bg-indigo-700 transition-all flex items-center gap-2">
            <FileText size={18} /> Generate Resume
          </button>
          <button onClick={() => setShowSettings(true)} className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg hover:bg-slate-800 transition-all">Settings</button>
        </div>
      </div>

      <div className="flex-shrink-0 grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Identity Anchor Card - Dark themed, uses motion.div directly */}
        <motion.div
          whileHover={{ y: -5 }}
          className="p-8 bg-slate-950 text-white relative overflow-hidden group shadow-2xl flex flex-col justify-between rounded-[40px] min-h-[260px]"
        >
          <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] bg-indigo-500/20 rotate-12 group-hover:rotate-45 transition-all duration-1000" />
          <Fingerprint size={200} className="absolute -bottom-10 -right-10 text-indigo-500/10" />
          <div className="relative z-10">
            <p className="text-[11px] font-black uppercase tracking-[0.25em] text-indigo-400 mb-6">Employee ID</p>
            <h4 className="text-4xl font-mono font-black tracking-wider text-white">{emp.euid.split('-')[0]}-{emp.euid.split('-')[1]}</h4>
            <h4 className="text-4xl font-mono font-black tracking-wider text-indigo-400/60 mt-1">{emp.euid.split('-')[2]}</h4>
          </div>
          <button onClick={() => { navigator.clipboard.writeText(emp.euid); alert('Employee ID copied to clipboard!'); }} className="relative z-10 mt-6 w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-600/30">
            Copy Identity Key
          </button>
        </motion.div>

        {/* Trust Stack Card - Light themed */}
        <motion.div
          whileHover={{ y: -5 }}
          className="p-8 flex flex-col justify-between shadow-2xl rounded-[40px] bg-white border border-slate-100 min-h-[260px]"
        >
          <p className="text-[11px] text-slate-500 font-black uppercase tracking-[0.25em] mb-4">Trust Stack</p>
          <div className="space-y-4 flex-1">
            {['PAN Identity Linked', 'Aadhaar Secure Handshake', 'Residential Verification'].map((it, i) => (
              <div key={i} className="flex justify-between items-center p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="text-sm font-bold text-slate-800 tracking-tight">{it}</span>
                <div className="h-8 w-8 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-md shadow-emerald-500/30">
                  <Check size={16} strokeWidth={3} />
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Live Trust Score Card - Gradient themed */}
        <motion.div
          whileHover={{ y: -5 }}
          className="p-8 bg-gradient-to-br from-indigo-600 to-violet-700 text-white flex flex-col justify-between shadow-2xl min-h-[260px] text-center rounded-[40px] relative overflow-hidden"
        >
          <p className="relative z-10 text-[11px] text-white/70 font-black uppercase tracking-[0.25em]">Live Trust Score</p>
          <p className="relative z-10 text-9xl font-black text-white tracking-tighter leading-none my-2 drop-shadow-2xl">{emp.overallRating.toFixed(1)}</p>
          <button onClick={() => setShowAnalysis(true)} className="relative z-10 w-full py-4 bg-white text-indigo-700 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-100 transition-all shadow-lg">
            View Analysis
          </button>
        </motion.div>
      </div>

      <div>
        <div className="space-y-10">
          {/* Show Exit Rating option only if there's an exit review pending */}
          {reviews.some(r => r.type === ReviewType.EXIT && r.endDate) ? (
            <div className="p-10 bg-gradient-to-r from-slate-100 to-white border border-slate-200 rounded-[40px] flex items-center justify-between shadow-sm relative overflow-hidden group">
              <div className="absolute top-0 right-0 h-full w-1/3 bg-gradient-to-l from-indigo-50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative z-10 flex items-center gap-8">
                <div className="p-6 bg-white rounded-3xl shadow-lg text-indigo-600"><Star size={32} /></div>
                <div><h3 className="text-2xl font-black text-slate-950 tracking-tight">Rate Your Organization</h3><p className="text-slate-500 font-bold">Share your exit experience and help build trust in the network.</p></div>
              </div>
              <button onClick={() => setShowOrgRateWizard({ id: 'org-1', name: 'Advaith Hyundai' })} className="relative z-10 px-8 py-4 bg-slate-950 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-lg">Rate Now</button>
            </div>
          ) : (
            <div className="p-10 bg-gradient-to-r from-emerald-50 to-white border border-emerald-200 rounded-[40px] flex items-center justify-between shadow-sm relative overflow-hidden">
              <div className="flex items-center gap-8">
                <div className="p-6 bg-white rounded-3xl shadow-lg text-emerald-600"><CheckCircle2 size={32} /></div>
                <div><h3 className="text-2xl font-black text-slate-950 tracking-tight">You're All Set!</h3><p className="text-slate-500 font-bold">You can rate your organization when you exit. Keep building your trust score!</p></div>
              </div>
            </div>
          )}

          {selectedOrgId && <OrgProfileModal org={MOCK_ORGS.find(o => o.id === selectedOrgId)!} onClose={() => setSelectedOrgId(null)} />}
          {showOrgRateWizard && <RateOrganizationWizard orgId={showOrgRateWizard.id} orgName={showOrgRateWizard.name} onCancel={() => setShowOrgRateWizard(null)} />}
          {showSettings && <SettingsModal emp={emp} onClose={() => setShowSettings(false)} />}
          {showAnalysis && <TrustScoreAnalysisModal emp={emp} reviews={reviews} onClose={() => setShowAnalysis(false)} />}

          <div className="space-y-8">
            <h4 className="text-2xl font-black text-slate-400 uppercase tracking-[0.2em] px-4">Experience Ledger</h4>
            <div className="grid grid-cols-1 gap-8">{reviews.map(rev => <div key={rev.id}><EmployerReviewCard review={rev} onOrgClick={setSelectedOrgId} /></div>)}</div>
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
    className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl text-sm font-black uppercase tracking-widest transition-all duration-300 ${active ? 'bg-indigo-600 text-white shadow-lg scale-105' : 'text-slate-500 hover:text-white hover:bg-white/5 hover:scale-105'}`}
  >
    <Icon size={20} /> {label}
  </button>
);

export default function App() {
  const [role, setRole] = useState<UserRole | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [currentUserProfile, setCurrentUserProfile] = useState<EmployeeProfile | null>(null);

  const handleLogin = (selectedRole: UserRole) => {
    setRole(selectedRole);
    if (selectedRole === UserRole.EMPLOYEE) {
      // For demo purposes, we'll simulate a new user who needs onboarding
      // if they "Sign Up" or a verified user if they "Sign In"
      // In this case, let's just use the first mock employee but set onboardingComplete to false 
      // to demonstrate the new flow.
      setCurrentUserProfile({
        ...MOCK_EMPLOYEES[0],
        onboardingComplete: false // Force onboarding for demo
      });
    }
  };

  if (!role) return <AuthScreen onLogin={handleLogin} />;

  // Enforce Onboarding for Employees
  if (role === UserRole.EMPLOYEE && currentUserProfile && !currentUserProfile.onboardingComplete) {
    return <EmployeeOnboardingWizard onComplete={() => setCurrentUserProfile({ ...currentUserProfile, onboardingComplete: true })} />;
  }

  return (
    <div className="h-screen flex bg-slate-50 font-inter overflow-hidden">
      <aside className="hidden md:flex flex-col w-[300px] bg-slate-950 text-white p-8 flex-shrink-0 relative z-30 shadow-2xl">
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute -top-[20%] -right-[20%] w-[80%] h-[50%] bg-indigo-500/10 blur-[80px] rounded-full" />
        </div>

        <div className="flex items-center gap-4 mb-20 group cursor-pointer" onClick={() => { setRole(null); setCurrentUserProfile(null); }}>
          <div className="bg-indigo-600 p-3.5 rounded-2xl shadow-lg shadow-indigo-600/20 group-hover:scale-110 transition-all duration-300"><ShieldCheck size={28} /></div>
          <span className="font-black text-2xl tracking-tighter">TrustLink</span>
        </div>

        <nav className="flex-1 space-y-3 relative z-10">
          <NavItem id="dashboard" label="Dashboard" icon={Fingerprint} active={activeTab === 'dashboard'} onClick={setActiveTab} />
          {role === UserRole.DEALERSHIP_OWNER && (
            <NavItem id="roster" label="Employees" icon={Users} active={activeTab === 'roster'} onClick={setActiveTab} />
          )}
          <NavItem id="history" label="History" icon={History} active={activeTab === 'history'} onClick={setActiveTab} />
          <NavItem id="reports" label="Reports" icon={FileBarChart} active={activeTab === 'reports'} onClick={setActiveTab} />
        </nav>

        <div className="pt-8 border-t border-white/5 space-y-8 relative z-10">
          <div className="flex items-center gap-4 p-4 rounded-3xl bg-white/5 border border-white/5">
            <div className="h-10 w-10 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center font-black text-white text-sm shadow-lg">{role === UserRole.EMPLOYEE ? 'RS' : 'AH'}</div>
            <div>
              <p className="text-sm font-black text-white leading-none mb-1 uppercase tracking-tight">{role === UserRole.EMPLOYEE ? (currentUserProfile?.fullName || 'Rahul Sharma') : 'Advaith Hyundai'}</p>
              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">{role.replace('_', ' ')}</p>
            </div>
          </div>
          <button onClick={() => { setRole(null); setCurrentUserProfile(null); }} className="w-full flex items-center gap-4 px-6 py-4 rounded-2xl text-[10px] font-black tracking-widest text-rose-500 hover:bg-rose-500/10 transition-all border border-transparent hover:border-rose-500/20"><LogOut size={20} /> LOG OUT</button>
        </div>
      </aside>

      <main className="flex-1 relative flex flex-col p-6 md:p-10 h-full overflow-auto bg-slate-100">
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
          <motion.div animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.5, 0.3] }} transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }} className="absolute -top-[10%] -left-[10%] w-[600px] h-[600px] bg-indigo-200/40 rounded-full blur-[100px]" />
          <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.4, 0.2] }} transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }} className="absolute bottom-[0%] right-[0%] w-[500px] h-[500px] bg-violet-200/40 rounded-full blur-[80px]" />
        </div>

        <div className="h-full w-full relative z-10">
          {activeTab === 'dashboard' && (role === UserRole.DEALERSHIP_OWNER ? <DealershipTerminal /> : <EmployeeDashboard emp={currentUserProfile || MOCK_EMPLOYEES[0]} />)}
          {activeTab === 'roster' && role === UserRole.DEALERSHIP_OWNER && <OrgRosterView />}

          {(activeTab === 'history' || activeTab === 'reports') && (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-16 animate-in fade-in zoom-in-95 duration-1000 relative z-20">
              <div className="h-48 w-48 bg-white/60 backdrop-blur-xl border border-white/50 rounded-[48px] flex items-center justify-center shadow-2xl animate-pulse"><Activity size={80} className="text-indigo-400" /></div>
              <div className="space-y-6">
                <h3 className="text-6xl font-black text-slate-950 tracking-tighter mb-4 leading-none">{activeTab === 'history' ? 'Identity Ledger' : 'Trust Analytics'}</h3>
                <p className="text-xl text-slate-500 font-bold max-w-2xl mx-auto">Establishing a secure DPDP-compliant handshake with the national identity vault.</p>
              </div>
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
