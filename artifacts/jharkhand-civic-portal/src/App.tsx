import { useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock3,
  FilePlus2,
  Filter,
  Gauge,
  HardHat,
  Inbox,
  Landmark,
  LayoutDashboard,
  ListFilter,
  Loader2,
  LogIn,
  MapPin,
  Menu,
  Paperclip,
  RefreshCw,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react';
import {
  getGetActivityQueryKey,
  getGetAnalyticsQueryKey,
  getGetDashboardSummaryQueryKey,
  getGetReportQueryKey,
  getListReportsQueryKey,
  getListRespondersQueryKey,
  useCreateReport,
  useGetActivity,
  useGetAnalytics,
  useGetDashboardSummary,
  useGetReport,
  useListReports,
  useListResponders,
  useUpdateReport,
  useUpdateReportStatus,
} from '@workspace/api-client-react';
import type {
  ActivityItem,
  Analytics,
  DashboardSummary,
  Report,
  ReportDetail,
  ReportInput,
  ReportStatus,
  Responder,
} from '@workspace/api-client-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Link, Router as WouterRouter, useLocation, useParams } from 'wouter';

const queryClient = new QueryClient();

const statuses: ReportStatus[] = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved', 'Escalated', 'Unresolved'];
const categories = ['Education', 'Healthcare', 'Agriculture', 'Water', 'Sanitation', 'Environment', 'Public Services'];
const districts = ['Ranchi', 'East Singhbhum', 'Dhanbad', 'Hazaribagh', 'Deoghar', 'Gumla', 'Latehar'];

function formatDate(value?: string) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

function relativeDate(value?: string) {
  if (!value) return 'Recently';
  const diff = Math.max(0, Date.now() - new Date(value).getTime());
  const hours = Math.round(diff / 36e5);
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function statusTone(status: string) {
  const map: Record<string, string> = {
    Submitted: 'status-neutral',
    'Under Review': 'status-indigo',
    Assigned: 'status-gold',
    'In Progress': 'status-teal',
    Resolved: 'status-green',
    Escalated: 'status-red',
    Unresolved: 'status-red',
  };
  return map[status] ?? 'status-neutral';
}

function PageLoader() {
  return (
    <div className="space-y-5" data-testid="loading-page">
      <div className="skeleton h-8 w-56" />
      <div className="skeleton h-4 w-80" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => <div className="skeleton h-32" key={index} />)}
      </div>
      <div className="skeleton h-72 w-full" />
    </div>
  );
}

function QueryError({ message = 'The civic data service did not respond.' , retry}: { message?: string; retry: () => void }) {
  return (
    <div className="notice-error" data-testid="error-state">
      <AlertCircle size={18} />
      <div className="flex-1">
        <p className="font-semibold">Could not load this view</p>
        <p className="mt-1 text-sm opacity-80">{message}</p>
      </div>
      <button className="button button-subtle" onClick={retry} data-testid="button-retry">
        <RefreshCw size={15} /> Try again
      </button>
    </div>
  );
}

function EmptyState({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return (
    <div className="empty-state" data-testid="empty-state">
      <div className="empty-mark"><Inbox size={24} /></div>
      <h3>{title}</h3>
      <p>{detail}</p>
      {action}
    </div>
  );
}

function Logo() {
  return (
    <Link href="/" className="brand-lockup" data-testid="link-home">
      <span className="brand-mark"><Landmark size={19} strokeWidth={2.5} /></span>
      <span><strong>JanDwaar</strong><small>JHARKHAND · CIVIC LEDGER</small></span>
    </Link>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const nav = [
    { href: '/', label: 'Overview', icon: LayoutDashboard },
    { href: '/reports', label: 'Reports', icon: ClipboardList },
    { href: '/analytics', label: 'Transparency', icon: BarChart3 },
    { href: '/responders', label: 'Responders', icon: UsersRound },
  ];
  const isActive = (href: string) => href === '/' ? location === '/' : location.startsWith(href);
  return (
    <div className="app-frame">
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-top">
          <Logo />
          <button className="mobile-close" onClick={() => setMobileOpen(false)} data-testid="button-close-menu"><X size={18} /></button>
        </div>
        <div className="role-chip"><span className="pulse-dot" /> Citizen view <ChevronDown size={14} /></div>
        <nav className="nav-stack" aria-label="Primary navigation">
          <p className="nav-label">Workspace</p>
          {nav.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} onClick={() => setMobileOpen(false)} className={`nav-item ${isActive(href) ? 'nav-item-active' : ''}`} data-testid={`link-nav-${label.toLowerCase()}`}>
              <Icon size={18} /><span>{label}</span>
              {label === 'Reports' && <span className="nav-count">12</span>}
            </Link>
          ))}
          <p className="nav-label nav-label-spaced">Your actions</p>
          <Link href="/reports/new" onClick={() => setMobileOpen(false)} className="nav-item nav-item-report" data-testid="link-submit-report">
            <FilePlus2 size={18} /><span>Submit a report</span><ArrowUpRight size={15} />
          </Link>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-promise">
            <ShieldCheck size={18} />
            <div><strong>Nothing gets lost.</strong><span>Every report has a visible owner.</span></div>
          </div>
          <Link href="/settings" className={`nav-item ${isActive('/settings') ? 'nav-item-active' : ''}`} data-testid="link-nav-settings"><Settings2 size={18} /><span>Settings</span></Link>
          <Link href="/login" className="profile-mini" data-testid="link-profile">
            <span className="avatar avatar-amber">AS</span><span><strong>Anita Soren</strong><small>Citizen · Ranchi</small></span><LogIn size={15} />
          </Link>
        </div>
      </aside>
      {mobileOpen && <button className="sidebar-overlay" onClick={() => setMobileOpen(false)} data-testid="button-overlay-close" aria-label="Close navigation" />}
      <main className="main-column">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMobileOpen(true)} data-testid="button-open-menu"><Menu size={20} /></button>
          <div className="crumb">Jharkhand <span>/</span> <strong>{location === '/' ? 'Overview' : location.split('/')[1]?.replace('-', ' ')}</strong></div>
          <div className="topbar-actions">
            <span className="sync-status"><span className="sync-dot" /> Live civic data</span>
            <button className="icon-button" title="Notifications" data-testid="button-notifications"><Bell size={18} /><span className="notification-dot" /></button>
            <Link href="/settings" className="avatar avatar-amber" data-testid="link-top-profile">AS</Link>
          </div>
        </header>
        <div className="page-wrap">{children}</div>
      </main>
    </div>
  );
}

