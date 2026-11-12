/**
 * LAYER 1 — PRESENTATION FACULTY DASHBOARD
 * Re-exports the unified enterprise FacultyOverviewPage (AppShell-2 + Dashboard-3).
 */

import { FacultyOverviewPage } from './faculty/Overview.jsx';

export { FacultyOverviewPage, FacultyOverviewPage as FacultyDashboardPage };
export default FacultyOverviewPage;
