/**
 * VERCEL SERVERLESS FUNCTION ENTRY POINT
 * Routes all /api/* requests to the Express application instance on Vercel's serverless infrastructure.
 */

import 'dotenv/config';
import app from '../server/app.js';

export default app;