function SectionHeading({ eyebrow, title, detail, action }: { eyebrow?: string; title: string; detail?: string; action?: ReactNode }) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {detail && <p className="section-detail">{detail}</p>}
      </div>
      {action}
    </div>
  );
}

function StatCard({ label, value, detail, accent, icon: Icon }: { label: string; value: string | number; detail: string; accent: string; icon: typeof Gauge }) {
  return (
    <div className={`stat-card ${accent}`} data-testid={`stat-${label.toLowerCase().replaceAll(' ', '-')}`}>
      <div className="stat-icon"><Icon size={18} /></div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-detail">{detail}</div>
    </div>
  );
}

function ReportStatusBadge({ status }: { status: string }) {
  return <span className={`status-badge ${statusTone(status)}`} data-testid={`status-${status.toLowerCase().replaceAll(' ', '-')}`}><span />{status}</span>;
}

function ReportRow({ report }: { report: Report }) {
  return (
    <Link href={`/reports/${report.id}`} className="report-row" data-testid={`link-report-${report.id}`}>
      <div className="report-id">#{report.id.slice(0, 8).toUpperCase()}</div>
      <div className="report-main"><strong>{report.title}</strong><span><MapPin size={13} />{report.location} · {report.district}</span></div>
      <div className="report-meta"><span className="category-pill">{report.category}</span><ReportStatusBadge status={report.status} /></div>
      <div className="report-owner"><span className="avatar avatar-small">{report.reporterName.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span><span>{report.responderName ?? 'Awaiting owner'}</span></div>
      <div className="report-age">{relativeDate(report.updatedAt)}<ArrowUpRight size={15} /></div>
    </Link>
  );
}

function Overview() {
  const summaryQuery = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() } });
  const activityQuery = useGetActivity({ query: { queryKey: getGetActivityQueryKey() } });
  const summary = summaryQuery.data as DashboardSummary | undefined;
  const activity = (activityQuery.data ?? []) as ActivityItem[];
  return (
    <div className="animate-page">
      <SectionHeading eyebrow="MONDAY · 09 SEPTEMBER 2024" title="Good morning, Anita." detail="Here is the public pulse of local issues you are tracking." action={<Link href="/reports/new" className="button button-primary" data-testid="button-new-report"><FilePlus2 size={17} /> Submit a report</Link>} />
      {summaryQuery.isLoading ? <PageLoader /> : summaryQuery.isError ? <QueryError retry={() => summaryQuery.refetch()} /> : summary ? (
        <>
          <div className="snapshot-strip">
            <div><span className="strip-kicker"><span className="pulse-dot pulse-dot-light" /> ACCOUNTABILITY SNAPSHOT</span><strong>Visible progress across Jharkhand</strong></div>
            <span className="strip-date">Last updated {relativeDate(new Date().toISOString())}</span>
          </div>
          <div className="stats-grid">
            <StatCard label="All reports" value={summary.totalReports} detail="Across 24 districts" accent="stat-sal" icon={ClipboardList} />
            <StatCard label="Needs attention" value={summary.pendingReports} detail="Awaiting first response" accent="stat-gold" icon={Clock3} />
            <StatCard label="In progress" value={summary.inProgressReports} detail="With an active owner" accent="stat-teal" icon={Target} />
            <StatCard label="Resolved" value={summary.resolvedReports} detail={`${summary.resolutionRate}% resolution rate`} accent="stat-green" icon={CheckCircle2} />
          </div>
          <div className="dashboard-grid">
            <section className="panel panel-wide">
              <div className="panel-header"><div><p className="eyebrow">REPORT MIX</p><h2>Where attention is going</h2></div><Link href="/analytics" className="text-link" data-testid="link-view-analytics">Full transparency view <ArrowUpRight size={15} /></Link></div>
              <div className="mix-layout">
                <div className="donut-wrap"><div className="donut"><div><strong>{summary.totalReports}</strong><span>reports</span></div></div><div className="donut-legend"><span><i className="legend-dot dot-sal" />Open <b>{summary.pendingReports}</b></span><span><i className="legend-dot dot-teal" />Active <b>{summary.inProgressReports}</b></span><span><i className="legend-dot dot-green" />Resolved <b>{summary.resolvedReports}</b></span></div></div>
                <div className="category-bars">{summary.categoryBreakdown?.slice(0, 5).map((item) => <div className="bar-row" key={item.category}><div><span>{item.category}</span><b>{item.total}</b></div><div className="bar-track"><span style={{ width: `${Math.min(100, (item.total / Math.max(1, summary.totalReports)) * 100 * 3)}%` }} /></div><small>{item.resolved} resolved · {item.averageDays}d avg.</small></div>)}</div>
              </div>
            </section>
            <section className="panel panel-activity">
              <div className="panel-header"><div><p className="eyebrow">LIVE FEED</p><h2>Recent movement</h2></div><span className="live-label">● LIVE</span></div>
              {activityQuery.isLoading ? <div className="space-y-3"><div className="skeleton h-12" /><div className="skeleton h-12" /><div className="skeleton h-12" /></div> : activityQuery.isError ? <QueryError retry={() => activityQuery.refetch()} /> : activity.length ? <div className="activity-list">{activity.slice(0, 6).map((item) => <Link href={`/reports/${item.reportId}`} className="activity-item" key={item.id} data-testid={`link-activity-${item.id}`}><span className={`activity-icon ${statusTone(item.status)}`}><Check size={15} /></span><div><strong>{item.description}</strong><span>{item.actor} · {relativeDate(item.createdAt)}</span></div><ArrowUpRight size={14} /></Link>)}</div> : <EmptyState title="No movement yet" detail="Updates will appear here as reports move." /> }
            </section>
          </div>
          <div className="dashboard-lower">
            <section className="panel"><div className="panel-header"><div><p className="eyebrow">DISTRICT WATCH</p><h2>Open work by district</h2></div><Link href="/reports" className="text-link" data-testid="link-view-reports">View queue <ArrowUpRight size={15} /></Link></div><div className="district-list">{summary.districtBreakdown?.slice(0, 5).map((item) => <div className="district-row" key={item.district}><span className="district-avatar">{item.district.slice(0, 2).toUpperCase()}</span><strong>{item.district}</strong><div className="district-track"><span style={{ width: `${Math.min(100, item.pending * 8 + 12)}%` }} /></div><span className="district-count">{item.pending} open</span><span className="district-resolved">{item.resolved} resolved</span></div>)}</div></section>
            <section className="panel signal-panel"><div className="signal-top"><div className="signal-icon"><TrendingUp size={20} /></div><div><p className="eyebrow">RESPONSE SIGNAL</p><h2>{summary.averageResolutionDays} days</h2></div></div><p>Average time to resolution across all closed reports. The public can see the work; teams can improve it.</p><Link href="/analytics" className="button button-dark" data-testid="button-improve-response">See performance <ArrowUpRight size={16} /></Link></section>
          </div>
        </>
      ) : <EmptyState title="No civic snapshot yet" detail="When reports arrive, the accountability pulse will show here." action={<Link href="/reports/new" className="button button-primary" data-testid="button-empty-new-report">Start a report</Link>} />}
    </div>
  );
}

function ReportsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [mine, setMine] = useState(false);
  const params = useMemo(() => ({ status: status || undefined, category: category || undefined, mine: mine || undefined }), [status, category, mine]);
  const query = useListReports(params, { query: { queryKey: getListReportsQueryKey(params) } });
  const reports = (query.data ?? []) as Report[];
  const filtered = reports.filter((report) => `${report.title} ${report.location} ${report.district} ${report.id}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="animate-page">
      <SectionHeading eyebrow="CIVIC WORKSPACE" title="Report queue" detail="Every issue is searchable, owned, and traceable from submission to closure." action={<Link href="/reports/new" className="button button-primary" data-testid="button-reports-new"><FilePlus2 size={17} /> New report</Link>} />
      <div className="queue-toolbar">
        <div className="search-wrap"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search reports, places, IDs..." data-testid="input-search-reports" /></div>
        <div className="filter-controls"><div className="select-wrap"><ListFilter size={15} /><select value={status} onChange={(event) => setStatus(event.target.value)} data-testid="select-status-filter"><option value="">All statuses</option>{statuses.map((value) => <option key={value} value={value}>{value}</option>)}</select></div><div className="select-wrap"><Filter size={15} /><select value={category} onChange={(event) => setCategory(event.target.value)} data-testid="select-category-filter"><option value="">All categories</option>{categories.map((value) => <option key={value} value={value}>{value}</option>)}</select></div><button className={`filter-toggle ${mine ? 'filter-toggle-active' : ''}`} onClick={() => setMine(!mine)} data-testid="button-filter-mine"><UserRound size={15} /> My reports</button></div>
      </div>
      <div className="queue-summary"><span><strong>{filtered.length}</strong> visible reports</span><span className="queue-summary-right"><span className="pulse-dot" /> Syncing with public ledger</span></div>
      {query.isLoading ? <PageLoader /> : query.isError ? <QueryError retry={() => query.refetch()} /> : filtered.length ? <section className="report-table"><div className="report-table-head"><span>Reference</span><span>Issue</span><span>Type & status</span><span>Owner</span><span>Updated</span></div>{filtered.map((report) => <ReportRow key={report.id} report={report} />)}</section> : <EmptyState title={search || status || category || mine ? 'No reports match these filters' : 'Your queue is clear'} detail={search || status || category || mine ? 'Try widening the search or clearing one filter.' : 'New civic issues will appear here as they are submitted.'} action={(search || status || category || mine) ? <button className="button button-subtle" onClick={() => { setSearch(''); setStatus(''); setCategory(''); setMine(false); }} data-testid="button-clear-filters">Clear filters</button> : undefined} />}
    </div>
  );
}

function NewReportPage() {
  const [, navigate] = useLocation();
  const create = useCreateReport();
  const [form, setForm] = useState<ReportInput>({ title: '', description: '', category: 'Water', severity: 'Medium', district: 'Ranchi', location: '', attachmentCount: 0 });
  const [submitted, setSubmitted] = useState(false);
  const setField = (key: keyof ReportInput, value: string | number) => setForm((current) => ({ ...current, [key]: value }));
  const canSubmit = form.title.trim().length >= 3 && form.description.trim().length >= 10 && form.location.trim().length > 2;
  const submit = (event: FormEvent) => { event.preventDefault(); if (!canSubmit) return; create.mutate({ data: form }, { onSuccess: (report) => { queryClient.invalidateQueries({ queryKey: getListReportsQueryKey() }); queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() }); setSubmitted(true); setTimeout(() => navigate(`/reports/${report.id}`), 900); } }); };
  if (submitted) return <div className="success-screen animate-page"><div className="success-seal"><Check size={30} /></div><p className="eyebrow">REPORT RECEIVED</p><h1>Your report is now visible.</h1><p>It has entered the public ledger. Taking you to its accountability trail.</p><div className="success-line"><span /><span /><span /><span /></div></div>;
  return (
    <div className="animate-page form-page">
      <Link href="/reports" className="back-link" data-testid="link-back-reports"><ArrowLeft size={16} /> Back to reports</Link>
      <SectionHeading eyebrow="CITIZEN INTAKE" title="Make an issue visible." detail="A clear report gives the right team a fair chance to act. Required fields are marked with an asterisk." />
      <div className="form-layout">
        <form className="panel report-form" onSubmit={submit}>
          {create.isError && <div className="notice-error mb-5"><AlertCircle size={17} /><span>We could not submit this report. Check your connection and try again.</span></div>}
          <div className="form-section"><div className="form-section-number">01</div><div className="form-section-content"><h2>Describe the issue</h2><p>Use plain language. What is happening, and who is affected?</p><label className="field-label" htmlFor="report-title">Short title <span>*</span></label><input id="report-title" className="field-input" value={form.title} onChange={(event) => setField('title', event.target.value)} placeholder="e.g. Handpump not working near the market" data-testid="input-report-title" /><label className="field-label" htmlFor="report-description">What needs attention? <span>*</span></label><textarea id="report-description" className="field-input field-textarea" value={form.description} onChange={(event) => setField('description', event.target.value)} placeholder="Share useful details, impact, and anything a responder should know." data-testid="input-report-description" /><span className="field-hint">{form.description.length}/500 characters · Minimum 10</span></div></div>
          <div className="form-section"><div className="form-section-number">02</div><div className="form-section-content"><h2>Help route it correctly</h2><p>Choose the closest category and the urgency you feel is right.</p><div className="field-grid"><div><label className="field-label">Category <span>*</span></label><select className="field-input" value={form.category} onChange={(event) => setField('category', event.target.value)} data-testid="select-report-category">{categories.map((value) => <option key={value}>{value}</option>)}</select></div><div><label className="field-label">Severity <span>*</span></label><select className="field-input" value={form.severity} onChange={(event) => setField('severity', event.target.value)} data-testid="select-report-severity">{['Low', 'Medium', 'High', 'Critical'].map((value) => <option key={value}>{value}</option>)}</select></div></div></div></div>
          <div className="form-section"><div className="form-section-number">03</div><div className="form-section-content"><h2>Pin the place</h2><p>A precise location helps responders verify the issue quickly.</p><div className="field-grid"><div><label className="field-label">District <span>*</span></label><select className="field-input" value={form.district} onChange={(event) => setField('district', event.target.value)} data-testid="select-report-district">{districts.map((value) => <option key={value}>{value}</option>)}</select></div><div><label className="field-label">Landmark or address <span>*</span></label><input className="field-input" value={form.location} onChange={(event) => setField('location', event.target.value)} placeholder="Street, village, ward or landmark" data-testid="input-report-location" /></div></div><div className="map-placeholder"><MapPin size={21} /><span>Location preview appears here</span><button type="button" className="text-link" onClick={() => setField('location', form.location || 'Current location, Ranchi')} data-testid="button-use-location">Use current location</button></div></div></div>
          <div className="form-section"><div className="form-section-number">04</div><div className="form-section-content"><h2>Add evidence <small>optional</small></h2><p>Photos and documents can help establish what is happening on the ground.</p><label className="attachment-drop"><Paperclip size={22} /><span><strong>Choose files to attach</strong><small>JPG, PNG or PDF · Up to 5 files</small></span><input type="file" multiple onChange={(event) => setField('attachmentCount', event.target.files?.length ?? 0)} data-testid="input-report-attachments" /></label>{form.attachmentCount ? <div className="attachment-count"><Check size={14} /> {form.attachmentCount} file{form.attachmentCount > 1 ? 's' : ''} ready to include</div> : null}</div></div>
          <div className="form-actions"><Link href="/reports" className="button button-subtle" data-testid="button-cancel-report">Cancel</Link><button className="button button-primary" type="submit" disabled={!canSubmit || create.isPending} data-testid="button-submit-report">{create.isPending ? <><Loader2 className="spin" size={16} /> Sending...</> : <><Send size={16} /> Submit to ledger</>}</button></div>
        </form>
        <aside className="form-aside"><div className="aside-note"><Sparkles size={18} /><p><strong>Good to know</strong> Your report gets a reference ID immediately. You can follow its owner, due date, and every status change.</p></div><div className="aside-checklist"><p className="eyebrow">A STRONG REPORT HAS</p>{['A specific short title', 'A useful landmark', 'The impact on people', 'A photo, when safe'].map((item) => <span key={item}><CheckCircle2 size={16} />{item}</span>)}</div></aside>
      </div>
    </div>
  );
}

function ReportDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const query = useGetReport(id, { query: { enabled: Boolean(id), queryKey: getGetReportQueryKey(id) } });
  const update = useUpdateReport();
  const updateStatus = useUpdateReportStatus();
  const report = query.data as ReportDetail | undefined;
  const [showStatus, setShowStatus] = useState(false);
  const [nextStatus, setNextStatus] = useState('In Progress');
  const [reason, setReason] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [note, setNote] = useState('');
  const saveStatus = () => { if (!reason.trim()) return; updateStatus.mutate({ id, data: { status: nextStatus as ReportStatus, reason, progressPercent: nextStatus === 'Resolved' ? 100 : report?.progressPercent ?? 40 } }, { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getGetReportQueryKey(id) }); queryClient.invalidateQueries({ queryKey: getGetActivityQueryKey() }); setReason(''); setShowStatus(false); } }); };
  const saveOwner = () => { update.mutate({ id, data: { responderName: ownerName || null, responderInstitution: ownerName ? 'District Public Works Cell' : null } }, { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getGetReportQueryKey(id) }); setOwnerName(''); } }); };
  const saveNote = () => { if (!note.trim()) return; update.mutate({ id, data: { notes: note } }, { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getGetReportQueryKey(id) }); setNote(''); } }); };
  if (query.isLoading) return <PageLoader />;
  if (query.isError || !report) return <QueryError message="This report may have moved or is not available." retry={() => query.refetch()} />;
  return (
    <div className="animate-page">
      <Link href="/reports" className="back-link" data-testid="link-detail-back"><ArrowLeft size={16} /> Report queue</Link>
      <div className="detail-hero"><div><div className="detail-ref">#{report.id.toUpperCase()} <span>· submitted {formatDate(report.submittedAt)}</span></div><h1>{report.title}</h1><p><MapPin size={15} />{report.location}, {report.district}</p></div><div className="detail-hero-actions"><ReportStatusBadge status={report.status} /><button className="button button-primary" onClick={() => setShowStatus(!showStatus)} data-testid="button-update-status"><SlidersHorizontal size={16} /> Update status</button></div></div>
      {showStatus && <div className="status-editor panel"><div><p className="eyebrow">ACCOUNTABILITY UPDATE</p><h2>Move this report forward</h2></div><div className="field-grid"><div><label className="field-label">New status</label><select className="field-input" value={nextStatus} onChange={(event) => setNextStatus(event.target.value)} data-testid="select-next-status">{statuses.filter((value) => value !== report.status).map((value) => <option key={value}>{value}</option>)}</select></div><div><label className="field-label">Public reason <span>*</span></label><input className="field-input" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="What changed?" data-testid="input-status-reason" /></div></div><div className="form-actions"><button className="button button-subtle" onClick={() => setShowStatus(false)} data-testid="button-cancel-status">Cancel</button><button className="button button-primary" onClick={saveStatus} disabled={!reason.trim() || updateStatus.isPending} data-testid="button-save-status">{updateStatus.isPending ? 'Saving...' : 'Publish update'}</button></div></div>}
      <div className="detail-grid">
        <div className="detail-main">
          <section className="panel progress-panel"><div className="panel-header"><div><p className="eyebrow">LIFECYCLE</p><h2>Progress you can follow</h2></div><span className="progress-number">{report.progressPercent}%</span></div><div className="progress-line"><span style={{ width: `${report.progressPercent}%` }} /></div><div className="lifecycle"><span className={report.progressPercent >= 0 ? 'done' : ''}><i />Submitted</span><span className={report.progressPercent >= 25 ? 'done' : ''}><i />Reviewed</span><span className={report.progressPercent >= 50 ? 'done' : ''}><i />Assigned</span><span className={report.progressPercent >= 75 ? 'done' : ''}><i />In progress</span><span className={report.progressPercent >= 100 ? 'done' : ''}><i />Resolved</span></div></section>
          <section className="panel"><div className="panel-header"><div><p className="eyebrow">PUBLIC TIMELINE</p><h2>Status history</h2></div><span className="muted-count">{report.statusHistory?.length ?? 0} updates</span></div>{report.statusHistory?.length ? <div className="timeline">{report.statusHistory.map((item) => <div className="timeline-item" key={item.id}><div className={`timeline-dot ${statusTone(item.status)}`}><Check size={12} /></div><div className="timeline-content"><div><strong>{item.status}</strong><span>{formatDate(item.createdAt)}</span></div><p>{item.reason}</p><small>{item.changedBy} · {item.changedByRole}</small></div></div>)}</div> : <EmptyState title="No status updates yet" detail="The first review will appear here." />}</section>
          <section className="panel"><div className="panel-header"><div><p className="eyebrow">SHARED NOTES</p><h2>What the team is saying</h2></div></div>{report.notes?.length ? <div className="notes-list">{report.notes.map((item) => <div className="note-item" key={item.id}><span className="avatar avatar-small avatar-sal">{item.author.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span><div><div><strong>{item.author}</strong><span>{relativeDate(item.createdAt)}</span></div><p>{item.body}</p></div></div>)}</div> : <p className="muted-copy">No public notes have been added to this report.</p>}<div className="inline-compose"><input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add a transparent note..." data-testid="input-report-note" /><button className="icon-button icon-button-dark" onClick={saveNote} disabled={!note.trim() || update.isPending} data-testid="button-add-note"><Send size={16} /></button></div></section>
        </div>
        <aside className="detail-side">
          <section className="panel owner-panel"><div className="panel-header"><div><p className="eyebrow">ACCOUNTABILITY</p><h2>Current owner</h2></div><ShieldCheck size={19} className="text-teal" /></div>{report.responderName ? <div className="owner-card"><span className="avatar avatar-teal">{report.responderName.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span><div><strong>{report.responderName}</strong><span>{report.responderInstitution}</span></div></div> : <div className="unassigned"><span className="avatar avatar-dashed"><UsersRound size={17} /></span><div><strong>Waiting for assignment</strong><span>A responder will be visible here.</span></div></div>}<div className="owner-due"><span>Due by</span><strong>{formatDate(report.dueAt)}</strong></div><div className="owner-action"><input value={ownerName} onChange={(event) => setOwnerName(event.target.value)} placeholder="Assign responder name" data-testid="input-owner-name" /><button className="button button-dark button-full" onClick={saveOwner} disabled={!ownerName.trim() || update.isPending} data-testid="button-assign-owner">Assign owner</button></div></section>
          <section className="panel detail-facts"><p className="eyebrow">REPORT DETAILS</p><div><span>Category</span><strong>{report.category}</strong></div><div><span>Severity</span><strong className={report.severity === 'Critical' || report.severity === 'High' ? 'text-sal' : ''}>{report.severity}</strong></div><div><span>Reported by</span><strong>{report.reporterName}</strong></div><div><span>Last updated</span><strong>{formatDate(report.updatedAt)}</strong></div><div><span>Attachments</span><strong>{report.attachmentCount} file{report.attachmentCount === 1 ? '' : 's'}</strong></div></section>
          {report.isEscalated && <div className="escalation-card"><AlertCircle size={18} /><div><strong>Escalation visible</strong><p>This report has passed its expected response window and is being watched.</p></div></div>}
        </aside>
      </div>
    </div>
  );
}

function AnalyticsPage() {
  const query = useGetAnalytics({ query: { queryKey: getGetAnalyticsQueryKey() } });
  const data = query.data as Analytics | undefined;
  const maxTrend = Math.max(...(data?.monthlyTrend?.map((item) => Math.max(item.submitted, item.resolved)) ?? [1]));
  if (query.isLoading) return <PageLoader />;
  if (query.isError || !data) return <QueryError retry={() => query.refetch()} />;
  return <div className="animate-page"><SectionHeading eyebrow="PUBLIC TRANSPARENCY" title="The work, in the open." detail="A clear view of demand, response, and where the system can do better." action={<span className="last-updated"><span className="sync-dot" /> Live dataset</span>} /><div className="analytics-stat-grid"><StatCard label="Reports received" value={data.totalReports} detail="All time" accent="stat-sal" icon={ClipboardList} /><StatCard label="Resolved" value={data.resolvedReports} detail={`${data.totalReports ? Math.round(data.resolvedReports / data.totalReports * 100) : 0}% of all reports`} accent="stat-green" icon={CheckCircle2} /><StatCard label="Open backlog" value={data.unresolvedBacklog} detail="Needs a next action" accent="stat-gold" icon={Clock3} /><StatCard label="Escalation frequency" value={`${data.escalationFrequency}%`} detail="Reports needing a nudge" accent="stat-teal" icon={AlertCircle} /></div><div className="analytics-grid"><section className="panel trend-panel"><div className="panel-header"><div><p className="eyebrow">MONTHLY MOVEMENT</p><h2>Submitted vs resolved</h2></div><div className="chart-legend"><span><i className="dot-sal" />Submitted</span><span><i className="dot-teal" />Resolved</span></div></div><div className="bar-chart">{data.monthlyTrend?.map((point) => <div className="chart-column" key={point.month}><div className="chart-bars"><span className="chart-bar chart-bar-sal" style={{ height: `${Math.max(7, point.submitted / maxTrend * 100)}%` }} title={`${point.submitted} submitted`} /><span className="chart-bar chart-bar-teal" style={{ height: `${Math.max(7, point.resolved / maxTrend * 100)}%` }} title={`${point.resolved} resolved`} /></div><small>{point.month}</small></div>)}</div></section><section className="panel"><div className="panel-header"><div><p className="eyebrow">RESPONDER ACCOUNTABILITY</p><h2>Who is carrying the work</h2></div><Link href="/responders" className="text-link" data-testid="link-analytics-responders">Directory <ArrowUpRight size={15} /></Link></div><div className="accountability-list">{data.responderMetrics?.slice(0, 5).map((item) => <div className="accountability-row" key={item.responder}><span className="avatar avatar-small avatar-teal">{item.responder.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span><div className="accountability-person"><strong>{item.responder}</strong><span>{item.institution}</span></div><div className="accountability-score"><strong>{item.responseRate}%</strong><span>response</span></div></div>)}</div></section></div><section className="panel category-performance"><div className="panel-header"><div><p className="eyebrow">SERVICE LENS</p><h2>Resolution by issue type</h2></div><span className="muted-count">Average calendar days</span></div><div className="performance-table"><div className="performance-head"><span>Category</span><span>Reports</span><span>Resolved</span><span>Avg. days</span><span>Resolution</span></div>{(query.data ? ((query.data as unknown as Analytics & { categoryBreakdown?: DashboardSummary['categoryBreakdown'] }).categoryBreakdown ?? []) : []).map((item) => <div className="performance-row" key={item.category}><strong>{item.category}</strong><span>{item.total}</span><span>{item.resolved}</span><span>{item.averageDays}d</span><div className="mini-progress"><span style={{ width: `${item.total ? item.resolved / item.total * 100 : 0}%` }} /></div></div>)}</div></section></div>;
}

function RespondersPage() {
  const query = useListResponders({ query: { queryKey: getListRespondersQueryKey() } });
  const [search, setSearch] = useState('');
  const responders = ((query.data ?? []) as Responder[]).filter((item) => `${item.name} ${item.institution} ${item.expertise}`.toLowerCase().includes(search.toLowerCase()));
  if (query.isLoading) return <PageLoader />;
  if (query.isError) return <QueryError retry={() => query.refetch()} />;
  return <div className="animate-page"><SectionHeading eyebrow="SERVICE DIRECTORY" title="People who carry the work." detail="A visible responder directory makes ownership easier to find and harder to avoid." action={<div className="directory-stat"><span className="pulse-dot" /> {responders.length} institutions active</div>} /><div className="queue-toolbar responders-toolbar"><div className="search-wrap"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search a person, office or expertise..." data-testid="input-search-responders" /></div><div className="directory-note"><Gauge size={15} /> Workload is updated with the public ledger</div></div>{responders.length ? <div className="responder-grid">{responders.map((item) => <article className="responder-card" key={item.id} data-testid={`card-responder-${item.id}`}><div className="responder-card-top"><span className="avatar avatar-large avatar-teal">{item.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span><span className="available-badge"><span /> Active</span></div><h2>{item.name}</h2><p className="institution">{item.institution}</p><div className="expertise"><span>Focus</span><strong>{item.expertise}</strong></div><div className="responder-metrics"><div><strong>{item.openCases}</strong><span>open cases</span></div><div><strong>{item.responseRate}%</strong><span>response rate</span></div></div><div className="responder-load"><div><span>Current workload</span><span>{Math.min(100, item.openCases * 8 + 20)}%</span></div><div className="bar-track"><span style={{ width: `${Math.min(100, item.openCases * 8 + 20)}%` }} /></div></div><Link href="/reports" className="text-link" data-testid={`link-responder-cases-${item.id}`}>View assigned cases <ArrowUpRight size={15} /></Link></article>)}</div> : <EmptyState title="No responders found" detail="Try a different search term." />}</div>;
}

function SettingsPage() {
  const [saved, setSaved] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [weekly, setWeekly] = useState(false);
  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 2400); };
  return <div className="animate-page settings-page"><SectionHeading eyebrow="YOUR WORKSPACE" title="Settings" detail="Keep your civic account and updates tuned to how you participate." action={saved ? <span className="saved-label"><Check size={15} /> Preferences saved</span> : <button className="button button-primary" onClick={save} data-testid="button-save-settings">Save preferences</button>} /><div className="settings-layout"><aside className="settings-nav"><span className="settings-nav-active"><UserRound size={16} /> Profile</span><span><Bell size={16} /> Notifications</span><span><ShieldCheck size={16} /> Privacy & account</span></aside><div className="settings-content"><section className="panel settings-section"><div className="settings-section-heading"><span className="settings-icon"><UserRound size={17} /></span><div><h2>Profile</h2><p>This is how your participation appears to responders.</p></div></div><div className="profile-edit"><span className="avatar avatar-profile avatar-amber">AS</span><button className="button button-subtle" data-testid="button-change-avatar">Change initials</button></div><div className="field-grid"><div><label className="field-label">Full name</label><input className="field-input" defaultValue="Anita Soren" data-testid="input-profile-name" /></div><div><label className="field-label">District</label><select className="field-input" defaultValue="Ranchi" data-testid="select-profile-district">{districts.map((value) => <option key={value}>{value}</option>)}</select></div></div><label className="field-label">Role in the civic ledger</label><div className="role-options"><button className="role-option role-option-active" data-testid="button-role-citizen"><UserRound size={17} /><span><strong>Citizen</strong><small>Report issues and follow outcomes</small></span><Check size={16} /></button><button className="role-option" data-testid="button-role-responder"><HardHat size={17} /><span><strong>Responder</strong><small>Manage assigned public work</small></span></button></div></section><section className="panel settings-section"><div className="settings-section-heading"><span className="settings-icon"><Bell size={17} /></span><div><h2>Notifications</h2><p>Choose when JanDwaar should bring you back to the work.</p></div></div><ToggleRow title="Report movement" detail="When a report you follow changes status" checked={notifications} onChange={() => setNotifications(!notifications)} testId="toggle-report-movement" /><ToggleRow title="Weekly accountability note" detail="A compact digest of district activity" checked={weekly} onChange={() => setWeekly(!weekly)} testId="toggle-weekly-digest" /></section><section className="panel settings-section danger-section"><div className="settings-section-heading"><span className="settings-icon"><ShieldCheck size={17} /></span><div><h2>Privacy & account</h2><p>Your reports are public by default so progress can be verified.</p></div></div><div className="privacy-line"><span>Account reference</span><code>JH-CIT-02418</code></div><button className="button button-subtle" data-testid="button-download-data">Download my report history <ArrowUpRight size={15} /></button></section></div></div></div>;
}

function ToggleRow({ title, detail, checked, onChange, testId }: { title: string; detail: string; checked: boolean; onChange: () => void; testId: string }) {
  return <div className="toggle-row"><div><strong>{title}</strong><span>{detail}</span></div><button className={`toggle ${checked ? 'toggle-on' : ''}`} onClick={onChange} role="switch" aria-checked={checked} data-testid={testId}><span /></button></div>;
}

function LoginPage() {
  const [, navigate] = useLocation();
  const [role, setRole] = useState('Citizen');
  const roles = [{ name: 'Citizen', detail: 'Report issues and follow outcomes', icon: UserRound }, { name: 'Responder', detail: 'Own cases and prove progress', icon: HardHat }, { name: 'Admin', detail: 'See the full system picture', icon: ShieldCheck }];
  return <div className="login-screen"><div className="login-art"><div className="login-art-copy"><Logo /><p className="eyebrow">THE PUBLIC SERVICE WORKSPACE</p><h1>When an issue is visible, it can be moved.</h1><p>JanDwaar connects the people who notice problems with the people responsible for resolving them.</p><div className="login-art-stat"><strong>24</strong><span>districts connected<br />to one public ledger</span></div></div><div className="contour contour-one" /><div className="contour contour-two" /></div><div className="login-form-side"><div className="login-form"><div className="mobile-logo"><Logo /></div><p className="eyebrow">DEMO ROLE ENTRY</p><h2>Welcome back.</h2><p className="login-copy">Choose a workspace to see JanDwaar in action.</p><div className="login-roles">{roles.map(({ name, detail, icon: Icon }) => <button key={name} className={`login-role ${role === name ? 'login-role-active' : ''}`} onClick={() => setRole(name)} data-testid={`button-login-role-${name.toLowerCase()}`}><span className="role-icon"><Icon size={18} /></span><span><strong>{name}</strong><small>{detail}</small></span>{role === name && <CheckCircle2 size={17} />}</button>)}</div><button className="button button-primary button-full login-submit" onClick={() => navigate('/')} data-testid="button-login-continue">Continue as {role} <ArrowUpRight size={17} /></button><p className="login-footnote"><ShieldCheck size={14} /> Demo access · No password required</p></div></div></div>;
}

function Router() {
  return <ErrorBoundary><Switch><Route path="/" component={() => <Shell><Overview /></Shell>} /><Route path="/reports/new" component={() => <Shell><NewReportPage /></Shell>} /><Route path="/reports/:id" component={() => <Shell><ReportDetailPage /></Shell>} /><Route path="/reports" component={() => <Shell><ReportsPage /></Shell>} /><Route path="/analytics" component={() => <Shell><AnalyticsPage /></Shell>} /><Route path="/responders" component={() => <Shell><RespondersPage /></Shell>} /><Route path="/settings" component={() => <Shell><SettingsPage /></Shell>} /><Route path="/login" component={LoginPage} /><Route component={NotFound} /></Switch></ErrorBoundary>;
}

function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><Router /></WouterRouter><Toaster /></TooltipProvider></QueryClientProvider>;
}

export default App;