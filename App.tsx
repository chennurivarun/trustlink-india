import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, ShieldCheck, User, Building2, FileText, History, Settings, Bell,
  CheckCircle2, AlertTriangle, ChevronRight, LogOut, Fingerprint, FileBadge2,
  CreditCard, MapPin, Star, PlusCircle, X, FileUp, Info, Activity, ShieldAlert,
  ArrowRight, Landmark, Store, ClipboardCheck, Scale, ExternalLink, Calendar,
  ShieldQuestion, Clock, UserCheck, ThumbsDown, Briefcase, Filter, ChevronDown,
  LineChart, TrendingUp, TrendingDown, Users, FileBarChart, Tag, MessageSquare,
  AlertCircle, HandCoins, Check, Lock, Mail, Eye, EyeOff, BarChart3, UserPlus, Phone, ChevronLeft, Copy, PanelLeft, MoreHorizontal, Ticket,
  Lightbulb, Award, Sparkles
} from 'lucide-react';
import {
  UserRole, EmployeeProfile, VerificationStatus,
  Organization, EmployerReview, IncidentSeverity, IncidentReport, ReviewType,
  RosterEmployee, EmploymentLinkStatus, ExitReason, EmployeeToOrgReview, EmploymentType,
  MilestoneType, OrgStatus, SupportTicket, SupportTicketType, TicketStatus, AdminAction, AdminViewTab, SystemStats,
  SavedCandidate, CandidateStage
} from './types';
import {
  MOCK_EMPLOYEES, MOCK_REVIEWS, MOCK_ORGS, MOCK_ROSTER, MOCK_ORG_REVIEWS, MOCK_TICKETS, MOCK_ADMIN_ACTIONS,
  MOCK_SAVED_CANDIDATES, MOCK_CANDIDATE_NOTES
} from './mockData';
import { synthesizeTrustProfile } from './geminiService';

