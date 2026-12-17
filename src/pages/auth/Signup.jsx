/**
 * SIGNUP PAGE — Theme C (Warm Editorial: Olive, Sand & Terracotta)
 * Required fields: Full Name, Email Address, Password, Confirm Password, Department.
 * Loads real departments from Supabase /api/departments with searchable selector.
 * Strictly prohibits client-side role escalation (registers as faculty only).
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Building2,
  ArrowRight,
  AlertCircle,
  Loader2,
  ChevronDown,
  Search,
  Check,
  RefreshCw,
} from 'lucide-react';
import { FacultyGuardLogo } from '../../components/common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.jsx';
import { PasswordInput } from '../../components/common/PasswordInput.jsx';
import { DecorIcon } from '../../components/common/DecorIcon.jsx';
import { apiClient } from '../../shared/api/client.js';
import {
  auth,
  createUserWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
  getVerificationActionCodeSettings,
} from '../../shared/firebase/config.js';

export function SignupPage() {
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [departments, setDepartments] = useState([]);
  const [deptState, setDeptState] = useState('loading'); // 'loading' | 'ready' | 'empty' | 'connection_error' | 'config_error'
  const [deptUnavailableMsg, setDeptUnavailableMsg] = useState('');
  const [deptRequestId, setDeptRequestId] = useState('');
  const [deptDropdownOpen, setDeptDropdownOpen] = useState(false);
  const [deptSearch, setDeptSearch] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const navigate = useNavigate();

  const loadDepartments = React.useCallback(async () => {
    setDeptState('loading');
    setDeptUnavailableMsg('');
    setDeptRequestId('');
    try {
      const res = await apiClient.get('/public/departments');
      const data = res.data || {};
      if (data.requestId) setDeptRequestId(data.requestId);

      const list = Array.isArray(data.departments) ? data.departments : [];
      if (list.length > 0) {
        setDepartments(list);
        setDepartment((prev) => {
          const match = list.find((d) => d.name === prev);
          if (match) {
            setDepartmentId(match.id || '');
            return match.name;
          }
          setDepartmentId(list[0].id || '');
          return list[0].name;
        });
        setDeptState('ready');
      } else {
        setDepartments([]);
        setDepartment('');
        setDepartmentId('');
        setDeptState('empty');
        setDeptUnavailableMsg('No departments have been configured yet. Please contact your administrator.');
      }
    } catch (err) {
      const resp = err?.response?.data || {};
      const hdrReqId = err?.response?.headers?.['x-request-id'] || resp.requestId || '';
      if (hdrReqId) setDeptRequestId(hdrReqId);
      setDepartments([]);
      setDepartment('');
      setDepartmentId('');

      if (resp.state === 'config_error') {
        setDeptState('config_error');
        setDeptUnavailableMsg(
          'Registration configuration needs administrator attention. Please contact IT support.'
        );
      } else {
        setDeptState('connection_error');
        setDeptUnavailableMsg("We couldn't load departments right now. Please try again.");
      }
    }
  }, []);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  const filteredDepartments = useMemo(() => {
    const q = deptSearch.trim().toLowerCase();
    if (!q) return departments;
    return departments.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        (d.code && d.code.toLowerCase().includes(q))
    );
  }, [departments, deptSearch]);

  const calculateStrength = (pwd) => {
    if (!pwd) return { label: 'Empty', score: 0 };
    if (pwd.length < 8) return { label: 'Too short', score: 1 };
    if (!/[A-Z]/.test(pwd) || !/[0-9]/.test(pwd)) return { label: 'Fair', score: 2 };
    return { label: 'Strong', score: 3 };
  };

  const strength = calculateStrength(password);

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!fullName.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }

    if (!department.trim()) {
      setErrorMessage(
        departments.length === 0
          ? 'Departments must be configured in Supabase before registration.'
          : 'Please select your department.'
      );
      return;
    }

    const targetEmail = (email || '').trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes('@')) {
      setErrorMessage('Please enter a valid institutional email address.');
      return;
    }

    if (!password || password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      let createdUser = null;

      if (auth) {
        const userCredential = await createUserWithEmailAndPassword(auth, targetEmail, password);
        createdUser = userCredential.user;

        try {
          await updateProfile(createdUser, { displayName: fullName.trim() });
        } catch {}

        const actionCodeSettings = getVerificationActionCodeSettings(targetEmail);
        await sendEmailVerification(createdUser, actionCodeSettings);
      }

      await apiClient.post('/auth/register-sync', {
        email: targetEmail,
        name: fullName.trim(),
        department: department.trim(),
        departmentId: departmentId || undefined,
        uid: createdUser?.uid || undefined,
      });

      navigate(`/verify-email?email=${encodeURIComponent(targetEmail)}&sent=true`, {
        replace: true,
      });
    } catch (err) {
      let friendly = 'Account registration could not be completed. Please try again.';
      if (err.code === 'auth/email-already-in-use') {
        friendly = 'An account with this email already exists. Please sign in instead.';
      } else if (err.code === 'auth/invalid-email') {
        friendly = 'Email address format is invalid.';
      } else if (err.code === 'auth/weak-password') {
        friendly = 'Please choose a stronger password (at least 8 characters).';
      } else if (err.response?.data?.message) {
        friendly = err.response.data.message;
      }
      setErrorMessage(friendly);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--ws-bg)] text-[var(--ws-text)] flex flex-col justify-between p-4 sm:p-6 transition-colors duration-200">
      <div className="max-w-5xl mx-auto w-full flex items-center justify-between pt-2">
        <Link to="/">
          <FacultyGuardLogo />
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle variant="icon" />
          <Link to="/login" className="text-xs font-medium text-[var(--ws-accent)] hover:underline">
            Sign in
          </Link>
        </div>
      </div>

      <div className="max-w-md w-full mx-auto my-6 sm:my-8">
        <div className="relative border border-[var(--ws-border)] rounded-3xl bg-[var(--ws-surface)] p-7 sm:p-9 shadow-xs">
          <DecorIcon position="top-left" />
          <DecorIcon position="top-right" />
          <DecorIcon position="bottom-left" />
          <DecorIcon position="bottom-right" />

          <div className="space-y-5">
            <div>
              <h1 className="font-editorial text-3xl font-medium tracking-tight text-[#353528]">
                Create your account
              </h1>
              <p className="text-xs text-[#716F5C] mt-1 leading-relaxed">
                Register with your institutional email to store and protect academic files.
              </p>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-xl bg-[#FAEBE6] border border-[#C96A4B]/30 text-[#A84E32] text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span className="leading-snug">{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSignupSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label htmlFor="signup-name" className="block text-xs font-medium text-[#353528]">
                  Full name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#928A79] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="signup-name"
                    name="name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Dr. Ananya Roy"
                    disabled={loading}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-sm text-[#353528] focus:outline-none focus:border-[#68744E] focus:ring-2 focus:ring-[#68744E]/15 placeholder:text-[#928A79]"
                  />
                </div>
              </div>

              {/* Searchable Department Selector loaded from Database */}
              <div className="space-y-1 relative">
                <label htmlFor="signup-dept-btn" className="block text-xs font-medium text-[#353528]">
                  Department
                </label>

                {deptState === 'loading' ? (
                  <div className="px-3.5 py-2.5 rounded-xl border border-[#E5DDD0] bg-[#F9F6EF] text-xs text-[#716F5C] flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#68744E]" />
                    <span>Loading available departments...</span>
                  </div>
                ) : deptState !== 'ready' || departments.length === 0 ? (
                  <div
                    role="status"
                    className={`p-3 rounded-xl border text-xs space-y-2 ${
                      deptState === 'config_error'
                        ? 'border-[#C96A4B]/35 bg-[#FAEBE6]/70 text-[#A84E32]'
                        : 'border-[#E8D2B5] bg-[#F6EAD8]/55 text-[#7A4D18]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="font-medium">
                          {deptState === 'empty'
                            ? 'No departments configured'
                            : deptState === 'config_error'
                              ? 'Registration configuration required'
                              : 'Unable to load departments'}
                        </div>
                        <p className="text-[11px] leading-relaxed">
                          {deptUnavailableMsg ||
                            (deptState === 'empty'
                              ? 'No departments have been configured yet. Please contact your administrator.'
                              : "We couldn't load departments right now. Please try again.")}
                        </p>
                        {deptRequestId && (
                          <p className="text-[10px] font-mono opacity-80">Ref: {deptRequestId}</p>
                        )}
                      </div>
                      {deptState !== 'empty' && (
                        <button
                          type="button"
                          onClick={loadDepartments}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFFFFF] border border-[#DED5C5] text-[11px] font-medium text-[#353528] hover:bg-[#F9F6EF] flex-shrink-0 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Retry
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="relative">
                    <button
                      id="signup-dept-btn"
                      type="button"
                      onClick={() => setDeptDropdownOpen((prev) => !prev)}
                      disabled={loading}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-sm text-[#353528] focus:outline-none focus:border-[#68744E] cursor-pointer"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Building2 className="w-4 h-4 text-[#928A79] flex-shrink-0" />
                        <span className={department ? 'text-[#353528]' : 'text-[#928A79]'}>
                          {department || 'Select your department'}
                        </span>
                      </span>
                      <ChevronDown className="w-4 h-4 text-[#928A79]" />
                    </button>

                    {deptDropdownOpen && (
                      <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-xl border border-[#E5DDD0] bg-[#FFFCF6] shadow-lg p-2 space-y-1.5">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-[#928A79] absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={deptSearch}
                            onChange={(e) => setDeptSearch(e.target.value)}
                            placeholder="Search departments"
                            className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] text-[#353528] focus:outline-none focus:border-[#68744E]"
                          />
                        </div>
                        <div className="max-h-44 overflow-y-auto space-y-0.5">
                          {filteredDepartments.length === 0 ? (
                            <div className="p-2 text-xs text-[#928A79] text-center">
                              No matching departments
                            </div>
                          ) : (
                            filteredDepartments.map((dept) => (
                              <button
                                key={dept.id || dept.name}
                                type="button"
                                onClick={() => {
                                  setDepartment(dept.name);
                                  setDepartmentId(dept.id || '');
                                  setDeptDropdownOpen(false);
                                  setDeptSearch('');
                                }}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-left cursor-pointer transition-colors ${
                                  department === dept.name
                                    ? 'bg-[#E9EBDD] text-[#353528] font-medium'
                                    : 'text-[#353528] hover:bg-[#F9F6EF]'
                                }`}
                              >
                                <span className="truncate">{dept.name}</span>
                                <span className="flex items-center gap-1.5 flex-shrink-0">
                                  {dept.code && (
                                    <span className="text-[10px] font-mono text-[#716F5C]">{dept.code}</span>
                                  )}
                                  {department === dept.name && (
                                    <Check className="w-3.5 h-3.5 text-[#68744E]" />
                                  )}
                                </span>
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label htmlFor="signup-email" className="block text-xs font-medium text-[#353528]">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#928A79] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="signup-email"
                    name="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@college.edu"
                    autoComplete="email"
                    disabled={loading}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-sm text-[#353528] focus:outline-none focus:border-[#68744E] focus:ring-2 focus:ring-[#68744E]/15 placeholder:text-[#928A79]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="signup-password" className="block text-xs font-medium text-[#353528]">
                  Password
                </label>
                <PasswordInput
                  id="signup-password"
                  name="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create password (min 8 characters)"
                  required
                  disabled={loading}
                  autoComplete="new-password"
                />

                {password && (
                  <div className="pt-1 space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-[#716F5C]">
                      <span>Password strength</span>
                      <span className="font-medium text-[#353528]">{strength.label}</span>
                    </div>
                    <div className="h-1 w-full bg-[#E5DDD0] rounded-full overflow-hidden flex gap-1">
                      <div
                        className={`h-full rounded-full ${strength.score >= 1 ? 'bg-[#C96A4B]' : 'bg-transparent'}`}
                        style={{ width: '33.3%' }}
                      />
                      <div
                        className={`h-full rounded-full ${strength.score >= 2 ? 'bg-[#B47228]' : 'bg-transparent'}`}
                        style={{ width: '33.3%' }}
                      />
                      <div
                        className={`h-full rounded-full ${strength.score >= 3 ? 'bg-[#68744E]' : 'bg-transparent'}`}
                        style={{ width: '33.3%' }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="signup-confirm-password"
                  className="block text-xs font-medium text-[#353528]"
                >
                  Confirm password
                </label>
                <PasswordInput
                  id="signup-confirm-password"
                  name="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  required
                  disabled={loading}
                  autoComplete="new-password"
                />
              </div>

              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="sr-only"
                defaultValue=""
              />

              <p className="text-[11px] text-[#716F5C] leading-relaxed">
                By creating an account, you agree to the{' '}
                <Link to="/terms-and-conditions" className="underline text-[#68744E]">
                  Terms &amp; Conditions
                </Link>{' '}
                and{' '}
                <Link to="/privacy-policy" className="underline text-[#68744E]">
                  Privacy Policy
                </Link>.
              </p>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={loading || departments.length === 0}
                  className="w-full py-3 px-6 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white font-semibold text-xs shadow-2xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Creating account...</span>
                    </>
                  ) : (
                    <>
                      <span>Create Account</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>

            <div className="pt-3 border-t border-[#E5DDD0] text-center text-xs text-[#716F5C]">
              Already have an account?{' '}
              <Link to="/login" className="text-[#68744E] font-semibold hover:underline">
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto w-full text-center pb-2 text-xs text-[#928A79]">
        Faculty Guard · Verified institutional onboarding
      </div>
    </div>
  );
}

export default SignupPage;
