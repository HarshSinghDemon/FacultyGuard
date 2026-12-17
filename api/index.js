/**
 * VERCEL SERVERLESS ROOT API ENTRY POINT
 * Handles /api root requests while api/[...path].js handles /api/* subpaths cleanly.
 */

import handler from './[...path].js';

export default handler;
