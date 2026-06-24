// ─────────────────────────────────────────────────────────────────────────────
// Pivion App — Centralized Color Palette (WhatsApp-inspired)
// ─────────────────────────────────────────────────────────────────────────────

const light = {
  // ── Brand ──────────────────────────────────────────────────────────────────
  primary: '#69d972',
  primaryDark: '#52c05a',
  primaryLight: '#85e38d',
  primaryBg: '#eaf7e5',     // tint — used for icon boxes, chips
  onPrimary: '#FFFFFF',

  // ── Status ─────────────────────────────────────────────────────────────────
  statusPending: '#FFB020',
  statusPendingBg: '#FFF8E7',
  statusPendingBorder: '#FFE08A',

  statusChecked: '#25D366',
  statusCheckedBg: '#E8F5ED',

  statusFailed: '#E53935',
  statusFailedBg: '#FEECEC',

  statusNotSubmitted: '#8696A0',
  statusNotSubmittedBg: '#F0F2F5',

  // ── Quiz Timer ─────────────────────────────────────────────────────────────
  timerNormal: '#25D366',
  timerNormalBg: '#1F2937',   // dark chip on dark header
  timerNormalBorder: '#374151',
  timerWarning: '#FFB020',
  timerWarningBg: '#FFF8E7',
  timerWarningBorder: '#FFE08A',
  timerDanger: '#E53935',
  timerDangerBg: '#E53935',   // filled red chip

  // ── Layout ─────────────────────────────────────────────────────────────────
  background: '#F0F2F5',
  cardBg: '#FFFFFF',
  border: '#E5E7EB',
  divider: '#F3F4F6',
  inputBg: '#F9FAFB',

  // ── Text ───────────────────────────────────────────────────────────────────
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  textTertiary: '#9CA3AF',
  textDisabled: '#D1D5DB',
  textInverse: '#FFFFFF',

  // ── Header / Tab ───────────────────────────────────────────────────────────
  headerBg: '#1e7a28',
  headerText: '#FFFFFF',
  headerSubtext: 'rgba(255,255,255,0.65)',
  tabActive: '#69d972',
  tabInactive: '#8696A0',

  // ── Semantic helpers ────────────────────────────────────────────────────────
  success: '#25D366',
  successBg: '#E8F5ED',
  successDark: '#1A7A43',
  warning: '#FFB020',
  warningBg: '#FFF8E7',
  warningDark: '#E59200',
  error: '#E53935',
  errorBg: '#FEECEC',
  errorDark: '#B71C1C',
  errorText: '#EF4444',     // keep for logout button (slightly brighter)

  // ── Misc ───────────────────────────────────────────────────────────────────
  overlay: 'rgba(0,0,0,0.5)',
  shadow: '#000',
};

const dark = {
  // ── Brand ──────────────────────────────────────────────────────────────────
  primary: '#69d972',
  primaryDark: '#52c05a',
  primaryLight: '#85e38d',
  primaryBg: '#1e3318',
  onPrimary: '#FFFFFF',

  // ── Status ─────────────────────────────────────────────────────────────────
  statusPending: '#FFB020',
  statusPendingBg: '#3D3220',
  statusPendingBorder: '#5A4A20',

  statusChecked: '#25D366',
  statusCheckedBg: '#1D3228',

  statusFailed: '#E53935',
  statusFailedBg: '#3D2020',

  statusNotSubmitted: '#8696A0',
  statusNotSubmittedBg: '#2A3942',

  // ── Quiz Timer ─────────────────────────────────────────────────────────────
  timerNormal: '#25D366',
  timerNormalBg: '#1D3228',
  timerNormalBorder: '#2A4A38',
  timerWarning: '#FFB020',
  timerWarningBg: '#3D3220',
  timerWarningBorder: '#5A4A20',
  timerDanger: '#E53935',
  timerDangerBg: '#E53935',

  // ── Layout ─────────────────────────────────────────────────────────────────
  background: '#0B141A',
  cardBg: '#202C33',
  border: '#2A3942',
  divider: '#2A3942',
  inputBg: '#2A3942',

  // ── Text ───────────────────────────────────────────────────────────────────
  textPrimary: '#E9EDEF',
  textSecondary: '#8696A0',
  textTertiary: '#546E7A',
  textDisabled: '#3D5464',
  textInverse: '#FFFFFF',

  // ── Header / Tab ───────────────────────────────────────────────────────────
  headerBg: '#202C33',
  headerText: '#FFFFFF',
  headerSubtext: '#8696A0',
  tabActive: '#69d972',
  tabInactive: '#8696A0',

  // ── Semantic helpers ────────────────────────────────────────────────────────
  success: '#25D366',
  successBg: '#1D3228',
  successDark: '#25D366',
  warning: '#FFB020',
  warningBg: '#3D3220',
  warningDark: '#FFB020',
  error: '#E53935',
  errorBg: '#3D2020',
  errorDark: '#E53935',
  errorText: '#EF4444',

  // ── Misc ───────────────────────────────────────────────────────────────────
  overlay: 'rgba(0,0,0,0.7)',
  shadow: '#000',
};

export type AppColors = typeof light;
export const Colors = {light, dark} as const;