// --- Utilities ---
const calculateTenure = (startDate: string, endDate: string | null) => {
  const start = new Date(startDate);
  const end = endDate ? new Date(endDate) : new Date();
  const diffTime = Math.abs(end.getTime() - start.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const years = Math.floor(diffDays / 365);
  const months = Math.floor((diffDays % 365) / 30);
  return { years, months, totalDays: diffDays };
};

// --- Shared UI Components ---

const Badge = ({ children, variant = 'gray', className = "" }: { children?: React.ReactNode, variant?: string, className?: string }) => {
  const variants: any = {
    blue: 'bg-gradient-to-br from-blue-50 to-blue-100/50 text-blue-700 ring-1 ring-inset ring-blue-600/20 shadow-sm',
    green: 'bg-gradient-to-br from-emerald-50 to-emerald-100/50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 shadow-sm',
    red: 'bg-gradient-to-br from-rose-50 to-rose-100/50 text-rose-700 ring-1 ring-inset ring-rose-600/20 shadow-sm',
    yellow: 'bg-gradient-to-br from-amber-50 to-amber-100/50 text-amber-700 ring-1 ring-inset ring-amber-600/20 shadow-sm',
    indigo: 'bg-gradient-to-br from-indigo-50 to-indigo-100/50 text-indigo-700 ring-1 ring-inset ring-indigo-600/20 shadow-sm',
    purple: 'bg-gradient-to-br from-purple-50 to-purple-100/50 text-purple-700 ring-1 ring-inset ring-purple-600/20 shadow-sm',
    gray: 'bg-gradient-to-br from-zinc-50 to-zinc-100/50 text-zinc-700 ring-1 ring-inset ring-zinc-600/20 shadow-sm'
  };
  return (
    <span className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:ring-offset-2 ${variants[variant] || variants.gray} ${className}`}>
      {children}
    </span>
  );
};

const Card = ({ children, className = "", noPadding = false, hover = true, ...props }: any) => (
  <motion.div
    whileHover={hover ? { y: -4, boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)' } : {}}
    whileTap={hover ? { scale: 0.995 } : {}}
    transition={{ type: "spring", stiffness: 400, damping: 30 }}
    className={`bg-white border-2 border-zinc-100/50 rounded-2xl shadow-sm text-zinc-950 transition-colors duration-500 hover:border-zinc-200/80 ${noPadding ? '' : 'p-6'} ${className}`}
    {...props}
  >
    {children}
  </motion.div>
);

const InputField = ({ label, icon: Icon, subLabel, ...props }: any) => (
  <div className="space-y-2 group">
    <div className="flex justify-between items-center">
      <label className="text-sm font-semibold leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-zinc-900 tracking-tight">{label}</label>
      {subLabel && <span className="text-xs text-zinc-500 font-medium">{subLabel}</span>}
    </div>
    <div className="relative">
      {Icon && <Icon className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-zinc-600 transition-colors duration-200" size={16} />}
      <input
        {...props}
        className={`flex h-11 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:border-zinc-900 hover:border-zinc-300 disabled:cursor-not-allowed disabled:opacity-50 transition-all duration-200 ${Icon ? 'pl-9' : ''}`}
      />
    </div>
  </div>
);

// --- New Core Components ---

const OrgProfileModal = ({ org, onClose, isOwner, onAction }: { org: Organization, onClose: () => void, isOwner?: boolean, onAction?: (type: SupportTicketType, reason: string) => void }) => {
  const reviews = MOCK_ORG_REVIEWS[org.id] || [];

  const payoutCompliance = useMemo(() => {
    if (reviews.length === 0) return null;
    const onTime = reviews.filter(r => r.finalPayoutOnTime).length;
    return Math.round((onTime / reviews.length) * 100);
  }, [reviews]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 bg-zinc-950/80 backdrop-blur-sm z-[300] flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <Card className="max-w-xl w-full max-h-[85vh] overflow-y-auto animate-in zoom-in-95 duration-200 border-none shadow-2xl relative" noPadding>
        <div className="p-6 border-b border-zinc-200 sticky top-0 bg-white/95 backdrop-blur z-10 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 bg-zinc-100 rounded-lg flex items-center justify-center text-zinc-900 border border-zinc-200">
              <span className="font-semibold text-lg">{org.name[0]}</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-semibold text-zinc-900">{org.name}</h3>
                {org.verificationStatus === VerificationStatus.VERIFIED && <ShieldCheck size={16} className="text-blue-500" />}
              </div>
              <p className="text-xs text-zinc-500 flex items-center gap-1.5">
                <MapPin size={12} /> {org.branches[0]?.city || 'PAN India'} • {org.type}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-zinc-100 rounded-md text-zinc-500 transition-colors"><X size={18} /></button>
        </div>

        <div className="p-6 space-y-8">
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/50">
              <p className="text-xs font-medium text-zinc-500 mb-2">Rater Credibility</p>
              <Badge variant={org.reputation.raterCredibility === 'HIGH' ? 'green' : 'yellow'}>{org.reputation.raterCredibility}</Badge>
            </div>
            <div className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/50">
              <p className="text-xs font-medium text-zinc-500 mb-2">Salary Score</p>
              <Badge variant="blue">{org.reputation.onTimeSalary}</Badge>
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
              <h4 className="text-sm font-semibold text-zinc-900">Network Analytics</h4>
              <span className="text-xs text-zinc-500">Verified: {org.reputation.verificationDate}</span>
            </div>

            {payoutCompliance !== null && (
              <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600"><HandCoins size={20} /></div>
                  <div>
                    <p className="text-sm font-medium text-indigo-900">F&F Punctuality</p>
                    <p className="text-xs text-indigo-600/80">Compliance Grade</p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-indigo-900">{payoutCompliance}%</span>
              </div>
            )}

            <div className="space-y-4">
              {[
                { label: 'Employee Satisfaction', score: org.reputation.employeeSatisfaction, max: 5 },
                { label: 'Incident Approval Rate', score: org.reputation.incidentApprovalRate, max: 100 },
                { label: 'Dispute Rate', score: org.reputation.disputeRate, max: 100, reverse: true },
              ].map((m, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-zinc-700">{m.label}</span>
                    <span className="text-zinc-900">{m.score}{m.max === 100 ? '%' : ''}</span>
                  </div>
                  <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${m.reverse ? (m.score > 20 ? 'bg-red-500' : 'bg-emerald-500') : 'bg-zinc-900'}`}
                      style={{ width: `${(m.score / m.max) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <h4 className="text-sm font-semibold text-zinc-900 border-b border-zinc-100 pb-2">Member Reviews</h4>
            {reviews.length > 0 ? (
              <div className="space-y-4">
                {reviews.map(rev => (
                  <div key={rev.id} className="p-4 border border-zinc-200 rounded-xl bg-white hover:border-zinc-300 transition-colors">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-zinc-100 flex items-center justify-center text-xs font-medium text-zinc-600">
                          {rev.isAnonymous ? 'A' : rev.employeeName[0]}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-zinc-900">{rev.isAnonymous ? 'Anonymous Employee' : rev.employeeName}</p>
                          <p className="text-[10px] text-zinc-500">{rev.dateSubmitted}</p>
                        </div>
                      </div>
                      {rev.finalPayoutOnTime && <Badge variant="green" className="text-[10px] py-0">Paid On Time</Badge>}
                    </div>
                    <p className="text-sm text-zinc-600 italic mb-4">"{rev.feedback}"</p>
                    <div className="grid grid-cols-3 gap-2 border-t border-zinc-100 pt-3">
                      {Object.entries(rev.ratings).slice(0, 3).map(([k, v]) => (
                        <div key={k}>
                          <div className="flex justify-between items-center mb-1">
                            <p className="text-[10px] text-zinc-400 uppercase tracking-wider truncate">{k.replace(/([A-Z])/g, ' $1')}</p>
                            <span className="text-[10px] font-bold text-emerald-600">{Number(v).toFixed(1)}</span>
                          </div>
                          <div className="flex gap-0.5">
                            {[1, 2, 3, 4, 5].map(s => <div key={s} className={`h-1 flex-1 rounded-sm ${s <= (v as number) ? 'bg-emerald-500' : 'bg-emerald-100'}`}></div>)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 border border-dashed border-zinc-200 rounded-xl bg-zinc-50/50">
                <p className="text-xs text-zinc-500">No verified reviews available.</p>
              </div>
            )}
          </div>
        </div>

        {isOwner && org.status === OrgStatus.ACTIVE && onAction && (
          <div className="p-4 bg-zinc-50 border-t border-zinc-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertTriangle size={18} className="text-amber-500" />
              <div>
                <p className="text-sm font-medium text-zinc-900">Close Organization</p>
                <p className="text-xs text-zinc-500">Cease operations permanently</p>
              </div>
            </div>
            <button
              onClick={() => onAction(SupportTicketType.ORG_CLOSURE, `Org Closure Request for ${org.name}`)}
              className="px-4 py-2 bg-white border border-rose-200 text-rose-600 rounded-md text-xs font-medium hover:bg-rose-50 transition-colors"
            >
              Initiate Closure
            </button>
          </div>
        )}
      </Card>
    </div>,
    document.body
  );
};

const EmployerReviewCard: React.FC<{ review: EmployerReview; onOrgClick: (orgId: string) => void }> = ({ review, onOrgClick }) => {
  const ratingEntries = Object.entries(review.ratings) as [string, number][];

  return (
    <Card className="group overflow-hidden bg-white hover:border-zinc-300 transition-all hover:shadow-md" noPadding>
      {/* Header */}
      <div className="p-6 border-b border-zinc-100">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-zinc-900 text-white flex items-center justify-center font-bold text-lg">
              {review.orgName[0]}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <button onClick={() => onOrgClick(review.orgId)} className="font-semibold text-zinc-900 hover:underline text-lg">
                  {review.orgName}
                </button>
                {review.orgVerified && <ShieldCheck size={16} className="text-emerald-500" />}
                <Badge variant={review.type === ReviewType.EXIT ? 'red' : review.type === ReviewType.INCIDENT ? 'gray' : 'indigo'} className="text-[10px] py-0 px-2 h-5">
                  {review.type === ReviewType.MILESTONE ? `Milestone: ${review.milestoneType}` : review.type.replace(/_/g, ' ')}
                </Badge>
              </div>
              <p className="text-sm text-zinc-500 mt-1 flex items-center gap-2">
                <span>{review.role}</span>
                <span className="text-zinc-300">•</span>
                <span>{review.startDate} — {review.endDate || 'Present'}</span>
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge variant={review.status === VerificationStatus.DISPUTED ? 'red' : review.status === VerificationStatus.UNDER_REVIEW ? 'yellow' : 'green'}>
              {review.status.replace(/_/g, ' ')}
            </Badge>
            {review.type === ReviewType.EXIT && (
              <span className={`text-[10px] font-medium px-2 py-0.5 rounded border ${review.rehireEligible === 'YES' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-700 border-red-100'}`}>
                Rehire: {review.rehireEligible}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Ratings */}
      {review.type !== ReviewType.INCIDENT && (
        <div className="px-6 py-4 bg-zinc-50/50 border-b border-zinc-100">
          <div className="grid grid-cols-5 gap-4">
            {ratingEntries.map(([key, val]) => (
              <div key={key} className="text-center">
                <p className="text-[10px] uppercase font-semibold text-zinc-400 mb-1">
                  {String(key).replace(/([A-Z])/g, ' $1').trim()}
                </p>
                <div className="font-bold text-zinc-900 text-sm">{val}/5</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Content */}
      <div className="p-6">
        <div className="flex gap-4">
          <MessageSquare className="text-zinc-300 mt-1 shrink-0" size={18} />
          <div className="space-y-2">
            <p className="text-sm text-zinc-700 leading-relaxed">"{review.feedback}"</p>
            {review.reasonTags && review.reasonTags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {review.reasonTags.map(tag => (
                  <span key={tag} className="text-xs text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-full">#{tag}</span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-6 py-4 bg-zinc-50 border-t border-zinc-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-zinc-200 flex items-center justify-center text-xs font-medium text-zinc-600">
            {review.reviewerName[0]}
          </div>
          <div>
            <p className="text-xs font-medium text-zinc-900">{review.reviewerName}</p>
            <p className="text-[10px] text-zinc-500">Authorized Signatory • {review.dateSubmitted}</p>
          </div>
        </div>
        <button className="text-xs font-medium text-zinc-600 hover:text-zinc-900 underline underline-offset-4">
          View Audit Log
        </button>
      </div>
    </Card>
  );
};

const CareerCard: React.FC<{ orgId: string, reviews: EmployerReview[], onOrgClick: (id: string) => void }> = ({ orgId, reviews, onOrgClick }) => {
  const latestReview = reviews[0];
  const firstReview = reviews[reviews.length - 1];
  const tenure = calculateTenure(firstReview.startDate, latestReview.endDate);
  const isLongTenure = tenure.years >= 1;

  return (
    <Card className="overflow-hidden transition-all bg-white shadow-sm hover:shadow-md border border-zinc-200 rounded-xl" noPadding>
      <div className="p-6 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start gap-6">
          <div className="flex items-start gap-6">
            <div className="h-16 w-16 rounded-xl bg-zinc-900 text-white flex items-center justify-center text-3xl font-bold shadow-md">
              {latestReview.orgName[0]}
            </div>
            <div className="space-y-2">
              <div>
                <button onClick={() => onOrgClick(orgId)} className="text-xl font-bold text-zinc-900 hover:text-zinc-700 transition-colors flex items-center gap-2">
                  {latestReview.orgName}
                  {latestReview.orgVerified && <ShieldCheck size={18} className="text-blue-500" />}
                </button>
                <p className="text-sm text-zinc-500 font-medium">{latestReview.role}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {isLongTenure && (
                  <Badge variant="yellow" className="bg-amber-50 text-amber-700 border-amber-200">
                    Loyalty Champion
                  </Badge>
                )}
                <span className="text-xs font-medium text-zinc-500 bg-zinc-100 px-2.5 py-0.5 rounded-full border border-zinc-200">
                  {tenure.years > 0 && `${tenure.years}y `}{tenure.months}m Tenure
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 relative pl-4 border-l-2 border-zinc-100 space-y-8">
          {reviews.map((rev, idx) => (
            <div key={rev.id} className="relative">
              <div className={`absolute -left-[1.35rem] top-1 h-3 w-3 rounded-full border-2 border-white ring-1 ring-zinc-200 ${rev.type === ReviewType.EXIT ? 'bg-red-500' : rev.type === ReviewType.INCIDENT ? 'bg-zinc-900' : 'bg-blue-500'}`}></div>
              <div className="flex flex-col md:flex-row justify-between gap-2">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                    {rev.type === ReviewType.MILESTONE ? rev.milestoneType : rev.type.replace(/_/g, ' ')}
                    <span className="text-xs text-zinc-400 font-normal">• {rev.dateSubmitted}</span>
                  </p>
                  <p className="text-sm text-zinc-600 italic">"{rev.feedback}"</p>
                </div>
                <div>
                  {Object.values(rev.ratings).length > 0 && (
                    <div className="flex gap-0.5 mt-1">
                      {Object.values(rev.ratings).map((v: any, i) => (
                        <div key={i} className={`h-1 w-3 rounded-full ${(v as number) >= 4 ? 'bg-emerald-400' : (v as number) >= 3 ? 'bg-amber-400' : 'bg-rose-400'}`} title={`Score: ${v}/5`} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 pt-6 border-t border-zinc-100 flex justify-between items-center">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <div className="flex -space-x-2">
              {reviews.map((rev, i) => (
                <div key={i} className="h-6 w-6 rounded-full bg-zinc-100 border border-white flex items-center justify-center text-[9px] text-zinc-600 font-medium">
                  {rev.reviewerName[0]}
                </div>
              ))}
            </div>
            <span className="ml-2 font-medium">{reviews.length} Verifications</span>
          </div>

          <button onClick={() => onOrgClick(orgId)} className="text-sm font-medium text-zinc-900 hover:underline">
            View Full Record
          </button>
        </div>
      </div>
    </Card>
  );
};

// --- OTP Verification Component ---
const OTPVerification = ({ onVerify, onCancel, phone = "+91 98XXX XXX01" }: { onVerify: () => void, onCancel: () => void, phone?: string }) => {
  const [otp, setOtp] = useState(['', '', '', '']);
  const [timer, setTimer] = useState(120);

  React.useEffect(() => {
    const interval = setInterval(() => {
      setTimer(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleChange = (val: string, index: number) => {
    if (!/^\d*$/.test(val)) return;
    const newOtp = [...otp];
    newOtp[index] = val.slice(-1);
    setOtp(newOtp);
    if (val && index < 3) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleVerify = () => {
    if (otp.join('') === '1234') {
      onVerify();
    } else {
      alert('Invalid OTP. Please use 1234 for demo.');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
      <div className="flex gap-2 justify-center">
        {otp.map((digit, i) => (
          <input
            key={i}
            id={`otp-${i}`}
            type="text"
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(e.target.value, i)}
            className="w-12 h-14 text-center text-xl font-semibold bg-white border border-zinc-200 rounded-md focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 outline-none transition-all"
          />
        ))}
      </div>

      <div className="flex items-center justify-center gap-2 text-xs font-medium text-zinc-500">
        <Clock size={14} />
        <span>Code expires in <span className={timer < 30 ? 'text-red-600 font-bold' : 'text-zinc-900'}>{Math.floor(timer / 60)}:{(timer % 60).toString().padStart(2, '0')}</span></span>
      </div>

      <div className="flex flex-col gap-3">
        <button
          onClick={handleVerify}
          className="w-full inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-zinc-900 text-zinc-50 hover:bg-zinc-900/90 h-10 px-4 py-2"
        >
          Verify & Continue
        </button>
        <button
          onClick={onCancel}
          className="w-full inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-zinc-200 bg-transparent hover:bg-zinc-100/50 hover:text-zinc-900 h-10 px-4 py-2 text-zinc-500"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

// --- Authentication Experience ---

const AuthScreen = ({ onLogin }: { onLogin: (role: UserRole, isSignup?: boolean) => void }) => {
  const [roleSelection, setRoleSelection] = useState<UserRole | null>(null);
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [showOTP, setShowOTP] = useState(false);
  const [showAuditorTrigger, setShowAuditorTrigger] = useState(false);
  const [demoCreds, setDemoCreds] = useState<any>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      if (roleSelection) {
        onLogin(roleSelection, !isLogin);
      }
      setIsLoading(false);
    }, 2000);
  };

  const executeDemoLogin = (role: UserRole) => {
    setRoleSelection(role);
    setIsLogin(true);
    setDemoCreds(role === UserRole.EMPLOYEE
      ? { phone: "98765 43210", pin: "1234" }
      : { email: "admin@advaith.com", pin: "123456" }
    );

    // Auto-fill effect then submit
    setTimeout(() => {
      setIsLoading(true);
      setTimeout(() => {
        onLogin(role, false);
      }, 1500);
    }, 800);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-zinc-50 via-white to-zinc-50 font-inter text-zinc-950">
      {/* Elevated Subtle Pattern & Gradient Orbs */}
      <div className="absolute inset-0 z-0 bg-white bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px] opacity-40"></div>
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-500/5 blur-[120px] pointer-events-none animate-pulse" style={{ animationDuration: '4s' }} />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-500/5 blur-[120px] pointer-events-none animate-pulse" style={{ animationDuration: '7s' }} />

      <div className="relative z-10 w-full max-w-[440px] px-4">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-700 text-white shadow-2xl shadow-zinc-900/20 mb-6 ring-4 ring-zinc-100">
            <ShieldCheck size={28} strokeWidth={2.5} />
          </div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-zinc-900 via-zinc-800 to-zinc-900 bg-clip-text text-transparent mb-2">TrustLink India</h1>
          <p className="text-zinc-500 text-sm font-medium">Verified Employee History Platform</p>
        </div>

        <Card className="bg-white border border-zinc-200 shadow-xl shadow-zinc-200/50 rounded-xl overflow-hidden" hover={false}>
          <div className="p-6 md:p-8">
            {!roleSelection ? (
              <div className="space-y-6 animate-in slide-in-from-bottom-2 duration-300">
                <div className="text-center pb-2">
                  <h2 className="text-lg font-semibold text-zinc-900">Welcome back</h2>
                  <p className="text-sm text-zinc-500">Choose your portal to continue</p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <button
                    onClick={() => { setRoleSelection(UserRole.EMPLOYEE); setIsLogin(true); }}
                    className="group flex items-center gap-4 w-full p-4 rounded-xl border-2 border-zinc-200/60 bg-white hover:border-zinc-900 hover:bg-zinc-50 hover:shadow-lg hover:shadow-zinc-200/50 transition-all duration-300 text-left"
                  >
                    <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-zinc-100 to-zinc-50 flex items-center justify-center text-zinc-700 group-hover:from-white group-hover:to-white group-hover:shadow-md group-hover:scale-110 transition-all duration-300 ring-1 ring-zinc-200">
                      <User size={20} strokeWidth={2.5} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-zinc-900 tracking-tight">Employee Portal</p>
                      <p className="text-xs text-zinc-500 font-medium">View your history & records</p>
                    </div>
                    <ChevronRight size={18} className="text-zinc-300 group-hover:text-zinc-900 group-hover:translate-x-1 transition-all duration-300" />
                  </button>

                  <button
                    onClick={() => { setRoleSelection(UserRole.DEALERSHIP_OWNER); setIsLogin(true); }}
                    className="group flex items-center gap-4 w-full p-4 rounded-xl border-2 border-zinc-200/60 bg-white hover:border-zinc-900 hover:bg-zinc-50 hover:shadow-lg hover:shadow-zinc-200/50 transition-all duration-300 text-left"
                  >
                    <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-zinc-100 to-zinc-50 flex items-center justify-center text-zinc-700 group-hover:from-white group-hover:to-white group-hover:shadow-md group-hover:scale-110 transition-all duration-300 ring-1 ring-zinc-200">
                      <Building2 size={20} strokeWidth={2.5} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-zinc-900 tracking-tight">Organization Portal</p>
                      <p className="text-xs text-zinc-500 font-medium">Manage workforce & reviews</p>
                    </div>
                    <ChevronRight size={18} className="text-zinc-300 group-hover:text-zinc-900 group-hover:translate-x-1 transition-all duration-300" />
                  </button>

                  {showAuditorTrigger && (
                    <>
                      <button
                        onClick={() => { setRoleSelection(UserRole.AUDITOR); setIsLogin(true); }}
                        className="group flex items-center gap-4 w-full p-4 rounded-xl border border-emerald-100 bg-emerald-50/50 hover:bg-emerald-50 transition-all text-left"
                      >
                        <div className="h-10 w-10 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600">
                          <ShieldCheck size={20} />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-emerald-900">System Verifier</p>
                          <p className="text-xs text-emerald-600/80">Audit Access</p>
                        </div>
                      </button>
                      <button
                        onClick={() => { setRoleSelection(UserRole.TRUSTLINK_ADMIN); setIsLogin(true); }}
                        className="group flex items-center gap-4 w-full p-4 rounded-xl border-2 border-amber-200 bg-gradient-to-br from-amber-50 to-amber-100/50 hover:border-amber-400 hover:shadow-lg hover:shadow-amber-200/50 transition-all text-left"
                      >
                        <div className="h-11 w-11 rounded-lg bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center text-white shadow-md">
                          <ShieldCheck size={20} strokeWidth={2.5} />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-bold text-amber-900 tracking-tight">TrustLink Admin</p>
                          <p className="text-xs text-amber-700 font-medium">System Control Panel</p>
                        </div>
                        <ChevronRight size={18} className="text-amber-300 group-hover:text-amber-600 group-hover:translate-x-1 transition-all duration-300" />
                      </button>
                    </>
                  )}
                </div>

                {/* Hidden Trigger */}
                <div className="flex justify-center h-1">
                  <button onClick={() => setShowAuditorTrigger(!showAuditorTrigger)} className="w-8 h-1 bg-zinc-100 rounded-full hover:bg-zinc-200 transition-colors"></button>
                </div>

                <div className="relative pt-2">
                  <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-zinc-100" /></div>
                  <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-zinc-400 font-medium tracking-wider">Quick Demo</span></div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => executeDemoLogin(UserRole.EMPLOYEE)}
                    className="p-3 rounded-lg border border-zinc-100 bg-zinc-50/50 hover:bg-zinc-100 hover:border-zinc-200 transition-all text-left"
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <div className="h-6 w-6 rounded bg-zinc-200 flex items-center justify-center text-[10px] font-bold text-zinc-600">RS</div>
                      <span className="text-xs font-semibold text-zinc-900">Rahul S.</span>
                    </div>
                    <p className="text-[10px] text-zinc-500 font-mono">+91 98765...</p>
                  </button>
                  <button
                    onClick={() => executeDemoLogin(UserRole.DEALERSHIP_OWNER)}
                    className="p-3 rounded-lg border border-zinc-100 bg-zinc-50/50 hover:bg-zinc-100 hover:border-zinc-200 transition-all text-left"
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <div className="h-6 w-6 rounded bg-zinc-200 flex items-center justify-center text-[10px] font-bold text-zinc-600">AH</div>
                      <span className="text-xs font-semibold text-zinc-900">Advaith H.</span>
                    </div>
                    <p className="text-[10px] text-zinc-500 font-mono">admin@...</p>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="flex items-center justify-between mb-2">
                  <button
                    type="button"
                    onClick={() => setRoleSelection(null)}
                    className="text-sm font-medium text-zinc-500 hover:text-zinc-900 flex items-center gap-1.5 transition-colors p-1 -ml-1"
                  >
                    <ChevronRight size={16} className="rotate-180" /> Back
                  </button>
                  <Badge variant="gray" className="bg-zinc-100 text-zinc-500 border-zinc-200 text-[10px] tracking-wide font-semibold">{roleSelection === UserRole.EMPLOYEE ? 'EMPLOYEE LOGIN' : 'ORG LOGIN'}</Badge>
                </div>

                <div className="space-y-4">
                  {/* Login Fields */}
                  {roleSelection === UserRole.EMPLOYEE ? (
                    <>
                      {showOTP ? (
                        <div className="space-y-4">
                          <div className="text-center py-4">
                            <div className="h-16 w-16 mx-auto bg-zinc-50 rounded-2xl flex items-center justify-center text-zinc-400 mb-4 border border-zinc-100">
                              <Phone size={24} />
                            </div>
                            <p className="text-sm text-zinc-600 mb-6">Enter the code sent to your mobile</p>
                            <OTPVerification phone={demoCreds?.phone} onVerify={() => onLogin(UserRole.EMPLOYEE)} onCancel={() => setShowOTP(false)} />
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="space-y-1.5">
                            <label className="text-sm font-medium text-zinc-700">Mobile Number</label>
                            <input
                              className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-950 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all font-mono"
                              placeholder="+91..."
                              defaultValue={demoCreds?.phone || ""}
                              readOnly={!!demoCreds}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowOTP(true)}
                            className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-zinc-900 text-zinc-50 hover:bg-zinc-900/90 h-10 px-4 py-2 w-full mt-2"
                          >
                            Send Verification Code
                          </button>
                        </>
                      )}
                    </>
                  ) : (
                    // Org Login
                    <>
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-zinc-700">
                          {roleSelection === UserRole.AUDITOR ? "Auditor ID" : "Work Email"}
                        </label>
                        <input
                          className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-950 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all"
                          placeholder={roleSelection === UserRole.AUDITOR ? "id..." : "name@company.com"}
                          defaultValue={demoCreds?.email || ""}
                          readOnly={!!demoCreds}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-zinc-700">Password</label>
                        <input
                          type="password"
                          className="flex h-10 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-950 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all"
                          placeholder="••••••••"
                          defaultValue={demoCreds?.pin || ""}
                          readOnly={!!demoCreds}
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-zinc-900 text-zinc-50 hover:bg-zinc-900/90 h-10 px-4 py-2 w-full mt-4"
                      >
                        {isLoading ? <Activity size={16} className="animate-spin" /> : "Sign In"}
                      </button>
                    </>
                  )}
                </div>
              </form>
            )}
          </div>
          <div className="bg-zinc-50/50 px-8 py-4 border-t border-zinc-100 text-center">
            <p className="text-xs text-zinc-400">
              {isLogin ? "Don't have an account?" : "Already have an account?"}
              <button type="button" onClick={() => setIsLogin(!isLogin)} className="ml-1.5 font-medium text-zinc-900 hover:underline underline-offset-4">
                {isLogin ? "Contact Sales" : "Login"}
              </button>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};

// --- View Containers (Screen-Fitted & High Contrast) ---

const OrgRosterView = ({ employees, globalOrgs, onCreateTicket, onAddMember, onBulkOnboard, onUpdateReview, globalReviews }: any) => {
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'EXITED' | 'PENDING'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmp, setSelectedEmp] = useState<EmployeeProfile | null>(null);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showOrgProfile, setShowOrgProfile] = useState(false);
  const [showRateWizard, setShowRateWizard] = useState<string | null>(null);
  const [wizardType, setWizardType] = useState<ReviewType>(ReviewType.MILESTONE);

  const myOrg = globalOrgs[0]; // Mock

  const filteredRoster = employees.filter(emp => {
    const matchesSearch = emp.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.euid.toLowerCase().includes(searchTerm.toLowerCase());
    if (filter === 'ACTIVE') return matchesSearch && emp.status === EmploymentLinkStatus.VERIFIED_ACTIVE;
    if (filter === 'EXITED') return matchesSearch && emp.status === EmploymentLinkStatus.EXITED;
    if (filter === 'PENDING') return matchesSearch && (emp.status === EmploymentLinkStatus.PENDING_EMPLOYEE_CONFIRMATION || emp.status === EmploymentLinkStatus.PENDING_HR_EVIDENCE);
    return matchesSearch;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-7xl mx-auto h-full flex flex-col">
      {/* 1. KPI & Header Section */}
      <div className="space-y-6 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">Team Overview</h2>
            <p className="text-sm font-medium text-zinc-500">Advaith Hyundai • Bengaluru Branch</p>
          </div>
          <div className="flex gap-3">
            <button onClick={() => setShowOrgProfile(true)} className="inline-flex items-center px-4 py-2 bg-white border border-zinc-200 rounded-lg text-sm font-medium hover:bg-zinc-50 transition-all shadow-sm"><Building2 size={16} className="mr-2 text-zinc-500" /> Org Profile</button>
            <button onClick={() => setShowAddMember(true)} className="inline-flex items-center px-4 py-2 bg-zinc-900 text-white rounded-lg text-sm font-medium hover:bg-zinc-800 transition-all shadow-lg shadow-zinc-900/10"><UserPlus size={16} className="mr-2" /> One-Click Onboard</button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-indigo-50 rounded-lg text-indigo-600"><Users size={20} /></div>
            <div><p className="text-2xl font-bold text-zinc-900">{employees.length}</p><p className="text-xs font-medium text-zinc-500">Total Workforce</p></div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600"><ShieldCheck size={20} /></div>
            <div><p className="text-2xl font-bold text-zinc-900">{employees.filter(e => e.status === EmploymentLinkStatus.VERIFIED_ACTIVE).length}</p><p className="text-xs font-medium text-zinc-500">Active & Verified</p></div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-amber-50 rounded-lg text-amber-600"><Clock size={20} /></div>
            <div><p className="text-2xl font-bold text-zinc-900">{employees.filter(e => e.status.includes('PENDING')).length}</p><p className="text-xs font-medium text-zinc-500">Pending Onboarding</p></div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-zinc-200 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-rose-50 rounded-lg text-rose-600"><TrendingUp size={20} /></div>
            <div><p className="text-2xl font-bold text-zinc-900">4.2%</p><p className="text-xs font-medium text-zinc-500">Attrition Rate</p></div>
          </div>
        </div>
      </div>

      {/* 2. Filter Toolbar */}
      <div className="bg-white p-1 rounded-xl border border-zinc-200 shadow-sm flex items-center justify-between flex-shrink-0">
        <div className="flex bg-zinc-50 rounded-lg p-1">
          {['ALL', 'ACTIVE', 'PENDING', 'EXITED'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f as any)}
              className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all uppercase tracking-wider ${filter === f ? 'bg-white text-zinc-900 shadow-sm ring-1 ring-zinc-200' : 'text-zinc-500 hover:text-zinc-700'
                }`}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 pr-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              placeholder="Filter by name or EUID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-1.5 bg-zinc-50 border border-transparent hover:border-zinc-200 focus:bg-white focus:border-zinc-300 rounded-md text-sm outline-none transition-all w-64"
            />
          </div>
          <div className="h-6 w-px bg-zinc-200 mx-1" />
          <button className="p-2 hover:bg-zinc-50 rounded-lg text-zinc-500"><Filter size={16} /></button>
          <button className="p-2 hover:bg-zinc-50 rounded-lg text-zinc-500"><ExternalLink size={16} /></button>
        </div>
      </div>

      {/* 3. Main List Data Table */}
      <div className="flex-1 rounded-xl border border-zinc-200 bg-white shadow-sm overflow-hidden flex flex-col">
        <div className="flex-1 overflow-auto custom-scrollbar">
          <table className="w-full text-left text-sm caption-bottom">
            <thead className="bg-zinc-50/80 sticky top-0 z-10 backdrop-blur-sm [&_tr]:border-b">
              <tr className="border-b transition-colors">
                <th className="h-12 px-6 text-left align-middle font-medium text-zinc-500 w-[40%]">Employee Identity</th>
                <th className="h-12 px-6 text-left align-middle font-medium text-zinc-500 w-[20%]">Status</th>
                <th className="h-12 px-6 text-left align-middle font-medium text-zinc-500 w-[20%]">Trust Score</th>
                <th className="h-12 px-6 text-right align-middle font-medium text-zinc-500 w-[20%]">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="[&_tr:last-child]:border-0 bg-white">
              {filteredRoster.map(emp => (
                <tr key={emp.id} className="border-b border-zinc-50 transition-colors hover:bg-zinc-50/50 group">
                  <td className="p-6 align-middle">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-zinc-100 to-zinc-200 flex items-center justify-center font-bold text-zinc-600 text-lg border border-white shadow-sm ring-1 ring-zinc-100">{emp.fullName[0]}</div>
                      <div>
                        <p className="font-semibold text-zinc-900 cursor-pointer hover:text-indigo-600 transition-colors" onClick={() => setSelectedEmp(emp)}>{emp.fullName}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] bg-zinc-100 text-zinc-500 px-1.5 py-0.5 rounded font-mono border border-zinc-200">{emp.euid}</span>
                          <span className="text-xs text-zinc-400">• {emp.role}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="p-6 align-middle">
                    <Badge variant={emp.status === EmploymentLinkStatus.VERIFIED_ACTIVE ? 'green' : emp.status === EmploymentLinkStatus.EXITED ? 'red' : 'indigo'} className="py-1 px-3 shadow-sm">
                      {emp.status === EmploymentLinkStatus.VERIFIED_ACTIVE ? <><CheckCircle2 size={12} className="mr-1.5" /> Active</> : emp.status.replace(/_/g, ' ')}
                    </Badge>
                  </td>
                  <td className="p-6 align-middle">
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-zinc-900 text-lg">{emp.overallRating.toFixed(1)}</span>
                      <div className="h-2 w-24 bg-zinc-100 rounded-full overflow-hidden ring-1 ring-zinc-100/50">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${(emp.overallRating / 5) * 100}%` }}
                          className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-full"
                        />
                      </div>
                    </div>
                  </td>
                  <td className="p-6 align-middle text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity translate-x-4 group-hover:translate-x-0 duration-200">
                      <button onClick={() => { setShowRateWizard(emp.euid); setWizardType(ReviewType.MILESTONE); }} className="inline-flex items-center justify-center rounded-lg text-xs font-medium border border-zinc-200 bg-white hover:bg-zinc-50 h-9 px-4 text-zinc-700 shadow-sm transition-all hover:border-zinc-300">Log Milestone</button>
                      <button onClick={() => setSelectedEmp(emp)} className="p-2 text-zinc-400 hover:text-zinc-900 bg-transparent hover:bg-zinc-100 rounded-lg transition-all"><ChevronRight size={18} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-zinc-200 bg-zinc-50 flex justify-between items-center text-xs text-zinc-500">
          <span>Showing {filteredRoster.length} employees</span>
          <div className="flex gap-2">
            <button disabled className="px-3 py-1 rounded border border-zinc-200 bg-white opacity-50 cursor-not-allowed">Previous</button>
            <button className="px-3 py-1 rounded border border-zinc-200 bg-white hover:bg-zinc-50">Next</button>
          </div>
        </div>
      </div>

      {showAddMember && (
        <AddMemberModal
          onClose={() => setShowAddMember(false)}
          onAdd={(data) => {
            if (Array.isArray(data)) {
              onBulkOnboard(data);
            } else {
              onAddMember(data);
            }
          }}
        />
      )}
      {showOrgProfile && <OrgProfileModal org={myOrg} isOwner={true} onAction={onCreateTicket} onClose={() => setShowOrgProfile(false)} />}
      {showRateWizard && (
        <UnifiedReviewModal
          euid={showRateWizard}
          empName={employees.find(e => e.euid === showRateWizard)?.fullName || ''}
          type={wizardType}
          onCancel={() => setShowRateWizard(null)}
          onUpdate={(rev) => {
            const empId = employees.find(e => e.euid === showRateWizard)?.id;
            if (empId) onUpdateReview(empId, rev);
          }}
        />
      )}

      {/* 4. Drill-down Slide-over Sheet (Replacing Modal) */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {selectedEmp && (
            <>
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[50]"
                onClick={() => setSelectedEmp(null)}
              />
              <motion.div
                initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="fixed top-0 right-0 h-full w-[450px] bg-white shadow-2xl z-[60] border-l border-zinc-200 flex flex-col"
              >
                {/* Sheet Header */}
                <div className="p-6 border-b border-zinc-100 flex items-start justify-between bg-zinc-50/50">
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-xl bg-white border border-zinc-200 flex items-center justify-center text-2xl font-bold text-zinc-700 shadow-sm">{selectedEmp.fullName[0]}</div>
                    <div>
                      <h3 className="text-lg font-bold text-zinc-900 leading-tight">{selectedEmp.fullName}</h3>
                      <p className="text-sm text-zinc-500 font-mono">{selectedEmp.euid}</p>
                    </div>
                  </div>
                  <button onClick={() => setSelectedEmp(null)} className="p-2 text-zinc-400 hover:text-zinc-800 hover:bg-white rounded-lg transition-all"><X size={20} /></button>
                </div>

                {/* Sheet Content (Scrollable) */}
                <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
                  {/* Status Card */}
                  <div className="p-4 rounded-xl border border-zinc-100 bg-gradient-to-br from-indigo-50/50 to-white flex justify-between items-center shadow-sm">
                    <div>
                      <p className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-1">Current Status</p>
                      <Badge variant="green" className="py-1">Verfied Active</Badge>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-1">Trust Score</p>
                      <p className="text-2xl font-black text-zinc-900">{selectedEmp.overallRating.toFixed(1)}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Employment Timeline</h4>
                      <button className="text-xs text-indigo-600 font-medium hover:underline">Download Report</button>
                    </div>

                    <div className="relative border-l-2 border-zinc-100 ml-3 space-y-8 pl-8 py-2">
                      {(() => {
                        const reviews = globalReviews[selectedEmp.id] || [];
                        const allOrgs = Array.from(new Set(reviews.map(r => r.orgId)));

                        return allOrgs.length > 0 ? allOrgs.map((orgId, idx) => {
                          const orgRevs = reviews.filter(r => r.orgId === orgId);
                          const latest = orgRevs[0];
                          return (
                            <div key={orgId} className="relative">
                              <div className={`absolute -left-[41px] top-0 h-5 w-5 rounded-full border-4 border-white shadow-sm ${idx === 0 ? 'bg-indigo-600' : 'bg-zinc-300'}`} />
                              <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-100 hover:border-zinc-300 transition-colors">
                                <h5 className="font-bold text-zinc-900 text-sm">{latest.orgName}</h5>
                                <p className="text-xs text-zinc-500 mb-2">{latest.role}</p>
                                <div className="flex items-center gap-2">
                                  <Badge variant="gray" className="text-[10px]">{orgRevs.length} Updates</Badge>
                                </div>
                              </div>
                            </div>
                          )
                        }) : <p className="text-zinc-400 italic text-sm">No timeline data available.</p>
                      })()}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Quick Actions</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <button onClick={() => { setShowRateWizard(selectedEmp.euid); setWizardType(ReviewType.MILESTONE); }} className="p-3 bg-white border border-zinc-200 rounded-lg hover:border-indigo-300 hover:bg-indigo-50/50 hover:shadow-sm transition-all text-left group">
                        <div className="p-2 w-fit bg-indigo-50 text-indigo-600 rounded-md mb-2 group-hover:scale-110 transition-transform"><CheckCircle2 size={16} /></div>
                        <p className="text-sm font-medium text-zinc-900">Log Milestone</p>
                      </button>
                      <button onClick={() => { setShowRateWizard(selectedEmp.euid); setWizardType(ReviewType.INCIDENT); }} className="p-3 bg-white border border-zinc-200 rounded-lg hover:border-amber-300 hover:bg-amber-50/50 hover:shadow-sm transition-all text-left group">
                        <div className="p-2 w-fit bg-amber-50 text-amber-600 rounded-md mb-2 group-hover:scale-110 transition-transform"><AlertTriangle size={16} /></div>
                        <p className="text-sm font-medium text-zinc-900">Report Incident</p>
                      </button>
                      <button onClick={() => { setShowRateWizard(selectedEmp.euid); setWizardType(ReviewType.EXIT); }} className="p-3 bg-white border border-zinc-200 rounded-lg hover:border-rose-300 hover:bg-rose-50/50 hover:shadow-sm transition-all text-left group col-span-2">
                        <div className="p-2 w-fit bg-rose-50 text-rose-600 rounded-md mb-2 group-hover:scale-110 transition-transform"><LogOut size={16} /></div>
                        <p className="text-sm font-medium text-zinc-900">Initiate Exit Process</p>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Sheet Footer */}
                <div className="p-4 border-t border-zinc-200 bg-zinc-50 flex gap-3">
                  <button onClick={() => setSelectedEmp(null)} className="flex-1 py-2.5 bg-white border border-zinc-200 rounded-lg text-sm font-medium text-zinc-700 hover:bg-zinc-100 transition-colors">Close</button>
                  <button className="flex-1 py-2.5 bg-zinc-900 text-white rounded-lg text-sm font-medium hover:bg-zinc-800 transition-colors shadow-sm">View Full Profile</button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
};

const DealershipTerminal = ({ globalEmployees, globalReviews }: { globalEmployees: EmployeeProfile[], globalReviews: Record<string, EmployerReview[]> }) => {
  const [euid, setEuid] = useState('');
  const [profile, setProfile] = useState<any>(null);
  const [reviews, setReviews] = useState<EmployerReview[]>([]);
  const [loading, setLoading] = useState(false);
  const [synthesis, setSynthesis] = useState<any>(null);
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [showTimeline, setShowTimeline] = useState(false);

  const handleSearch = async () => {
    if (!euid.trim()) return;
    setLoading(true);
    setProfile(null);
    setReviews([]);
    setSynthesis(null);

    setTimeout(async () => {
      const searchTerm = euid.trim().toUpperCase();
      const found = globalEmployees.find(e =>
        e.euid.toUpperCase() === searchTerm ||
        e.panName.toUpperCase().includes(searchTerm) ||
        e.aadhaarName.toUpperCase().includes(searchTerm) ||
        e.fullName.toUpperCase().includes(searchTerm)
      );
      if (found) {
        setProfile(found);
        const revs = globalReviews[found.id] || [];
        setReviews(revs);
        const summary = await synthesizeTrustProfile(found, [], revs);
        setSynthesis(summary);
      }
      setLoading(false);
    }, 1500);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 relative z-10 pb-20">
      {/* 1. Search Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-xl shadow-zinc-200/50 border border-zinc-100 overflow-hidden relative"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
        <div className="p-8 md:p-12 flex flex-col items-center justify-center text-center space-y-8 relative">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.05),transparent_40%)]" />

          <div className="space-y-3 relative z-10">
            <h2 className="text-3xl md:text-4xl font-black text-zinc-900 tracking-tight">Search Employee Identity</h2>
            <p className="text-zinc-500 text-lg max-w-2xl mx-auto">Access verified employment ledgers, trust scores, and credential audits instantaneously.</p>
          </div>

          <div className="w-full max-w-2xl relative z-10">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-xl blur opacity-20 group-hover:opacity-30 transition duration-1000 group-hover:duration-200" />
              <div className="relative flex items-center bg-white rounded-xl shadow-sm border border-zinc-200 p-1.5 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500 transition-all">
                <Search className="ml-4 text-zinc-400" size={20} loading={loading ? "true" : undefined} />
                <input
                  type="text"
                  placeholder="Enter EUID, Aadhaar Name, or PAN Name..."
                  value={euid}
                  onChange={(e) => setEuid(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="flex-1 px-4 py-3 bg-transparent border-none outline-none text-zinc-900 placeholder:text-zinc-400 font-medium text-lg"
                />
                <button
                  onClick={handleSearch}
                  disabled={loading}
                  className="px-6 py-3 bg-zinc-900 text-white rounded-lg font-bold text-sm hover:bg-zinc-800 transition-all shadow-lg shadow-zinc-900/10 disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {loading ? <Activity className="animate-spin" size={18} /> : 'Verify Identity'} <ArrowRight size={16} />
                </button>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs font-semibold text-zinc-400 uppercase tracking-wider">
              <span>Search via:</span>
              <span className="bg-zinc-100 px-2 py-0.5 rounded text-zinc-500">Universal ID</span>
              <span className="bg-zinc-100 px-2 py-0.5 rounded text-zinc-500">Government ID</span>
              <span className="bg-zinc-100 px-2 py-0.5 rounded text-zinc-500">Biometric Hash</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* 2. Results Section */}
      <AnimatePresence mode="wait">
        {profile && (
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ type: "spring", damping: 20 }}
            className="space-y-8"
          >
            {/* Profile Header Card */}
            <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
              <div className="h-32 bg-gradient-to-r from-zinc-100 via-zinc-50 to-white border-b border-zinc-100 relative">
                <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px] opacity-50" />
              </div>
              <div className="px-8 pb-8 -mt-16 relative flex flex-col md:flex-row items-end md:items-start md:justify-between gap-6">
                <div className="flex items-end gap-6">
                  <div className="h-32 w-32 rounded-2xl bg-white p-2 border border-zinc-200 shadow-xl">
                    <div className="h-full w-full bg-zinc-100 rounded-xl flex items-center justify-center text-4xl font-black text-zinc-400">{profile.fullName[0]}</div>
                  </div>
                  <div className="mb-2">
                    <h3 className="text-3xl font-black text-zinc-900 tracking-tight">{profile.fullName}</h3>
                    <div className="flex items-center gap-2 text-zinc-500 font-medium">
                      <Briefcase size={16} />
                      <span>{profile.role}</span>
                      <span className="text-zinc-300">•</span>
                      <span className="font-mono text-xs bg-zinc-100 px-2 py-1 rounded border border-zinc-200">{profile.euid}</span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="bg-white p-4 rounded-xl border border-zinc-200 shadow-sm text-center min-w-[120px]">
                    <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1">Trust Score</p>
                    <div className="flex items-center justify-center gap-1 text-indigo-600">
                      <TrendingUp size={20} />
                      <span className="text-3xl font-black">{profile.overallRating.toFixed(1)}</span>
                    </div>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-zinc-200 shadow-sm text-center min-w-[120px]">
                    <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1">Risk Events</p>
                    <div className="flex items-center justify-center gap-1 text-rose-600">
                      <AlertTriangle size={20} />
                      <span className="text-3xl font-black">{profile.incidentCount}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* AI Analysis & Summary Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* AI Card */}
              <div className="lg:col-span-2 space-y-6">
                <div className={`p-8 rounded-2xl border ${synthesis ? 'bg-gradient-to-br from-indigo-50/50 via-white to-white border-indigo-100/50 shadow-sm' : 'bg-white border-zinc-200 animate-pulse'}`}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-indigo-100 text-indigo-700 rounded-lg"><Activity size={20} /></div>
                    <h4 className="font-bold text-zinc-900">TrustLink AI <span className="font-normal text-zinc-500">Analysis Synthesis</span></h4>
                  </div>
                  {synthesis ? (
                    <p className="text-lg text-zinc-700 font-medium leading-relaxed">"{synthesis.executiveSummary}"</p>
                  ) : (
                    <div className="space-y-3">
                      <div className="h-4 bg-zinc-100 rounded w-full" />
                      <div className="h-4 bg-zinc-100 rounded w-5/6" />
                      <div className="h-4 bg-zinc-100 rounded w-4/6" />
                    </div>
                  )}
                </div>

                {/* Career Cards Grid */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-lg font-bold text-zinc-900">Career Ledger</h4>
                    <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Verified History</span>
                  </div>
                  <div className="grid gap-4">
                    {Object.entries(
                      reviews.reduce((acc: Record<string, EmployerReview[]>, rev) => {
                        if (!acc[rev.orgId]) acc[rev.orgId] = [];
                        acc[rev.orgId].push(rev);
                        return acc;
                      }, {})
                    ).map(([orgId, orgReviews]) => (
                      <CareerCard key={orgId} orgId={orgId} reviews={orgReviews as EmployerReview[]} onOrgClick={setSelectedOrgId} />
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Sidebar: Timeline Summary */}
              <div className="space-y-6">
                <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm h-fit sticky top-24">
                  <div className="flex items-center justify-between mb-6">
                    <h4 className="font-bold text-zinc-900">Timeline Snapshots</h4>
                    <button onClick={() => setShowTimeline(!showTimeline)} className="text-xs font-bold text-indigo-600 hover:text-indigo-700">{showTimeline ? 'View Less' : 'View All'}</button>
                  </div>

                  <div className="relative border-l-2 border-zinc-100 ml-3 space-y-8 pl-6 pb-2">
                    {reviews
                      .sort((a, b) => new Date(b.dateSubmitted).getTime() - new Date(a.dateSubmitted).getTime())
                      .slice(0, showTimeline ? undefined : 4)
                      .map((rev, idx) => (
                        <div key={rev.id} className="relative">
                          <div className={`absolute -left-[31px] top-1.5 h-4 w-4 rounded-full border-2 border-white shadow-sm ring-1 ring-zinc-100 ${rev.type === ReviewType.EXIT ? 'bg-rose-500' : rev.type === ReviewType.INCIDENT ? 'bg-zinc-900' : 'bg-indigo-500'}`} />
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-bold text-zinc-900">{rev.orgName}</span>
                              <span className="text-[10px] text-zinc-400 font-mono">{new Date(rev.dateSubmitted).toLocaleDateString(undefined, { month: 'short', year: '2-digit' })}</span>
                            </div>
                            <p className="text-xs text-zinc-500 leading-snug line-clamp-2">"{rev.feedback}"</p>
                            <div className="mt-2 text-[10px] font-bold uppercase tracking-wider text-zinc-400 bg-zinc-50 inline-block px-1.5 py-0.5 rounded border border-zinc-100">{rev.type}</div>
                          </div>
                        </div>
                      ))
                    }
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {selectedOrgId && <OrgProfileModal org={MOCK_ORGS.find(o => o.id === selectedOrgId)!} onClose={() => setSelectedOrgId(null)} />}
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

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 bg-black/80 z-[400] flex items-center justify-center p-4 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && onClose()}>
      {/* ... (modal content) ... */}
      <div className="bg-white rounded-lg shadow-lg max-w-lg w-full overflow-hidden border border-zinc-200 animate-in zoom-in-95 duration-200">
        <div className="flex flex-col space-y-1.5 p-6 pb-4 border-b border-zinc-100">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-lg leading-none tracking-tight">Settings</h3>
            <button onClick={onClose} className="rounded-sm opacity-70 ring-offset-white transition-opacity hover:opacity-100 focus:outline-none hover:bg-zinc-100 p-2"><X size={18} /></button>
          </div>
        </div>
        <div className="p-6 space-y-6">
          <div className="space-y-4">
            <h4 className="text-sm font-medium text-zinc-900">Profile Information</h4>
            <div className="rounded-md border border-zinc-200 p-4 space-y-3 bg-zinc-50/50">
              <div className="flex justify-between items-center text-sm"><span className="font-medium text-zinc-500">Name</span><span className="text-zinc-900">{emp.fullName}</span></div>
              <div className="flex justify-between items-center text-sm"><span className="font-medium text-zinc-500">Email</span><span className="text-zinc-900">{emp.email}</span></div>
              <div className="flex justify-between items-center text-sm"><span className="font-medium text-zinc-500">Phone</span><span className="text-zinc-900">{emp.phone}</span></div>
              <div className="flex justify-between items-center text-sm"><span className="font-medium text-zinc-500">Employee ID</span><span className="font-mono text-zinc-900">{emp.euid}</span></div>
            </div>
          </div>
          <div className="space-y-4">
            <h4 className="text-sm font-medium text-zinc-900">Notifications</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-zinc-200 p-3 shadow-sm">
                <span className="text-sm font-medium">Email Notifications</span>
                <button onClick={() => setEmailNotifications(!emailNotifications)} className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 ${emailNotifications ? 'bg-zinc-900' : 'bg-zinc-200'}`}>
                  <span className={`pointer-events-none block h-4 w-4 rounded-full bg-white shadow-lg ring-0 transition-transform ${emailNotifications ? 'translate-x-4' : 'translate-x-0.5'}`} />
                </button>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-zinc-200 p-3 shadow-sm">
                <span className="text-sm font-medium">SMS Notifications</span>
                <button onClick={() => setSmsNotifications(!smsNotifications)} className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 ${smsNotifications ? 'bg-zinc-900' : 'bg-zinc-200'}`}>
                  <span className={`pointer-events-none block h-4 w-4 rounded-full bg-white shadow-lg ring-0 transition-transform ${smsNotifications ? 'translate-x-4' : 'translate-x-0.5'}`} />
                </button>
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <h4 className="text-sm font-medium text-zinc-900">Privacy</h4>
            <div className="flex gap-2 p-1 bg-zinc-100 rounded-lg">
              {['public', 'private', 'connections'].map(opt => (
                <button key={opt} onClick={() => setProfileVisibility(opt)} className={`flex-1 py-1.5 px-3 rounded-md text-xs font-medium transition-all ${profileVisibility === opt ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-900'}`}>
                  {opt.charAt(0).toUpperCase() + opt.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end p-6 border-t border-zinc-100 gap-3 bg-zinc-50/50">
          <button onClick={onClose} className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-zinc-200 bg-white hover:bg-zinc-100 h-9 px-4 py-2 text-zinc-900">Cancel</button>
          <button onClick={handleSave} className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-zinc-900 text-zinc-50 hover:bg-zinc-900/90 h-9 px-4 py-2 min-w-[120px]">
            {saved ? <><Check size={14} className="mr-2" /> Saved</> : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

// --- Add Member Modal ---

const AddMemberModal = ({ onClose, onAdd }: { onClose: () => void, onAdd: (employees: any[]) => void }) => {
  const [method, setMethod] = useState<'EUID' | 'INVITE' | 'BULK' | null>(null);
  const [formData, setFormData] = useState({
    euid: '',
    name: '',
    role: '',
    email: '',
    phone: '',
    startDate: '',
    employmentType: 'FULL_TIME' as EmploymentType,
    bulkData: ''
  });
  const [success, setSuccess] = useState(false);
  const [isAnchoring, setIsAnchoring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    // ... logic remains same, just ensuring style updates
    setError(null);
    if (method === 'BULK') {
      const parseCSV = (data: string) => {
        const lines = data.trim().split('\n');
        const startIdx = lines[0].toLowerCase().includes('email') ? 1 : 0;

        return lines.slice(startIdx).map(line => {
          const values: string[] = [];
          let current = '';
          let inQuotes = false;
          for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"') inQuotes = !inQuotes;
            else if (char === ',' && !inQuotes) { values.push(current.trim()); current = ''; }
            else current += char;
          }
          values.push(current.trim());

          return {
            id: `emp-${Math.random().toString(36).substr(2, 9)}`,
            euid: `PENDING-VERIFICATION`,
            fullName: values[0] || 'Unknown',
            email: values[1] || `user${Math.random()}@example.com`,
            phone: values[2] || '+91 9999999999',
            dateOfBirth: values[3] || '1990-01-01',
            panLast4: values[4]?.slice(-4) || 'XXXX',
            panVerified: true,
            aadhaarVerified: true,
            summary: `${values[6] || 'Employee'} joined ${values[9] || 'Branch'}`,
            currentAddress: { city: values[10] || 'Unknown', state: 'India', house: '', street: '', area: '', pincode: '' },
            role: values[6] || 'Staff',
            employmentType: (values[7] as any) || 'FULL_TIME',
            startDate: values[8] || new Date().toISOString().split('T')[0],
            onboardingComplete: false,
            overallRating: 5.0,
            incidentCount: 0,
            onboardingStep: 1,
            skills: ['Pending Evaluation'],
            status: EmploymentLinkStatus.VERIFIED_ACTIVE
          };
        });
      };

      if (!formData.bulkData.trim()) { setError('Please upload a CSV file or paste data.'); return; }

      try {
        const newEmployees = parseCSV(formData.bulkData);
        if (newEmployees.length === 0) throw new Error("No valid data found");

        setIsAnchoring(true);
        setTimeout(() => {
          onAdd(newEmployees);
          setIsAnchoring(false);
          setSuccess(true);
          setTimeout(() => onClose(), 2000);
        }, 2000);
      } catch (e) { setError('Failed to parse CSV data. Please check the format.'); }
      return;
    }

    if (method === 'EUID' && formData.euid) {
      const activeInOther = MOCK_ROSTER.find(r => r.euid === formData.euid && r.status === EmploymentLinkStatus.VERIFIED_ACTIVE);
      if (activeInOther && formData.employmentType === 'FULL_TIME' && activeInOther.employmentType === 'FULL_TIME') {
        setError(`Action Blocked: Employee is currently ACTIVE Full-Time at another organization. Exit clearance required.`);
        return;
      }
      const newEmp = {
        id: `emp-${Math.random().toString(36).substr(2, 9)}`,
        euid: formData.euid,
        fullName: 'Rahul Sharma (Anchored)',
        email: 'rahul@example.com',
        phone: '+91 9876543210',
        dateOfBirth: '1995-01-01',
        summary: 'Verified professional',
        onboardingComplete: true,
        skills: ['Service'],
        panVerified: true,
        panLast4: '4562',
        panName: 'Rahul Sharma',
        aadhaarVerified: true,
        aadhaarName: 'Rahul Sharma',
        addressVerified: true,
        currentAddress: { house: '1', street: '1', area: '1', city: '1', state: '1', pincode: '1' },
        overallRating: 4.8,
        incidentCount: 0,
        onboardingStep: 1,
        status: EmploymentLinkStatus.VERIFIED_ACTIVE
      };
      onAdd([newEmp]);
      setSuccess(true);
      setTimeout(() => onClose(), 2000);
      return;
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => setFormData({ ...formData, bulkData: event.target?.result as string });
      reader.readAsText(file);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 bg-black/80 z-[400] flex items-center justify-center p-4 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-lg shadow-lg max-w-xl w-full overflow-hidden border border-zinc-200 animate-in zoom-in-95 duration-200">
        <div className="flex flex-col space-y-1.5 p-6 pb-4 border-b border-zinc-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserPlus size={20} className="text-zinc-500" />
              <h3 className="font-semibold text-lg leading-none tracking-tight">Add Member</h3>
            </div>
            <button onClick={onClose} className="rounded-sm opacity-70 ring-offset-white transition-opacity hover:opacity-100 focus:outline-none hover:bg-zinc-100 p-2"><X size={18} /></button>
          </div>
        </div>

        {isAnchoring ? (
          <div className="p-16 text-center space-y-6">
            <div className="h-16 w-16 bg-zinc-100 rounded-full flex items-center justify-center mx-auto relative">
              <div className="absolute inset-0 rounded-full border-2 border-zinc-200 border-t-zinc-900 animate-spin"></div>
              <Fingerprint size={24} className="text-zinc-500" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-zinc-900">Anchoring Identity</h3>
              <p className="text-sm text-zinc-500 mt-1">Verifying cryptographic signatures across the trust network...</p>
            </div>
          </div>
        ) : success ? (
          <div className="p-16 text-center space-y-4">
            <div className="h-16 w-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check size={32} />
            </div>
            <h3 className="text-xl font-semibold text-zinc-900">Successfully Initiated</h3>
            <p className="text-zinc-500 text-sm">One member has been added to pending verification queue.</p>
          </div>
        ) : !method ? (
          <div className="p-6 grid gap-4">
            <div className="text-sm font-medium text-zinc-500 text-center mb-2">Select Onboarding Method</div>
            <button onClick={() => setMethod('EUID')} className="flex items-center gap-4 p-4 rounded-lg border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 text-left transition-all">
              <div className="h-10 w-10 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center"><Fingerprint size={20} /></div>
              <div>
                <p className="font-semibold text-zinc-900">By EUID</p>
                <p className="text-xs text-zinc-500">Link existing identity via unique ID</p>
              </div>
            </button>
            <button onClick={() => setMethod('INVITE')} className="flex items-center gap-4 p-4 rounded-lg border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 text-left transition-all">
              <div className="h-10 w-10 bg-purple-50 text-purple-600 rounded-lg flex items-center justify-center"><Mail size={20} /></div>
              <div>
                <p className="font-semibold text-zinc-900">Invite New</p>
                <p className="text-xs text-zinc-500">Send email/SMS invitation</p>
              </div>
            </button>
            <button onClick={() => setMethod('BULK')} className="flex items-center gap-4 p-4 rounded-lg border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 text-left transition-all">
              <div className="h-10 w-10 bg-emerald-50 text-emerald-600 rounded-lg flex items-center justify-center"><FileBarChart size={20} /></div>
              <div>
                <p className="font-semibold text-zinc-900">Bulk Upload</p>
                <p className="text-xs text-zinc-500">Import CSV for mass onboarding</p>
              </div>
            </button>
          </div>
        ) : (
          <div className="p-6 space-y-6">
            <button onClick={() => setMethod(null)} className="flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900"><ChevronLeft size={14} /> Back</button>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-md flex items-center gap-2">
                <AlertTriangle size={16} /> {error}
              </div>
            )}

            <div className="space-y-4">
              {method === 'EUID' && (
                <InputField label="Employee EUID" icon={Fingerprint} placeholder="EUID-XXXX-XXXX" value={formData.euid} onChange={(e) => setFormData({ ...formData, euid: e.target.value })} autoFocus />
              )}
              {method === 'INVITE' && (
                <>
                  <InputField label="Full Name" icon={User} placeholder="John Doe" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                  <div className="grid grid-cols-2 gap-4">
                    <InputField label="Email" icon={Mail} placeholder="john@example.com" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                    <InputField label="Phone" icon={Phone} placeholder="+91..." value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
                  </div>
                </>
              )}
              {method === 'BULK' && (
                <div className="space-y-4">
                  <label className="block w-full h-32 border-2 border-dashed border-zinc-200 rounded-xl hover:border-zinc-300 hover:bg-zinc-50 transition-all cursor-pointer flex flex-col items-center justify-center">
                    <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
                    <FileUp size={24} className="text-zinc-400 mb-2" />
                    <span className="text-sm font-medium text-zinc-600">Click to upload CSV</span>
                  </label>
                  {formData.bulkData && (
                    <div className="p-3 bg-zinc-50 rounded-md border border-zinc-100 text-xs font-mono text-zinc-600 overflow-hidden text-ellipsis whitespace-nowrap">
                      File loaded: {formData.bulkData.length} bytes
                    </div>
                  )}
                  <div className="flex justify-center">
                    <a href="#" className="text-xs text-zinc-500 hover:text-zinc-900 underline flex items-center gap-1"><FileText size={12} /> Download Template</a>
                  </div>
                </div>
              )}
              {(method === 'EUID' || method === 'INVITE') && (
                <div className="grid grid-cols-2 gap-4">
                  <InputField label="Role/Designation" icon={Briefcase} placeholder="Software Engineer" value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })} />
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-zinc-900">Employment Type</label>
                    <select value={formData.employmentType} onChange={(e) => setFormData({ ...formData, employmentType: e.target.value as EmploymentType })} className="w-full h-10 rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-950 focus:ring-offset-2">
                      <option value="FULL_TIME">Full-Time</option>
                      <option value="PART_TIME">Part-Time</option>
                      <option value="CONTRACT">Contract</option>
                      <option value="CONSULTANT">Consultant</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            <button onClick={handleSubmit} className="w-full inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-zinc-900 text-zinc-50 hover:bg-zinc-900/90 h-11 px-8">
              {method === 'BULK' ? 'Verify & Upload' : method === 'EUID' ? 'Link Identity' : 'Send Invitation'} <ArrowRight size={16} className="ml-2" />
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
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

  if (typeof document === 'undefined') return null;

  return createPortal(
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
    </div>,
    document.body
  );
};

// --- Rate Organization Wizard ---
const RateOrganizationWizard = ({ orgId, orgName, onCancel, onUpdate }: { orgId: string, orgName: string, onCancel: () => void, onUpdate: (review: any) => void }) => {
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
  const [showOTP, setShowOTP] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = () => {
    setShowOTP(true);
  };

  const handleFinalVerify = () => {
    const newReview = {
      id: `R-${Math.random().toString(36).substr(2, 9)}`,
      orgId,
      orgName,
      ratings,
      feedback,
      isAnonymous,
      payoutOnTime,
      date: new Date().toISOString().split('T')[0]
    };
    onUpdate(newReview);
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

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 bg-black/80 z-[400] flex items-center justify-center p-4 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full overflow-hidden border border-zinc-200 animate-in zoom-in-95 duration-200">
        <div className="flex flex-col space-y-1.5 p-6 pb-4 border-b border-zinc-100">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-lg leading-none tracking-tight">Rate Organization</h3>
              <p className="text-sm text-zinc-500 mt-1">{orgName}</p>
            </div>
            <button onClick={onCancel} className="rounded-sm opacity-70 ring-offset-white transition-opacity hover:opacity-100 focus:outline-none hover:bg-zinc-100 p-2"><X size={18} /></button>
          </div>
        </div>

        {success ? (
          <div className="p-16 text-center space-y-4">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check size={32} />
            </div>
            <h3 className="text-xl font-semibold text-zinc-900">Review Submitted</h3>
            <p className="text-zinc-500 font-medium">Your feedback has been securely recorded.</p>
          </div>
        ) : showOTP ? (
          <div className="p-6">
            <OTPVerification onVerify={handleFinalVerify} onCancel={() => setShowOTP(false)} />
          </div>
        ) : (
          <>
            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-6">
              <div className="space-y-4">
                {ratingKeys.map(key => (
                  <div key={key} className="flex items-center justify-between gap-4 p-4 rounded-lg border border-zinc-100 bg-zinc-50/50">
                    <span className="text-sm font-medium text-zinc-700">{ratingLabels[key as string]}</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map(s => (
                        <button
                          key={s}
                          onClick={() => setRatings(prev => ({ ...prev, [key]: s }))}
                          className={`h-9 w-9 rounded-md text-sm font-medium transition-colors border ${s <= ratings[key] ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-500 border-zinc-200 hover:border-zinc-300'}`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-900">Institutional Feedback</label>
                <textarea
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Share your experience working here..."
                  className="flex min-h-[100px] w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => setPayoutOnTime(!payoutOnTime)}
                  className={`flex items-center justify-center gap-2 px-4 py-3 rounded-md border text-sm font-medium transition-all ${payoutOnTime ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-white border-zinc-200 text-zinc-500 hover:bg-zinc-50'}`}
                >
                  {payoutOnTime ? <Check size={16} /> : <X size={16} />}
                  Punctual Payouts
                </button>
                <button
                  onClick={() => setIsAnonymous(!isAnonymous)}
                  className={`flex items-center justify-center gap-2 px-4 py-3 rounded-md border text-sm font-medium transition-all ${isAnonymous ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-zinc-200 text-zinc-500 hover:bg-zinc-50'}`}
                >
                  {isAnonymous ? <EyeOff size={16} /> : <Eye size={16} />}
                  {isAnonymous ? 'Anonymous' : 'Public ID'}
                </button>
              </div>
            </div>

            <div className="p-6 border-t border-zinc-100 flex justify-end gap-3 bg-zinc-50/50">
              <button onClick={onCancel} className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-zinc-200 bg-white hover:bg-zinc-100 h-10 px-4 py-2 text-zinc-900">Discard</button>
              <button
                onClick={handleSubmit}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-zinc-900 text-zinc-50 hover:bg-zinc-900/90 h-10 px-4 py-2"
              >
                Submit Review
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
};

// --- Rate Employee Modal ---
const UnifiedReviewModal = ({ euid, empName, type: initialType, onCancel, onUpdate }: { euid: string, empName: string, type: ReviewType, onCancel: () => void, onUpdate: (review: any) => void }) => {
  const [type, setType] = useState<ReviewType>(initialType);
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
  const [showOTP, setShowOTP] = useState(false);
  const [success, setSuccess] = useState(false);

  // ... (Submission logic remains same)
  const handleSubmit = () => { setShowOTP(true); };
  const handleFinalVerify = () => {
    const newReview = { id: `REV-${Math.random().toString(36).substr(2, 9)}`, euid, empName, type, ratings, milestoneType: type === ReviewType.MILESTONE ? milestoneType : undefined, rehireEligible: type === ReviewType.EXIT ? rehireEligible : undefined, feedback, incident: type === ReviewType.INCIDENT ? { category: incidentCategory, severity, evidenceProvided } : undefined, status: VerificationStatus.VERIFIED, dateSubmitted: new Date().toISOString().split('T')[0] };
    onUpdate(newReview);
    setSuccess(true);
    setTimeout(() => onCancel(), 1500);
  };

  const ratingLabels: Record<string, string> = { attendance: 'Attendance', sopCompliance: 'SOP Compliance', workQuality: 'Work Quality', customerHandling: 'Customer Handling', integrity: 'Integrity' };

  const getHeaderStyle = () => {
    if (type === ReviewType.EXIT) return "border-rose-200 text-rose-700 bg-rose-50/50";
    if (type === ReviewType.INCIDENT) return "border-red-200 text-red-900 bg-red-50/50";
    return "border-zinc-100 text-zinc-900";
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-[400] flex items-center justify-center p-4 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className={`bg-white rounded-lg shadow-lg max-w-2xl w-full overflow-hidden border border-zinc-200 animate-in zoom-in-95 duration-200`}>
        <div className={`flex flex-col space-y-1.5 p-6 pb-4 border-b ${getHeaderStyle()}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-md ${type === ReviewType.EXIT ? 'bg-rose-100 text-rose-600' : type === ReviewType.INCIDENT ? 'bg-red-100 text-red-800' : 'bg-indigo-50 text-indigo-600'}`}>
                {type === ReviewType.EXIT ? <LogOut size={20} /> : type === ReviewType.INCIDENT ? <ShieldAlert size={20} /> : <ClipboardCheck size={20} />}
              </div>
              <div>
                <h3 className="font-semibold text-lg leading-none tracking-tight">
                  {type === ReviewType.EXIT ? 'Exit Clearance' : type === ReviewType.INCIDENT ? 'Incident Report' : 'Milestone Review'}
                </h3>
                <p className="text-sm opacity-70 mt-1">{empName} • <span className="font-mono text-xs">{euid}</span></p>
              </div>
            </div>
            <button onClick={onCancel} className="rounded-sm opacity-70 ring-offset-white transition-opacity hover:opacity-100 focus:outline-none hover:bg-black/5 p-2"><X size={18} /></button>
          </div>
        </div>

        {success ? (
          <div className="p-16 text-center space-y-4">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${type === ReviewType.EXIT ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'}`}>
              <Check size={32} />
            </div>
            <h3 className="text-xl font-semibold text-zinc-900">Record Saved</h3>
            <p className="text-zinc-500 font-medium">The review has been successfully submitted.</p>
          </div>
        ) : showOTP ? (
          <div className="p-6">
            <OTPVerification onVerify={handleFinalVerify} onCancel={() => setShowOTP(false)} />
          </div>
        ) : (
          <>
            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-6">
              {type === ReviewType.INCIDENT ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-zinc-900">Category</label>
                      <select value={incidentCategory} onChange={(e: any) => setIncidentCategory(e.target.value)} className="w-full h-10 rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-950">
                        <option value="THEFT">Theft</option>
                        <option value="FRAUD">Fraud</option>
                        <option value="HARASSMENT">Harassment</option>
                        <option value="ABSCONDING">Absconding</option>
                        <option value="BEHAVIORAL">Behavioral</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-zinc-900">Severity</label>
                      <select value={severity} onChange={(e: any) => setSeverity(e.target.value)} className="w-full h-10 rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-950">
                        <option value={IncidentSeverity.LOW}>Low</option>
                        <option value={IncidentSeverity.MEDIUM}>Medium</option>
                        <option value={IncidentSeverity.HIGH}>High</option>
                        <option value={IncidentSeverity.CRITICAL}>Critical</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-zinc-900">Description</label>
                      <textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Describe the incident..." className="flex min-h-[100px] w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 resize-none" />
                    </div>
                    <button onClick={() => setEvidenceProvided(!evidenceProvided)} className={`w-full p-4 rounded-lg border flex items-center gap-3 transition-colors ${evidenceProvided ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50'}`}>
                      <div className={`h-5 w-5 rounded border flex items-center justify-center ${evidenceProvided ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-zinc-300'}`}>{evidenceProvided && <Check size={14} />}</div>
                      <span className="text-sm font-medium">Forensic Evidence Attached</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {type === ReviewType.MILESTONE && (
                    <div className="space-y-3">
                      <label className="text-sm font-medium text-zinc-900">Review Category</label>
                      <div className="flex flex-wrap gap-2">
                        {Object.values(MilestoneType).map(m => (
                          <button key={m} onClick={() => setMilestoneType(m)} className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors border ${milestoneType === m ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'}`}>{m}</button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-3">
                    {Object.keys(ratings).map(key => (
                      <div key={key} className="flex items-center justify-between p-3 rounded-lg border border-zinc-100 bg-zinc-50/50">
                        <span className="text-sm font-medium text-zinc-700">{ratingLabels[key]}</span>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map(s => (
                            <button key={s} onClick={() => setRatings(prev => ({ ...prev, [key]: s }))} className={`h-8 w-8 rounded text-xs font-medium border transition-colors ${s <= (ratings as any)[key] ? (type === ReviewType.EXIT ? 'bg-rose-600 text-white border-rose-600' : 'bg-indigo-600 text-white border-indigo-600') : 'bg-white text-zinc-400 border-zinc-200 hover:border-zinc-300'}`}>{s}</button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {type === ReviewType.EXIT && (
                    <div className="p-4 bg-rose-50 rounded-lg border border-rose-100 space-y-3">
                      <div className="flex items-center gap-2 text-rose-800 font-medium text-sm"><AlertTriangle size={16} /> Exit Clearance Protocol</div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-rose-700">Rehire Eligibility</span>
                        <div className="flex bg-white rounded-md border border-rose-200 p-1">
                          {['YES', 'NO', 'CONDITIONAL'].map(opt => (
                            <button key={opt} onClick={() => setRehireEligible(opt as any)} className={`px-3 py-1 rounded text-[10px] font-bold transition-colors ${rehireEligible === opt ? 'bg-rose-100 text-rose-700' : 'text-zinc-500 hover:text-rose-600'}`}>{opt}</button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-zinc-900">Manager Comments</label>
                    <textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Summary of tenure..." className="flex min-h-[100px] w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 resize-none" />
                  </div>
                </>
              )}
            </div>

            <div className="p-6 border-t border-zinc-100 flex justify-end gap-3 bg-zinc-50/50">
              <button onClick={onCancel} className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-zinc-200 bg-white hover:bg-zinc-100 h-10 px-4 py-2 text-zinc-900">Dismiss</button>
              {type !== ReviewType.INCIDENT && (ratings.integrity < 3 || rehireEligible === 'NO') ? (
                <button onClick={() => { setType(ReviewType.INCIDENT); }} className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors bg-red-100 text-red-900 hover:bg-red-200 h-10 px-4 py-2 border border-red-200">Elevate to Incident <ArrowRight size={16} className="ml-2" /></button>
              ) : (
                <button
                  onClick={handleSubmit}
                  className={`inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 text-white ${type === ReviewType.EXIT ? 'bg-rose-600 hover:bg-rose-700' : type === ReviewType.INCIDENT ? 'bg-zinc-900 hover:bg-zinc-800' : 'bg-indigo-600 hover:bg-indigo-700'}`}
                >
                  {type === ReviewType.EXIT ? 'Finalize Exit' : type === ReviewType.INCIDENT ? 'Submit Incident' : 'Save Review'} <CheckCircle2 size={16} className="ml-2" />
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// --- View Containers (Screen-Fitted & High Contrast) ---


// --- Employee Onboarding Wizard ---

const EmployeeOnboardingWizard = ({ onComplete }: { onComplete: () => void }) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    emailVerified: false,
    pan: '',
    panVerified: false,
    showPanOTP: false,
    euid: '',
    aadhaarVerified: false,
    address: ''
  });
  const [loading, setLoading] = useState(false);

  const steps = [
    { title: 'Personal Details', icon: User, description: 'Basic information' },
    { title: 'Identity Check', icon: CreditCard, description: 'PAN verification' },
    { title: 'Verify Identity', icon: ShieldCheck, description: 'Aadhaar linking' },
    { title: 'Current Address', icon: MapPin, description: 'Location details' }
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
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-2xl space-y-4">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-2 text-zinc-900 font-semibold">
            <div className="h-8 w-8 bg-zinc-900 text-white flex items-center justify-center rounded-lg text-sm font-bold">{step}</div>
            <span>{steps[step - 1].title}</span>
          </div>
          <span className="text-sm text-zinc-500 font-medium">Step {step} of 4</span>
        </div>

        <Card className="border-zinc-200 shadow-sm bg-white overflow-hidden">
          {/* Progress Bar */}
          <div className="h-1 w-full bg-zinc-100 flex">
            {[1, 2, 3, 4].map(s => (
              <div key={s} className={`h-full flex-1 transition-all duration-500 ease-in-out ${s <= step ? 'bg-zinc-900' : 'bg-transparent'}`} />
            ))}
          </div>

          <div className="p-8">
            <div className="mb-8 text-center">
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-zinc-50 border border-zinc-100 mb-4">
                {React.createElement(steps[step - 1].icon, { size: 28, className: "text-zinc-700" })}
              </div>
              <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">{steps[step - 1].title}</h1>
              <p className="text-zinc-500 mt-2">{steps[step - 1].description}</p>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {step === 1 && (
                  <div className="space-y-5">
                    <div className="grid gap-2">
                      <label className="text-sm font-medium text-zinc-900">Full Name</label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                        <input
                          value={formData.fullName}
                          onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                          placeholder="Rahul Sharma"
                          className="flex h-10 w-full rounded-md border border-zinc-200 bg-white px-3 pl-10 py-2 text-sm placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50"
                        />
                      </div>
                    </div>
                    <div className="grid gap-2">
                      <label className="text-sm font-medium text-zinc-900">Email Address</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                        <input
                          value={formData.email}
                          onChange={e => setFormData({ ...formData, email: e.target.value })}
                          placeholder="rahul@example.com"
                          className="flex h-10 w-full rounded-md border border-zinc-200 bg-white px-3 pl-10 py-2 text-sm placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50"
                        />
                      </div>
                    </div>
                    <div className="grid gap-2">
                      <label className="text-sm font-medium text-zinc-900">Phone Number</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                        <input
                          value={formData.phone}
                          onChange={e => setFormData({ ...formData, phone: e.target.value })}
                          placeholder="+91 9876543210"
                          className="flex h-10 w-full rounded-md border border-zinc-200 bg-white px-3 pl-10 py-2 text-sm placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-6">
                    {!formData.panVerified ? (
                      formData.showPanOTP ? (
                        <div className="p-6 bg-zinc-50 rounded-lg border border-zinc-200 text-center space-y-4">
                          <p className="text-sm font-medium text-zinc-600">Enter simple OTP to verify PAN linkage</p>
                          <OTPVerification
                            onVerify={() => {
                              const generatedEuid = `EMP-${Math.floor(Math.random() * 9000) + 1000}-${Math.floor(Math.random() * 9000) + 1000}`;
                              setFormData({ ...formData, panVerified: true, showPanOTP: false, euid: generatedEuid });
                            }}
                            onCancel={() => setFormData({ ...formData, showPanOTP: false })}
                          />
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="grid gap-2">
                            <label className="text-sm font-medium text-zinc-900">Enter PAN Number</label>
                            <div className="relative">
                              <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                              <input
                                value={formData.pan}
                                onChange={(e) => setFormData({ ...formData, pan: e.target.value })}
                                placeholder="ABCDE1234F"
                                maxLength={10}
                                className="flex h-10 w-full rounded-md border border-zinc-200 bg-white px-3 pl-10 py-2 text-sm uppercase placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 font-mono"
                              />
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, showPanOTP: true })}
                            disabled={formData.pan.length < 10}
                            className="w-full inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-zinc-900 text-zinc-50 hover:bg-zinc-900/90 h-10 px-4 py-2"
                          >
                            Verify Identity
                          </button>
                        </div>
                      )
                    ) : (
                      <div className="p-6 bg-emerald-50/50 border border-emerald-100 rounded-lg text-center space-y-3 animate-in fade-in zoom-in duration-300">
                        <div className="h-10 w-10 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm"><Check size={20} strokeWidth={3} /></div>
                        <div>
                          <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest">Identity Verified</p>
                          <p className="text-xl font-bold text-zinc-900 tracking-tight mt-1">{formData.euid}</p>
                          <p className="text-zinc-500 text-xs mt-1">Permanent Employee ID Generated</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-6">
                    <div className="p-6 bg-white rounded-lg border border-zinc-200 shadow-sm text-center space-y-4">
                      <div className="h-12 w-12 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto"><ShieldCheck size={24} /></div>
                      <div>
                        <h4 className="font-semibold text-zinc-900">Secure Handshake</h4>
                        <p className="text-sm text-zinc-500 mt-1 max-w-xs mx-auto">Linking Aadhaar provides cryptographic verification and boosts your Trust Score.</p>
                      </div>
                      <button
                        onClick={() => setFormData({ ...formData, aadhaarVerified: true })}
                        className={`w-full inline-flex items-center justify-center rounded-md text-sm font-medium h-10 px-4 transition-all ${formData.aadhaarVerified ? 'bg-emerald-600 text-white shadow-sm' : 'bg-white text-zinc-900 border border-zinc-300 hover:bg-zinc-50'}`}
                      >
                        {formData.aadhaarVerified ? <><Check size={16} className="mr-2" /> Linked Successfully</> : 'Link via Digilocker'}
                      </button>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-4">
                    <div className="grid gap-2">
                      <label className="text-sm font-medium text-zinc-900">Confirm Current Address</label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                        <input
                          value={formData.address}
                          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                          placeholder="B-12, Green Park, New Delhi"
                          className="flex h-10 w-full rounded-md border border-zinc-200 bg-white px-3 pl-10 py-2 text-sm placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="mt-8 flex justify-between items-center pt-6 border-t border-zinc-100">
              <button
                onClick={() => step > 1 && setStep(step - 1)}
                className={`text-sm font-medium text-zinc-500 hover:text-zinc-900 transition-colors ${step === 1 ? 'invisible' : ''}`}
              >
                Back
              </button>
              <button
                onClick={handleNext}
                disabled={loading || (step === 1 && (!formData.fullName || !formData.email || !formData.phone)) || (step === 2 && !formData.panVerified)}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-zinc-900 text-zinc-50 hover:bg-zinc-900/90 h-10 px-8 py-2 min-w-[140px]"
              >
                {loading ? <Activity className="animate-spin mr-2" size={16} /> : null}
                {step === 4 ? 'Finish Setup' : 'Next Step'}
                {!loading && step !== 4 && <ArrowRight size={16} className="ml-2" />}
              </button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};


// --- Main Employee Dashboard ---

const EmployeeDashboard = ({ emp, reviews, orgs, tickets, onCreateTicket }: {
  emp: EmployeeProfile,
  reviews: EmployerReview[],
  orgs: Organization[],
  tickets: SupportTicket[],
  onCreateTicket: (type: SupportTicketType, reason: string) => void
}) => {
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [showOrgRateWizard, setShowOrgRateWizard] = useState<{ id: string, name: string } | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  // Get current active org for alert logic
  const activeOrgRecord = reviews.find(r => !r.endDate);
  const activeOrg = activeOrgRecord ? orgs.find(o => o.id === activeOrgRecord.orgId) : null;
  const isOrphaned = emp.status === EmploymentLinkStatus.ORPHANED_CLOSED || emp.status === EmploymentLinkStatus.ORPHANED_SUPPORT;

  const pendingReleaseTicket = tickets.find(t => t.requesterId === emp.id && t.type === SupportTicketType.RELEASE_REQUEST && t.status === TicketStatus.OPEN);

  // Group reviews by OrgId for consolidated view
  const groupedReviews = useMemo<Record<string, EmployerReview[]>>(() => {
    const groups: Record<string, EmployerReview[]> = {};
    reviews.forEach(rev => {
      if (!groups[rev.orgId]) groups[rev.orgId] = [];
      groups[rev.orgId].push(rev);
    });
    // Sort reviews within groups by date
    Object.keys(groups).forEach(id => {
      groups[id].sort((a, b) => new Date(b.dateSubmitted).getTime() - new Date(a.dateSubmitted).getTime());
    });
    return groups;
  }, [reviews]);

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
                    * {margin: 0; padding: 0; box-sizing: border-box; }
                    body {font-family: 'Inter', 'Segoe UI', Arial, sans-serif; background: #000000; color: #18181b; line-height: 1.5; padding: 40px; display: flex; justify-content: center; }

                    .resume-container { background: #ffffff; max-width: 850px; width: 100%; margin: 0 auto; box-shadow: 0 0 50px rgba(0,0,0,0.5); min-height: 1100px; padding: 0; overflow: hidden; }

                    .resume-header {background: #ffffff; color: #18181b; padding: 60px 60px 40px; border-bottom: 1px solid #e4e4e7; margin-bottom: 40px; }
                    .name {font-size: 32px; font-weight: 700; letter-spacing: -0.5px; margin-bottom: 4px; color: #09090b; }
                    .title {font-size: 16px; font-weight: 500; color: #52525b; margin-bottom: 16px; }
                    .contact-row {display: flex; flex-wrap: wrap; gap: 20px; font-size: 13px; color: #52525b; margin-bottom: 16px; }
                    .contact-item {display: flex; align-items: center; gap: 6px; }
                    .trust-badge {display: inline-flex; align-items: center; gap: 8px; background: #f0fdf4; color: #15803d; padding: 8px 16px; border-radius: 6px; font-size: 12px; font-weight: 600; border: 1px solid #bbf7d0; }
                    
                    .resume-body {padding: 0 60px 60px; }
                    .section {margin-bottom: 40px; }
                    .section-title {font-size: 12px; font-weight: 700; color: #71717a; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 16px; border-bottom: 1px solid #f4f4f5; padding-bottom: 8px; }

                    .summary {font-size: 14px; color: #3f3f46; line-height: 1.7; }

                    .skills-container {display: flex; flex-wrap: wrap; gap: 8px; }
                    .skill-tag {background: #f4f4f5; color: #18181b; padding: 6px 12px; border-radius: 6px; font-size: 12px; font-weight: 500; border: 1px solid #e4e4e7; }

                    .experience-item {margin-bottom: 24px; }
                    .exp-header {display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px; }
                    .exp-role {font-size: 16px; font-weight: 600; color: #09090b; }
                    .exp-company {font-size: 14px; color: #52525b; font-weight: 500; }
                    .exp-date {font-size: 12px; color: #71717a; font-family: monospace; }
                    .exp-ratings {display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0; }
                    .rating-pill {display: flex; align-items: center; gap: 4px; background: #f0f9ff; color: #0369a1; padding: 4px 10px; border-radius: 4px; font-size: 11px; font-weight: 500; border: 1px solid #bae6fd; }
                    .exp-feedback {font-size: 13px; color: #52525b; font-style: italic; margin-top: 8px; padding-left: 12px; border-left: 2px solid #e4e4e7; }

                    .identity-grid {display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
                    .id-card {background: #fafafa; padding: 16px; border-radius: 8px; border: 1px solid #e4e4e7; }
                    .id-label {font-size: 10px; color: #71717a; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600; margin-bottom: 4px; }
                    .id-value {font-size: 14px; font-weight: 600; color: #09090b; margin-bottom: 4px; }
                    .id-status {font-size: 10px; font-weight: 600; }
                    .id-status.verified {color: #16a34a; }
                    .id-status.pending {color: #d97706; }

                    .resume-footer {margin-top: 60px; padding-top: 20px; border-top: 1px solid #e4e4e7; text-align: center; color: #a1a1aa; font-size: 11px; }
                  </style>
                </head>
                <body>
                  <div class="resume-container">
                    <div class="resume-header">
                      <div class="name">${emp.fullName}</div>
                      <div class="title">${reviews[0]?.role || 'Professional'}</div>
                      <div class="contact-row">
                        <div class="contact-item">📧 ${emp.email}</div>
                        <div class="contact-item">📱 ${emp.phone}</div>
                        <div class="contact-item">📍 ${emp.currentAddress.city}, ${emp.currentAddress.state}</div>
                      </div>
                      <div class="trust-badge">
                        Verified Professional • Trust Score: ${emp.overallRating.toFixed(1)}/5.0
                      </div>
                    </div>

                    <div class="resume-body">
                      <div class="section">
                        <div class="section-title">Professional Summary</div>
                        <div class="summary">${emp.summary}</div>
                      </div>

                      <div class="section">
                        <div class="section-title">Work Experience</div>
                        ${reviews.map(rev => `
                <div class="experience-item">
                  <div class="exp-header">
                    <div>
                      <div class="exp-role">${rev.role}</div>
                      <div class="exp-company">${rev.orgName} ${rev.orgVerified ? '✓' : ''}</div>
                    </div>
                    <div class="exp-date">${formatDate(rev.startDate)} - ${rev.endDate ? formatDate(rev.endDate) : 'Present'}</div>
                  </div>
                  <div class="exp-ratings">
                    <span class="rating-pill">Performance: ${rev.ratings.workQuality}/5</span>
                    <span class="rating-pill">Integrity: ${rev.ratings.integrity}/5</span>
                  </div>
                  <div class="exp-feedback">"${rev.feedback}"</div>
                </div>
              `).join('')}
                      </div>

                      <div class="section">
                        <div class="section-title">Verified Credentials</div>
                        <div class="identity-grid">
                          <div class="id-card">
                            <div class="id-label">PAN Verification</div>
                            <div class="id-status ${emp.panVerified ? 'verified' : 'pending'}">${emp.panVerified ? 'Verified' : 'Pending'}</div>
                          </div>
                          <div class="id-card">
                            <div class="id-label">Aadhaar Link</div>
                            <div class="id-status ${emp.aadhaarVerified ? 'verified' : 'pending'}">${emp.aadhaarVerified ? 'Verified' : 'Pending'}</div>
                          </div>
                          <div class="id-card">
                            <div class="id-label">Address Check</div>
                            <div class="id-status ${emp.addressVerified ? 'verified' : 'pending'}">${emp.addressVerified ? 'Verified' : 'Pending'}</div>
                          </div>
                        </div>
                      </div>
                    </div>

                      <div class="resume-footer" style="margin-top: 60px; padding: 0; border-radius: 12px; overflow: hidden;">
                        <div style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 25%, #d946ef 50%, #ec4899 75%, #f43f5e 100%); padding: 32px 40px; display: flex; justify-content: space-between; align-items: center;">
                          <div style="text-align: left;">
                            <div style="font-weight: 900; color: #ffffff; font-size: 22px; letter-spacing: -0.5px; margin-bottom: 4px; text-shadow: 0 2px 10px rgba(0,0,0,0.2);">TRUSTLINK</div>
                            <div style="font-size: 11px; color: rgba(255,255,255,0.85); font-weight: 500;">India's First Verified Employment Ledger</div>
                          </div>
                          <div style="text-align: center;">
                            <div style="display: inline-flex; align-items: center; gap: 8px; background: rgba(255,255,255,0.15); backdrop-filter: blur(10px); padding: 10px 20px; border-radius: 50px; border: 1px solid rgba(255,255,255,0.25);">
                              <div style="height: 8px; width: 8px; background: #4ade80; border-radius: 50%; box-shadow: 0 0 10px #4ade80;"></div>
                              <span style="color: #fff; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;">Verified Profile</span>
                            </div>
                          </div>
                          <div style="text-align: center;">
                            <div style="font-size: 10px; color: rgba(255,255,255,0.7); margin-bottom: 4px; text-transform: uppercase; letter-spacing: 1px;">Powered by</div>
                            <img src="/images/logo.png" alt="cyepro" style="height: 40px; margin-top: 4px;" />
                          </div>
                        </div>
                        <div style="background: #18181b; padding: 16px 40px; display: flex; justify-content: space-between; align-items: center;">
                          <div style="font-size: 10px; color: #71717a;">Generated on ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                          <div style="display: flex; gap: 16px; align-items: center;">
                            <span style="font-size: 10px; color: #52525b;">🔒 Tamper-Proof</span>
                            <span style="font-size: 10px; color: #52525b;">✓ Blockchain Anchored</span>
                            <span style="font-size: 10px; color: #52525b;">🇮🇳 Made in India</span>
                          </div>
                        </div>
                      </div>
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
    <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-8 rounded-xl border border-zinc-200 shadow-sm">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">My Profile</h2>
          <p className="text-zinc-500 font-medium text-sm">Your verified work history and credentials</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setShowNotifications(true)} className="relative p-2.5 bg-white border border-zinc-200 rounded-lg text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 transition-all shadow-sm">
            <Bell size={20} />
            <span className="absolute top-2 right-2 h-2 w-2 bg-rose-500 rounded-full border-2 border-white" />
          </button>
          <button onClick={generateResume} className="px-4 py-2 bg-zinc-900 text-white rounded-md text-sm font-medium hover:bg-zinc-800 transition-all flex items-center gap-2 shadow-sm">
            <FileText size={16} /> Generate Resume
          </button>
          <button onClick={() => setShowSettings(true)} className="px-4 py-2 bg-white border border-zinc-200 text-zinc-700 rounded-md text-sm font-medium hover:bg-zinc-50 transition-all shadow-sm">Settings</button>
        </div>
      </div>

      {/* Org Lifecycle Alerts */}
      {activeOrg && activeOrg.status !== OrgStatus.ACTIVE && (
        <div className={`p-6 rounded-lg border flex items-center justify-between shadow-sm ${activeOrg.status === OrgStatus.BANNED ? 'bg-rose-50 border-rose-200' : 'bg-amber-50 border-amber-200'}`}>
          <div className="flex items-center gap-4">
            <div className={`p-2 rounded-lg ${activeOrg.status === OrgStatus.BANNED ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'}`}>
              {activeOrg.status === OrgStatus.BANNED ? <ShieldAlert size={20} /> : <AlertTriangle size={20} />}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-zinc-900">Organization {activeOrg.status === OrgStatus.BANNED ? 'Removed' : 'Closing'}</h3>
              <p className={`text-sm ${activeOrg.status === OrgStatus.BANNED ? 'text-rose-700' : 'text-amber-700'}`}>
                {activeOrg.status === OrgStatus.BANNED
                  ? "Your organization has been removed for policy violations. You are now eligible for a support-backed transfer."
                  : "Your organization is ceasing operations. Your records will remain portable and verified."}
              </p>
            </div>
          </div>
          {activeOrg.status === OrgStatus.BANNED && (
            <button
              onClick={() => onCreateTicket(SupportTicketType.RELEASE_REQUEST, `Release from Banned Org: ${activeOrg.name}`)}
              disabled={!!pendingReleaseTicket}
              className="px-4 py-2 bg-rose-600 text-white rounded-md text-xs font-semibold hover:bg-rose-700 transition-all"
            >
              {pendingReleaseTicket ? 'Request Pending' : 'Request Release'}
            </button>
          )}
        </div>
      )}

      {isOrphaned && (
        <div className="p-6 bg-indigo-50 border border-indigo-100 rounded-lg flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg"><UserCheck size={20} /></div>
            <div>
              <h3 className="text-lg font-semibold text-zinc-900">Status: Transferable</h3>
              <p className="text-sm text-indigo-700">You have been safely released. New employers can now anchor your identity.</p>
            </div>
          </div>
          <Badge variant="green" className="text-xs">Verified Orphan</Badge>
        </div>
      )}

      {/* Notifications Drawer */}
      <AnimatePresence>
        {showNotifications && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowNotifications(false)} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[400]" />
            <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 200 }} className="fixed top-0 right-0 h-full w-full max-w-sm bg-white border-l border-zinc-200 shadow-2xl z-[401] overflow-hidden flex flex-col">
              <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-zinc-900">Notifications</h3>
                <button onClick={() => setShowNotifications(false)} className="p-2 hover:bg-zinc-100 rounded-full transition-all text-zinc-500"><X size={20} /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-zinc-50/50">
                {[
                  { title: 'Identity Verified', message: 'Your Aadhaar secure handshake was successful.', type: 'SUCCESS', date: '2 mins ago' },
                  { title: 'New Milestone Review', message: 'Advaith Hyundai added a Promotion milestone.', type: 'INFO', date: 'Yesterday' },
                  { title: 'Trust Score Update', message: 'Your score increased to 4.8 after verification.', type: 'INFO', date: '2 days ago' }
                ].map((n, i) => (
                  <div key={i} className="p-4 bg-white border border-zinc-200 rounded-lg shadow-sm hover:border-zinc-300 transition-all">
                    <div className="flex justify-between items-start mb-1">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${n.type === 'SUCCESS' ? 'bg-emerald-50 text-emerald-600' : 'bg-indigo-50 text-indigo-600'}`}>{n.type}</span>
                      <span className="text-[10px] font-medium text-zinc-400">{n.date}</span>
                    </div>
                    <h4 className="text-sm font-semibold text-zinc-900 mb-0.5">{n.title}</h4>
                    <p className="text-xs text-zinc-500">{n.message}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Identity Anchor Card */}
        <div className="p-6 bg-zinc-900 text-white rounded-xl shadow-sm border border-zinc-800 flex flex-col justify-between relative overflow-hidden h-[220px] group">
          <div className="absolute top-0 right-0 p-8 opacity-5 transition-transform group-hover:scale-110 duration-700"><Fingerprint size={120} /></div>
          <div>
            <p className="text-xs font-medium text-zinc-400 uppercase tracking-widest mb-4">Employee ID</p>
            <h4 className="text-3xl font-mono font-bold tracking-tight text-white">{emp.euid.split('-')[0]}-{emp.euid.split('-')[1]}</h4>
            <h4 className="text-3xl font-mono font-bold tracking-tight text-zinc-500 mt-1">{emp.euid.split('-')[2]}</h4>
          </div>
          <button onClick={() => { navigator.clipboard.writeText(emp.euid); alert('Employee ID copied to clipboard!'); }} className="mt-4 py-2 px-4 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all self-start flex items-center gap-2">
            <Copy size={12} /> Copy ID
          </button>
        </div>

        {/* Trust Stack Card */}
        <div className="p-6 bg-white rounded-xl shadow-sm border border-zinc-200 flex flex-col justify-between h-[220px]">
          <p className="text-xs font-medium text-zinc-500 uppercase tracking-widest mb-4">Trust Stack</p>
          <div className="space-y-3 flex-1">
            {['PAN Identity Linked', 'Aadhaar Handshake', 'Address Verified'].map((it, i) => (
              <div key={i} className="flex justify-between items-center p-2 rounded-lg bg-zinc-50 border border-zinc-100">
                <span className="text-xs font-medium text-zinc-700">{it}</span>
                <CheckCircle2 size={16} className="text-emerald-500" />
              </div>
            ))}
          </div>
        </div>

        {/* Live Trust Score Card */}
        <div className="p-6 bg-indigo-600 text-white rounded-xl shadow-sm border border-indigo-500 flex flex-col justify-between h-[220px] relative overflow-hidden">
          <div className="absolute -right-4 -bottom-4 opacity-10"><ShieldCheck size={140} /></div>
          <div>
            <p className="text-xs font-medium text-indigo-200 uppercase tracking-widest mb-1">Live Trust Score</p>
            <p className="text-6xl font-bold tracking-tighter">{emp.overallRating.toFixed(1)}</p>
          </div>
          <button onClick={() => setShowAnalysis(true)} className="mt-4 w-full py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg text-xs font-semibold uppercase tracking-wider backdrop-blur-sm transition-all">
            View Analysis
          </button>
        </div>
      </div>

      <div className="space-y-8">
        {/* Show Exit Rating option only if there's an exit review pending */}
        {reviews.some(r => r.type === ReviewType.EXIT && r.endDate) ? (
          <div className="p-6 bg-indigo-50/50 border border-indigo-100 rounded-xl flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-6">
              <div className="p-4 bg-white rounded-lg shadow-sm border border-indigo-100 text-indigo-600"><Star size={24} /></div>
              <div><h3 className="text-lg font-bold text-zinc-900">Rate Your Organization</h3><p className="text-sm text-zinc-500">Share your exit experience and help build trust in the network.</p></div>
            </div>
            <button onClick={() => setShowOrgRateWizard({ id: 'org-1', name: 'Advaith Hyundai' })} className="px-6 py-2.5 bg-zinc-900 text-white rounded-lg text-sm font-medium hover:bg-zinc-800 transition-all shadow-sm">Rate Now</button>
          </div>
        ) : (
          <div className="p-6 bg-emerald-50/50 border border-emerald-100 rounded-xl flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-6">
              <div className="p-4 bg-white rounded-lg shadow-sm border border-emerald-100 text-emerald-600"><CheckCircle2 size={24} /></div>
              <div><h3 className="text-lg font-bold text-zinc-900">You're All Set!</h3><p className="text-sm text-zinc-500">You can rate your organization when you exit. Keep building your trust score!</p></div>
            </div>
          </div>
        )}

        {selectedOrgId && <OrgProfileModal org={MOCK_ORGS.find(o => o.id === selectedOrgId)!} onClose={() => setSelectedOrgId(null)} />}
        {showOrgRateWizard && (
          <RateOrganizationWizard
            orgId={showOrgRateWizard.id}
            orgName={showOrgRateWizard.name}
            onCancel={() => setShowOrgRateWizard(null)}
            onUpdate={(rev) => {
              // In a real app, this would update organization reviews
              console.log("Org Review Submitted:", rev);
            }}
          />
        )}
        {showSettings && <SettingsModal emp={emp} onClose={() => setShowSettings(false)} />}
        {showAnalysis && <TrustScoreAnalysisModal emp={emp} reviews={reviews} onClose={() => setShowAnalysis(false)} />}

        <div className="space-y-6">
          <h4 className="text-sm font-semibold text-zinc-500 uppercase tracking-wider px-1">Experience Ledger</h4>
          <div className="grid grid-cols-1 gap-4">
            {Object.entries(groupedReviews).map(([orgId, orgReviews]) => (
              <CareerCard key={orgId} orgId={orgId} reviews={orgReviews as EmployerReview[]} onOrgClick={setSelectedOrgId} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const VerifierDashboard = () => {
  const [activeQueue, setActiveQueue] = useState<'PENDING' | 'DISPUTED' | 'VERIFIED'>('PENDING');

  const queueItems = activeQueue === 'DISPUTED' ? [
    { id: 'D-001', subject: 'Rahul Sharma', org: 'Advaith Hyundai', reason: 'Disputed Exit Reason', date: '1h ago', status: 'CRITICAL' }
  ] : [
    { id: 'V-101', subject: 'Rahul Sharma', org: 'Advaith Hyundai', reason: 'Identity Handshake', date: '2h ago', status: 'NORMAL' },
    { id: 'V-102', subject: 'Sneha Patil', org: 'Tata Motors', reason: 'Milestone Auto-Verify', date: '4h ago', status: 'NORMAL' }
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">Verification Hub</h2>
          <p className="text-sm font-medium text-zinc-500">Protocol Auditor Role • System Active</p>
        </div>
        <div className="flex bg-zinc-100 rounded-lg p-1">
          {['PENDING', 'DISPUTED', 'VERIFIED'].map((q: any) => (
            <button key={q} onClick={() => setActiveQueue(q)} className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${activeQueue === q ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-900'}`}>
              {q}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {queueItems.map((item, i) => (
          <Card key={item.id} className="p-6 border-zinc-200 shadow-sm hover:border-zinc-300 transition-all bg-white">
            <div className="flex justify-between items-start">
              <div className="flex gap-4">
                <div className={`h-12 w-12 rounded-lg flex items-center justify-center font-bold text-lg ${item.status === 'CRITICAL' ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-zinc-50 text-zinc-600 border border-zinc-100'}`}>
                  {item.subject[0]}
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="text-base font-semibold text-zinc-900">{item.reason}</h4>
                    {item.status === 'CRITICAL' && <Badge variant="red" className="animate-pulse">URGENT DISPUTE</Badge>}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-zinc-500 font-medium">
                    <span>{item.subject}</span>
                    <span className="text-zinc-300">•</span>
                    <span>{item.org}</span>
                    <span className="text-zinc-300">•</span>
                    <span>{item.date}</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button className="px-4 py-2 bg-indigo-600 text-white rounded-md text-xs font-medium hover:bg-indigo-700 transition-all shadow-sm">Detailed Audit</button>
                <button className="px-4 py-2 bg-white border border-zinc-200 text-zinc-700 rounded-md text-xs font-medium hover:bg-zinc-50 transition-all">Assign</button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

const SupportDashboard = ({ tickets, onAction }: { tickets: SupportTicket[], onAction: (id: string, action: 'APPROVE' | 'REJECT', comment: string) => void }) => {
  const [filter, setFilter] = useState<TicketStatus | 'ALL'>('ALL');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTickets = tickets.filter(t =>
    (filter === 'ALL' || t.status === filter) &&
    (t.subjectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.reason.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const selectedTicket = tickets.find(t => t.id === selectedTicketId) || filteredTickets[0];

  useEffect(() => {
    if (!selectedTicketId && filteredTickets.length > 0) {
      setSelectedTicketId(filteredTickets[0].id);
    }
  }, [filter, tickets, selectedTicketId]); // Auto-select first if none selected

  return (
    <div className="h-[calc(100vh-8rem)] flex rounded-2xl border border-zinc-200 bg-white overflow-hidden shadow-sm animate-in fade-in duration-500">
      {/* Left Sidebar: List */}
      <div className="w-full md:w-[380px] border-r border-zinc-200 flex flex-col bg-white">
        <div className="p-4 border-b border-zinc-100 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-zinc-900 tracking-tight">Support Inbox</h2>
            <div className="flex items-center gap-1">
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">{filteredTickets.length}</span>
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={14} />
            <input
              type="text"
              placeholder="Search ticket or user..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-zinc-400"
            />
          </div>
          <div className="flex bg-zinc-100/80 p-1 rounded-lg">
            {['ALL', 'OPEN', 'CLOSED'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f === 'CLOSED' ? TicketStatus.APPROVED : f === 'OPEN' ? TicketStatus.OPEN : 'ALL' as any)}
                className={`flex-1 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${(filter === 'ALL' && f === 'ALL') || (filter === TicketStatus.OPEN && f === 'OPEN') || (filter === TicketStatus.APPROVED && f === 'CLOSED')
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-700'
                  }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {filteredTickets.map(ticket => (
            <div
              key={ticket.id}
              onClick={() => setSelectedTicketId(ticket.id)}
              className={`p-4 border-b border-zinc-50 cursor-pointer transition-all hover:bg-zinc-50/80 ${selectedTicketId === ticket.id ? 'bg-indigo-50/40 border-l-2 border-l-indigo-500' : 'border-l-2 border-l-transparent'}`}
            >
              <div className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-2">
                  {ticket.status === TicketStatus.OPEN && <div className="h-2 w-2 rounded-full bg-indigo-500" />}
                  <span className={`text-xs font-mono font-medium ${selectedTicketId === ticket.id ? 'text-indigo-700' : 'text-zinc-500'}`}>{ticket.id}</span>
                </div>
                <span className="text-[10px] text-zinc-400 font-medium">{new Date(ticket.createdAt).toLocaleDateString()}</span>
              </div>
              <h4 className={`text-sm font-semibold mb-1 truncate ${selectedTicketId === ticket.id ? 'text-zinc-900' : 'text-zinc-700'}`}>{ticket.type.replace(/_/g, ' ')}</h4>
              <div className="flex items-center justify-between">
                <p className="text-xs text-zinc-500 truncate max-w-[180px]">{ticket.subjectName}</p>
                <Badge variant={ticket.priority === 'CRITICAL' ? 'red' : 'gray'} className="text-[10px] py-0 px-1.5 h-5">{ticket.priority}</Badge>
              </div>
            </div>
          ))}
          {filteredTickets.length === 0 && (
            <div className="p-8 text-center text-zinc-400 text-sm">No tickets found</div>
          )}
        </div>
      </div>

      {/* Right Panel: Details */}
      {selectedTicket ? (
        <div className="flex-1 flex flex-col bg-zinc-50/30">
          {/* Detail Header */}
          <div className="h-16 px-6 border-b border-zinc-200 flex items-center justify-between bg-white">
            <div>
              <h3 className="text-base font-bold text-zinc-900">{selectedTicket.type.replace(/_/g, ' ')}</h3>
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <span>Requested by <span className="font-medium text-zinc-900">{selectedTicket.requesterName}</span></span>
                <span>•</span>
                <span>{new Date(selectedTicket.createdAt).toLocaleString()}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <Badge variant={selectedTicket.status === TicketStatus.OPEN ? 'indigo' : selectedTicket.status === TicketStatus.APPROVED ? 'green' : 'red'}>
                {selectedTicket.status}
              </Badge>
              <button className="p-2 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 rounded-md transition-colors"><MoreHorizontal size={18} /></button>
            </div>
          </div>

          {/* Content & Activity */}
          <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 custom-scrollbar">
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-zinc-900 uppercase tracking-wider">Request Context</h4>
              <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
                <p className="text-sm text-zinc-700 leading-relaxed italic">"{selectedTicket.reason}"</p>

                <div className="mt-6 pt-6 border-t border-zinc-100">
                  <h5 className="text-xs font-semibold text-zinc-500 mb-3">SUBMITTED EVIDENCE</h5>
                  <div className="flex flex-wrap gap-3">
                    {selectedTicket.evidence.map((ev, i) => (
                      <div key={i} className="group cursor-pointer flex items-center gap-3 p-3 bg-zinc-50 border border-zinc-200 rounded-lg hover:border-indigo-300 hover:bg-indigo-50/30 transition-all">
                        <div className="h-8 w-8 rounded-md bg-white border border-zinc-200 flex items-center justify-center text-indigo-600 shadow-sm">
                          <FileText size={16} />
                        </div>
                        <div className="text-xs">
                          <p className="font-medium text-zinc-700 group-hover:text-indigo-700 truncate max-w-[150px]">{ev}</p>
                          <p className="text-zinc-400">PDF Document</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {selectedTicket.status !== TicketStatus.OPEN && (
              <div className="bg-zinc-50 p-4 rounded-lg border border-zinc-200 text-center text-sm text-zinc-500">
                This ticket has been marked as <span className="font-bold">{selectedTicket.status}</span>. Thread is read-only.
              </div>
            )}
          </div>

          {/* Action Bar */}
          {selectedTicket.status === TicketStatus.OPEN && (
            <div className="p-4 bg-white border-t border-zinc-200 flex items-center justify-between gap-4">
              <div className="flex-1 relative">
                <input type="text" placeholder="Add an internal note..." className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-zinc-300 transition-all" />
              </div>
              <div className="flex gap-3">
                <button onClick={() => onAction(selectedTicket.id, 'REJECT', 'Reason: Insufficient evidence provided.')} className="px-5 py-2.5 rounded-lg border border-zinc-200 text-zinc-700 font-medium text-sm hover:bg-zinc-50 hover:text-zinc-900 transition-all">Reject</button>
                <button onClick={() => onAction(selectedTicket.id, 'APPROVE', 'Verified and approved.')} className="px-5 py-2.5 rounded-lg bg-zinc-900 text-white font-medium text-sm hover:bg-zinc-800 shadow-lg shadow-zinc-900/10 transition-all">Approve Request</button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center bg-zinc-50/50 text-zinc-400 p-8">
          <div className="h-16 w-16 bg-zinc-100 rounded-full flex items-center justify-center mb-4"><Ticket size={32} className="opacity-50" /></div>
          <p className="text-sm font-medium">Select a ticket from the list to view details</p>
        </div>
      )}
    </div>
  );
};

const AuditorView = ({ employees, tickets }: { employees: EmployeeProfile[], tickets: SupportTicket[] }) => {
  const meanScore = useMemo(() => {
    if (employees.length === 0) return '0.00';
    const sum = employees.reduce((acc, curr) => acc + curr.overallRating, 0);
    return (sum / employees.length).toFixed(2);
  }, [employees]);

  const activeDisputes = tickets.filter(t => t.status === TicketStatus.OPEN).length;

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto">
      <div className="bg-white p-8 rounded-xl border border-zinc-200 shadow-sm">
        <h2 className="text-2xl font-bold text-zinc-900 tracking-tight mb-6">System Health Monitor</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { label: 'Verified Records', value: employees.length.toString(), trend: '+5%', color: 'indigo' },
            { label: 'Pending Support', value: activeDisputes.toString(), trend: '-2%', color: 'rose' },
            { label: 'Network Trust Avg', value: meanScore, trend: '+0.1', color: 'emerald' },
            { label: 'Security Health', value: '100%', trend: 'Steady', color: 'zinc' }
          ].map((stat, i) => (
            <div key={i} className="p-4 rounded-lg bg-zinc-50 border border-zinc-100">
              <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-1">{stat.label}</p>
              <div className="flex items-end gap-2">
                <p className="text-2xl font-bold text-zinc-900">{stat.value}</p>
                <span className={`text-xs font-medium ${stat.trend.startsWith('+') ? 'text-emerald-600' : stat.trend.startsWith('-') ? 'text-rose-600' : 'text-zinc-400'}`}>{stat.trend}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-zinc-500 uppercase tracking-wider px-1">Live Protocol Log</h4>
        <div className="bg-zinc-900 rounded-xl p-6 font-mono text-xs text-zinc-300 space-y-2 max-h-[400px] overflow-auto custom-scrollbar border border-zinc-800 shadow-inner">
          <p><span className="text-zinc-500">[{new Date().toISOString().slice(0, 19).replace('T', ' ')}]</span> <span className="text-emerald-400">SUCCESS</span> ID Verified for EMP-992-001</p>
          <p><span className="text-zinc-500">[{new Date().toISOString().slice(0, 19).replace('T', ' ')}]</span> <span className="text-indigo-400">INFO</span> New employee ID generated after mobile verification.</p>
          <p><span className="text-zinc-500">[{new Date().toISOString().slice(0, 19).replace('T', ' ')}]</span> <span className="text-indigo-400">INFO</span> Bulk onboarding batch #821 completed: 12 members added.</p>
          <p><span className="text-zinc-500">[{new Date().toISOString().slice(0, 19).replace('T', ' ')}]</span> <span className="text-rose-400">ALERT</span> System security keys rotated.</p>
          <p className="animate-pulse"><span className="text-zinc-500">[{new Date().toISOString().slice(0, 19).replace('T', ' ')}]</span> <span className="text-indigo-400">INFO</span> Monitoring for new verification signals...</p>
        </div>
      </div>
    </div>
  );
};

// --- AI Insights Report Modal ---
const AIInsightsReportModal = ({
  onClose,
  roster = MOCK_ROSTER,
  currentOrg = MOCK_ORGS[0],
  allOrgs = MOCK_ORGS
}: {
  onClose: () => void;
  roster?: RosterEmployee[];
  currentOrg?: Organization;
  allOrgs?: Organization[];
}) => {
  const [activeSection, setActiveSection] = useState<'overview' | 'attrition' | 'benchmark' | 'recommendations'>('overview');

  // Compute dynamic attrition risk
  const attritionRiskEmployees = useMemo(() => {
    const activeEmployees = roster.filter(e => e.status === EmploymentLinkStatus.VERIFIED_ACTIVE);
    const atRisk = activeEmployees.filter(e => e.averageScore < 3.5);

    return atRisk.map(emp => ({
      name: emp.fullName,
      role: emp.role,
      riskScore: Math.round((5 - emp.averageScore) / 5 * 100),
      reason: emp.averageScore < 2.5 ? 'Critical engagement level' :
        emp.averageScore < 3.0 ? 'Declining engagement' : 'Low feedback scores',
      trend: 'down' as const,
      avatar: emp.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    })).sort((a, b) => b.riskScore - a.riskScore);
  }, [roster]);

  // Compute dynamic benchmarks
  const benchmarkData = useMemo(() => {
    const activeEmployees = roster.filter(e => e.status === EmploymentLinkStatus.VERIFIED_ACTIVE);
    const avgScore = activeEmployees.length > 0
      ? activeEmployees.reduce((sum, e) => sum + e.averageScore, 0) / activeEmployees.length
      : 0;

    const totalEmployees = roster.length;
    const exitedLast6Months = roster.filter(e =>
      e.status === EmploymentLinkStatus.EXITED &&
      e.lastReviewDate &&
      new Date(e.lastReviewDate) > new Date(Date.now() - 180 * 24 * 60 * 60 * 1000)
    ).length;
    const retentionRate = totalEmployees > 0 ? ((totalEmployees - exitedLast6Months) / totalEmployees * 100) : 100;

    // Calculate average tenure
    const avgTenure = activeEmployees.length > 0
      ? activeEmployees.reduce((sum, e) => {
        const tenure = calculateTenure(e.startDate, null);
        return sum + (tenure.years + tenure.months / 12);
      }, 0) / activeEmployees.length
      : 0;

    // Compare against other orgs
    const activeSameCity = allOrgs.filter(org =>
      org.status === OrgStatus.ACTIVE &&
      org.id !== currentOrg.id &&
      org.branches.some(b => currentOrg.branches.some(cb => cb.city === b.city))
    );

    const yourTrustScore = currentOrg.trustScore;
    const betterThan = activeSameCity.filter(org => yourTrustScore > org.trustScore).length;
    const trustPercentile = activeSameCity.length > 0 ? Math.round((betterThan / activeSameCity.length) * 100) : 85;

    return [
      { metric: 'Trust Score', yours: avgScore, industry: 3.8, percentile: trustPercentile },
      { metric: 'Retention Rate', yours: Math.round(retentionRate), industry: 78, percentile: retentionRate > 85 ? 91 : 75 },
      { metric: 'Avg Tenure (Years)', yours: parseFloat(avgTenure.toFixed(1)), industry: 1.8, percentile: avgTenure > 2 ? 88 : 65 },
      { metric: 'Organization Score', yours: yourTrustScore, industry: 75, percentile: trustPercentile }
    ];
  }, [roster, currentOrg, allOrgs]);

  // Generate dynamic recommendations
  const recommendations = useMemo(() => {
    const recs: any[] = [];

    if (attritionRiskEmployees.length > 0) {
      const topRisk = attritionRiskEmployees[0];
      recs.push({
        priority: 'HIGH',
        title: `Schedule 1:1 with ${topRisk.name}`,
        description: `High attrition risk detected (${topRisk.riskScore}% risk score). Recommend engagement meeting within 48 hours.`,
        icon: AlertTriangle,
        color: 'rose'
      });

      if (attritionRiskEmployees.length >= 3) {
        const dept = topRisk.role.includes('Sales') ? 'Sales Team' : 'Service Team';
        recs.push({
          priority: 'MEDIUM',
          title: `Review ${dept} Incentives`,
          description: `${attritionRiskEmployees.length} employees showing declining scores. Consider revising compensation or recognition programs.`,
          icon: TrendingUp,
          color: 'amber'
        });
      }
    }

    const activeEmployees = roster.filter(e => e.status === EmploymentLinkStatus.VERIFIED_ACTIVE);
    const avgScore = activeEmployees.reduce((sum, e) => sum + e.averageScore, 0) / (activeEmployees.length || 1);

    if (avgScore >= 4.5) {
      recs.push({
        priority: 'LOW',
        title: 'Implement Recognition Program',
        description: `Outstanding performance (${avgScore.toFixed(1)} avg score). Consider employee of the month awards.`,
        icon: Award,
        color: 'emerald'
      });
    } else if (avgScore < 4.0) {
      recs.push({
        priority: 'MEDIUM',
        title: 'Enhance Training Programs',
        description: 'Team performance below optimal. Consider additional training or mentorship initiatives.',
        icon: Lightbulb,
        color: 'indigo'
      });
    }

    return recs;
  }, [attritionRiskEmployees, roster]);

  return createPortal(
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[500] flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-zinc-900 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden border border-zinc-800"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                <Activity size={24} className="text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">AI Insights Report</h2>
                <p className="text-white/70 text-sm">Powered by TrustLink Intelligence Engine</p>
              </div>
            </div>
            <button onClick={onClose} className="h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all">
              <X size={20} />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mt-6">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart3 },
              { id: 'attrition', label: 'Attrition Risk', icon: AlertTriangle },
              { id: 'benchmark', label: 'Benchmarks', icon: TrendingUp },
              { id: 'recommendations', label: 'Actions', icon: Lightbulb }
            ].map((tab: any) => (
              <button
                key={tab.id}
                onClick={() => setActiveSection(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeSection === tab.id
                  ? 'bg-white text-zinc-900 shadow-lg'
                  : 'bg-white/10 text-white/80 hover:bg-white/20'
                  }`}
              >
                <tab.icon size={16} />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)] custom-scrollbar">
          <AnimatePresence mode="wait">
            {activeSection === 'overview' && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                {/* KPI Cards */}
                <div className="grid grid-cols-4 gap-4">
                  {(() => {
                    const activeEmployees = roster.filter(e => e.status === EmploymentLinkStatus.VERIFIED_ACTIVE);
                    const avgScore = activeEmployees.length > 0 ? activeEmployees.reduce((sum, e) => sum + e.averageScore, 0) / activeEmployees.length : 0;
                    const healthStatus = avgScore >= 4.5 ? 'Excellent' : avgScore >= 4.0 ? 'Good' : avgScore >= 3.5 ? 'Fair' : 'Needs Attention';
                    const trustPercentile = benchmarkData.find(b => b.metric === 'Trust Score')?.percentile || 85;

                    return [
                      { label: 'Overall Health', value: healthStatus, icon: ShieldCheck, color: 'emerald', bgGradient: 'from-emerald-500/20 to-emerald-600/10' },
                      { label: 'Risk Alerts', value: attritionRiskEmployees.length.toString(), icon: AlertTriangle, color: 'rose', bgGradient: 'from-rose-500/20 to-rose-600/10' },
                      { label: 'Trust Rank', value: `Top ${100 - trustPercentile}%`, icon: Award, color: 'indigo', bgGradient: 'from-indigo-500/20 to-indigo-600/10' },
                      { label: 'AI Confidence', value: '94%', icon: Sparkles, color: 'purple', bgGradient: 'from-purple-500/20 to-purple-600/10' }
                    ].map((kpi, i) => (
                      <div key={i} className={`bg-gradient-to-br ${kpi.bgGradient} border border-zinc-800 rounded-xl p-5 hover:scale-105 transition-transform duration-200`}>
                        <div className={`h-10 w-10 rounded-lg bg-${kpi.color}-500/20 flex items-center justify-center mb-3`}>
                          <kpi.icon size={20} className={`text-${kpi.color}-400`} />
                        </div>
                        <p className="text-zinc-500 text-xs font-medium uppercase tracking-wider mb-1">{kpi.label}</p>
                        <p className="text-2xl font-bold text-white">{kpi.value}</p>
                      </div>
                    ));
                  })()}
                </div>

                {/* Summary */}
                <div className="bg-zinc-800/50 border border-zinc-700 rounded-xl p-6">
                  <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                    <Sparkles size={18} className="text-purple-400" /> Executive Summary
                  </h3>
                  <div className="space-y-3 text-zinc-300 text-sm leading-relaxed">
                    {(() => {
                      const activeEmployees = roster.filter(e => e.status === EmploymentLinkStatus.VERIFIED_ACTIVE);
                      const avgScore = activeEmployees.length > 0 ? activeEmployees.reduce((sum, e) => sum + e.averageScore, 0) / activeEmployees.length : 0;
                      const trustPercentile = benchmarkData.find(b => b.metric === 'Trust Score')?.percentile || 85;
                      const retention = benchmarkData.find(b => b.metric === 'Retention Rate');
                      const city = currentOrg.branches[0]?.city || 'region';

                      return (
                        <>
                          <p>Your organization&apos;s trust metrics are performing <span className={`${avgScore >= 4.0 ? "text-emerald-400" : "text-amber-400"} font-medium`}>{avgScore >= 4.0 ? 'above' : 'at'} industry average</span>. Key highlights:</p>
                          <ul className="list-disc list-inside space-y-2 ml-2">
                            {attritionRiskEmployees.length > 0 && (
                              <li><span className="text-white font-medium">Attrition Risk:</span> {attritionRiskEmployees.length} employee{attritionRiskEmployees.length > 1 ? 's' : ''} flagged with declining engagement patterns.</li>
                            )}
                            <li><span className="text-white font-medium">Trust Benchmark:</span> Your {avgScore.toFixed(1)} score places you in the <span className="text-indigo-400">top {100 - trustPercentile}%</span> of {city} dealerships.</li>
                            {retention && (
                              <li><span className="text-white font-medium">Retention:</span> {retention.yours}% retention rate {retention.yours > retention.industry ? 'exceeds' : 'approaches'} industry benchmark of {retention.industry}%.</li>
                            )}
                            <li><span className="text-white font-medium">Team Performance:</span> Average employee score of {avgScore.toFixed(1)}/5.0 across {activeEmployees.length} active employees.</li>
                          </ul>
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-zinc-800/50 border border-zinc-700 rounded-xl p-5 hover:bg-zinc-800/70 transition-all">
                    <p className="text-zinc-500 text-xs mb-2">Active Employees</p>
                    <div className="flex items-center gap-2">
                      <Users size={20} className="text-indigo-400" />
                      <span className="text-xl font-bold text-white">{roster.filter(e => e.status === EmploymentLinkStatus.VERIFIED_ACTIVE).length}</span>
                      <span className="text-zinc-400 text-sm">Team Members</span>
                    </div>
                  </div>
                  <div className="bg-zinc-800/50 border border-zinc-700 rounded-xl p-5 hover:bg-zinc-800/70 transition-all">
                    <p className="text-zinc-500 text-xs mb-2">High Performers</p>
                    <div className="flex items-center gap-2">
                      <Star size={20} className="text-emerald-400" />
                      <span className="text-xl font-bold text-white">{roster.filter(e => e.status === EmploymentLinkStatus.VERIFIED_ACTIVE && e.averageScore >= 4.5).length}</span>
                      <span className="text-zinc-400 text-sm">Score 4.5+</span>
                    </div>
                  </div>
                  <div className="bg-zinc-800/50 border border-zinc-700 rounded-xl p-5 hover:bg-zinc-800/70 transition-all">
                    <p className="text-zinc-500 text-xs mb-2">Risk Alerts</p>
                    <div className="flex items-center gap-2">
                      <ShieldAlert size={20} className={attritionRiskEmployees.length > 0 ? "text-amber-400" : "text-emerald-400"} />
                      <span className="text-xl font-bold text-white">{attritionRiskEmployees.length}</span>
                      <span className="text-zinc-400 text-sm">Flagged</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeSection === 'attrition' && (
              <motion.div
                key="attrition"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-5">
                  <div className="flex items-center gap-3 mb-2">
                    <AlertTriangle size={20} className="text-rose-400" />
                    <h3 className="text-white font-semibold">Attrition Risk Alert</h3>
                  </div>
                  <p className="text-zinc-400 text-sm">AI has detected 3 employees with elevated attrition risk based on engagement patterns, milestone completion, and feedback trends.</p>
                </div>

                <div className="space-y-4">
                  {attritionRiskEmployees.map((emp, i) => (
                    <div key={i} className="bg-zinc-800/50 border border-zinc-700 rounded-xl p-5 flex items-center justify-between hover:border-zinc-600 transition-all">
                      <div className="flex items-center gap-4">
                        <div className={`h-12 w-12 rounded-full flex items-center justify-center font-bold text-sm ${emp.riskScore >= 70 ? 'bg-rose-500/20 text-rose-400 ring-2 ring-rose-500/30' :
                          emp.riskScore >= 50 ? 'bg-amber-500/20 text-amber-400 ring-2 ring-amber-500/30' :
                            'bg-zinc-700 text-zinc-400'
                          }`}>
                          {emp.avatar}
                        </div>
                        <div>
                          <p className="text-white font-medium">{emp.name}</p>
                          <p className="text-zinc-500 text-sm">{emp.role}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-zinc-500 text-xs mb-1">Risk Reason</p>
                          <p className="text-zinc-300 text-sm">{emp.reason}</p>
                        </div>
                        <div className="text-right min-w-[80px]">
                          <p className="text-zinc-500 text-xs mb-1">Risk Score</p>
                          <div className="flex items-center gap-2">
                            <div className={`text-xl font-bold ${emp.riskScore >= 70 ? 'text-rose-400' :
                              emp.riskScore >= 50 ? 'text-amber-400' : 'text-emerald-400'
                              }`}>
                              {emp.riskScore}%
                            </div>
                            <TrendingDown size={16} className="text-rose-400" />
                          </div>
                        </div>
                        <button className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-lg transition-all">
                          Take Action
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeSection === 'benchmark' && (
              <motion.div
                key="benchmark"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-5">
                  <div className="flex items-center gap-3 mb-2">
                    <TrendingUp size={20} className="text-indigo-400" />
                    <h3 className="text-white font-semibold">Industry Benchmarks</h3>
                  </div>
                  <p className="text-zinc-400 text-sm">Compare your metrics against 500+ dealerships in the Bangalore region.</p>
                </div>

                <div className="space-y-4">
                  {benchmarkData.map((item, i) => (
                    <div key={i} className="bg-zinc-800/50 border border-zinc-700 rounded-xl p-5">
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-white font-medium">{item.metric}</p>
                        <Badge variant="indigo" className="text-xs">Top {100 - item.percentile}%</Badge>
                      </div>
                      <div className="flex items-center gap-4 mb-3">
                        <div className="flex-1">
                          <div className="flex justify-between text-xs text-zinc-500 mb-1">
                            <span>Your Score</span>
                            <span className="text-emerald-400 font-medium">{item.yours}{typeof item.yours === 'number' && item.yours < 10 ? '' : '%'}</span>
                          </div>
                          <div className="h-2 bg-zinc-700 rounded-full overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full" style={{ width: `${item.percentile}%` }} />
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between text-xs text-zinc-500 mb-1">
                            <span>Industry Avg</span>
                            <span className="text-zinc-400 font-medium">{item.industry}{typeof item.industry === 'number' && item.industry < 10 ? '' : '%'}</span>
                          </div>
                          <div className="h-2 bg-zinc-700 rounded-full overflow-hidden">
                            <div className="h-full bg-zinc-500 rounded-full" style={{ width: `${(item.industry / (item.yours > 10 ? 100 : 5)) * 100}%` }} />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeSection === 'recommendations' && (
              <motion.div
                key="recommendations"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-5">
                  <div className="flex items-center gap-3 mb-2">
                    <Lightbulb size={20} className="text-purple-400" />
                    <h3 className="text-white font-semibold">AI Recommendations</h3>
                  </div>
                  <p className="text-zinc-400 text-sm">Actionable insights to improve your organization's trust metrics and reduce attrition risk.</p>
                </div>

                <div className="space-y-4">
                  {recommendations.map((rec, i) => (
                    <div key={i} className={`bg-zinc-800/50 border rounded-xl p-5 hover:border-${rec.color}-500/50 transition-all ${rec.priority === 'HIGH' ? 'border-rose-500/30' :
                      rec.priority === 'MEDIUM' ? 'border-amber-500/30' : 'border-zinc-700'
                      }`}>
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-4">
                          <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${rec.color === 'rose' ? 'bg-rose-500/20' :
                            rec.color === 'amber' ? 'bg-amber-500/20' : 'bg-indigo-500/20'
                            }`}>
                            <rec.icon size={20} className={`${rec.color === 'rose' ? 'text-rose-400' :
                              rec.color === 'amber' ? 'text-amber-400' : 'text-indigo-400'
                              }`} />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <p className="text-white font-medium">{rec.title}</p>
                              <Badge variant={rec.priority === 'HIGH' ? 'red' : rec.priority === 'MEDIUM' ? 'yellow' : 'gray'} className="text-[10px]">
                                {rec.priority}
                              </Badge>
                            </div>
                            <p className="text-zinc-400 text-sm">{rec.description}</p>
                          </div>
                        </div>
                        <button className="px-4 py-2 bg-zinc-700 hover:bg-zinc-600 text-white text-xs font-medium rounded-lg transition-all flex items-center gap-2">
                          <CheckCircle2 size={14} /> Mark Done
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="bg-zinc-800/50 border-t border-zinc-700 px-6 py-4 flex items-center justify-between">
          <p className="text-zinc-500 text-xs">Report generated on {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} • Data refreshed hourly</p>
          <div className="flex gap-3">
            <button className="px-4 py-2 bg-zinc-700 hover:bg-zinc-600 text-white text-sm font-medium rounded-lg transition-all flex items-center gap-2">
              <FileText size={16} /> Export PDF
            </button>
            <button onClick={onClose} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-lg transition-all">
              Close Report
            </button>
          </div>
        </div>
      </motion.div>
    </div>,
    document.body
  );
};

// --- App Orchestration ---

const NavItem = ({ id, label, icon: Icon, active, onClick }: any) => (
  <button
    onClick={() => onClick(id)}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 group relative overflow-hidden ${active ? 'text-zinc-900 shadow-sm bg-white ring-1 ring-zinc-200' : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50/80 hover:shadow-xs'}`}
  >
    {active && (
      <motion.div
        layoutId="activeTab"
        className="absolute inset-0 bg-white rounded-xl"
        initial={false}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
      />
    )}
    <div className="relative z-10 flex items-center gap-3">
      <Icon size={18} className={`transition-colors duration-300 ${active ? "text-zinc-900" : "text-zinc-400 group-hover:text-zinc-600"}`} strokeWidth={active ? 2.5 : 2} />
      <span className="tracking-tight">{label}</span>
    </div>
  </button>
);

// --- Hiring Manager Dashboard ---
const HiringManagerDashboard = ({
  globalEmployees,
  globalReviews,
  globalOrgs,
  savedCandidates,
  candidateNotes,
  compareList,
  onSaveCandidate,
  onUnsaveCandidate,
  onUpdateStage,
  onAddNote,
  onToggleCompare
}: {
  globalEmployees: EmployeeProfile[];
  globalReviews: Record<string, EmployerReview[]>;
  globalOrgs: Organization[];
  savedCandidates: SavedCandidate[];
  candidateNotes: typeof MOCK_CANDIDATE_NOTES;
  compareList: string[];
  onSaveCandidate: (employeeId: string, notes?: string, stage?: CandidateStage) => void;
  onUnsaveCandidate: (savedId: string) => void;
  onUpdateStage: (savedId: string, newStage: CandidateStage) => void;
  onAddNote: (candidateId: string, note: string) => void;
  onToggleCompare: (employeeId: string) => void;
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCandidate, setSelectedCandidate] = useState<EmployeeProfile | null>(null);
  const [activeView, setActiveView] = useState<'search' | 'saved' | 'compare'>('search');
  const [filters, setFilters] = useState({
    minTrustScore: 0,
    maxTrustScore: 5,
    location: 'all',
    skills: [] as string[],
    availability: 'all' // all, active, available
  });

  // Get all unique cities and skills for filters
  const allCities = useMemo(() => {
    const cities = new Set<string>();
    globalEmployees.forEach(emp => cities.add(emp.currentAddress.city));
    return Array.from(cities).sort();
  }, [globalEmployees]);

  const allSkills = useMemo(() => {
    const skills = new Set<string>();
    globalEmployees.forEach(emp => emp.skills.forEach(skill => skills.add(skill)));
    return Array.from(skills).sort();
  }, [globalEmployees]);

  // Filter and search candidates
  const filteredCandidates = useMemo(() => {
    return globalEmployees.filter(emp => {
      // Search query
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesSearch =
          emp.fullName.toLowerCase().includes(query) ||
          emp.euid.toLowerCase().includes(query) ||
          emp.skills.some(s => s.toLowerCase().includes(query)) ||
          emp.currentAddress.city.toLowerCase().includes(query);
        if (!matchesSearch) return false;
      }

      // Trust score range
      if (emp.overallRating < filters.minTrustScore || emp.overallRating > filters.maxTrustScore) {
        return false;
      }

      // Location
      if (filters.location !== 'all' && emp.currentAddress.city !== filters.location) {
        return false;
      }

      // Skills
      if (filters.skills.length > 0) {
        const hasAllSkills = filters.skills.every(skill =>
          emp.skills.some(empSkill => empSkill.toLowerCase().includes(skill.toLowerCase()))
        );
        if (!hasAllSkills) return false;
      }

      // Availability
      if (filters.availability === 'available') {
        return emp.status === EmploymentLinkStatus.ORPHANED_CLOSED ||
          emp.status === EmploymentLinkStatus.ORPHANED_SUPPORT;
      } else if (filters.availability === 'active') {
        return emp.status === EmploymentLinkStatus.VERIFIED_ACTIVE;
      }

      return true;
    }).sort((a, b) => b.overallRating - a.overallRating); // Sort by trust score
  }, [globalEmployees, searchQuery, filters]);

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 rounded-2xl p-8 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.1),transparent_50%)]" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-12 w-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
              <UserPlus size={24} />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tight">Talent Discovery</h1>
              <p className="text-white/80">Search verified candidates by EUID, skills, and trust scores</p>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
              <p className="text-white/70 text-xs font-medium uppercase tracking-wider mb-1">Total Candidates</p>
              <p className="text-3xl font-bold">{globalEmployees.length}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
              <p className="text-white/70 text-xs font-medium uppercase tracking-wider mb-1">Available Now</p>
              <p className="text-3xl font-bold">{globalEmployees.filter(e =>
                e.status === EmploymentLinkStatus.ORPHANED_CLOSED ||
                e.status === EmploymentLinkStatus.ORPHANED_SUPPORT
              ).length}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
              <p className="text-white/70 text-xs font-medium uppercase tracking-wider mb-1">High Performers</p>
              <p className="text-3xl font-bold">{globalEmployees.filter(e => e.overallRating >= 4.5).length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-xl border border-zinc-200 p-1 shadow-sm flex gap-1">
        <button
          onClick={() => setActiveView('search')}
          className={`flex-1 px-4 py-3 rounded-lg font-semibold text-sm transition-all ${activeView === 'search'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-zinc-600 hover:bg-zinc-50'
            }`}
        >
          <div className="flex items-center justify-center gap-2">
            <Search size={18} />
            <span>Search Candidates</span>
          </div>
        </button>
        <button
          onClick={() => setActiveView('saved')}
          className={`flex-1 px-4 py-3 rounded-lg font-semibold text-sm transition-all ${activeView === 'saved'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-zinc-600 hover:bg-zinc-50'
            }`}
        >
          <div className="flex items-center justify-center gap-2">
            <Star size={18} />
            <span>Saved Candidates</span>
            {savedCandidates.length > 0 && (
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${activeView === 'saved' ? 'bg-white/20' : 'bg-indigo-100 text-indigo-600'
                }`}>
                {savedCandidates.length}
              </span>
            )}
          </div>
        </button>
        <button
          onClick={() => setActiveView('compare')}
          className={`flex-1 px-4 py-3 rounded-lg font-semibold text-sm transition-all ${activeView === 'compare'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-zinc-600 hover:bg-zinc-50'
            }`}
        >
          <div className="flex items-center justify-center gap-2">
            <Scale size={18} />
            <span>Compare</span>
            {compareList.length > 0 && (
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${activeView === 'compare' ? 'bg-white/20' : 'bg-amber-100 text-amber-600'
                }`}>
                {compareList.length}
              </span>
            )}
          </div>
        </button>
      </div>

      {/* Search View */}
      {activeView === 'search' && (
        <>
          {/* Search and Filters */}
          <div className="bg-white rounded-xl border border-zinc-200 p-6 shadow-sm">
            <div className="space-y-4">
              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
                <input
                  type="text"
                  placeholder="Search by name, EUID, skills, or location..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-12 pl-12 pr-4 rounded-lg border border-zinc-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                />
              </div>

              {/* Filters Row */}
              <div className="grid grid-cols-4 gap-4">
                {/* Trust Score Range */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Trust Score</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="0"
                      max="5"
                      step="0.1"
                      value={filters.minTrustScore}
                      onChange={(e) => setFilters({ ...filters, minTrustScore: parseFloat(e.target.value) })}
                      className="w-full h-9 px-3 rounded-md border border-zinc-300 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 outline-none"
                      placeholder="Min"
                    />
                    <input
                      type="number"
                      min="0"
                      max="5"
                      step="0.1"
                      value={filters.maxTrustScore}
                      onChange={(e) => setFilters({ ...filters, maxTrustScore: parseFloat(e.target.value) })}
                      className="w-full h-9 px-3 rounded-md border border-zinc-300 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 outline-none"
                      placeholder="Max"
                    />
                  </div>
                </div>

                {/* Location */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Location</label>
                  <select
                    value={filters.location}
                    onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                    className="w-full h-9 px-3 rounded-md border border-zinc-300 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 outline-none"
                  >
                    <option value="all">All Cities</option>
                    {allCities.map(city => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                </div>

                {/* Availability */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Availability</label>
                  <select
                    value={filters.availability}
                    onChange={(e) => setFilters({ ...filters, availability: e.target.value })}
                    className="w-full h-9 px-3 rounded-md border border-zinc-300 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 outline-none"
                  >
                    <option value="all">All Candidates</option>
                    <option value="available">Available Now</option>
                    <option value="active">Currently Employed</option>
                  </select>
                </div>

                {/* Reset Filters */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider opacity-0">Action</label>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setFilters({ minTrustScore: 0, maxTrustScore: 5, location: 'all', skills: [], availability: 'all' });
                    }}
                    className="w-full h-9 px-4 rounded-md bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-sm font-medium transition-all"
                  >
                    Reset Filters
                  </button>
                </div>
              </div>

              {/* Results Count */}
              <div className="flex items-center justify-between text-sm">
                <p className="text-zinc-600">
                  Found <span className="font-bold text-zinc-900">{filteredCandidates.length}</span> candidate{filteredCandidates.length !== 1 ? 's' : ''}
                </p>
                {filteredCandidates.length > 0 && (
                  <button className="text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1">
                    <FileText size={14} /> Export Results
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Candidates Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCandidates.map(candidate => {
              const reviews = globalReviews[candidate.id] || [];
              const activeOrg = reviews.find(r => !r.endDate)?.orgName || 'Available';
              const isAvailable = candidate.status === EmploymentLinkStatus.ORPHANED_CLOSED ||
                candidate.status === EmploymentLinkStatus.ORPHANED_SUPPORT;

              return (
                <motion.div
                  key={candidate.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -4, boxShadow: '0 12px 24px -6px rgb(0 0 0 / 0.15)' }}
                  className="bg-white rounded-xl border border-zinc-200 p-5 cursor-pointer transition-all hover:border-indigo-300"
                  onClick={() => setSelectedCandidate(candidate)}
                >
                  {/* Candidate Header */}
                  <div className="flex items-start gap-3 mb-4">
                    <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center text-xl font-bold text-indigo-700">
                      {candidate.fullName[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-zinc-900 truncate">{candidate.fullName}</h3>
                      <p className="text-xs text-zinc-500 font-mono">{candidate.euid}</p>
                      {isAvailable && (
                        <Badge variant="green" className="mt-1 text-[10px]">Available</Badge>
                      )}
                    </div>
                    <div className="flex flex-col items-end">
                      <div className="flex items-center gap-1">
                        <Star size={14} className="text-amber-500 fill-amber-500" />
                        <span className="text-lg font-bold text-zinc-900">{candidate.overallRating.toFixed(1)}</span>
                      </div>
                      <p className="text-[10px] text-zinc-500 uppercase tracking-wider">Trust Score</p>
                    </div>
                  </div>

                  {/* Current Status */}
                  <div className="mb-3 pb-3 border-b border-zinc-100">
                    <p className="text-xs text-zinc-500 mb-1">Current Status</p>
                    <p className="text-sm font-medium text-zinc-900">{activeOrg}</p>
                  </div>

                  {/* Skills */}
                  <div className="mb-3">
                    <p className="text-xs text-zinc-500 mb-2">Top Skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {candidate.skills.slice(0, 3).map((skill, idx) => (
                        <span key={idx} className="px-2 py-0.5 bg-zinc-100 text-zinc-700 rounded text-[11px] font-medium">
                          {skill}
                        </span>
                      ))}
                      {candidate.skills.length > 3 && (
                        <span className="px-2 py-0.5 bg-zinc-100 text-zinc-500 rounded text-[11px]">
                          +{candidate.skills.length - 3}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Location & Reviews */}
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <div className="flex items-center gap-1">
                      <MapPin size={12} />
                      <span>{candidate.currentAddress.city}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <FileText size={12} />
                      <span>{reviews.length} review{reviews.length !== 1 ? 's' : ''}</span>
                    </div>
                  </div>

                  {/* Action Button */}
                  <button className="mt-4 w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-2">
                    <Eye size={14} /> View Full Profile
                  </button>
                </motion.div>
              );
            })}
          </div>

          {/* Empty State */}
          {filteredCandidates.length === 0 && (
            <div className="text-center py-16">
              <div className="h-20 w-20 rounded-full bg-zinc-100 flex items-center justify-center mx-auto mb-4">
                <Search size={32} className="text-zinc-400" />
              </div>
              <h3 className="text-xl font-bold text-zinc-900 mb-2">No candidates found</h3>
              <p className="text-zinc-500 mb-4">Try adjusting your search filters</p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setFilters({ minTrustScore: 0, maxTrustScore: 5, location: 'all', skills: [], availability: 'all' });
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg transition-all"
              >
                Reset All Filters
              </button>
            </div>
          )}

          {/* Candidate Detail Modal */}
          {selectedCandidate && (
            <CandidateDetailModal
              candidate={selectedCandidate}
              reviews={globalReviews[selectedCandidate.id] || []}
              orgs={globalOrgs}
              onClose={() => setSelectedCandidate(null)}
            />
          )}
        </>
      )}
    </div>
  );
};

      // --- Candidate Detail Modal ---
      const CandidateDetailModal = ({
        candidate,
        reviews,
        orgs,
        onClose
      }: {
        candidate: EmployeeProfile;
      reviews: EmployerReview[];
      orgs: Organization[];
  onClose: () => void;
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'verify'>('overview');

  const groupedReviews = useMemo(() => {
    const grouped: Record<string, EmployerReview[]> = { };
    reviews.forEach(rev => {
      if (!grouped[rev.orgId]) grouped[rev.orgId] = [];
      grouped[rev.orgId].push(rev);
    });
      return grouped;
  }, [reviews]);

      return createPortal(
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[500] flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-2xl font-bold">
                  {candidate.fullName[0]}
                </div>
                <div>
                  <h2 className="text-2xl font-bold">{candidate.fullName}</h2>
                  <p className="text-white/80 font-mono text-sm">{candidate.euid}</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all"
              >
                <X size={20} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2">
              {[
                { id: 'overview', label: 'Overview', icon: User },
                { id: 'history', label: 'Work History', icon: History },
                { id: 'verify', label: 'Verify & Contact', icon: ShieldCheck }
              ].map((tab: any) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === tab.id
                      ? 'bg-white text-indigo-600 shadow-lg'
                      : 'bg-white/10 text-white/80 hover:bg-white/20'
                    }`}
                >
                  <tab.icon size={16} />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)] custom-scrollbar">
            <AnimatePresence mode="wait">
              {activeTab === 'overview' && (
                <motion.div
                  key="overview"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  {/* Trust Score */}
                  <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-6 border border-indigo-100">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-indigo-700 mb-1">Trust Score</p>
                        <div className="flex items-baseline gap-2">
                          <span className="text-5xl font-bold text-indigo-900">{candidate.overallRating.toFixed(1)}</span>
                          <span className="text-xl text-indigo-600">/5.0</span>
                        </div>
                        <p className="text-sm text-indigo-600 mt-2">Based on {reviews.length} verified review{reviews.length !== 1 ? 's' : ''}</p>
                      </div>
                      <div className="flex flex-col gap-2">
                        <Badge variant={candidate.overallRating >= 4.5 ? 'green' : candidate.overallRating >= 3.5 ? 'blue' : 'yellow'}>
                          {candidate.overallRating >= 4.5 ? 'Excellent' : candidate.overallRating >= 3.5 ? 'Good' : 'Fair'}
                        </Badge>
                        {candidate.incidentCount > 0 && (
                          <Badge variant="red">{candidate.incidentCount} Incident{candidate.incidentCount !== 1 ? 's' : ''}</Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Verification Status */}
                  <div>
                    <h3 className="font-bold text-zinc-900 mb-3">Verification Status</h3>
                    <div className="grid grid-cols-3 gap-3">
                      <div className={`p-4 rounded-lg border-2 ${candidate.panVerified ? 'border-emerald-200 bg-emerald-50' : 'border-zinc-200 bg-zinc-50'}`}>
                        <div className="flex items-center gap-2 mb-1">
                          {candidate.panVerified ? <CheckCircle2 size={16} className="text-emerald-600" /> : <AlertCircle size={16} className="text-zinc-400" />}
                          <p className="text-sm font-semibold">PAN Card</p>
                        </div>
                        <p className="text-xs text-zinc-600">{candidate.panVerified ? `****${candidate.panLast4}` : 'Not verified'}</p>
                      </div>
                      <div className={`p-4 rounded-lg border-2 ${candidate.aadhaarVerified ? 'border-emerald-200 bg-emerald-50' : 'border-zinc-200 bg-zinc-50'}`}>
                        <div className="flex items-center gap-2 mb-1">
                          {candidate.aadhaarVerified ? <CheckCircle2 size={16} className="text-emerald-600" /> : <AlertCircle size={16} className="text-zinc-400" />}
                          <p className="text-sm font-semibold">Aadhaar</p>
                        </div>
                        <p className="text-xs text-zinc-600">{candidate.aadhaarVerified ? 'Verified' : 'Not verified'}</p>
                      </div>
                      <div className={`p-4 rounded-lg border-2 ${candidate.addressVerified ? 'border-emerald-200 bg-emerald-50' : 'border-zinc-200 bg-zinc-50'}`}>
                        <div className="flex items-center gap-2 mb-1">
                          {candidate.addressVerified ? <CheckCircle2 size={16} className="text-emerald-600" /> : <AlertCircle size={16} className="text-zinc-400" />}
                          <p className="text-sm font-semibold">Address</p>
                        </div>
                        <p className="text-xs text-zinc-600">{candidate.addressVerified ? 'Verified' : 'Not verified'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Skills */}
                  <div>
                    <h3 className="font-bold text-zinc-900 mb-3">Skills & Expertise</h3>
                    <div className="flex flex-wrap gap-2">
                      {candidate.skills.map((skill, idx) => (
                        <span key={idx} className="px-3 py-1.5 bg-zinc-100 text-zinc-700 rounded-lg text-sm font-medium">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Contact Info */}
                  <div>
                    <h3 className="font-bold text-zinc-900 mb-3">Contact Information</h3>
                    <div className="space-y-2">
                      <div className="flex items-center gap-3 text-sm">
                        <Mail size={16} className="text-zinc-400" />
                        <span className="text-zinc-700">{candidate.email}</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <Phone size={16} className="text-zinc-400" />
                        <span className="text-zinc-700">{candidate.phone}</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <MapPin size={16} className="text-zinc-400" />
                        <span className="text-zinc-700">{candidate.currentAddress.city}, {candidate.currentAddress.state}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'history' && (
                <motion.div
                  key="history"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <h3 className="font-bold text-zinc-900">Employment History</h3>
                  {Object.entries(groupedReviews).map(([orgId, orgReviews]: [string, EmployerReview[]]) => {
                    const org = orgs.find(o => o.id === orgId);
                    const latestReview = orgReviews[orgReviews.length - 1];
                    const avgRating = orgReviews.reduce((sum: number, r: EmployerReview) => {
                      const avg = (r.ratings.attendance + r.ratings.sopCompliance + r.ratings.workQuality +
                        r.ratings.customerHandling + r.ratings.integrity) / 5;
                      return sum + avg;
                    }, 0) / orgReviews.length;

                    return (
                      <div key={orgId} className="bg-zinc-50 rounded-xl p-5 border border-zinc-200">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h4 className="font-bold text-zinc-900">{latestReview.orgName}</h4>
                            <p className="text-sm text-zinc-600">{latestReview.role}</p>
                          </div>
                          <div className="flex items-center gap-1">
                            <Star size={14} className="text-amber-500 fill-amber-500" />
                            <span className="font-bold text-zinc-900">{avgRating.toFixed(1)}</span>
                          </div>
                        </div>
                        <p className="text-xs text-zinc-500 mb-3">
                          {new Date(latestReview.startDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })} -
                          {latestReview.endDate ? new Date(latestReview.endDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : 'Present'}
                        </p>
                        <p className="text-sm text-zinc-700">{orgReviews.length} review{orgReviews.length !== 1 ? 's' : ''} • {org ? `Trust Score: ${org.trustScore}` : 'Organization details unavailable'}</p>
                      </div>
                    );
                  })}
                  {reviews.length === 0 && (
                    <div className="text-center py-8 text-zinc-500">
                      <FileText size={32} className="mx-auto mb-2 opacity-50" />
                      <p>No employment history available</p>
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'verify' && (
                <motion.div
                  key="verify"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-6">
                    <div className="flex items-start gap-4">
                      <div className="h-12 w-12 rounded-full bg-indigo-600 flex items-center justify-center flex-shrink-0">
                        <ShieldCheck size={24} className="text-white" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold text-indigo-900 mb-2">Background Verification</h3>
                        <p className="text-sm text-indigo-700 mb-4">
                          Request a comprehensive background check including employment history, identity verification, and reference checks.
                        </p>
                        <button className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg transition-all flex items-center gap-2">
                          <ShieldCheck size={16} /> Request Background Check
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-bold text-zinc-900">Contact Candidate</h3>
                    <button className="w-full py-3 bg-zinc-900 hover:bg-zinc-800 text-white font-medium rounded-lg transition-all flex items-center justify-center gap-2">
                      <Mail size={16} /> Send Interview Invitation
                    </button>
                    <button className="w-full py-3 bg-white hover:bg-zinc-50 border-2 border-zinc-200 text-zinc-900 font-medium rounded-lg transition-all flex items-center justify-center gap-2">
                      <Phone size={16} /> Schedule Call
                    </button>
                    <button className="w-full py-3 bg-white hover:bg-zinc-50 border-2 border-zinc-200 text-zinc-900 font-medium rounded-lg transition-all flex items-center justify-center gap-2">
                      <FileText size={16} /> Export Profile as PDF
                    </button>
                  </div>

                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                    <p className="text-xs text-amber-800">
                      <span className="font-semibold">Privacy Note:</span> All contact requests require candidate consent before sharing personal information.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>,
      document.body
      );
};

      // ==================== ADMIN COMPONENTS ====================

      const TrustLinkAdminDashboard = ({
        employees,
        organizations,
        reviews,
        orgReviews,
        tickets,
        auditLog,
        onUpdateEmployee,
        onDeleteEmployee,
        onVerifyEmployee,
        onUpdateOrg,
        onDeleteOrg,
        onChangeOrgStatus,
        onUpdateReview,
        onDeleteReview,
        onFlagReview,
        onUpdateTicket,
        onBulkApproveTickets,
        onLogout
      }: {
        employees: EmployeeProfile[];
      organizations: Organization[];
      reviews: Record<string, EmployerReview[]>;
      orgReviews: Record<string, EmployeeToOrgReview[]>;
      tickets: SupportTicket[];
      auditLog: AdminAction[];
      onUpdateEmployee: (empId: string, updates: Partial<EmployeeProfile>) => void;
  onDeleteEmployee: (empId: string) => void;
  onVerifyEmployee: (empId: string, type: 'PAN' | 'AADHAAR' | 'ADDRESS') => void;
        onUpdateOrg: (orgId: string, updates: Partial<Organization>) => void;
  onDeleteOrg: (orgId: string) => void;
  onChangeOrgStatus: (orgId: string, status: OrgStatus) => void;
          onUpdateReview: (reviewId: string, empId: string, updates: Partial<EmployerReview>) => void;
  onDeleteReview: (reviewId: string, empId: string) => void;
  onFlagReview: (reviewId: string, empId: string, reason: string) => void;
  onUpdateTicket: (ticketId: string, action: 'APPROVE' | 'REJECT', comment: string) => void;
  onBulkApproveTickets: (ticketIds: string[], decision: 'APPROVED' | 'REJECTED') => void;
  onLogout: () => void;
}) => {
  const [activeView, setActiveView] = useState<AdminViewTab>(AdminViewTab.DASHBOARD);

  // Employee search and filter states
  const [empSearch, setEmpSearch] = useState('');
  const [empFilter, setEmpFilter] = useState<'all' | 'verified' | 'unverified'>('all');

  // Organization search and filter states
  const [orgSearch, setOrgSearch] = useState('');
  const [orgStatusFilter, setOrgStatusFilter] = useState<OrgStatus | 'all'>('all');

  // Calculate system stats
  const systemStats: SystemStats = useMemo(() => {
    const activeEmployees = employees.filter(e =>
              e.status === EmploymentLinkStatus.VERIFIED_ACTIVE ||
              e.status === EmploymentLinkStatus.PENDING_EMPLOYEE_CONFIRMATION
              ).length;

    const activeOrgs = organizations.filter(o => o.status === OrgStatus.ACTIVE).length;
    const pendingTickets = tickets.filter(t => t.status === TicketStatus.OPEN || t.status === TicketStatus.IN_REVIEW).length;
    const avgTrust = employees.length > 0
      ? employees.reduce((sum, e) => sum + e.overallRating, 0) / employees.length
              : 0;

              return {
                totalEmployees: employees.length,
              activeEmployees,
              totalOrganizations: organizations.length,
              activeOrganizations: activeOrgs,
              totalReviews: Object.values(reviews).flat().length,
              pendingTickets,
              averageTrustScore: avgTrust,
              lastUpdated: new Date().toISOString()
    };
  }, [employees, organizations, reviews, tickets]);

              return (
              <div className="flex h-screen bg-zinc-900">
                {/* Admin Sidebar */}
                <aside className="w-72 bg-gradient-to-b from-zinc-900 to-zinc-800 text-white border-r border-zinc-700 flex flex-col">
                  <div className="p-6 border-b border-zinc-700">
                    <div className="flex items-center gap-3">
                      <ShieldCheck className="text-amber-400" size={28} />
                      <div>
                        <h2 className="font-bold text-lg">TrustLink Admin</h2>
                        <p className="text-xs text-zinc-400">System Control Panel</p>
                      </div>
                    </div>
                  </div>

                  <nav className="flex-1 p-4 space-y-6 overflow-y-auto">
                    <div>
                      <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2 px-3">Overview</p>
                      <button
                        onClick={() => setActiveView(AdminViewTab.DASHBOARD)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${activeView === AdminViewTab.DASHBOARD
                            ? 'bg-amber-500/20 text-amber-400 font-semibold'
                            : 'text-zinc-300 hover:bg-zinc-800/50'
                          }`}
                      >
                        <BarChart3 size={20} />
                        <span>Dashboard</span>
                      </button>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2 px-3">Entity Management</p>
                      <div className="space-y-1">
                        <button
                          onClick={() => setActiveView(AdminViewTab.EMPLOYEES)}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${activeView === AdminViewTab.EMPLOYEES
                              ? 'bg-amber-500/20 text-amber-400 font-semibold'
                              : 'text-zinc-300 hover:bg-zinc-800/50'
                            }`}
                        >
                          <Users size={20} />
                          <span className="flex-1 text-left">Employees</span>
                          <span className="text-xs bg-zinc-700 px-2 py-0.5 rounded-full">{systemStats.totalEmployees}</span>
                        </button>
                        <button
                          onClick={() => setActiveView(AdminViewTab.ORGANIZATIONS)}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${activeView === AdminViewTab.ORGANIZATIONS
                              ? 'bg-amber-500/20 text-amber-400 font-semibold'
                              : 'text-zinc-300 hover:bg-zinc-800/50'
                            }`}
                        >
                          <Building2 size={20} />
                          <span className="flex-1 text-left">Organizations</span>
                          <span className="text-xs bg-zinc-700 px-2 py-0.5 rounded-full">{systemStats.totalOrganizations}</span>
                        </button>
                        <button
                          onClick={() => setActiveView(AdminViewTab.REVIEWS)}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${activeView === AdminViewTab.REVIEWS
                              ? 'bg-amber-500/20 text-amber-400 font-semibold'
                              : 'text-zinc-300 hover:bg-zinc-800/50'
                            }`}
                        >
                          <FileText size={20} />
                          <span>Reviews</span>
                        </button>
                        <button
                          onClick={() => setActiveView(AdminViewTab.TICKETS)}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${activeView === AdminViewTab.TICKETS
                              ? 'bg-amber-500/20 text-amber-400 font-semibold'
                              : 'text-zinc-300 hover:bg-zinc-800/50'
                            }`}
                        >
                          <Ticket size={20} />
                          <span className="flex-1 text-left">Tickets</span>
                          {systemStats.pendingTickets > 0 && (
                            <span className="text-xs bg-red-500 px-2 py-0.5 rounded-full">{systemStats.pendingTickets}</span>
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2 px-3">System</p>
                      <div className="space-y-1">
                        <button
                          onClick={() => setActiveView(AdminViewTab.ANALYTICS)}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${activeView === AdminViewTab.ANALYTICS
                              ? 'bg-amber-500/20 text-amber-400 font-semibold'
                              : 'text-zinc-300 hover:bg-zinc-800/50'
                            }`}
                        >
                          <LineChart size={20} />
                          <span>Analytics</span>
                        </button>
                        <button
                          onClick={() => setActiveView(AdminViewTab.AUDIT_LOG)}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${activeView === AdminViewTab.AUDIT_LOG
                              ? 'bg-amber-500/20 text-amber-400 font-semibold'
                              : 'text-zinc-300 hover:bg-zinc-800/50'
                            }`}
                        >
                          <ClipboardCheck size={20} />
                          <span>Audit Log</span>
                        </button>
                      </div>
                    </div>
                  </nav>

                  <div className="p-4 border-t border-zinc-700 space-y-3">
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50">
                      <div className="h-10 w-10 bg-amber-500 rounded-full flex items-center justify-center font-bold text-sm text-zinc-900">
                        TA
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <p className="text-sm font-semibold text-white truncate">TrustLink Admin</p>
                        <p className="text-xs text-zinc-400 truncate">System Administrator</p>
                      </div>
                    </div>
                    <button
                      onClick={onLogout}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all duration-200 border border-transparent hover:border-red-500/20"
                    >
                      <LogOut size={18} strokeWidth={2.5} /> Log Out
                    </button>
                  </div>
                </aside>

                {/* Main Content Area */}
                <main className="flex-1 overflow-auto bg-zinc-50">
                  {activeView === AdminViewTab.DASHBOARD && (
                    <div className="p-8">
                      <h1 className="text-3xl font-bold text-zinc-900 mb-8">System Overview</h1>

                      {/* Stats Grid */}
                      <div className="grid grid-cols-4 gap-6 mb-8">
                        <Card className="p-6">
                          <div className="flex items-center gap-4">
                            <div className="p-3 bg-blue-100 rounded-lg">
                              <Users className="text-blue-600" size={24} />
                            </div>
                            <div>
                              <p className="text-sm text-zinc-600 font-medium">Total Employees</p>
                              <p className="text-2xl font-bold text-zinc-900">{systemStats.totalEmployees}</p>
                              <p className="text-xs text-emerald-600 font-medium mt-1">
                                {systemStats.activeEmployees} active
                              </p>
                            </div>
                          </div>
                        </Card>

                        <Card className="p-6">
                          <div className="flex items-center gap-4">
                            <div className="p-3 bg-purple-100 rounded-lg">
                              <Building2 className="text-purple-600" size={24} />
                            </div>
                            <div>
                              <p className="text-sm text-zinc-600 font-medium">Organizations</p>
                              <p className="text-2xl font-bold text-zinc-900">{systemStats.totalOrganizations}</p>
                              <p className="text-xs text-emerald-600 font-medium mt-1">
                                {systemStats.activeOrganizations} active
                              </p>
                            </div>
                          </div>
                        </Card>

                        <Card className="p-6">
                          <div className="flex items-center gap-4">
                            <div className="p-3 bg-amber-100 rounded-lg">
                              <AlertTriangle className="text-amber-600" size={24} />
                            </div>
                            <div>
                              <p className="text-sm text-zinc-600 font-medium">Pending Tickets</p>
                              <p className="text-2xl font-bold text-zinc-900">{systemStats.pendingTickets}</p>
                              <p className="text-xs text-zinc-500 font-medium mt-1">
                                Requires attention
                              </p>
                            </div>
                          </div>
                        </Card>

                        <Card className="p-6">
                          <div className="flex items-center gap-4">
                            <div className="p-3 bg-emerald-100 rounded-lg">
                              <TrendingUp className="text-emerald-600" size={24} />
                            </div>
                            <div>
                              <p className="text-sm text-zinc-600 font-medium">Avg Trust Score</p>
                              <p className="text-2xl font-bold text-zinc-900">{systemStats.averageTrustScore.toFixed(2)}</p>
                              <p className="text-xs text-emerald-600 font-medium mt-1">
                                Out of 5.0
                              </p>
                            </div>
                          </div>
                        </Card>
                      </div>

                      {/* Recent Activity */}
                      <Card className="p-6">
                        <h2 className="text-xl font-bold text-zinc-900 mb-4">Recent Admin Actions</h2>
                        <div className="space-y-3">
                          {auditLog.slice(0, 10).map((action) => (
                            <div key={action.id} className="flex items-center gap-4 p-3 bg-zinc-50 rounded-lg">
                              <div className={`p-2 rounded-lg ${action.action === 'DELETE' || action.action === 'SUSPEND'
                                  ? 'bg-red-100 text-red-600'
                                  : action.action === 'VERIFY'
                                    ? 'bg-emerald-100 text-emerald-600'
                                    : 'bg-blue-100 text-blue-600'
                                }`}>
                                {action.action === 'DELETE' ? <AlertTriangle size={16} /> :
                                  action.action === 'VERIFY' ? <CheckCircle2 size={16} /> :
                                    <Activity size={16} />}
                              </div>
                              <div className="flex-1">
                                <p className="text-sm font-medium text-zinc-900">{action.details}</p>
                                <p className="text-xs text-zinc-500">{new Date(action.timestamp).toLocaleString()}</p>
                              </div>
                              <Badge variant={action.entityType === 'EMPLOYEE' ? 'blue' : action.entityType === 'ORGANIZATION' ? 'purple' : 'gray'}>
                                {action.entityType}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </Card>
                    </div>
                  )}

                  {activeView === AdminViewTab.EMPLOYEES && (() => {
                    const filteredEmployees = employees.filter(emp => {
                      const matchesSearch = empSearch === '' ||
                        emp.fullName.toLowerCase().includes(empSearch.toLowerCase()) ||
                        emp.euid.toLowerCase().includes(empSearch.toLowerCase()) ||
                        emp.email.toLowerCase().includes(empSearch.toLowerCase());

                      const matchesFilter = empFilter === 'all' ||
                        (empFilter === 'verified' && emp.panVerified && emp.aadhaarVerified) ||
                        (empFilter === 'unverified' && (!emp.panVerified || !emp.aadhaarVerified));

                      return matchesSearch && matchesFilter;
                    });

                    return (
                    <div className="p-8">
                      <div className="flex justify-between items-center mb-6">
                        <h1 className="text-3xl font-bold text-zinc-900">Employee Management</h1>
                      </div>

                      {/* Search and Filter */}
                      <div className="mb-6 flex gap-4">
                        <div className="flex-1 relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
                          <input
                            type="text"
                            placeholder="Search by name, EUID, or email..."
                            value={empSearch}
                            onChange={(e) => setEmpSearch(e.target.value)}
                            className="w-full h-11 pl-11 pr-4 rounded-lg border border-zinc-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all"
                          />
                        </div>
                        <select
                          value={empFilter}
                          onChange={(e) => setEmpFilter(e.target.value as any)}
                          className="h-11 px-4 rounded-lg border border-zinc-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all"
                        >
                          <option value="all">All Employees</option>
                          <option value="verified">Verified Only</option>
                          <option value="unverified">Unverified Only</option>
                        </select>
                      </div>

                      <div className="space-y-4">
                        {filteredEmployees.map((emp) => (
                          <Card key={emp.id} className="p-6">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className="h-12 w-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                                  {emp.fullName.split(' ').map(n => n[0]).join('')}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h3 className="font-bold text-zinc-900">{emp.fullName}</h3>
                                    <Badge variant="gray" className="text-xs">{emp.euid}</Badge>
                                  </div>
                                  <p className="text-sm text-zinc-600">{emp.email}</p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Badge variant={emp.panVerified ? 'green' : 'gray'} className="text-xs">
                                      PAN {emp.panVerified ? '✓' : '✗'}
                                    </Badge>
                                    <Badge variant={emp.aadhaarVerified ? 'green' : 'gray'} className="text-xs">
                                      Aadhaar {emp.aadhaarVerified ? '✓' : '✗'}
                                    </Badge>
                                    <Badge variant={emp.addressVerified ? 'green' : 'gray'} className="text-xs">
                                      Address {emp.addressVerified ? '✓' : '✗'}
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-4">
                                <div className="text-right">
                                  <p className="text-sm text-zinc-600 font-medium">Trust Score</p>
                                  <p className="text-2xl font-bold text-zinc-900">{emp.overallRating.toFixed(1)}</p>
                                  {emp.incidentCount > 0 && (
                                    <p className="text-xs text-red-600 font-medium">{emp.incidentCount} incidents</p>
                                  )}
                                </div>
                                <div className="flex gap-2">
                                  {!emp.panVerified && (
                                    <button
                                      onClick={() => onVerifyEmployee(emp.id, 'PAN')}
                                      className="px-3 py-2 text-sm bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-all"
                                    >
                                      Verify PAN
                                    </button>
                                  )}
                                  {!emp.aadhaarVerified && (
                                    <button
                                      onClick={() => onVerifyEmployee(emp.id, 'AADHAAR')}
                                      className="px-3 py-2 text-sm bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-all"
                                    >
                                      Verify Aadhaar
                                    </button>
                                  )}
                                  <button
                                    onClick={() => onDeleteEmployee(emp.id)}
                                    className="px-3 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                    );
                  })()}

                  {activeView === AdminViewTab.ORGANIZATIONS && (() => {
                    const filteredOrgs = organizations.filter(org => {
                      const matchesSearch = orgSearch === '' ||
                        org.name.toLowerCase().includes(orgSearch.toLowerCase()) ||
                        (org.gstin && org.gstin.toLowerCase().includes(orgSearch.toLowerCase())) ||
                        (org.dealerCode && org.dealerCode.toLowerCase().includes(orgSearch.toLowerCase()));

                      const matchesFilter = orgStatusFilter === 'all' || org.status === orgStatusFilter;

                      return matchesSearch && matchesFilter;
                    });

                    return (
                    <div className="p-8">
                      <h1 className="text-3xl font-bold text-zinc-900 mb-6">Organization Management</h1>

                      {/* Search and Filter */}
                      <div className="mb-6 flex gap-4">
                        <div className="flex-1 relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
                          <input
                            type="text"
                            placeholder="Search by name, GSTIN, or dealer code..."
                            value={orgSearch}
                            onChange={(e) => setOrgSearch(e.target.value)}
                            className="w-full h-11 pl-11 pr-4 rounded-lg border border-zinc-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all"
                          />
                        </div>
                        <select
                          value={orgStatusFilter}
                          onChange={(e) => setOrgStatusFilter(e.target.value as any)}
                          className="h-11 px-4 rounded-lg border border-zinc-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all"
                        >
                          <option value="all">All Status</option>
                          {Object.values(OrgStatus).map(status => (
                            <option key={status} value={status}>{status}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-4">
                        {filteredOrgs.map((org) => (
                          <Card key={org.id} className="p-6">
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="flex items-center gap-3 mb-2">
                                  <h3 className="font-bold text-zinc-900 text-lg">{org.name}</h3>
                                  <Badge variant={org.type === 'DEALER' ? 'blue' : org.type === 'WORKSHOP' ? 'purple' : 'indigo'}>
                                    {org.type}
                                  </Badge>
                                  <Badge variant={
                                    org.status === OrgStatus.ACTIVE ? 'green' :
                                      org.status === OrgStatus.BANNED ? 'red' :
                                        org.status === OrgStatus.CLOSED ? 'gray' : 'yellow'
                                  }>
                                    {org.status}
                                  </Badge>
                                </div>
                                <div className="flex items-center gap-4 text-sm text-zinc-600">
                                  <span>GSTIN: {org.gstin || 'N/A'}</span>
                                  <span>Dealer Code: {org.dealerCode || 'N/A'}</span>
                                  <span>Trust Score: <strong>{org.trustScore}</strong></span>
                                  <span>{org.branches.length} branches</span>
                                </div>
                              </div>
                              <div className="flex gap-2">
                                {org.status === OrgStatus.ACTIVE && (
                                  <button
                                    onClick={() => onChangeOrgStatus(org.id, OrgStatus.BANNED)}
                                    className="px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all"
                                  >
                                    Ban Organization
                                  </button>
                                )}
                                {org.status === OrgStatus.BANNED && (
                                  <button
                                    onClick={() => onChangeOrgStatus(org.id, OrgStatus.ACTIVE)}
                                    className="px-4 py-2 text-sm bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-all"
                                  >
                                    Restore
                                  </button>
                                )}
                                <button
                                  onClick={() => onDeleteOrg(org.id)}
                                  className="px-4 py-2 text-sm bg-zinc-800 hover:bg-zinc-900 text-white rounded-lg transition-all"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                    );
                  })()}

                  {activeView === AdminViewTab.REVIEWS && (
                    <div className="p-8">
                      <h1 className="text-3xl font-bold text-zinc-900 mb-6">Review Management</h1>

                      <div className="space-y-4">
                        {Object.entries(reviews).map(([empId, empReviews]) =>
                          empReviews.map((review) => {
                            const employee = employees.find(e => e.id === empId);
                            return (
                              <Card key={review.id} className="p-6">
                                <div className="flex items-center justify-between">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                      <h3 className="font-bold text-zinc-900">{employee?.fullName || 'Unknown Employee'}</h3>
                                      <Badge variant={review.type === ReviewType.EXIT ? 'red' : review.type === ReviewType.INCIDENT ? 'yellow' : 'blue'}>
                                        {review.type}
                                      </Badge>
                                      <Badge variant={review.status === VerificationStatus.VERIFIED ? 'green' : review.status === VerificationStatus.DISPUTED ? 'red' : 'yellow'}>
                                        {review.status}
                                      </Badge>
                                    </div>
                                    <p className="text-sm text-zinc-600 mb-2">
                                      From: <strong>{review.orgName}</strong> • Reviewer: {review.reviewerName} ({review.reviewerRole})
                                    </p>
                                    <p className="text-sm text-zinc-700 mb-3">{review.feedback}</p>
                                    <div className="flex items-center gap-3 text-sm">
                                      <span className="text-zinc-600">Ratings:</span>
                                      {Object.entries(review.ratings).map(([key, val]) => (
                                        <span key={key} className="text-zinc-700">
                                          {key.charAt(0).toUpperCase() + key.slice(1)}: <strong>{val}/5</strong>
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => onFlagReview(review.id, empId, 'Manual admin flag')}
                                      className="px-4 py-2 text-sm bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg transition-all"
                                    >
                                      Flag
                                    </button>
                                    <button
                                      onClick={() => onDeleteReview(review.id, empId)}
                                      className="px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all"
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </div>
                              </Card>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}

                  {activeView === AdminViewTab.TICKETS && (
                    <div className="p-8">
                      <h1 className="text-3xl font-bold text-zinc-900 mb-6">Ticket Management</h1>

                      <div className="space-y-4">
                        {tickets.map((ticket) => (
                          <Card key={ticket.id} className="p-6">
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <h3 className="font-bold text-zinc-900">{ticket.id}</h3>
                                  <Badge variant={ticket.type === SupportTicketType.RELEASE_REQUEST ? 'blue' : ticket.type === SupportTicketType.ORG_CLOSURE ? 'red' : 'purple'}>
                                    {ticket.type}
                                  </Badge>
                                  <Badge variant={
                                    ticket.status === TicketStatus.APPROVED ? 'green' :
                                      ticket.status === TicketStatus.REJECTED ? 'red' :
                                        ticket.status === TicketStatus.IN_REVIEW ? 'yellow' : 'gray'
                                  }>
                                    {ticket.status}
                                  </Badge>
                                  {ticket.priority !== 'NORMAL' && (
                                    <Badge variant={ticket.priority === 'CRITICAL' ? 'red' : 'yellow'}>
                                      {ticket.priority}
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-sm text-zinc-600 mb-2">
                                  Requester: <strong>{ticket.requesterName}</strong> • Subject: {ticket.subjectName}
                                </p>
                                <p className="text-sm text-zinc-700 mb-2">{ticket.reason}</p>
                                <p className="text-xs text-zinc-500">
                                  Created: {new Date(ticket.createdAt).toLocaleString()}
                                </p>
                              </div>
                              {(ticket.status === TicketStatus.OPEN || ticket.status === TicketStatus.IN_REVIEW) && (
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => onUpdateTicket(ticket.id, 'APPROVE', 'Approved by admin')}
                                    className="px-4 py-2 text-sm bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-all"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    onClick={() => onUpdateTicket(ticket.id, 'REJECT', 'Rejected by admin')}
                                    className="px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all"
                                  >
                                    Reject
                                  </button>
                                </div>
                              )}
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeView === AdminViewTab.ANALYTICS && (
                    <div className="p-8">
                      <h1 className="text-3xl font-bold text-zinc-900 mb-6">Analytics & Reports</h1>

                      <div className="grid grid-cols-2 gap-6 mb-6">
                        <Card className="p-6">
                          <h3 className="font-bold text-zinc-900 mb-4">Employee Trust Score Distribution</h3>
                          <div className="space-y-3">
                            {[5, 4, 3, 2, 1].map(score => {
                              const count = employees.filter(e => Math.floor(e.overallRating) === score).length;
                              const percentage = employees.length > 0 ? (count / employees.length) * 100 : 0;
                              return (
                                <div key={score}>
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-sm text-zinc-600">{score} Stars</span>
                                    <span className="text-sm font-semibold text-zinc-900">{count} employees</span>
                                  </div>
                                  <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                                    <div
                                      className={`h-full ${score >= 4 ? 'bg-emerald-500' : score >= 3 ? 'bg-amber-500' : 'bg-red-500'
                                        }`}
                                      style={{ width: `${percentage}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </Card>

                        <Card className="p-6">
                          <h3 className="font-bold text-zinc-900 mb-4">Organization Status</h3>
                          <div className="space-y-3">
                            {Object.values(OrgStatus).map(status => {
                              const count = organizations.filter(o => o.status === status).length;
                              return (
                                <div key={status} className="flex items-center justify-between p-3 bg-zinc-50 rounded-lg">
                                  <span className="text-sm font-medium text-zinc-700">{status}</span>
                                  <span className="text-lg font-bold text-zinc-900">{count}</span>
                                </div>
                              );
                            })}
                          </div>
                        </Card>
                      </div>

                      <Card className="p-6">
                        <h3 className="font-bold text-zinc-900 mb-4">System Health Metrics</h3>
                        <div className="grid grid-cols-3 gap-6">
                          <div>
                            <p className="text-sm text-zinc-600 mb-2">Review Submission Rate</p>
                            <p className="text-3xl font-bold text-zinc-900">{systemStats.totalReviews}</p>
                            <p className="text-xs text-zinc-500 mt-1">Total reviews submitted</p>
                          </div>
                          <div>
                            <p className="text-sm text-zinc-600 mb-2">Ticket Resolution Rate</p>
                            <p className="text-3xl font-bold text-zinc-900">
                              {tickets.length > 0 ? Math.round((tickets.filter(t => t.status === TicketStatus.APPROVED || t.status === TicketStatus.REJECTED).length / tickets.length) * 100) : 0}%
                            </p>
                            <p className="text-xs text-zinc-500 mt-1">Tickets resolved</p>
                          </div>
                          <div>
                            <p className="text-sm text-zinc-600 mb-2">Employee Incident Rate</p>
                            <p className="text-3xl font-bold text-zinc-900">
                              {employees.length > 0 ? Math.round((employees.filter(e => e.incidentCount > 0).length / employees.length) * 100) : 0}%
                            </p>
                            <p className="text-xs text-zinc-500 mt-1">Employees with incidents</p>
                          </div>
                        </div>
                      </Card>
                    </div>
                  )}

                  {activeView === AdminViewTab.AUDIT_LOG && (
                    <div className="p-8">
                      <h1 className="text-3xl font-bold text-zinc-900 mb-6">Audit Log</h1>

                      <div className="space-y-3">
                        {auditLog.map((action) => (
                          <Card key={action.id} className="p-4">
                            <div className="flex items-center gap-4">
                              <div className={`p-3 rounded-lg ${action.action === 'DELETE' || action.action === 'SUSPEND'
                                  ? 'bg-red-100 text-red-600'
                                  : action.action === 'VERIFY'
                                    ? 'bg-emerald-100 text-emerald-600'
                                    : 'bg-blue-100 text-blue-600'
                                }`}>
                                {action.action === 'DELETE' ? <AlertTriangle size={20} /> :
                                  action.action === 'VERIFY' ? <CheckCircle2 size={20} /> :
                                    action.action === 'SUSPEND' ? <ShieldAlert size={20} /> :
                                      <Activity size={20} />}
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-1">
                                  <Badge variant={action.action === 'DELETE' ? 'red' : action.action === 'VERIFY' ? 'green' : 'blue'}>
                                    {action.action}
                                  </Badge>
                                  <Badge variant="gray">{action.entityType}</Badge>
                                  <span className="text-xs text-zinc-500">{new Date(action.timestamp).toLocaleString()}</span>
                                </div>
                                <p className="text-sm font-medium text-zinc-900">{action.details}</p>
                                <p className="text-xs text-zinc-600 mt-1">By: {action.adminName}</p>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}
                </main>
              </div>
              );
};

              export default function App() {
  const [role, setRole] = useState<UserRole | null>(null);
              const [activeTab, setActiveTab] = useState('dashboard');
              const [currentUserProfile, setCurrentUserProfile] = useState<EmployeeProfile | null>(null);
              const [globalEmployees, setGlobalEmployees] = useState<EmployeeProfile[]>(MOCK_EMPLOYEES);
              const [globalReviews, setGlobalReviews] = useState<Record<string, EmployerReview[]>>(MOCK_REVIEWS);
                const [globalOrgs, setGlobalOrgs] = useState<Organization[]>(MOCK_ORGS);
                const [globalTickets, setGlobalTickets] = useState<SupportTicket[]>(MOCK_TICKETS);
                const [showAIInsights, setShowAIInsights] = useState(false);

                // Admin state
                const [globalAdminActions, setGlobalAdminActions] = useState<AdminAction[]>(MOCK_ADMIN_ACTIONS);
                const [globalOrgReviews, setGlobalOrgReviews] = useState<Record<string, EmployeeToOrgReview[]>>(MOCK_ORG_REVIEWS);
                  const [adminViewTab, setAdminViewTab] = useState<AdminViewTab>(AdminViewTab.DASHBOARD);

                    // Hiring Manager state
                    const [savedCandidates, setSavedCandidates] = useState<SavedCandidate[]>(MOCK_SAVED_CANDIDATES);
                    const [candidateNotes, setCandidateNotes] = useState<typeof MOCK_CANDIDATE_NOTES>(MOCK_CANDIDATE_NOTES);
                      const [compareList, setCompareList] = useState<string[]>([]); // Employee IDs to compare

  const handleTicketAction = (ticketId: string, action: 'APPROVE' | 'REJECT', comment: string) => {
    const ticket = globalTickets.find(t => t.id === ticketId);
                      if (!ticket) return;

                      const newStatus = action === 'APPROVE' ? TicketStatus.APPROVED : TicketStatus.REJECTED;

    setGlobalTickets(prev => prev.map(t => t.id === ticketId ? {
                        ...t,
                        status: newStatus,
                      updatedAt: new Date().toISOString(),
                      auditLog: [...t.auditLog, {adminId: 'admin-1', action: `Ticket ${action}`, timestamp: new Date().toISOString(), comment }]
    } : t));

                      if (action === 'APPROVE') {
      if (ticket.type === SupportTicketType.RELEASE_REQUEST) {
                        setGlobalEmployees(prev => prev.map(emp => emp.id === ticket.subjectId ? { ...emp, status: EmploymentLinkStatus.ORPHANED_SUPPORT } : emp));
      } else if (ticket.type === SupportTicketType.ORG_CLOSURE) {
                        setGlobalOrgs(prev => prev.map(org => org.id === ticket.subjectId ? { ...org, status: OrgStatus.CLOSED } : org));
        // Bulk release employees
        setGlobalEmployees(prev => prev.map(emp => {
          // In a real app we'd check if employee is in this org
          // For mock, we'll assume the system knows who to orphan
          const isAffected = globalReviews[emp.id]?.some(r => r.orgId === ticket.subjectId && !r.endDate);
                      return isAffected ? {...emp, status: EmploymentLinkStatus.ORPHANED_CLOSED } : emp;
        }));
      }
    }
  };

  const updateGlobalReviews = (empId: string, newReview: EmployerReview) => {
                        setGlobalReviews(prev => {
                          const empReviews = prev[empId] || [];
                          return {
                            ...prev,
                            [empId]: [newReview, ...empReviews]
                          };
                        });

    // Update the employee overall rating in real-time
    setGlobalEmployees(prev => prev.map(emp => {
      if (emp.id === empId) {
        const empReviews = [newReview, ...(globalReviews[empId] || [])];

        // Trust Math: Downweight ratings from BANNED organizations
        const calculateWeightedAvg = (reviews: EmployerReview[]) => {
                        let totalScore = 0;
                      let totalWeight = 0;

          reviews.forEach(rev => {
            const org = globalOrgs.find(o => o.id === rev.orgId);
                      const weight = org?.status === OrgStatus.BANNED ? 0.2 : 1.0; // 80% reduction for banned orgs

                      const ratValues = Object.values(rev.ratings) as number[];
            const avgRat = ratValues.reduce((a, b) => a + b, 0) / ratValues.length;

                      totalScore += (avgRat * weight);
                      totalWeight += weight;
          });

          return totalWeight > 0 ? totalScore / totalWeight : 0;
        };

                      const avgScore = calculateWeightedAvg(empReviews);

                      return {
                        ...emp,
                        overallRating: avgScore,
          incidentCount: empReviews.filter(r => r.type === ReviewType.INCIDENT).length,
                      status: newReview.type === ReviewType.EXIT ? EmploymentLinkStatus.EXITED : emp.status
        };
      }
                      return emp;
    }));
  };

                      // Admin CRUD Handlers
                      const logAdminAction = (action: Omit<AdminAction, 'id' | 'timestamp' | 'adminId' | 'adminName'>) => {
    const newAction: AdminAction = {
                        ...action,
                        id: `act-${Date.now()}`,
                      adminId: 'admin-1',
                      adminName: 'TrustLink Admin',
                      timestamp: new Date().toISOString()
    };
    setGlobalAdminActions(prev => [newAction, ...prev]);
  };

                      const handleAdminUpdateEmployee = (empId: string, updates: Partial<EmployeeProfile>) => {
                        setGlobalEmployees(prev => prev.map(emp => emp.id === empId ? { ...emp, ...updates } : emp));
                        logAdminAction({
                          action: 'UPDATE',
                        entityType: 'EMPLOYEE',
                        entityId: empId,
                        details: `Updated employee profile: ${updates.fullName || empId}`,
                        metadata: updates
    });
  };

  const handleAdminDeleteEmployee = (empId: string) => {
    const employee = globalEmployees.find(e => e.id === empId);
    setGlobalEmployees(prev => prev.filter(emp => emp.id !== empId));
    setGlobalReviews(prev => {
      const {[empId]: _, ...rest } = prev;
                        return rest;
    });
                        logAdminAction({
                          action: 'DELETE',
                        entityType: 'EMPLOYEE',
                        entityId: empId,
                        details: `Deleted employee: ${employee?.fullName || empId}`,
                        metadata: {deletedEmployee: employee }
    });
  };

  const handleAdminVerifyEmployee = (empId: string, verificationType: 'PAN' | 'AADHAAR' | 'ADDRESS') => {
                          setGlobalEmployees(prev => prev.map(emp => {
                            if (emp.id === empId) {
                              if (verificationType === 'PAN') return { ...emp, panVerified: true };
                              if (verificationType === 'AADHAAR') return { ...emp, aadhaarVerified: true };
                              if (verificationType === 'ADDRESS') return { ...emp, addressVerified: true };
                            }
                            return emp;
                          }));
                        logAdminAction({
                          action: 'VERIFY',
                        entityType: 'EMPLOYEE',
                        entityId: empId,
                        details: `Verified ${verificationType} for employee ${empId}`,
                        metadata: {verificationType}
    });
  };

                        const handleAdminUpdateOrg = (orgId: string, updates: Partial<Organization>) => {
                          setGlobalOrgs(prev => prev.map(org => org.id === orgId ? { ...org, ...updates } : org));
                          logAdminAction({
                            action: 'UPDATE',
                          entityType: 'ORGANIZATION',
                          entityId: orgId,
                          details: `Updated organization: ${updates.name || orgId}`,
                          metadata: updates
    });
  };

  const handleAdminDeleteOrg = (orgId: string) => {
    const org = globalOrgs.find(o => o.id === orgId);
    setGlobalOrgs(prev => prev.filter(o => o.id !== orgId));
                          logAdminAction({
                            action: 'DELETE',
                          entityType: 'ORGANIZATION',
                          entityId: orgId,
                          details: `Deleted organization: ${org?.name || orgId}`,
                          metadata: {deletedOrg: org }
    });
  };

  const handleAdminChangeOrgStatus = (orgId: string, status: OrgStatus) => {
    const org = globalOrgs.find(o => o.id === orgId);
    setGlobalOrgs(prev => prev.map(o => o.id === orgId ? {...o, status} : o));
                          logAdminAction({
                            action: status === OrgStatus.BANNED ? 'SUSPEND' : 'UPDATE',
                          entityType: 'ORGANIZATION',
                          entityId: orgId,
                          details: `Changed organization status to ${status}: ${org?.name || orgId}`,
                          metadata: {oldStatus: org?.status, newStatus: status }
    });
  };

                          const handleAdminUpdateReview = (reviewId: string, empId: string, updates: Partial<EmployerReview>) => {
                            setGlobalReviews(prev => ({
                              ...prev,
                              [empId]: (prev[empId] || []).map(r => r.id === reviewId ? { ...r, ...updates } : r)
                            }));
                            logAdminAction({
                              action: 'UPDATE',
                            entityType: 'REVIEW',
                            entityId: reviewId,
                            details: `Updated review #${reviewId}`,
                            metadata: {empId, updates}
    });
  };

  const handleAdminDeleteReview = (reviewId: string, empId: string) => {
                              setGlobalReviews(prev => ({
                                ...prev,
                                [empId]: (prev[empId] || []).filter(r => r.id !== reviewId)
                              }));
                            logAdminAction({
                              action: 'DELETE',
                            entityType: 'REVIEW',
                            entityId: reviewId,
                            details: `Deleted review #${reviewId}`,
                            metadata: {empId}
    });
  };

  const handleAdminFlagReview = (reviewId: string, empId: string, reason: string) => {
                              logAdminAction({
                                action: 'UPDATE',
                                entityType: 'REVIEW',
                                entityId: reviewId,
                                details: `Flagged review as fraudulent: ${reason}`,
                                metadata: { empId, reason, flagged: true }
                              });
  };

  const handleAdminBulkApproveTickets = (ticketIds: string[], decision: 'APPROVED' | 'REJECTED') => {
                              setGlobalTickets(prev => prev.map(t =>
                                ticketIds.includes(t.id) ? {
                                  ...t,
                                  status: decision === 'APPROVED' ? TicketStatus.APPROVED : TicketStatus.REJECTED,
                                  updatedAt: new Date().toISOString(),
                                  auditLog: [...t.auditLog, {
                                    adminId: 'admin-1',
                                    action: `Bulk ${decision}`,
                                    timestamp: new Date().toISOString(),
                                    comment: `Bulk action by admin`
                                  }]
                                } : t
                              ));
                            logAdminAction({
                              action: 'UPDATE',
                            entityType: 'TICKET',
                            entityId: ticketIds.join(','),
                            details: `Bulk ${decision} ${ticketIds.length} tickets`,
                            metadata: {ticketIds, decision}
    });
  };

  // Hiring Manager handlers
  const handleSaveCandidate = (employeeId: string, notes: string = '', stage: CandidateStage = CandidateStage.IDENTIFIED) => {
    const newSaved: SavedCandidate = {
                              id: `saved-${Date.now()}`,
                            employeeId,
                            savedBy: 'hiring-manager-1',
                            savedAt: new Date().toISOString(),
                            notes,
                            stage,
                            priority: 'MEDIUM'
    };
    setSavedCandidates(prev => [newSaved, ...prev]);
  };

  const handleUnsaveCandidate = (savedId: string) => {
                              setSavedCandidates(prev => prev.filter(s => s.id !== savedId));
  };

  const handleUpdateCandidateStage = (savedId: string, newStage: CandidateStage) => {
                              setSavedCandidates(prev => prev.map(s => s.id === savedId ? { ...s, stage: newStage } : s));
  };

  const handleAddCandidateNote = (candidateId: string, note: string) => {
    const newNote = {
                              id: `note-${Date.now()}`,
                            candidateId,
                            authorName: 'Hiring Manager',
                            note,
                            timestamp: new Date().toISOString()
    };
    setCandidateNotes(prev => [newNote, ...prev]);
  };

  const handleToggleCompare = (employeeId: string) => {
                              setCompareList(prev => {
                                if (prev.includes(employeeId)) {
                                  return prev.filter(id => id !== employeeId);
                                } else if (prev.length < 3) {
                                  return [...prev, employeeId];
                                }
                                return prev;
                              });
  };

  const handleLogin = (selectedRole: UserRole, isSignup: boolean = false) => {
                              setRole(selectedRole);
                            if (selectedRole === UserRole.EMPLOYEE) {
                              setCurrentUserProfile({
                                ...globalEmployees[0],
                                onboardingComplete: !isSignup // If signing up, onboarding is FALSE. If logging in, it is TRUE.
                              });
    }
  };

                            if (!role) return <AuthScreen onLogin={handleLogin} />;

                            // Enforce Onboarding for Employees
                            if (role === UserRole.EMPLOYEE && currentUserProfile && !currentUserProfile.onboardingComplete) {
    return <EmployeeOnboardingWizard onComplete={() => setCurrentUserProfile({ ...currentUserProfile, onboardingComplete: true })} />;
  }

                            // Admin Dashboard
                            if (role === UserRole.TRUSTLINK_ADMIN) {
    return (
                            <TrustLinkAdminDashboard
                              employees={globalEmployees}
                              organizations={globalOrgs}
                              reviews={globalReviews}
                              orgReviews={globalOrgReviews}
                              tickets={globalTickets}
                              auditLog={globalAdminActions}
                              onUpdateEmployee={handleAdminUpdateEmployee}
                              onDeleteEmployee={handleAdminDeleteEmployee}
                              onVerifyEmployee={handleAdminVerifyEmployee}
                              onUpdateOrg={handleAdminUpdateOrg}
                              onDeleteOrg={handleAdminDeleteOrg}
                              onChangeOrgStatus={handleAdminChangeOrgStatus}
                              onUpdateReview={handleAdminUpdateReview}
                              onDeleteReview={handleAdminDeleteReview}
                              onFlagReview={handleAdminFlagReview}
                              onUpdateTicket={handleTicketAction}
                              onBulkApproveTickets={handleAdminBulkApproveTickets}
                              onLogout={() => { setRole(null); setCurrentUserProfile(null); }}
                            />
                            );
  }

                            return (
                            <div className="h-screen flex bg-zinc-50 font-sans overflow-hidden">
                              <aside className="hidden md:flex flex-col w-[280px] bg-white border-r border-zinc-200/80 p-6 flex-shrink-0 z-30 shadow-sm">
                                <div className="flex items-center gap-3 mb-10 cursor-pointer group" onClick={() => { setRole(null); setCurrentUserProfile(null); }}>
                                  <div className="bg-gradient-to-br from-zinc-900 to-zinc-700 text-white p-2.5 rounded-xl shadow-lg shadow-zinc-900/10 group-hover:shadow-xl group-hover:scale-105 transition-all duration-300"><ShieldCheck size={20} strokeWidth={2.5} /></div>
                                  <span className="font-bold text-lg bg-gradient-to-r from-zinc-900 via-zinc-800 to-zinc-900 bg-clip-text text-transparent tracking-tight">TrustLink</span>
                                </div>

                                <nav className="flex-1 space-y-1">
                                  <NavItem id="dashboard" label="Dashboard" icon={Fingerprint} active={activeTab === 'dashboard'} onClick={setActiveTab} />
                                  {role === UserRole.DEALERSHIP_OWNER && (
                                    <>
                                      <NavItem id="roster" label="Employees" icon={Users} active={activeTab === 'roster'} onClick={setActiveTab} />
                                      <NavItem id="search" label="Find Talent" icon={Search} active={activeTab === 'search'} onClick={setActiveTab} />
                                      <NavItem id="saved" label="Saved Candidates" icon={Star} active={activeTab === 'saved'} onClick={setActiveTab} />
                                      <NavItem id="tickets" label="Support Tickets" icon={Ticket} active={activeTab === 'tickets'} onClick={setActiveTab} />
                                      <NavItem id="org-settings" label="Settings" icon={Settings} active={activeTab === 'org-settings'} onClick={setActiveTab} />
                                    </>
                                  )}
                                  {(role === UserRole.VERIFIER || role === UserRole.AUDITOR) && (
                                    <NavItem id="support" label="Support" icon={ShieldQuestion} active={activeTab === 'support'} onClick={setActiveTab} />
                                  )}
                                  {role === UserRole.AUDITOR && (
                                    <NavItem id="audits" label="Audits" icon={Scale} active={activeTab === 'audits'} onClick={setActiveTab} />
                                  )}
                                  {role === UserRole.EMPLOYEE && (
                                    <>
                                      <NavItem id="my-tickets" label="My Tickets" icon={Ticket} active={activeTab === 'my-tickets'} onClick={setActiveTab} />
                                      <NavItem id="analytics" label="Analytics" icon={BarChart3} active={activeTab === 'analytics'} onClick={setActiveTab} />
                                      <NavItem id="settings" label="Settings" icon={Settings} active={activeTab === 'settings'} onClick={setActiveTab} />
                                    </>
                                  )}
                                  <NavItem id="history" label="History" icon={History} active={activeTab === 'history'} onClick={setActiveTab} />
                                  {role === UserRole.DEALERSHIP_OWNER && (
                                    <NavItem id="reports" label="Analytics" icon={FileBarChart} active={activeTab === 'reports'} onClick={setActiveTab} />
                                  )}
                                </nav>

                                <div className="pt-6 border-t border-zinc-100 space-y-3">
                                  <div className="flex items-center gap-3 p-3.5 rounded-xl bg-gradient-to-br from-zinc-50 to-zinc-100/50 border border-zinc-200/60 shadow-sm hover:shadow-md transition-all duration-300">
                                    <div className="h-10 w-10 bg-gradient-to-br from-zinc-200 to-zinc-300 rounded-full flex items-center justify-center font-semibold text-sm text-zinc-700 ring-2 ring-white shadow-sm">{role === UserRole.EMPLOYEE ? 'RS' : 'AH'}</div>
                                    <div className="overflow-hidden flex-1">
                                      <p className="text-sm font-semibold text-zinc-900 truncate tracking-tight">{role === UserRole.EMPLOYEE ? (currentUserProfile?.fullName || 'Rahul Sharma') : 'Advaith Hyundai'}</p>
                                      <p className="text-xs text-zinc-500 truncate capitalize font-medium">{role.replace('_', ' ').toLowerCase()}</p>
                                    </div>
                                  </div>
                                  <button onClick={() => { setRole(null); setCurrentUserProfile(null); }} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 hover:text-red-700 transition-all duration-200 border border-transparent hover:border-red-100">
                                    <LogOut size={18} strokeWidth={2.5} /> Log Out
                                  </button>
                                </div>
                              </aside>

                              <main className="flex-1 relative flex flex-col h-full overflow-hidden bg-gradient-to-br from-zinc-50 via-white to-zinc-50">
                                <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:20px_20px] opacity-30 pointer-events-none" />

                                {/* App Shell Header */}
                                <header className="flex items-center justify-between px-8 py-5 border-b border-zinc-200/50 bg-white/70 backdrop-blur-xl sticky top-0 z-20 shadow-sm">
                                  <div className="flex items-center gap-4">
                                    <button className="text-zinc-400 hover:text-zinc-800 transition-colors p-1 rounded-md hover:bg-zinc-100/50">
                                      <PanelLeft size={20} strokeWidth={2} />
                                    </button>
                                    <div className="h-6 w-px bg-zinc-200/60 mx-1"></div>
                                    <div className="flex items-center gap-2 text-sm">
                                      <span className="text-zinc-500 font-medium hover:text-zinc-800 cursor-pointer transition-colors">Team</span>
                                      <span className="text-zinc-300">/</span>
                                      <span className="font-semibold text-zinc-900 capitalize tracking-tight">{activeTab.replace('-', ' ')}</span>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-6">
                                    <div className="relative hidden md:block group">
                                      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-indigo-500 transition-colors" />
                                      <input
                                        type="text"
                                        placeholder="Global search (Ctrl+K)..."
                                        className="pl-9 pr-4 py-2 bg-zinc-50/50 border border-zinc-200 hover:border-zinc-300 focus:bg-white focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/10 rounded-full text-sm w-64 transition-all outline-none"
                                      />
                                      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex gap-1">
                                        <span className="px-1.5 py-0.5 rounded-md bg-zinc-100 text-[10px] font-bold text-zinc-400 border border-zinc-200 shadow-sm">⌘</span>
                                        <span className="px-1.5 py-0.5 rounded-md bg-zinc-100 text-[10px] font-bold text-zinc-400 border border-zinc-200 shadow-sm">K</span>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                      <button className="relative p-2 text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100/50 rounded-full transition-all">
                                        <Bell size={20} strokeWidth={2} />
                                        <span className="absolute top-2 right-2.5 h-2 w-2 bg-rose-500 rounded-full border-2 border-white ring-1 ring-white"></span>
                                      </button>
                                      <button className="p-2 text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100/50 rounded-full transition-all">
                                        <Settings size={20} strokeWidth={2} />
                                      </button>
                                      <div className="h-8 w-px bg-zinc-200/60 mx-2"></div>
                                      <div className="h-8 w-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 p-[2px] shadow-sm cursor-pointer hover:scale-105 transition-transform">
                                        <div className="h-full w-full rounded-full bg-white p-0.5">
                                          <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${role}`} alt="User" className="h-full w-full rounded-full bg-zinc-50" />
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </header>

                                <div className="flex-1 overflow-y-auto p-8 relative z-10 w-full max-w-7xl mx-auto custom-scrollbar">
                                  <AnimatePresence mode="wait">
                                    <motion.div
                                      key={activeTab}
                                      initial={{ opacity: 0, y: 10 }}
                                      animate={{ opacity: 1, y: 0 }}
                                      exit={{ opacity: 0, y: -10 }}
                                      transition={{ duration: 0.2, ease: "easeInOut" }}
                                      className="h-full"
                                    >
                                      {activeTab === 'dashboard' && (
                                        role === UserRole.DEALERSHIP_OWNER ? <DealershipTerminal globalEmployees={globalEmployees} globalReviews={globalReviews} /> :
                                          (role === UserRole.VERIFIER || role === UserRole.AUDITOR) ? <SupportDashboard tickets={globalTickets} onAction={handleTicketAction} /> :
                                            <EmployeeDashboard
                                                emp={currentUserProfile || globalEmployees[0]}
                                                reviews={globalReviews[currentUserProfile?.id || globalEmployees[0].id] || []}
                                                orgs={globalOrgs}
                                                tickets={globalTickets}
                                                onCreateTicket={(type, reason) => {
                                                  const id = `TICK-${Math.floor(Math.random() * 900) + 100}`;
                                                  const newTicket: SupportTicket = {
                                                    id,
                                                    type,
                                                    subjectId: currentUserProfile?.id || '',
                                                    subjectName: currentUserProfile?.fullName || '',
                                                    requesterId: currentUserProfile?.id || '',
                                                    requesterName: currentUserProfile?.fullName || '',
                                                    reason,
                                                    evidence: ['hash_user_request_123'],
                                                    status: TicketStatus.OPEN,
                                                    priority: 'NORMAL',
                                                    createdAt: new Date().toISOString(),
                                                    updatedAt: new Date().toISOString(),
                                                    auditLog: []
                                                  };
                                                  setGlobalTickets(prev => [newTicket, ...prev]);
                                                  alert(`Support Ticket ${id} Created! We will review your request.`);
                                                }}
                                              />
                                      )}
                                      {activeTab === 'roster' && role === UserRole.DEALERSHIP_OWNER && (
                                        <OrgRosterView
                                          employees={globalEmployees}
                                          globalOrgs={globalOrgs}
                                          onCreateTicket={(type, reason) => {
                                            const id = `TICK-${Math.floor(Math.random() * 900) + 100}`;
                                            const newTicket: SupportTicket = {
                                              id,
                                              type,
                                              subjectId: 'org-1', // Mock current org
                                              subjectName: 'Advaith Hyundai',
                                              requesterId: 'owner-1',
                                              requesterName: 'Advaith Owner',
                                              reason,
                                              evidence: ['hash_org_evidence_456'],
                                              status: TicketStatus.OPEN,
                                              priority: 'HIGH',
                                              createdAt: new Date().toISOString(),
                                              updatedAt: new Date().toISOString(),
                                              auditLog: []
                                            };
                                            setGlobalTickets(prev => [newTicket, ...prev]);

                                            if (type === SupportTicketType.ORG_CLOSURE) {
                                              setGlobalOrgs(prev => prev.map(org => org.id === 'org-1' ? { ...org, status: OrgStatus.CLOSING } : org));
                                            }

                                            alert(`Support Request ${id} Created! ${type === SupportTicketType.ORG_CLOSURE ? 'Organization closure initiation' : 'Request'} is being reviewed.`);
                                          }}
                                          onAddMember={(newEmp) => setGlobalEmployees(prev => [...prev, newEmp])}
                                          onBulkOnboard={(newEmps) => setGlobalEmployees(prev => [...prev, ...newEmps])}
                                          onUpdateReview={(empId, rev) => updateGlobalReviews(empId, rev)}
                                          globalReviews={globalReviews}
                                        />
                                      )}
                                      {(activeTab === 'search' || activeTab === 'saved') && role === UserRole.DEALERSHIP_OWNER && (
                                        <HiringManagerDashboard
                                          globalEmployees={globalEmployees}
                                          globalReviews={globalReviews}
                                          globalOrgs={globalOrgs}
                                          savedCandidates={savedCandidates}
                                          candidateNotes={candidateNotes}
                                          compareList={compareList}
                                          onSaveCandidate={handleSaveCandidate}
                                          onUnsaveCandidate={handleUnsaveCandidate}
                                          onUpdateStage={handleUpdateCandidateStage}
                                          onAddNote={handleAddCandidateNote}
                                          onToggleCompare={handleToggleCompare}
                                        />
                                      )}
                                      {activeTab === 'my-tickets' && role === UserRole.EMPLOYEE && (
                                        <div className="space-y-6">
                                          <div className="bg-white p-8 rounded-xl border border-zinc-200 shadow-sm">
                                            <div className="flex items-center justify-between mb-8">
                                              <div>
                                                <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">My Support Tickets</h2>
                                                <p className="text-sm text-zinc-500 mt-1">Track your support requests and disputes</p>
                                              </div>
                                              <button
                                                onClick={() => {
                                                  const reason = prompt('Enter ticket reason:');
                                                  if (reason) {
                                                    const newTicket: SupportTicket = {
                                                      id: `TICK-${Math.floor(Math.random() * 900) + 100}`,
                                                      type: SupportTicketType.RELEASE_REQUEST,
                                                      subjectId: currentUserProfile?.id || globalEmployees[0].id,
                                                      subjectName: currentUserProfile?.fullName || globalEmployees[0].fullName,
                                                      requesterId: currentUserProfile?.id || globalEmployees[0].id,
                                                      requesterName: currentUserProfile?.fullName || globalEmployees[0].fullName,
                                                      reason: reason,
                                                      evidence: [],
                                                      status: TicketStatus.OPEN,
                                                      priority: 'NORMAL',
                                                      createdAt: new Date().toISOString(),
                                                      updatedAt: new Date().toISOString(),
                                                      auditLog: []
                                                    };
                                                    setGlobalTickets(prev => [newTicket, ...prev]);
                                                  }
                                                }}
                                                className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-sm font-medium transition-all shadow-sm hover:shadow-md flex items-center gap-2"
                                              >
                                                <PlusCircle size={16} />
                                                New Ticket
                                              </button>
                                            </div>

                                            <div className="space-y-4">
                                              {globalTickets
                                                .filter(t => t.subjectId === (currentUserProfile?.id || globalEmployees[0].id) || t.requesterId === (currentUserProfile?.id || globalEmployees[0].id))
                                                .map(ticket => (
                                                  <div key={ticket.id} className="bg-gradient-to-br from-zinc-50 to-white p-6 rounded-xl border border-zinc-200 hover:shadow-md transition-all">
                                                    <div className="flex items-start justify-between mb-4">
                                                      <div className="flex-1">
                                                        <div className="flex items-center gap-3 mb-2">
                                                          <span className="text-sm font-semibold text-zinc-900">{ticket.id}</span>
                                                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                                            ticket.status === TicketStatus.OPEN ? 'bg-blue-100 text-blue-700' :
                                                            ticket.status === TicketStatus.IN_REVIEW ? 'bg-amber-100 text-amber-700' :
                                                            ticket.status === TicketStatus.APPROVED ? 'bg-emerald-100 text-emerald-700' :
                                                            'bg-red-100 text-red-700'
                                                          }`}>
                                                            {ticket.status}
                                                          </span>
                                                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                                            ticket.priority === 'CRITICAL' ? 'bg-red-100 text-red-700' :
                                                            ticket.priority === 'HIGH' ? 'bg-orange-100 text-orange-700' :
                                                            'bg-zinc-100 text-zinc-700'
                                                          }`}>
                                                            {ticket.priority}
                                                          </span>
                                                        </div>
                                                        <p className="text-sm text-zinc-600 mb-2">
                                                          <span className="font-medium">Type:</span> {ticket.type.replace(/_/g, ' ')}
                                                        </p>
                                                        <p className="text-sm text-zinc-900 font-medium mb-1">{ticket.reason}</p>
                                                        <p className="text-xs text-zinc-500">
                                                          Created {new Date(ticket.createdAt).toLocaleDateString()} • Updated {new Date(ticket.updatedAt).toLocaleDateString()}
                                                        </p>
                                                      </div>
                                                    </div>
                                                    {ticket.auditLog.length > 0 && (
                                                      <div className="mt-4 pt-4 border-t border-zinc-200">
                                                        <p className="text-xs font-semibold text-zinc-700 mb-2">Recent Activity:</p>
                                                        <div className="space-y-1">
                                                          {ticket.auditLog.slice(0, 2).map((log, i) => (
                                                            <p key={i} className="text-xs text-zinc-600">
                                                              <span className="font-medium">{log.action}</span> by {log.adminId} - {log.comment}
                                                            </p>
                                                          ))}
                                                        </div>
                                                      </div>
                                                    )}
                                                  </div>
                                                ))}
                                              {globalTickets.filter(t => t.subjectId === (currentUserProfile?.id || globalEmployees[0].id) || t.requesterId === (currentUserProfile?.id || globalEmployees[0].id)).length === 0 && (
                                                <div className="text-center py-12">
                                                  <Ticket size={48} className="mx-auto text-zinc-300 mb-4" />
                                                  <p className="text-zinc-500 font-medium">No support tickets found</p>
                                                  <p className="text-sm text-zinc-400 mt-1">Create a new ticket to get started</p>
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                      )}
                                      {activeTab === 'analytics' && role === UserRole.EMPLOYEE && (
                                        <div className="space-y-6">
                                          <div className="bg-white p-8 rounded-xl border border-zinc-200 shadow-sm">
                                            <div className="flex items-center justify-between mb-8">
                                              <div>
                                                <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">My Analytics</h2>
                                                <p className="text-sm text-zinc-500 mt-1">Personal performance metrics and insights</p>
                                              </div>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
                                              {[
                                                {
                                                  label: 'Overall Rating',
                                                  value: (currentUserProfile?.overallRating || globalEmployees[0].overallRating).toFixed(1),
                                                  change: 'Excellent',
                                                  icon: Star,
                                                  gradient: 'from-amber-50 to-amber-100/40',
                                                  iconBg: 'bg-gradient-to-br from-amber-500 to-amber-600',
                                                  textGradient: 'from-amber-600 to-amber-700'
                                                },
                                                {
                                                  label: 'Total Reviews',
                                                  value: (globalReviews[currentUserProfile?.id || globalEmployees[0].id] || []).length.toString(),
                                                  change: 'All verified',
                                                  icon: FileText,
                                                  gradient: 'from-blue-50 to-blue-100/40',
                                                  iconBg: 'bg-gradient-to-br from-blue-500 to-blue-600',
                                                  textGradient: 'from-blue-600 to-blue-700'
                                                },
                                                {
                                                  label: 'Incident Count',
                                                  value: (currentUserProfile?.incidentCount || globalEmployees[0].incidentCount).toString(),
                                                  change: currentUserProfile?.incidentCount === 0 ? 'Clean record' : 'Needs attention',
                                                  icon: AlertTriangle,
                                                  gradient: currentUserProfile?.incidentCount === 0 ? 'from-emerald-50 to-emerald-100/40' : 'from-red-50 to-red-100/40',
                                                  iconBg: currentUserProfile?.incidentCount === 0 ? 'bg-gradient-to-br from-emerald-500 to-emerald-600' : 'bg-gradient-to-br from-red-500 to-red-600',
                                                  textGradient: currentUserProfile?.incidentCount === 0 ? 'from-emerald-600 to-emerald-700' : 'from-red-600 to-red-700'
                                                },
                                                {
                                                  label: 'Verified Skills',
                                                  value: (currentUserProfile?.skills || globalEmployees[0].skills).length.toString(),
                                                  change: 'Professional',
                                                  icon: Award,
                                                  gradient: 'from-indigo-50 to-indigo-100/40',
                                                  iconBg: 'bg-gradient-to-br from-indigo-500 to-indigo-600',
                                                  textGradient: 'from-indigo-600 to-indigo-700'
                                                }
                                              ].map((stat, i) => (
                                                <div key={i} className={`bg-gradient-to-br ${stat.gradient} p-6 rounded-xl border border-zinc-200/60 shadow-sm hover:shadow-lg hover:scale-[1.02] transition-all duration-300 group`}>
                                                  <div className="flex justify-between items-start mb-5">
                                                    <div className={`p-2.5 ${stat.iconBg} rounded-lg shadow-md text-white group-hover:scale-110 transition-transform duration-300`}>
                                                      <stat.icon size={20} strokeWidth={2.5} />
                                                    </div>
                                                    <span className="inline-flex items-center rounded-lg bg-white/80 backdrop-blur-sm px-2.5 py-1 text-xs font-semibold text-zinc-700 shadow-sm border border-zinc-200/50">{stat.change}</span>
                                                  </div>
                                                  <p className="text-xs font-medium text-zinc-600 mb-1.5 tracking-wide uppercase">{stat.label}</p>
                                                  <p className={`text-3xl font-bold bg-gradient-to-r ${stat.textGradient} bg-clip-text text-transparent tracking-tight`}>{stat.value}</p>
                                                </div>
                                              ))}
                                            </div>

                                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                              <div className="bg-gradient-to-br from-zinc-50 to-white p-6 rounded-xl border border-zinc-200">
                                                <h3 className="text-lg font-bold text-zinc-900 mb-4 flex items-center gap-2">
                                                  <BarChart3 size={20} className="text-zinc-700" />
                                                  Rating Breakdown
                                                </h3>
                                                {(() => {
                                                  const reviews = globalReviews[currentUserProfile?.id || globalEmployees[0].id] || [];
                                                  if (reviews.length === 0) {
                                                    return <p className="text-sm text-zinc-500">No reviews yet</p>;
                                                  }
                                                  const avgRatings = {
                                                    attendance: reviews.reduce((sum, r) => sum + r.ratings.attendance, 0) / reviews.length,
                                                    sopCompliance: reviews.reduce((sum, r) => sum + r.ratings.sopCompliance, 0) / reviews.length,
                                                    workQuality: reviews.reduce((sum, r) => sum + r.ratings.workQuality, 0) / reviews.length,
                                                    customerHandling: reviews.reduce((sum, r) => sum + r.ratings.customerHandling, 0) / reviews.length,
                                                    integrity: reviews.reduce((sum, r) => sum + r.ratings.integrity, 0) / reviews.length
                                                  };
                                                  return (
                                                    <div className="space-y-3">
                                                      {Object.entries(avgRatings).map(([key, value]) => (
                                                        <div key={key}>
                                                          <div className="flex justify-between items-center mb-1">
                                                            <span className="text-sm font-medium text-zinc-700 capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                                                            <span className="text-sm font-bold text-zinc-900">{value.toFixed(1)}/5</span>
                                                          </div>
                                                          <div className="h-2 bg-zinc-200 rounded-full overflow-hidden">
                                                            <div
                                                              className="h-full bg-gradient-to-r from-zinc-600 to-zinc-800 rounded-full transition-all duration-500"
                                                              style={{ width: `${(value / 5) * 100}%` }}
                                                            />
                                                          </div>
                                                        </div>
                                                      ))}
                                                    </div>
                                                  );
                                                })()}
                                              </div>

                                              <div className="bg-gradient-to-br from-zinc-50 to-white p-6 rounded-xl border border-zinc-200">
                                                <h3 className="text-lg font-bold text-zinc-900 mb-4 flex items-center gap-2">
                                                  <Award size={20} className="text-zinc-700" />
                                                  Skills & Expertise
                                                </h3>
                                                <div className="flex flex-wrap gap-2">
                                                  {(currentUserProfile?.skills || globalEmployees[0].skills).map((skill, i) => (
                                                    <span
                                                      key={i}
                                                      className="px-3 py-1.5 bg-gradient-to-r from-zinc-100 to-zinc-200 text-zinc-800 rounded-lg text-sm font-medium border border-zinc-300 shadow-sm hover:shadow-md transition-all"
                                                    >
                                                      {skill}
                                                    </span>
                                                  ))}
                                                </div>
                                              </div>
                                            </div>

                                            <div className="mt-6 bg-gradient-to-br from-blue-50 to-blue-100/40 p-6 rounded-xl border border-blue-200/60">
                                              <div className="flex items-start gap-4">
                                                <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg text-white">
                                                  <Lightbulb size={24} />
                                                </div>
                                                <div>
                                                  <h4 className="text-lg font-bold text-blue-900 mb-2">Profile Tip</h4>
                                                  <p className="text-sm text-blue-700">
                                                    {currentUserProfile?.overallRating >= 4.5
                                                      ? "Outstanding performance! Your excellent ratings make you highly attractive to top employers."
                                                      : currentUserProfile?.overallRating >= 3.5
                                                      ? "Good work! Focus on improving customer handling and SOP compliance to reach the next level."
                                                      : "Keep building your reputation. Request feedback from employers and work on areas needing improvement."}
                                                  </p>
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      )}
                                      {activeTab === 'support' && (role === UserRole.VERIFIER || role === UserRole.AUDITOR) && (
                                        <SupportDashboard tickets={globalTickets} onAction={handleTicketAction} />
                                      )}
                                      {activeTab === 'audits' && role === UserRole.AUDITOR && <AuditorView employees={globalEmployees} tickets={globalTickets} />}
                                      {activeTab === 'tickets' && role === UserRole.DEALERSHIP_OWNER && (
                                        <div className="space-y-6">
                                          <div className="bg-white p-8 rounded-xl border border-zinc-200 shadow-sm">
                                            <div className="flex items-center justify-between mb-8">
                                              <div>
                                                <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">Support Tickets</h2>
                                                <p className="text-sm text-zinc-500 mt-1">Manage organization support requests</p>
                                              </div>
                                              <button
                                                onClick={() => {
                                                  const reason = prompt('Enter ticket reason:');
                                                  if (reason) {
                                                    const newTicket: SupportTicket = {
                                                      id: `TICK-${Math.floor(Math.random() * 900) + 100}`,
                                                      type: SupportTicketType.ORG_CLOSURE,
                                                      subjectId: 'org-1',
                                                      subjectName: 'Advaith Hyundai',
                                                      requesterId: 'dealer-1',
                                                      requesterName: 'Advaith Hyundai',
                                                      reason: reason,
                                                      evidence: [],
                                                      status: TicketStatus.OPEN,
                                                      priority: 'NORMAL',
                                                      createdAt: new Date().toISOString(),
                                                      updatedAt: new Date().toISOString(),
                                                      auditLog: []
                                                    };
                                                    setGlobalTickets(prev => [newTicket, ...prev]);
                                                  }
                                                }}
                                                className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-sm font-medium transition-all shadow-sm hover:shadow-md flex items-center gap-2"
                                              >
                                                <PlusCircle size={16} />
                                                New Ticket
                                              </button>
                                            </div>

                                            <div className="space-y-4">
                                              {globalTickets
                                                .filter(t => t.subjectName === 'Advaith Hyundai' || t.requesterName === 'Advaith Hyundai')
                                                .map(ticket => (
                                                  <div key={ticket.id} className="bg-gradient-to-br from-zinc-50 to-white p-6 rounded-xl border border-zinc-200 hover:shadow-md transition-all">
                                                    <div className="flex items-start justify-between mb-4">
                                                      <div className="flex-1">
                                                        <div className="flex items-center gap-3 mb-2">
                                                          <span className="text-sm font-semibold text-zinc-900">{ticket.id}</span>
                                                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                                            ticket.status === TicketStatus.OPEN ? 'bg-blue-100 text-blue-700' :
                                                            ticket.status === TicketStatus.IN_REVIEW ? 'bg-amber-100 text-amber-700' :
                                                            ticket.status === TicketStatus.APPROVED ? 'bg-emerald-100 text-emerald-700' :
                                                            'bg-red-100 text-red-700'
                                                          }`}>
                                                            {ticket.status}
                                                          </span>
                                                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                                            ticket.priority === 'CRITICAL' ? 'bg-red-100 text-red-700' :
                                                            ticket.priority === 'HIGH' ? 'bg-orange-100 text-orange-700' :
                                                            'bg-zinc-100 text-zinc-700'
                                                          }`}>
                                                            {ticket.priority}
                                                          </span>
                                                        </div>
                                                        <p className="text-sm text-zinc-600 mb-2">
                                                          <span className="font-medium">Type:</span> {ticket.type.replace(/_/g, ' ')}
                                                        </p>
                                                        <p className="text-sm text-zinc-900 font-medium mb-1">{ticket.reason}</p>
                                                        <p className="text-xs text-zinc-500">
                                                          Created {new Date(ticket.createdAt).toLocaleDateString()} • Updated {new Date(ticket.updatedAt).toLocaleDateString()}
                                                        </p>
                                                      </div>
                                                    </div>
                                                    {ticket.auditLog.length > 0 && (
                                                      <div className="mt-4 pt-4 border-t border-zinc-200">
                                                        <p className="text-xs font-semibold text-zinc-700 mb-2">Recent Activity:</p>
                                                        <div className="space-y-1">
                                                          {ticket.auditLog.slice(0, 2).map((log, i) => (
                                                            <p key={i} className="text-xs text-zinc-600">
                                                              <span className="font-medium">{log.action}</span> by {log.adminId} - {log.comment}
                                                            </p>
                                                          ))}
                                                        </div>
                                                      </div>
                                                    )}
                                                  </div>
                                                ))}
                                              {globalTickets.filter(t => t.subjectName === 'Advaith Hyundai' || t.requesterName === 'Advaith Hyundai').length === 0 && (
                                                <div className="text-center py-12">
                                                  <Ticket size={48} className="mx-auto text-zinc-300 mb-4" />
                                                  <p className="text-zinc-500 font-medium">No support tickets found</p>
                                                  <p className="text-sm text-zinc-400 mt-1">Create a new ticket to get started</p>
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                      )}
                                      {activeTab === 'reports' && role === UserRole.DEALERSHIP_OWNER && (
                                        <div className="space-y-6">
                                          <div className="bg-white p-8 rounded-xl border border-zinc-200 shadow-sm">
                                            <div className="flex items-center justify-between mb-8">
                                              <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">Dealer Analytics</h2>
                                              <div className="flex gap-2">
                                                <button className="px-4 py-2 bg-white hover:bg-zinc-50 rounded-md text-xs font-medium text-zinc-700 hover:text-zinc-900 shadow-sm border border-zinc-200 transition-all">Export Report</button>
                                              </div>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
                                              {[
                                                { label: 'Total Headcount', value: '42', change: '+4 this month', icon: Users, gradient: 'from-indigo-50 to-indigo-100/40', iconBg: 'bg-gradient-to-br from-indigo-500 to-indigo-600', textGradient: 'from-indigo-600 to-indigo-700' },
                                                { label: 'Trust Score Avg', value: '4.8', change: 'Top 5% in Region', icon: Star, gradient: 'from-amber-50 to-amber-100/40', iconBg: 'bg-gradient-to-br from-amber-500 to-amber-600', textGradient: 'from-amber-600 to-amber-700' },
                                                { label: 'Verification Rate', value: '100%', change: 'All compliant', icon: ShieldCheck, gradient: 'from-emerald-50 to-emerald-100/40', iconBg: 'bg-gradient-to-br from-emerald-500 to-emerald-600', textGradient: 'from-emerald-600 to-emerald-700' },
                                                { label: 'Attrition Rate', value: '2.4%', change: '-0.5% vs avg', icon: TrendingUp, gradient: 'from-blue-50 to-blue-100/40', iconBg: 'bg-gradient-to-br from-blue-500 to-blue-600', textGradient: 'from-blue-600 to-blue-700' }
                                              ].map((stat, i) => (
                                                <div key={i} className={`bg-gradient-to-br ${stat.gradient} p-6 rounded-xl border border-zinc-200/60 shadow-sm hover:shadow-lg hover:scale-[1.02] transition-all duration-300 group`}>
                                                  <div className="flex justify-between items-start mb-5">
                                                    <div className={`p-2.5 ${stat.iconBg} rounded-lg shadow-md text-white group-hover:scale-110 transition-transform duration-300`}>
                                                      <stat.icon size={20} strokeWidth={2.5} />
                                                    </div>
                                                    <span className="inline-flex items-center rounded-lg bg-white/80 backdrop-blur-sm px-2.5 py-1 text-xs font-semibold text-zinc-700 shadow-sm border border-zinc-200/50">{stat.change}</span>
                                                  </div>
                                                  <p className="text-xs font-semibold text-zinc-600/90 uppercase tracking-wide mb-2">{stat.label}</p>
                                                  <p className={`text-4xl font-bold bg-gradient-to-br ${stat.textGradient} bg-clip-text text-transparent tracking-tight`}>{stat.value}</p>
                                                </div>
                                              ))}
                                            </div>

                                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                              <div className="lg:col-span-2 bg-zinc-50/50 p-8 rounded-xl border border-zinc-200">
                                                <h3 className="text-lg font-semibold text-zinc-900 mb-6 flex items-center gap-2">
                                                  <BarChart3 size={20} className="text-zinc-500" /> Workforce Distribution
                                                </h3>
                                                <div className="space-y-6">
                                                  {[
                                                    { label: 'High Performers (Trust > 4.5)', count: 28, total: 42, color: 'bg-emerald-500' },
                                                    { label: 'Stable Core (Trust 3.5 - 4.5)', count: 10, total: 42, color: 'bg-indigo-500' },
                                                    { label: 'Needs Improvement (Trust < 3.5)', count: 4, total: 42, color: 'bg-amber-500' }
                                                  ].map((item, i) => (
                                                    <div key={i}>
                                                      <div className="flex justify-between text-xs font-medium text-zinc-600 mb-2 uppercase tracking-wide">
                                                        <span>{item.label}</span>
                                                        <span>{item.count} Employees</span>
                                                      </div>
                                                      <div className="w-full h-2.5 bg-zinc-200 rounded-full overflow-hidden">
                                                        <div className={`h-full ${item.color} rounded-full transition-all duration-1000`} style={{ width: `${(item.count / item.total) * 100}%` }} />
                                                      </div>
                                                    </div>
                                                  ))}
                                                </div>

                                                <div className="mt-8 pt-8 border-t border-zinc-200 grid grid-cols-3 gap-4 text-center">
                                                  {[
                                                    { label: 'Retention', value: '92%' },
                                                    { label: 'Avg Hiring Time', value: '12d' },
                                                    { label: 'Cost Saved/Hire', value: '₹12k' }
                                                  ].map((s, i) => (
                                                    <div key={i}>
                                                      <p className="text-2xl font-bold text-zinc-900">{s.value}</p>
                                                      <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide mt-1">{s.label}</p>
                                                    </div>
                                                  ))}
                                                </div>
                                              </div>

                                              <div className="space-y-6">
                                                <div className="bg-zinc-900 text-white p-8 rounded-xl shadow-sm relative overflow-hidden">
                                                  <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-transparent" />
                                                  <h3 className="text-lg font-semibold mb-4 relative z-10 flex items-center gap-2"><Activity size={18} className="text-indigo-400" /> AI Insights</h3>
                                                  <div className="space-y-4 relative z-10">
                                                    {(() => {
                                                      const activeRoster = MOCK_ROSTER.filter(e => e.status === EmploymentLinkStatus.VERIFIED_ACTIVE);
                                                      const atRisk = activeRoster.filter(e => e.averageScore < 3.5);
                                                      const currentOrg = MOCK_ORGS[0];
                                                      const sameCity = MOCK_ORGS.filter(org =>
                                                        org.status === OrgStatus.ACTIVE &&
                                                        org.id !== currentOrg.id &&
                                                        org.branches.some(b => currentOrg.branches.some(cb => cb.city === b.city))
                                                      );
                                                      const betterThan = sameCity.filter(org => currentOrg.trustScore > org.trustScore).length;
                                                      const percentage = sameCity.length > 0 ? Math.round((betterThan / sameCity.length) * 100) : 85;
                                                      const city = currentOrg.branches[0]?.city || 'region';

                                                      return (
                                                        <>
                                                          {atRisk.length > 0 && (
                                                            <div className="bg-white/10 p-4 rounded-lg border border-white/10 hover:bg-white/[0.15] transition-all cursor-pointer">
                                                              <p className="text-sm text-zinc-300 leading-relaxed">
                                                                <span className="text-white font-medium">Attrition Risk:</span> Detected in {atRisk[0].role.includes('Sales') ? 'Sales Team' : 'Service Team'}. {atRisk.length} employee{atRisk.length > 1 ? 's have' : ' has'} <span className="text-rose-400">declining engagement scores</span>.
                                                              </p>
                                                            </div>
                                                          )}
                                                          <div className="bg-white/10 p-4 rounded-lg border border-white/10 hover:bg-white/[0.15] transition-all cursor-pointer">
                                                            <p className="text-sm text-zinc-300 leading-relaxed">
                                                              <span className="text-white font-medium">Trust Benchmark:</span> Your score is higher than <span className="text-emerald-400">{percentage}% of dealers</span> in {city}.
                                                            </p>
                                                          </div>
                                                          {activeRoster.length > 0 && activeRoster.reduce((sum, e) => sum + e.averageScore, 0) / activeRoster.length >= 4.5 && (
                                                            <div className="bg-white/10 p-4 rounded-lg border border-white/10 hover:bg-white/[0.15] transition-all cursor-pointer">
                                                              <p className="text-sm text-zinc-300 leading-relaxed">
                                                                <span className="text-white font-medium">High Performance:</span> Outstanding team average of <span className="text-emerald-400">{(activeRoster.reduce((sum, e) => sum + e.averageScore, 0) / activeRoster.length).toFixed(1)}</span>. Top quartile performance.
                                                              </p>
                                                            </div>
                                                          )}
                                                        </>
                                                      );
                                                    })()}
                                                  </div>
                                                  <button
                                                    onClick={() => setShowAIInsights(true)}
                                                    className="mt-6 w-full py-2 bg-indigo-600 hover:bg-indigo-500 rounded-md text-xs font-semibold uppercase tracking-wider transition-all shadow-sm hover:shadow-lg"
                                                  >
                                                    View Detailed Report
                                                  </button>
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      )}
                                      {activeTab === 'org-settings' && role === UserRole.DEALERSHIP_OWNER && (
                                        <div className="space-y-6">
                                          <div className="bg-white p-8 rounded-xl border border-zinc-200 shadow-sm">
                                            <div className="flex items-center justify-between mb-8">
                                              <div>
                                                <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">Organization Settings</h2>
                                                <p className="text-sm text-zinc-500 mt-1">Manage your organization profile and information</p>
                                              </div>
                                            </div>

                                            {(() => {
                                              const currentOrg = globalOrgs[0]; // Advaith Hyundai
                                              return (
                                                <div className="space-y-6">
                                                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                                    <div className="bg-gradient-to-br from-zinc-50 to-white p-6 rounded-xl border border-zinc-200">
                                                      <h3 className="text-lg font-bold text-zinc-900 mb-4 flex items-center gap-2">
                                                        <Building2 size={20} className="text-zinc-700" />
                                                        Basic Information
                                                      </h3>
                                                      <div className="space-y-4">
                                                        <div>
                                                          <label className="block text-sm font-medium text-zinc-700 mb-2">Organization Name</label>
                                                          <input
                                                            type="text"
                                                            value={currentOrg.name}
                                                            readOnly
                                                            className="w-full px-4 py-2 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-900 font-medium"
                                                          />
                                                        </div>
                                                        <div>
                                                          <label className="block text-sm font-medium text-zinc-700 mb-2">Organization Type</label>
                                                          <input
                                                            type="text"
                                                            value={currentOrg.type}
                                                            readOnly
                                                            className="w-full px-4 py-2 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-900 font-medium"
                                                          />
                                                        </div>
                                                        <div>
                                                          <label className="block text-sm font-medium text-zinc-700 mb-2">GSTIN</label>
                                                          <input
                                                            type="text"
                                                            value={currentOrg.gstin || 'Not provided'}
                                                            readOnly
                                                            className="w-full px-4 py-2 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-900 font-medium"
                                                          />
                                                        </div>
                                                        <div>
                                                          <label className="block text-sm font-medium text-zinc-700 mb-2">Dealer Code</label>
                                                          <input
                                                            type="text"
                                                            value={currentOrg.dealerCode || 'Not provided'}
                                                            readOnly
                                                            className="w-full px-4 py-2 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-900 font-medium"
                                                          />
                                                        </div>
                                                      </div>
                                                    </div>

                                                    <div className="bg-gradient-to-br from-zinc-50 to-white p-6 rounded-xl border border-zinc-200">
                                                      <h3 className="text-lg font-bold text-zinc-900 mb-4 flex items-center gap-2">
                                                        <ShieldCheck size={20} className="text-zinc-700" />
                                                        Verification & Status
                                                      </h3>
                                                      <div className="space-y-4">
                                                        <div>
                                                          <label className="block text-sm font-medium text-zinc-700 mb-2">Verification Status</label>
                                                          <span className={`inline-flex px-3 py-1.5 rounded-lg text-sm font-semibold ${
                                                            currentOrg.verificationStatus === VerificationStatus.VERIFIED
                                                              ? 'bg-emerald-100 text-emerald-700'
                                                              : 'bg-amber-100 text-amber-700'
                                                          }`}>
                                                            {currentOrg.verificationStatus}
                                                          </span>
                                                        </div>
                                                        <div>
                                                          <label className="block text-sm font-medium text-zinc-700 mb-2">Organization Status</label>
                                                          <span className={`inline-flex px-3 py-1.5 rounded-lg text-sm font-semibold ${
                                                            currentOrg.status === OrgStatus.ACTIVE
                                                              ? 'bg-emerald-100 text-emerald-700'
                                                              : currentOrg.status === OrgStatus.CLOSING
                                                              ? 'bg-amber-100 text-amber-700'
                                                              : 'bg-red-100 text-red-700'
                                                          }`}>
                                                            {currentOrg.status}
                                                          </span>
                                                        </div>
                                                        <div>
                                                          <label className="block text-sm font-medium text-zinc-700 mb-2">Trust Score</label>
                                                          <div className="flex items-center gap-3">
                                                            <div className="flex-1 h-3 bg-zinc-200 rounded-full overflow-hidden">
                                                              <div
                                                                className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-full transition-all"
                                                                style={{ width: `${currentOrg.trustScore}%` }}
                                                              />
                                                            </div>
                                                            <span className="text-2xl font-bold text-zinc-900">{currentOrg.trustScore}</span>
                                                          </div>
                                                        </div>
                                                      </div>
                                                    </div>
                                                  </div>

                                                  <div className="bg-gradient-to-br from-zinc-50 to-white p-6 rounded-xl border border-zinc-200">
                                                    <h3 className="text-lg font-bold text-zinc-900 mb-4 flex items-center gap-2">
                                                      <MapPin size={20} className="text-zinc-700" />
                                                      Branch Locations
                                                    </h3>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                      {currentOrg.branches.map((branch, i) => (
                                                        <div key={branch.id} className="bg-white p-4 rounded-lg border border-zinc-200">
                                                          <p className="text-sm font-bold text-zinc-900 mb-1">{branch.name}</p>
                                                          <p className="text-xs text-zinc-600">{branch.address}</p>
                                                          <p className="text-xs text-zinc-500 mt-1">{branch.city}</p>
                                                        </div>
                                                      ))}
                                                    </div>
                                                  </div>

                                                  <div className="bg-gradient-to-br from-blue-50 to-blue-100/40 p-6 rounded-xl border border-blue-200/60">
                                                    <h3 className="text-lg font-bold text-blue-900 mb-4 flex items-center gap-2">
                                                      <Star size={20} className="text-blue-700" />
                                                      Organization Reputation
                                                    </h3>
                                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                      <div className="bg-white/60 p-4 rounded-lg">
                                                        <p className="text-xs font-medium text-blue-700 mb-1">Employee Satisfaction</p>
                                                        <p className="text-2xl font-bold text-blue-900">{currentOrg.reputation.employeeSatisfaction}/5</p>
                                                      </div>
                                                      <div className="bg-white/60 p-4 rounded-lg">
                                                        <p className="text-xs font-medium text-blue-700 mb-1">Salary Punctuality</p>
                                                        <p className="text-lg font-bold text-blue-900">{currentOrg.reputation.onTimeSalary}</p>
                                                      </div>
                                                      <div className="bg-white/60 p-4 rounded-lg">
                                                        <p className="text-xs font-medium text-blue-700 mb-1">Dispute Rate</p>
                                                        <p className="text-2xl font-bold text-blue-900">{currentOrg.reputation.disputeRate}%</p>
                                                      </div>
                                                    </div>
                                                  </div>

                                                  <div className="flex justify-end gap-3">
                                                    <button className="px-6 py-2.5 bg-white hover:bg-zinc-50 text-zinc-700 rounded-lg text-sm font-medium border border-zinc-300 transition-all">
                                                      Request Update
                                                    </button>
                                                    <button className="px-6 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-sm font-medium transition-all shadow-sm hover:shadow-md">
                                                      Contact Support
                                                    </button>
                                                  </div>
                                                </div>
                                              );
                                            })()}
                                          </div>
                                        </div>
                                      )}
                                      {activeTab === 'settings' && role === UserRole.EMPLOYEE && (
                                        <div className="space-y-6">
                                          <div className="bg-white p-8 rounded-xl border border-zinc-200 shadow-sm">
                                            <div className="flex items-center justify-between mb-8">
                                              <div>
                                                <h2 className="text-2xl font-bold text-zinc-900 tracking-tight">My Settings</h2>
                                                <p className="text-sm text-zinc-500 mt-1">Manage your personal profile and preferences</p>
                                              </div>
                                            </div>

                                            {(() => {
                                              const emp = currentUserProfile || globalEmployees[0];
                                              return (
                                                <div className="space-y-6">
                                                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                                    <div className="bg-gradient-to-br from-zinc-50 to-white p-6 rounded-xl border border-zinc-200">
                                                      <h3 className="text-lg font-bold text-zinc-900 mb-4 flex items-center gap-2">
                                                        <User size={20} className="text-zinc-700" />
                                                        Personal Information
                                                      </h3>
                                                      <div className="space-y-4">
                                                        <div>
                                                          <label className="block text-sm font-medium text-zinc-700 mb-2">Full Name</label>
                                                          <input
                                                            type="text"
                                                            value={emp.fullName}
                                                            readOnly
                                                            className="w-full px-4 py-2 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-900 font-medium"
                                                          />
                                                        </div>
                                                        <div>
                                                          <label className="block text-sm font-medium text-zinc-700 mb-2">EUID</label>
                                                          <input
                                                            type="text"
                                                            value={emp.euid}
                                                            readOnly
                                                            className="w-full px-4 py-2 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-900 font-mono"
                                                          />
                                                        </div>
                                                        <div>
                                                          <label className="block text-sm font-medium text-zinc-700 mb-2">Email</label>
                                                          <input
                                                            type="email"
                                                            value={emp.email}
                                                            readOnly
                                                            className="w-full px-4 py-2 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-900"
                                                          />
                                                        </div>
                                                        <div>
                                                          <label className="block text-sm font-medium text-zinc-700 mb-2">Phone</label>
                                                          <input
                                                            type="tel"
                                                            value={emp.phone}
                                                            readOnly
                                                            className="w-full px-4 py-2 bg-white border border-zinc-300 rounded-lg text-sm text-zinc-900"
                                                          />
                                                        </div>
                                                      </div>
                                                    </div>

                                                    <div className="bg-gradient-to-br from-zinc-50 to-white p-6 rounded-xl border border-zinc-200">
                                                      <h3 className="text-lg font-bold text-zinc-900 mb-4 flex items-center gap-2">
                                                        <ShieldCheck size={20} className="text-zinc-700" />
                                                        Verification Status
                                                      </h3>
                                                      <div className="space-y-4">
                                                        <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-zinc-200">
                                                          <div className="flex items-center gap-3">
                                                            <CreditCard size={18} className="text-zinc-600" />
                                                            <span className="text-sm font-medium text-zinc-700">PAN Card</span>
                                                          </div>
                                                          {emp.panVerified ? (
                                                            <CheckCircle2 size={18} className="text-emerald-600" />
                                                          ) : (
                                                            <AlertTriangle size={18} className="text-amber-600" />
                                                          )}
                                                        </div>
                                                        <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-zinc-200">
                                                          <div className="flex items-center gap-3">
                                                            <FileBadge2 size={18} className="text-zinc-600" />
                                                            <span className="text-sm font-medium text-zinc-700">Aadhaar</span>
                                                          </div>
                                                          {emp.aadhaarVerified ? (
                                                            <CheckCircle2 size={18} className="text-emerald-600" />
                                                          ) : (
                                                            <AlertTriangle size={18} className="text-amber-600" />
                                                          )}
                                                        </div>
                                                        <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-zinc-200">
                                                          <div className="flex items-center gap-3">
                                                            <MapPin size={18} className="text-zinc-600" />
                                                            <span className="text-sm font-medium text-zinc-700">Address</span>
                                                          </div>
                                                          {emp.addressVerified ? (
                                                            <CheckCircle2 size={18} className="text-emerald-600" />
                                                          ) : (
                                                            <AlertTriangle size={18} className="text-amber-600" />
                                                          )}
                                                        </div>
                                                      </div>
                                                    </div>
                                                  </div>

                                                  <div className="bg-gradient-to-br from-zinc-50 to-white p-6 rounded-xl border border-zinc-200">
                                                    <h3 className="text-lg font-bold text-zinc-900 mb-4 flex items-center gap-2">
                                                      <MapPin size={20} className="text-zinc-700" />
                                                      Current Address
                                                    </h3>
                                                    <div className="bg-white p-4 rounded-lg border border-zinc-200">
                                                      <p className="text-sm text-zinc-900 font-medium">{emp.currentAddress.house}, {emp.currentAddress.street}</p>
                                                      <p className="text-sm text-zinc-700">{emp.currentAddress.area}</p>
                                                      <p className="text-sm text-zinc-700">{emp.currentAddress.city}, {emp.currentAddress.state} - {emp.currentAddress.pincode}</p>
                                                    </div>
                                                  </div>

                                                  <div className="flex justify-end gap-3">
                                                    <button className="px-6 py-2.5 bg-white hover:bg-zinc-50 text-zinc-700 rounded-lg text-sm font-medium border border-zinc-300 transition-all">
                                                      Request Update
                                                    </button>
                                                    <button className="px-6 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-sm font-medium transition-all shadow-sm hover:shadow-md">
                                                      Download Profile
                                                    </button>
                                                  </div>
                                                </div>
                                              );
                                            })()}
                                          </div>
                                        </div>
                                      )}
                                      {activeTab === 'history' && (
                                        <div className="h-full flex flex-col items-center justify-center text-center space-y-6 animate-in fade-in zoom-in-95 duration-500 relative z-20">
                                          <div className="h-20 w-20 bg-white rounded-full flex items-center justify-center shadow-sm border border-zinc-200"><Activity size={32} className="text-zinc-400" /></div>
                                          <div className="space-y-2">
                                            <h3 className="text-2xl font-semibold text-zinc-900 tracking-tight">Identity Ledger</h3>
                                            <p className="text-zinc-500 font-medium max-w-sm mx-auto">Establishing a secure DPDP-compliant handshake with the national identity vault.</p>
                                          </div>
                                        </div>
                                      )}
                                    </motion.div>
                                  </AnimatePresence>
                                </div>
                              </main>

                              {/* AI Insights Modal */}
                              {showAIInsights && (
                                <AIInsightsReportModal onClose={() => setShowAIInsights(false)} />
                              )}

                              <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }
        body { overflow: hidden; height: 100vh; width: 100vw; }
        ::selection { background-color: #e0e7ff; color: #3730a3; }
      `}</style>
                            </div>
                            );
}
