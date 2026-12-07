import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  IdCard,
  Lock,
  MapPin,
  Radio,
  Route as RouteIcon,
  ShieldCheck,
} from 'lucide-react';
import routeIllustration from '../../assets/smartride-route-illustration.jpg';
import SmartRideLogo from '../../components/brand/SmartRideLogo.jsx';
import AlertBanner from '../../components/ui/AlertBanner.jsx';
import Button from '../../components/ui/Button.jsx';
import { useSmartRideState } from '../../context/SmartRideStateContext.jsx';
import { MOCK_ADMIN_ACCOUNTS } from '../../data/adminMockData.js';
import { loginDemoSession } from '../../services/authService.js';

const FEATURE_HIGHLIGHTS = [
  { label: 'Live Bus Tracking', icon: MapPin },
  { label: 'Smart Bus Dispatch', icon: RouteIcon },
  { label: 'Real-Time Updates', icon: Radio },
];

const PORTAL_ROLES = [
  { id: 'passenger', label: 'Student / Lecturer' },
  { id: 'driver', label: 'Driver' },
  { id: 'admin', label: 'Admin' },
];

const PASSENGER_TYPES = [
  { id: 'student', label: 'Student' },
  { id: 'lecturer', label: 'Lecturer' },
];

const ROLE_CONFIG = {
  student: {
    label: 'Student',
    idLabel: 'USN',
    idName: 'usn',
    idIcon: IdCard,
    placeholder: 'e.g. 4PS24CI040',
    demoId: '4PS24CI040',
    demoPassword: 'password123',
    pattern: /^[1-4][A-Z]{2}\d{2}[A-Z]{2}\d{3}$/,
    requiredMsg: 'USN is required.',
    invalidMsg: 'Please enter a valid USN (e.g., 4PS24CI040).',
    authErrorMsg: 'Incorrect USN or password. Check your credentials and try again.',
    resetFoundMsg: (id) =>
      `Password reset instructions for USN ${id} can be requested from the PESCE Transport Office.`,
    resetEmptyMsg:
      'Enter your USN (e.g., 4PS24CI040) above and select Forgot password again to request a reset.',
  },
  lecturer: {
    label: 'Lecturer',
    idLabel: 'Staff ID',
    idName: 'staffId',
    idIcon: IdCard,
    placeholder: 'e.g. PESCE-FAC-104',
    demoId: 'PESCE-FAC-104',
    demoPassword: 'password123',
    pattern: /^(PESCE-FAC-|FAC-)[A-Z0-9]{2,}$/,
    requiredMsg: 'Staff ID is required.',
    invalidMsg: 'Please enter a valid Staff ID (e.g., PESCE-FAC-104).',
    authErrorMsg: 'Incorrect Staff ID or password. Check your credentials and try again.',
    resetFoundMsg: (id) =>
      `Password reset instructions for Staff ID ${id} can be requested from the PESCE Transport Office.`,
    resetEmptyMsg:
      'Enter your Staff ID (e.g., PESCE-FAC-104) above and select Forgot password again to request a reset.',
  },
  driver: {
    label: 'Driver',
    idLabel: 'Driver ID',
    idName: 'driverId',
    idIcon: IdCard,
    placeholder: 'e.g. DRV-1048',
    demoId: 'DRV-1048',
    demoPassword: 'password123',
    pattern: /^DRV-\d{3,5}$/,
    requiredMsg: 'Driver ID is required.',
    invalidMsg: 'Please enter a valid Driver ID (e.g., DRV-1048).',
    authErrorMsg: 'Incorrect Driver ID or password. Use a registered ID such as DRV-1048.',
    resetFoundMsg: (id) =>
      `Password reset instructions for Driver ID ${id} can be requested from the PESCE Fleet Supervisor.`,
    resetEmptyMsg:
      'Enter your Driver ID (e.g., DRV-1048) above and select Forgot password again to request a reset.',
  },
  admin: {
    label: 'Admin',
    idLabel: 'Admin ID',
    idName: 'adminId',
    idIcon: ShieldCheck,
    placeholder: 'e.g. ADM-001',
    demoId: 'ADM-001',
    demoPassword: 'password123',
    pattern: /^ADM-\d{3,5}$/,
    requiredMsg: 'Admin ID is required.',
    invalidMsg: 'Please enter a valid Admin ID (e.g., ADM-001).',
    authErrorMsg: 'Incorrect Admin ID or password. Use ADM-001 or ADM-002.',
    resetFoundMsg: (id) =>
      `Password reset instructions for Admin ID ${id} can be requested from the PESCE Transport Office.`,
    resetEmptyMsg:
      'Enter your Admin ID (e.g., ADM-001) above and select Forgot password again to request a reset.',
  },
};

