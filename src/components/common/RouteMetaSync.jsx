/**
 * DYNAMIC ROUTE SEO METADATA & PRIVATE PAGE NOINDEX GUARD (PHASE 17)
 */

import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackPublicEvent } from '../../shared/analytics/tracker.js';

const META_BY_ROUTE = {
  '/': {
    title: 'Faculty Guard — Institutional Academic Document Security',
    description:
      'Organize academic documents, enforce department boundaries, and track file access with tamper-resistant institutional oversight.',
    noindex: false,
    event: 'public_landing_viewed',
  },
  '/login': {
    title: 'Faculty Sign In — Faculty Guard',
    description: 'Sign in to your personal Faculty Guard academic document workspace.',
    noindex: false,
    event: 'faculty_sign_in_selected',
  },
  '/admin/login': {
    title: 'Administrator Console Sign In — Faculty Guard',
    description: 'Executive and Department Head sign-in portal for Faculty Guard.',
    noindex: false,
    event: 'admin_sign_in_selected',
  },
  '/signup': {
    title: 'Register Faculty Account — Faculty Guard',
    description: 'Create a verified faculty account assigned to your academic department.',
    noindex: false,
  },
  '/privacy-policy': {
    title: 'Privacy Policy — Faculty Guard',
    description: 'Institutional privacy policy detailing account records, document storage, IP logging, and user rights.',
    noindex: false,
    event: 'privacy_policy_viewed',
  },
  '/terms-and-conditions': {
    title: 'Terms & Conditions — Faculty Guard',
    description: 'Terms governing acceptable institutional use, document custody, and account governance.',
    noindex: false,
    event: 'terms_viewed',
  },
};

export function RouteMetaSync() {
  const { pathname } = useLocation();

  useEffect(() => {
    const exact = META_BY_ROUTE[pathname];
    const isPrivateApp =
      pathname.startsWith('/admin') && pathname !== '/admin/login' ||
      pathname.startsWith('/faculty') ||
      pathname.startsWith('/verify-email') ||
      pathname.startsWith('/reset-password') ||
      pathname.startsWith('/activate') ||
      pathname.startsWith('/auth/');

    const title = exact?.title || (isPrivateApp ? 'Workspace — Faculty Guard' : 'Faculty Guard — Institutional Security');
    document.title = title;

    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta && exact?.description) {
      descMeta.setAttribute('content', exact.description);
    }

    let robotsMeta = document.querySelector('meta[name="robots"]');
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.setAttribute('name', 'robots');
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.setAttribute('content', isPrivateApp || exact?.noindex ? 'noindex, nofollow' : 'index, follow');

    if (exact?.event) {
      trackPublicEvent(exact.event);
    }
  }, [pathname]);

  return null;
}

export default RouteMetaSync;