export default function LoginPage() {
  const navigate = useNavigate();
  const {
    drivers,
    applyAuthenticatedSession,
    loginMockStudent,
    loginMockLecturer,
    loginMockDriver,
    loginMockAdmin,
  } = useSmartRideState();

  const [portalRole, setPortalRole] = useState('passenger');
  const [passengerType, setPassengerType] = useState('student');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({ identifier: '', password: '' });
  const [formError, setFormError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedRole = portalRole === 'passenger' ? passengerType : portalRole;
  const roleMeta = ROLE_CONFIG[selectedRole];
  const IdIcon = roleMeta.idIcon;
  const idInputId = `login-${roleMeta.idName}`;
  const idErrorId = `${idInputId}-error`;
  const passwordErrorId = 'password-error';

  const resetFormInputs = () => {
    setIdentifier('');
    setPassword('');
    setFieldErrors({ identifier: '', password: '' });
    setFormError('');
    setInfoMessage('');
  };

  const handlePortalRoleChange = (nextPortalRole) => {
    if (nextPortalRole === portalRole) return;
    setPortalRole(nextPortalRole);
    resetFormInputs();
  };

  const handlePassengerTypeChange = (nextType) => {
    if (nextType === passengerType) return;
    setPassengerType(nextType);
    resetFormInputs();
  };

  const handleIdentifierChange = (event) => {
    setIdentifier(event.target.value);
    setFieldErrors((prev) => ({ ...prev, identifier: '' }));
    setFormError('');
  };

  const handlePasswordChange = (event) => {
    setPassword(event.target.value);
    setFieldErrors((prev) => ({ ...prev, password: '' }));
    setFormError('');
  };

  const handleFillDemo = () => {
    setIdentifier(roleMeta.demoId);
    setPassword(roleMeta.demoPassword);
    setFieldErrors({ identifier: '', password: '' });
    setFormError('');
    setInfoMessage('');
  };

  const handleForgotPassword = () => {
    setFormError('');
    const normalizedId = identifier.trim().toUpperCase();
    if (normalizedId && roleMeta.pattern.test(normalizedId)) {
      setInfoMessage(roleMeta.resetFoundMsg(normalizedId));
    } else {
      setInfoMessage(roleMeta.resetEmptyMsg);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setInfoMessage('');

    const normalizedId = identifier.trim().toUpperCase();
    const nextErrors = { identifier: '', password: '' };

    if (!normalizedId) {
      nextErrors.identifier = roleMeta.requiredMsg;
    } else if (!roleMeta.pattern.test(normalizedId)) {
      nextErrors.identifier = roleMeta.invalidMsg;
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
    } else if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    if (nextErrors.identifier || nextErrors.password) {
      setFieldErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const authResult = await loginDemoSession({
        portalRole,
        role: selectedRole,
        identifier: normalizedId,
        password,
      });

      if (!authResult.ok) {
        setFormError(authResult.message || roleMeta.authErrorMsg);
        return;
      }

      if (!authResult.useMockFallback && authResult.session) {
        applyAuthenticatedSession(authResult.session);
        navigate(authResult.session.redirectTo || '/student/dashboard');
        return;
      }

      // Mock fallback when VITE_AUTH_MODE=mock or backend server is offline in local dev
      if (password === 'wrong123' || normalizedId.endsWith('000')) {
        setFormError(roleMeta.authErrorMsg);
        return;
      }

      if (selectedRole === 'driver') {
        const driverExists = drivers.some((d) => d.driverId === normalizedId);
        if (!driverExists) {
          setFormError(roleMeta.authErrorMsg);
          return;
        }
        loginMockDriver(normalizedId);
        navigate('/driver/dashboard');
        return;
      }

      if (selectedRole === 'admin') {
        const adminExists = MOCK_ADMIN_ACCOUNTS.some(
          (admin) => admin.adminId === normalizedId,
        );
        if (!adminExists) {
          setFormError(roleMeta.authErrorMsg);
          return;
        }
        loginMockAdmin(normalizedId);
        navigate('/admin/dashboard');
        return;
      }

      if (selectedRole === 'lecturer') {
        loginMockLecturer(normalizedId);
        navigate('/student/dashboard');
        return;
      }

      loginMockStudent(normalizedId);
      navigate('/student/dashboard');
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasIdError = Boolean(fieldErrors.identifier);
  const hasPasswordError = Boolean(fieldErrors.password);

  return (
    <main className="min-h-screen w-full bg-canvas-bg flex items-center justify-center px-gutter-md py-gutter-lg sm:px-gutter-lg lg:px-section lg:py-gutter-xl">
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl lg:gap-section items-center">
        {/* LEFT SECTION: Brand Story, Route Illustration & Feature Highlights */}
        <section
          aria-label="SmartRide Platform Overview"
          className="lg:col-span-7 flex flex-col gap-gutter-lg"
        >
          {/* Brand Mark (Desktop & Tablet) */}
          <div className="flex items-center gap-gutter-sm">
            <SmartRideLogo size="lg" />
            <div className="flex flex-col">
              <span className="font-headline text-title-lg text-navy-blue tracking-tight leading-none">
                SmartRide
              </span>
              <span className="font-label text-label-sm text-on-surface-variant">
                PES College of Engineering, Mandya
              </span>
            </div>
          </div>

          {/* Hero Copy */}
          <div className="flex flex-col gap-gutter-sm">
            <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-navy-blue text-balance">
              Your Journey, Smarter.
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant text-pretty max-w-prose">
              Your campus commute, connected, convenient and smarter.
            </p>
          </div>

          {/* Route Illustration */}
          <div className="rounded-lg border border-outline-variant bg-surface p-gutter-sm shadow-[0_8px_24px_-12px_rgba(23,50,77,0.08)] overflow-hidden">
            <img
              src={routeIllustration}
              alt="SmartRide college shuttle bus travelling along a campus route with live location pins"
              className="w-full h-auto max-h-72 object-contain rounded-md block mx-auto"
            />
          </div>

          {/* Three Feature Highlights */}
          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md"
            aria-label="Key platform capabilities"
          >
            {FEATURE_HIGHLIGHTS.map(({ label, icon: Icon }) => (
              <div
                key={label}
                className="flex items-center gap-gutter-sm rounded-md bg-surface border border-outline-variant px-gutter-md py-3 shadow-[0_2px_8px_-4px_rgba(23,50,77,0.06)]"
              >
                <div
                  className="w-8 h-8 rounded-DEFAULT bg-primary-container text-accent-blue flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span className="font-label text-label-md text-navy-blue">{label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* RIGHT SECTION: Clean Login Card (Matches Stitch card-elevated) */}
        <section
          aria-label="Sign In Form"
          className="lg:col-span-5 flex justify-center lg:justify-end"
        >
          <article className="w-full max-w-md bg-surface rounded-lg border border-outline-variant p-gutter-lg sm:p-gutter-xl shadow-[0_10px_30px_-10px_rgba(23,50,77,0.08),0_4px_12px_-4px_rgba(23,50,77,0.04)] flex flex-col gap-gutter-lg">
            {/* Card Header: Logo + Welcome Back */}
            <header className="flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <SmartRideLogo size="md" variant="light" />
                <span className="font-headline text-title-md text-navy-blue">
                  SmartRide
                </span>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-md text-navy-blue">
                  Welcome Back
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Sign in to access your SmartRide account.
                </p>
              </div>
            </header>

            {formError && <AlertBanner variant="error" message={formError} />}

            {infoMessage && (
              <AlertBanner
                variant="info"
                message={infoMessage}
                onDismiss={() => setInfoMessage('')}
              />
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
              {/* Three-Role Selector + Student/Lecturer Sub-Choice */}
              <div className="flex flex-col gap-gutter-sm">
                <div
                  role="tablist"
                  aria-label="Select portal role"
                  className="grid grid-cols-2 sm:grid-cols-[1.5fr_1fr_1fr] gap-1 p-1 rounded-md bg-surface-container border border-outline-variant"
                >
                  {PORTAL_ROLES.map(({ id, label }) => {
                    const isActive = portalRole === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => handlePortalRoleChange(id)}
                        className={`px-2.5 py-2 rounded-DEFAULT font-label text-label-md whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change ${
                          id === 'passenger' ? 'col-span-2 sm:col-span-1' : ''
                        } ${
                          isActive
                            ? 'bg-surface text-navy-blue shadow-sm'
                            : 'text-on-surface-variant hover:text-navy-blue'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {portalRole === 'passenger' && (
                  <div
                    role="radiogroup"
                    aria-label="Choose Student or Lecturer"
                    className="grid grid-cols-2 gap-1 p-1 rounded-md bg-surface-container-low border border-outline-variant"
                  >
                    {PASSENGER_TYPES.map(({ id, label }) => {
                      const isActive = passengerType === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          role="radio"
                          aria-checked={isActive}
                          onClick={() => handlePassengerTypeChange(id)}
                          className={`px-3 py-1.5 rounded-sm font-label text-label-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change ${
                            isActive
                              ? 'bg-primary-container text-on-primary-container font-semibold'
                              : 'text-on-surface-variant hover:text-navy-blue'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Role-Specific Identifier Input (Matches Stitch input-field-icon) */}
              <div className="flex flex-col gap-gutter-xs w-full">
                <div className="flex flex-wrap items-center justify-between gap-x-gutter-sm gap-y-0.5">
                  <label htmlFor={idInputId} className="font-label text-label-md text-on-surface">
                    {roleMeta.idLabel}
                  </label>
                  <button
                    type="button"
                    onClick={handleFillDemo}
                    className="font-label text-label-sm text-accent-blue hover:text-navy-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm transition-colors duration-state-change ease-state-change"
                  >
                    Demo: {roleMeta.demoId} / {roleMeta.demoPassword}
                  </button>
                </div>

                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-3.5 flex items-center ${
                      hasIdError ? 'text-error' : 'text-on-surface-variant'
                    }`}
                  >
                    <IdIcon className="w-4 h-4" />
                  </span>
                  <input
                    id={idInputId}
                    name={roleMeta.idName}
                    type="text"
                    autoComplete="username"
                    required
                    placeholder={roleMeta.placeholder}
                    value={identifier}
                    onChange={handleIdentifierChange}
                    aria-invalid={hasIdError ? 'true' : undefined}
                    aria-describedby={hasIdError ? idErrorId : undefined}
                    className={`w-full rounded-md border pl-10 pr-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-outline focus:outline-none transition-colors duration-state-change ease-state-change ${
                      hasIdError
                        ? 'border-error bg-error-container/25 focus:border-error focus:ring-2 focus:ring-error/20'
                        : 'border-outline-variant bg-surface focus:border-primary focus:ring-2 focus:ring-primary/20'
                    }`}
                  />
                </div>

                {hasIdError && (
                  <span id={idErrorId} role="alert" className="font-body text-body-sm text-error">
                    {fieldErrors.identifier}
                  </span>
                )}
              </div>

              {/* Password Input with Show/Hide Toggle (Matches Stitch input-field-password) */}
              <div className="flex flex-col gap-gutter-xs w-full">
                <label htmlFor="password" className="font-label text-label-md text-on-surface">
                  Password
                </label>

                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-3.5 flex items-center ${
                      hasPasswordError ? 'text-error' : 'text-on-surface-variant'
                    }`}
                  >
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    id="password"
                    name="password"
                    type={passwordVisible ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={handlePasswordChange}
                    aria-invalid={hasPasswordError ? 'true' : undefined}
                    aria-describedby={hasPasswordError ? passwordErrorId : undefined}
                    className={`w-full rounded-md border pl-10 pr-11 py-2.5 font-body text-body-md text-on-surface placeholder:text-outline focus:outline-none transition-colors duration-state-change ease-state-change ${
                      hasPasswordError
                        ? 'border-error bg-error-container/25 focus:border-error focus:ring-2 focus:ring-error/20'
                        : 'border-outline-variant bg-surface focus:border-primary focus:ring-2 focus:ring-primary/20'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setPasswordVisible((prev) => !prev)}
                    aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                    aria-pressed={passwordVisible}
                    className="absolute right-2 inline-flex items-center justify-center p-1.5 rounded-DEFAULT text-on-surface-variant hover:text-on-surface hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change"
                  >
                    {passwordVisible ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {hasPasswordError && (
                  <span id={passwordErrorId} role="alert" className="font-body text-body-sm text-error">
                    {fieldErrors.password}
                  </span>
                )}
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
                <label className="inline-flex items-center gap-gutter-sm cursor-pointer select-none">
                  <input
                    id="remember-me"
                    type="checkbox"
                    name="remember"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                    className="w-4 h-4 rounded-sm border-outline text-primary focus:ring-2 focus:ring-primary/25 focus:ring-offset-0 transition-colors duration-state-change ease-state-change"
                  />
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Remember me
                  </span>
                </label>

                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="font-label text-label-md text-accent-blue hover:text-navy-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm transition-colors duration-state-change ease-state-change"
                >
                  Forgot password?
                </button>
              </div>

              {/* Primary Sign In Button (Exact Stitch button-primary dimensions) */}
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={isSubmitting}
                loadingText="Signing In..."
                className="mt-gutter-xs !min-h-0"
              >
                Sign In
              </Button>
            </form>

            {/* Card Footer */}
            <footer className="pt-gutter-md border-t border-outline-variant text-center">
              <p className="font-label text-label-sm text-on-surface-variant">
                College Transportation Management System.
              </p>
            </footer>
          </article>
        </section>
      </div>
    </main>
  );
}
