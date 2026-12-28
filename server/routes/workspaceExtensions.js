/**
 * LAYER 2 — WORKSPACE EXTENSION ROUTES (PROMPTS 2, 3, 4 & 5)
 * Department lifecycle, faculty account edits/reset, document replacement/archiving,
 * granular permissions matrix, Shared With Me, configurable approval queue,
 * announcements, and support tickets — all strictly authenticated & scoped.
 */

import express from 'express';
import {
  isFullAdmin,
  isAdminOrHod,
  canManageDepartmentScope,
  filterItemsByAdminScope,
  getTrustedClientContext,
  canMutateTargetAccount,
  recordUserSessionInvalidation,
} from '../lib/sessionAuth.js';
import { ALLOWED_EXTENSIONS, parseMultipartRequest } from '../lib/multipart.js';
import { generatePasswordResetLink, revokeFirebaseUserSessions } from '../lib/firebaseAdmin.js';
import { sendCustomVerificationEmail, getActiveProviderName } from '../lib/mailer.js';
import { auditResponseCache } from '../lib/responseCache.js';
import { recordSecurityEvent } from '../security/eventCollector.js';

export function createWorkspaceExtensionsRouter({
  resolveAuthenticatedUser,
  supabaseRepo,
  extendedRepo,
  database,
  getActiveSupabaseStatus,
  canAccessDocument,
  canManageDocument,
}) {
  const router = express.Router();

  // ── 1. PUBLIC-TO-AUTH NON-SENSITIVE INSTITUTION POLICY ───────────────────
  router.get('/settings/public', async (req, res) => {
    const user = await resolveAuthenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

    const resSettings = await supabaseRepo.getSettings();
    const s = resSettings.ok && resSettings.settings ? resSettings.settings : database.settings;
    return res.json({
      success: true,
      policy: {
        approvalRequired: Boolean(s.approvalRequired ?? false),
        allowedExtensions:
          s.allowedExtensions || 'pdf,doc,docx,xls,xlsx,ppt,pptx,png,jpg,jpeg,webp,txt,csv',
        maxUploadMb: Number(s.maxUploadMb || 25),
        emergencyLockdown: Boolean(s.emergencyLockdown ?? false),
      },
    });
  });

  // ── 2. DEPARTMENT LIFECYCLE (RENAME, ARCHIVE, RESTORE) ───────────────────
  router.patch('/departments/:id', async (req, res) => {
    const user = await resolveAuthenticatedUser(req);
    if (!isAdminOrHod(user)) {
      return res.status(403).json({ success: false, message: 'Administrator or HOD access required.' });
    }

    const existingRes = await extendedRepo.getDepartmentById(req.params.id);
    if (!existingRes.ok || !existingRes.department) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }

    if (!canManageDepartmentScope(user, existingRes.department.name)) {
      return res.status(403).json({ success: false, message: 'Department outside your authorized scope.' });
    }

    const { name, code, description, institutionId } = req.body;
    // HODs may update description of their own department; only full Admin renames or reassigns institution
    if (name && name.trim() !== existingRes.department.name && !isFullAdmin(user)) {
      return res.status(403).json({ success: false, message: 'Only institution administrators can rename departments.' });
    }
    if (institutionId !== undefined && !isFullAdmin(user)) {
      return res.status(403).json({ success: false, message: 'Only institution administrators can change institution associations.' });
    }

    const updated = await extendedRepo.updateDepartment(req.params.id, {
      name,
      code,
      description,
      ...(institutionId !== undefined ? { institutionId } : {}),
    });
    if (!updated.ok) return res.status(400).json({ success: false, message: updated.error });

    await supabaseRepo.addAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'Updated department',
      item: updated.department.name,
      ipAddress: getTrustedClientContext(req).ipAddress,
      geoLocation: getTrustedClientContext(req).geoLocation,
      requestId: getTrustedClientContext(req).requestId,
      outcome: 'Success',
    });

    return res.json({ success: true, department: updated.department });
  });

  router.post('/departments/:id/archive', async (req, res) => {
    const user = await resolveAuthenticatedUser(req);
    if (!isFullAdmin(user)) {
      return res.status(403).json({ success: false, message: 'Institution administrator access required.' });
    }
    const existingRes = await extendedRepo.getDepartmentById(req.params.id);
    if (!existingRes.ok || !existingRes.department) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }

    const archived = req.body?.archived !== false;
    const resArch = await extendedRepo.archiveDepartment(req.params.id, user.email, archived);
    if (!resArch.ok) return res.status(400).json({ success: false, message: resArch.error });

    await supabaseRepo.addAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      actorRole: user.role,
      action: archived ? 'Archived department' : 'Restored department',
      item: resArch.department.name,
      ipAddress: getTrustedClientContext(req).ipAddress,
      geoLocation: getTrustedClientContext(req).geoLocation,
      requestId: getTrustedClientContext(req).requestId,
      outcome: 'Success',
    });

    return res.json({ success: true, department: resArch.department });
  });

  // ── 3. FACULTY PROFILE EDIT & SECURE PASSWORD RESET BY ADMIN/HOD ─────────
  router.patch('/users/:id', async (req, res) => {
    const admin = await resolveAuthenticatedUser(req);
    if (!isAdminOrHod(admin)) {
      return res.status(403).json({ success: false, message: 'Administrator or HOD access required.' });
    }

    const targetRes = await supabaseRepo.getProfileById(req.params.id);
    if (!targetRes.ok || !targetRes.profile) {
      return res.status(404).json({ success: false, message: 'User profile not found.' });
    }

    if (!canManageDepartmentScope(admin, targetRes.profile.department)) {
      await recordSecurityEvent({
        req,
        eventType: 'access_denied',
        outcome: 'denied',
        actor: admin,
        targetUser: targetRes.profile,
        metadata: { tamperAttempt: true, route: 'PATCH /users/:id', attemptedAction: 'modify_out_of_scope_user' },
      });
      return res.status(403).json({ success: false, message: 'Cannot modify a faculty account outside your department.' });
    }

    const { name, department, designation } = req.body;
    const updates = {};
    if (name !== undefined && name.trim()) updates.name = name.trim();
    if (designation !== undefined) updates.designation = designation;

    if (department !== undefined && department.trim() !== targetRes.profile.department) {
      if (!isFullAdmin(admin)) {
        await recordSecurityEvent({
          req,
          eventType: 'access_denied',
          outcome: 'denied',
          actor: admin,
          targetUser: targetRes.profile,
          metadata: { tamperAttempt: true, route: 'PATCH /users/:id', attemptedAction: 'cross_department_transfer' },
        });
        return res.status(403).json({
          success: false,
          message: 'Only an institution administrator can transfer faculty across departments.',
        });
      }
      updates.department = department.trim();
    }

    const updated = await supabaseRepo.updateProfileFields(req.params.id, updates);
    if (!updated.ok) return res.status(400).json({ success: false, message: updated.error });

    await supabaseRepo.addAuditLog({
      actorId: admin.id,
      actorName: admin.name,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: 'Updated faculty record',
      item: updated.profile.email,
      resource: updated.profile.department,
      ipAddress: getTrustedClientContext(req).ipAddress,
      geoLocation: getTrustedClientContext(req).geoLocation,
      requestId: getTrustedClientContext(req).requestId,
      outcome: 'Success',
    });

    if (updates.department) {
      await recordSecurityEvent({
        req,
        eventType: 'department_change',
        outcome: 'success',
        actor: admin,
        targetUser: updated.profile,
        metadata: {
          previousDepartment: targetRes.profile.department,
          nextDepartment: updates.department,
        },
      });
    }

    return res.json({ success: true, user: updated.profile });
  });

  router.post('/users/:id/reset-password', async (req, res) => {
    const admin = await resolveAuthenticatedUser(req);
    if (!isAdminOrHod(admin)) {
      return res.status(403).json({ success: false, message: 'Administrator or HOD access required.' });
    }

    const targetRes = await supabaseRepo.getProfileById(req.params.id);
    if (!targetRes.ok || !targetRes.profile) {
      return res.status(404).json({ success: false, message: 'User profile not found.' });
    }

    if (!canManageDepartmentScope(admin, targetRes.profile.department)) {
      return res.status(403).json({ success: false, message: 'User is outside your authorized department.' });
    }

    try {
      const link = await generatePasswordResetLink(targetRes.profile.email);
      const provider = getActiveProviderName();
      if (provider !== 'none' && link) {
        await sendCustomVerificationEmail({
          to: targetRes.profile.email,
          verificationLink: link,
          userName: targetRes.profile.name,
          subject: 'Reset your Faculty Guard password',
          isPasswordReset: true,
        });
      }

      await supabaseRepo.addAuditLog({
        actorId: admin.id,
        actorName: admin.name,
        actorEmail: admin.email,
        actorRole: admin.role,
        action: 'Initiated password reset',
        item: targetRes.profile.email,
        resource: targetRes.profile.department,
        ipAddress: getTrustedClientContext(req).ipAddress,
      geoLocation: getTrustedClientContext(req).geoLocation,
      requestId: getTrustedClientContext(req).requestId,
        outcome: provider !== 'none' ? 'Email dispatched' : 'Link prepared',
      });

      return res.json({
        success: true,
        emailDispatched: provider !== 'none',
        message:
          provider !== 'none'
            ? `Password reset email sent to ${targetRes.profile.email}.`
            : `Password reset initiated for ${targetRes.profile.email}. (Configure SMTP/Resend in .env for automatic email dispatch.)`,
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message || 'Could not initiate password reset.' });
    }
  });

  // ── 4. DOCUMENT FILE REPLACEMENT & ARCHIVING ─────────────────────────────
  router.post('/documents/:id/replace', async (req, res) => {
    const user = await resolveAuthenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

    const docRes = await supabaseRepo.getDocumentById(req.params.id);
    if (!docRes.ok || !docRes.document) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    if (!canManageDocument(docRes.document, user)) {
      await recordSecurityEvent({
        req,
        eventType: 'access_denied',
        outcome: 'denied',
        actor: user,
        document: docRes.document,
        metadata: { tamperAttempt: true, route: 'POST /documents/:id/replace' },
      });
      return res.status(403).json({ success: false, message: 'Only the document owner or authorized administrator can replace this file.' });
    }

    const supabaseStatus = await getActiveSupabaseStatus();
    if (!supabaseStatus.active || !supabaseStatus.schemaReady) {
      return res.status(503).json({ success: false, storageUnavailable: true, message: supabaseStatus.message });
    }

    try {
      const { files } = await parseMultipartRequest(req);
      const file = files[0];
      if (!file || file.size === 0) {
        return res.status(400).json({ success: false, message: 'Please choose a replacement file.' });
      }
      const ext = file.originalName.includes('.') ? file.originalName.split('.').pop().toLowerCase() : '';
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        return res.status(400).json({ success: false, message: `Unsupported file type (.${ext || 'unknown'}).` });
      }

      const replaced = await extendedRepo.replaceDocumentBinary(docRes.document, {
        fileBuffer: file.buffer,
        originalName: file.originalName,
        mimeType: file.mimeType,
      });

      if (!replaced.ok) {
        return res.status(502).json({ success: false, message: replaced.error });
      }

      await supabaseRepo.addAuditLog({
        actorId: user.id,
        actorName: user.name,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'Replaced document binary',
        item: replaced.document.title,
        documentId: replaced.document.id,
        resource: replaced.document.department,
        ipAddress: getTrustedClientContext(req).ipAddress,
      geoLocation: getTrustedClientContext(req).geoLocation,
      requestId: getTrustedClientContext(req).requestId,
        outcome: 'Success',
      });

      await recordSecurityEvent({
        req,
        eventType: 'file_replace',
        outcome: 'success',
        actor: user,
        document: replaced.document,
        bytesTransferred: file.size || 0,
      });

      return res.json({ success: true, document: replaced.document });
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message || 'Replacement failed.' });
    }
  });

  router.post('/documents/:id/archive', async (req, res) => {
    const user = await resolveAuthenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

    const docRes = await supabaseRepo.getDocumentById(req.params.id);
    if (!docRes.ok || !docRes.document) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    if (!canManageDocument(docRes.document, user)) {
      await recordSecurityEvent({
        req,
        eventType: 'access_denied',
        outcome: 'denied',
        actor: user,
        document: docRes.document,
        metadata: { tamperAttempt: true, route: 'POST /documents/:id/archive' },
      });
      return res.status(403).json({ success: false, message: 'Not authorized to archive this document.' });
    }

    const archived = req.body?.archived !== false;
    const updated = await supabaseRepo.updateDocument(req.params.id, {
      status: archived ? 'archived' : 'active',
      archivedAt: archived ? new Date().toISOString() : null,
    });
    if (!updated.ok) return res.status(400).json({ success: false, message: updated.error });

    await supabaseRepo.addAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      actorRole: user.role,
      action: archived ? 'Archived document' : 'Restored archived document',
      item: updated.document.title,
      documentId: updated.document.id,
      ipAddress: getTrustedClientContext(req).ipAddress,
      geoLocation: getTrustedClientContext(req).geoLocation,
      requestId: getTrustedClientContext(req).requestId,
      outcome: 'Success',
    });

    await recordSecurityEvent({
      req,
      eventType: 'archive',
      outcome: 'success',
      actor: user,
      document: updated.document,
      metadata: { archived },
    });

    return res.json({ success: true, document: updated.document });
  });

  // ── 5. CENTRALIZED PERMISSIONS MATRIX & SHARED WITH ME ───────────────────
  router.get('/permissions', async (req, res) => {
    const user = await resolveAuthenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });
    if (!isAdminOrHod(user)) {
      return res.status(403).json({ success: false, message: 'Administrator or HOD access required.' });
    }
    const [docsRes, permsRes, profilesRes] = await Promise.all([
      supabaseRepo.listDocuments(),
      extendedRepo.listAllPermissions(isFullAdmin(user) ? null : user.department),
      supabaseRepo.listProfiles(),
    ]);
    const docs = filterItemsByAdminScope(docsRes.ok ? docsRes.documents : [], user);
    const allUsers = profilesRes.ok ? profilesRes.users : [];
    const scopedUsers = isFullAdmin(user) ? allUsers : filterItemsByAdminScope(allUsers, user);

    return res.json({
      success: true,
      documents: docs,
      permissions: permsRes.ok ? permsRes.permissions : [],
      users: scopedUsers,
    });
  });

  router.post('/documents/:id/permissions', async (req, res) => {
    const user = await resolveAuthenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

    const docRes = await supabaseRepo.getDocumentById(req.params.id);
    if (!docRes.ok || !docRes.document) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    if (!canManageDocument(docRes.document, user)) {
      await recordSecurityEvent({
        req,
        eventType: 'access_denied',
        outcome: 'denied',
        actor: user,
        document: docRes.document,
        metadata: { tamperAttempt: true, route: 'POST /documents/:id/permissions' },
      });
      return res.status(403).json({ success: false, message: 'Only the owner or scoped administrator can grant access.' });
    }

    const { granteeEmail, granteeDepartment, canView = true, canDownload = true, canEdit = false, expiresAt = null } = req.body;
    if (!granteeEmail?.trim() && !granteeDepartment?.trim()) {
      return res.status(400).json({ success: false, message: 'Specify a user email or department to grant access.' });
    }

    // HODs cannot grant permissions across department boundaries
    if (user.role === 'head_of_dept') {
      if (granteeDepartment && !canManageDepartmentScope(user, granteeDepartment)) {
        await recordSecurityEvent({
          req,
          eventType: 'access_denied',
          outcome: 'denied',
          actor: user,
          document: docRes.document,
          metadata: { tamperAttempt: true, route: 'POST /documents/:id/permissions', targetDepartment: granteeDepartment },
        });
        return res.status(403).json({ success: false, message: 'HOD cannot grant permissions to another department.' });
      }
      if (granteeEmail) {
        const targetProf = await supabaseRepo.getProfileByEmail(granteeEmail.trim().toLowerCase());
        if (targetProf.ok && targetProf.profile && !canManageDepartmentScope(user, targetProf.profile.department)) {
          await recordSecurityEvent({
            req,
            eventType: 'access_denied',
            outcome: 'denied',
            actor: user,
            targetUser: targetProf.profile,
            document: docRes.document,
            metadata: { tamperAttempt: true, route: 'POST /documents/:id/permissions', targetDepartment: targetProf.profile.department },
          });
          return res.status(403).json({
            success: false,
            message: 'HOD can only grant access to faculty members inside their assigned department.',
          });
        }
      }
    }

    const clientCtx = getTrustedClientContext(req);
    const permissionLevel = canEdit ? 'manage' : canDownload ? 'download' : 'view';
    const granted = await extendedRepo.grantPermission({
      documentId: docRes.document.id,
      granteeEmail,
      granteeDepartment,
      permissionLevel,
      canView,
      canDownload,
      canEdit,
      expiresAt,
      grantedByEmail: user.email,
    });
    if (!granted.ok) return res.status(400).json({ success: false, message: granted.error });

    if (granteeEmail) {
      const nextChosen = Array.from(
        new Set([...(docRes.document.chosenPeople || []), granteeEmail.trim().toLowerCase()])
      );
      await supabaseRepo.updateDocument(docRes.document.id, {
        chosenPeople: nextChosen,
        accessLevel: docRes.document.accessLevel === 'Only me' ? 'Chosen people' : docRes.document.accessLevel,
      });

      await extendedRepo.addNotice({
        userEmail: granteeEmail.trim().toLowerCase(),
        type: 'sharing_notice',
        title: `Document shared: ${docRes.document.title}`,
        description: `${user.name} granted you ${permissionLevel} access to ${docRes.document.title} (${docRes.document.department}).`,
        severity: 'normal',
      });
    }

    await supabaseRepo.addAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'Granted document permission',
      item: docRes.document.title,
      resource: docRes.document.department,
      documentId: docRes.document.id,
      ipAddress: clientCtx.ipAddress,
      outcome: 'Success',
      details: {
        grantee: granteeEmail || granteeDepartment,
        permissionLevel,
        canView: Boolean(canView),
        canDownload: Boolean(canDownload),
        canEdit: Boolean(canEdit),
        expiresAt,
        userAgent: clientCtx.userAgent,
      },
    });

    await recordSecurityEvent({
      req,
      eventType: 'permission_granted',
      outcome: 'success',
      actor: user,
      document: docRes.document,
      metadata: {
        granteeEmail: granteeEmail || '',
        granteeDepartment: granteeDepartment || '',
        permissionLevel,
        canView: Boolean(canView),
        canDownload: Boolean(canDownload),
        canEdit: Boolean(canEdit),
        crossDepartment: Boolean(
          granteeDepartment && granteeDepartment.trim().toLowerCase() !== (docRes.document.department || '').trim().toLowerCase()
        ),
      },
    });

    return res.status(201).json({ success: true, permission: granted.permission });
  });

  router.delete('/documents/:id/permissions/:permId', async (req, res) => {
    const user = await resolveAuthenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

    const docRes = await supabaseRepo.getDocumentById(req.params.id);
    if (!docRes.ok || !docRes.document) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }
    if (!canManageDocument(docRes.document, user)) {
      await recordSecurityEvent({
        req,
        eventType: 'access_denied',
        outcome: 'denied',
        actor: user,
        document: docRes.document,
        metadata: { tamperAttempt: true, route: 'DELETE /documents/:id/permissions' },
      });
      return res.status(403).json({ success: false, message: 'Not authorized to revoke permissions for this file.' });
    }

    const permsRes = await supabaseRepo.getDocumentPermissions(docRes.document.id);
    const targetPerm = (permsRes.permissions || []).find((p) => p.id === req.params.permId);

    const revoked = await extendedRepo.revokePermission(req.params.permId, docRes.document.id);
    if (!revoked.ok) return res.status(400).json({ success: false, message: revoked.error });

    if (targetPerm?.grantee_email) {
      const nextChosen = (docRes.document.chosenPeople || []).filter(
        (e) => e.toLowerCase().trim() !== targetPerm.grantee_email.toLowerCase().trim()
      );
      await supabaseRepo.updateDocument(docRes.document.id, { chosenPeople: nextChosen });
    }

    await supabaseRepo.addAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'Revoked document permission',
      item: docRes.document.title,
      resource: targetPerm?.grantee_email || targetPerm?.grantee_department || req.params.permId,
      documentId: docRes.document.id,
      ipAddress: getTrustedClientContext(req).ipAddress,
      geoLocation: getTrustedClientContext(req).geoLocation,
      requestId: getTrustedClientContext(req).requestId,
      outcome: 'Success',
    });

    await recordSecurityEvent({
      req,
      eventType: 'permission_revoked',
      outcome: 'success',
      actor: user,
      document: docRes.document,
      metadata: {
        grantee: targetPerm?.grantee_email || targetPerm?.grantee_department || req.params.permId,
      },
    });

    return res.json({ success: true });
  });

  router.get('/faculty/shared', async (req, res) => {
    const user = await resolveAuthenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

    const [docsRes, permsRes] = await Promise.all([
      supabaseRepo.listDocuments(),
      extendedRepo.listAllPermissions(null),
    ]);
    const userEmail = (user.email || '').toLowerCase();
    const myDept = (user.department || '').toLowerCase();
    const permByDoc = new Map();

    for (const p of permsRes.permissions || []) {
      if (p.expires_at && new Date(p.expires_at) < new Date()) continue;
      const matchEmail = p.grantee_email && p.grantee_email.toLowerCase() === userEmail;
      const matchDept = p.grantee_department && p.grantee_department.toLowerCase() === myDept;
      if (matchEmail || matchDept) {
        permByDoc.set(p.document_id, p);
      }
    }

    const sharedDocs = (docsRes.ok ? docsRes.documents : [])
      .filter((doc) => {
        const isOwner =
          doc.ownerId === user.id || (doc.ownerEmail || '').toLowerCase() === userEmail;
        if (isOwner || doc.status !== 'active') return false;
        if (permByDoc.has(doc.id)) return true;
        return canAccessDocument(doc, user);
      })
      .map((doc) => {
        const grant = permByDoc.get(doc.id);
        return {
          ...doc,
          sharedPermission: {
            level: grant?.permission_level || 'view',
            canView: grant?.can_view ?? true,
            canDownload: grant?.can_download ?? true,
            canEdit: grant?.can_edit ?? false,
            grantedBy: grant?.granted_by_email || doc.ownerName,
            sharedAt: grant?.created_at || doc.updatedAt || doc.createdAt,
            expiresAt: grant?.expires_at || null,
          },
        };
      });

    return res.json({ success: true, documents: sharedDocs });
  });

  // ── 6. CONFIGURABLE APPROVAL WORKFLOW (DEFAULT OFF) ──────────────────────
  router.get('/submissions', async (req, res) => {
    const user = await resolveAuthenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

    const resSub = await extendedRepo.listSubmissions({ user, status: req.query.status || 'All' });
    const resSettings = await supabaseRepo.getSettings();
    const approvalRequired = Boolean(resSettings.settings?.approvalRequired ?? false);

    return res.json({
      success: resSub.ok,
      approvalRequired,
      migrationRequired: Boolean(resSub.migrationRequired),
      submissions: resSub.submissions || [],
    });
  });

  router.post('/documents/:id/submit', async (req, res) => {
    const user = await resolveAuthenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

    const resSettings = await supabaseRepo.getSettings();
    if (!resSettings.settings?.approvalRequired) {
      return res.status(400).json({
        success: false,
        message: 'Document approval workflow is currently turned off. Files upload directly without approval.',
      });
    }

    const docRes = await supabaseRepo.getDocumentById(req.params.id);
    if (!docRes.ok || !docRes.document) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }
    if (!canManageDocument(docRes.document, user)) {
      return res.status(403).json({ success: false, message: 'You can only submit your own documents for review.' });
    }

    const sub = await extendedRepo.submitDocumentForReview({
      document: docRes.document,
      submitter: user,
      notes: req.body?.notes || '',
    });
    if (!sub.ok) return res.status(400).json({ success: false, message: sub.error });

    await supabaseRepo.addAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'Submitted document for review',
      item: docRes.document.title,
      resource: docRes.document.department,
      documentId: docRes.document.id,
      ipAddress: getTrustedClientContext(req).ipAddress,
      geoLocation: getTrustedClientContext(req).geoLocation,
      requestId: getTrustedClientContext(req).requestId,
      outcome: 'Pending review',
    });

    return res.status(201).json({ success: true, submission: sub.submission });
  });

  router.post('/submissions/:id/review', async (req, res) => {
    const admin = await resolveAuthenticatedUser(req);
    if (!admin) return res.status(401).json({ success: false, message: 'Authentication required.' });
    if (!isAdminOrHod(admin)) {
      return res.status(403).json({ success: false, message: 'Administrator or HOD review access required.' });
    }

    const { decision, decisionNotes = '' } = req.body;
    if ((decision === 'reject' || decision === 'request_changes') && !decisionNotes.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide reviewer feedback explaining your decision.',
      });
    }

    const listRes = await extendedRepo.listSubmissions({ user: admin });
    const existingSub = (listRes.submissions || []).find((s) => s.id === req.params.id);
    if (!existingSub) {
      return res.status(404).json({ success: false, message: 'Submission not found within your scope.' });
    }

    if (!canManageDepartmentScope(admin, existingSub.department)) {
      return res.status(403).json({ success: false, message: 'Cannot review submissions outside your department.' });
    }

    const reviewed = await extendedRepo.reviewSubmission(req.params.id, {
      decision,
      decisionNotes,
      reviewer: admin,
    });
    if (!reviewed.ok) return res.status(400).json({ success: false, message: reviewed.error });

    await extendedRepo.addNotice({
      userEmail: reviewed.submission.submitter_email,
      type: 'review_decision',
      title: `Review update: ${reviewed.submission.document_title}`,
      description: `Status updated to "${reviewed.submission.status.replace('_', ' ')}" by ${admin.name}.${decisionNotes ? ` Note: ${decisionNotes}` : ''}`,
      severity: reviewed.submission.status === 'rejected' ? 'high' : 'normal',
    });

    await supabaseRepo.addAuditLog({
      actorId: admin.id,
      actorName: admin.name,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: `Submission ${reviewed.submission.status}`,
      item: reviewed.submission.document_title,
      resource: reviewed.submission.department,
      documentId: reviewed.submission.document_id,
      ipAddress: getTrustedClientContext(req).ipAddress,
      geoLocation: getTrustedClientContext(req).geoLocation,
      requestId: getTrustedClientContext(req).requestId,
      outcome: 'Recorded',
    });

    await recordSecurityEvent({
      req,
      eventType: 'approval_reviewed',
      outcome: 'success',
      actor: admin,
      document: {
        id: reviewed.submission.document_id,
        title: reviewed.submission.document_title,
        department: reviewed.submission.department,
      },
      metadata: {
        decision,
        status: reviewed.submission.status,
      },
    });

    return res.json({ success: true, submission: reviewed.submission });
  });

  // ── 7. ANNOUNCEMENTS (ADMIN / HOD TO FACULTY) ────────────────────────────
  router.get('/announcements', async (req, res) => {
    const user = await resolveAuthenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

    const resAnn = await extendedRepo.listAnnouncements(user);
    return res.json({
      success: resAnn.ok,
      migrationRequired: Boolean(resAnn.migrationRequired),
      announcements: resAnn.announcements || [],
    });
  });

  router.post('/announcements', async (req, res) => {
    const admin = await resolveAuthenticatedUser(req);
    if (!isAdminOrHod(admin)) {
      return res.status(403).json({ success: false, message: 'Administrator or HOD access required.' });
    }

    const { title, body, scope = 'institution', department = null, priority = 'normal' } = req.body;
    if (!title?.trim() || !body?.trim()) {
      return res.status(400).json({ success: false, message: 'Title and announcement message are required.' });
    }

    const enforcedScope = isFullAdmin(admin) ? scope : 'department';
    const enforcedDept = isFullAdmin(admin)
      ? enforcedScope === 'department'
        ? department || admin.department
        : null
      : admin.department;

    const created = await extendedRepo.createAnnouncement({
      title,
      body,
      scope: enforcedScope,
      department: enforcedDept,
      priority,
      author: admin,
    });
    if (!created.ok) return res.status(400).json({ success: false, message: created.error });

    await supabaseRepo.addAuditLog({
      actorId: admin.id,
      actorName: admin.name,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: 'Published announcement',
      item: created.announcement.title,
      resource: enforcedDept || 'Institution-wide',
      ipAddress: getTrustedClientContext(req).ipAddress,
      geoLocation: getTrustedClientContext(req).geoLocation,
      requestId: getTrustedClientContext(req).requestId,
      outcome: 'Delivered',
    });

    return res.status(201).json({ success: true, announcement: created.announcement });
  });

  router.post('/announcements/:id/read', async (req, res) => {
    const user = await resolveAuthenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });
    await extendedRepo.markAnnouncementRead(req.params.id, user.email);
    return res.json({ success: true });
  });

  // ── 8. SUPPORT TICKETS & EXCEPTIONS ──────────────────────────────────────
  router.get('/support/tickets', async (req, res) => {
    const user = await resolveAuthenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

    const resTickets = await extendedRepo.listSupportTickets(user);
    return res.json({
      success: resTickets.ok,
      migrationRequired: Boolean(resTickets.migrationRequired),
      tickets: resTickets.tickets || [],
    });
  });

  router.post('/support/tickets', async (req, res) => {
    const user = await resolveAuthenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

    const { category = 'upload_issue', subject, message, relatedDocumentId = null } = req.body;
    if (!subject?.trim() || !message?.trim()) {
      return res.status(400).json({ success: false, message: 'Subject and description are required.' });
    }

    const created = await extendedRepo.createSupportTicket({
      user,
      category,
      subject,
      message,
      relatedDocumentId,
    });
    if (!created.ok) return res.status(400).json({ success: false, message: created.error });

    await supabaseRepo.addAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'Created support ticket',
      item: created.ticket.subject,
      resource: category,
      ipAddress: getTrustedClientContext(req).ipAddress,
      geoLocation: getTrustedClientContext(req).geoLocation,
      requestId: getTrustedClientContext(req).requestId,
      outcome: 'Open',
    });

    return res.status(201).json({ success: true, ticket: created.ticket });
  });

  router.patch('/support/tickets/:id', async (req, res) => {
    const admin = await resolveAuthenticatedUser(req);
    if (!isAdminOrHod(admin)) {
      return res.status(403).json({ success: false, message: 'Administrator or HOD access required.' });
    }

    const listRes = await extendedRepo.listSupportTickets(admin);
    const target = (listRes.tickets || []).find((t) => t.id === req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, message: 'Ticket not found within your scope.' });
    }

    const updated = await extendedRepo.updateSupportTicket(req.params.id, {
      status: req.body?.status,
      resolutionNotes: req.body?.resolutionNotes,
      resolvedBy: admin.email,
    });
    if (!updated.ok) return res.status(400).json({ success: false, message: updated.error });

    await extendedRepo.addNotice({
      userEmail: updated.ticket.user_email,
      type: 'support_update',
      title: `Support ticket updated: ${updated.ticket.subject}`,
      description: `Status is now "${updated.ticket.status}".${updated.ticket.resolution_notes ? ` Reply: ${updated.ticket.resolution_notes}` : ''}`,
      severity: 'normal',
    });

    await supabaseRepo.addAuditLog({
      actorId: admin.id,
      actorName: admin.name,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: `Updated support ticket (${updated.ticket.status})`,
      item: updated.ticket.subject,
      ipAddress: getTrustedClientContext(req).ipAddress,
      outcome: 'Updated',
    });

    return res.json({ success: true, ticket: updated.ticket });
  });

  // ── 9. ACCOUNT TERMINATION / REAL SESSION REVOCATION ─────────────────────
  router.post('/users/:id/revoke-sessions', async (req, res) => {
    const admin = await resolveAuthenticatedUser(req);
    if (!admin) return res.status(401).json({ success: false, message: 'Authentication required.' });

    const reason = (req.body?.reason || '').trim();
    if (!reason || reason.length < 4) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a brief operational reason before terminating active sessions.',
      });
    }

    const [targetRes, allRes] = await Promise.all([
      supabaseRepo.getProfileById(req.params.id),
      supabaseRepo.listProfiles(),
    ]);
    if (!targetRes.ok || !targetRes.profile) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const target = targetRes.profile;
    const guard = canMutateTargetAccount(admin, target, allRes.ok ? allRes.users : []);
    if (!guard.allowed) {
      await recordSecurityEvent({
        req,
        eventType: 'access_denied',
        outcome: 'denied',
        actor: admin,
        targetUser: target,
        metadata: { tamperAttempt: true, route: 'POST /users/:id/revoke-sessions' },
      });
      return res.status(403).json({ success: false, message: guard.message });
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const shouldSuspend = Boolean(req.body?.suspendAccount);

    recordUserSessionInvalidation(target, nowMs);

    try {
      await revokeFirebaseUserSessions(
        { uid: target.firebaseUid, email: target.email },
        shouldSuspend ? { disableAccount: true } : {}
      );
    } catch (fbErr) {
      console.warn('[Session Revoke] Firebase revoke warning:', fbErr.message);
    }

    const updated = await supabaseRepo.updateProfileFields(target.id, {
      tokenInvalidatedAt: nowIso,
      suspensionReason: reason,
      ...(shouldSuspend
        ? { status: 'suspended', suspendedBy: admin.email, suspendedAt: nowIso }
        : {}),
    });

    if (!updated.ok) {
      return res.status(502).json({ success: false, message: updated.error || 'Could not update session state.' });
    }

    const clientCtx = getTrustedClientContext(req);
    await supabaseRepo.addAuditLog({
      actorId: admin.id,
      actorName: admin.name,
      actorEmail: admin.email,
      actorRole: admin.role,
      action: shouldSuspend ? 'Suspended account & terminated sessions' : 'Force signed out active sessions',
      item: target.email,
      resource: target.department,
      ipAddress: clientCtx.ipAddress,
      outcome: 'Revoked',
      details: {
        targetUserId: target.id,
        previousStatus: target.status,
        nextStatus: updated.profile.status,
        reason,
        tokenInvalidatedAt: nowIso,
        userAgent: clientCtx.userAgent,
      },
    });

    await recordSecurityEvent({
      req,
      eventType: shouldSuspend ? 'user_suspended' : 'session_revoked',
      outcome: 'success',
      actor: admin,
      targetUser: updated.profile,
      metadata: { reason, suspendAccount: shouldSuspend },
    });

    return res.json({
      success: true,
      message: shouldSuspend
        ? `Account suspended and active sessions terminated for ${target.name}.`
        : `All active sessions invalidated for ${target.name}.`,
      user: updated.profile,
    });
  });

  // ── 10. SCOPED FILE ACCESS HISTORY (PHASE 5) ─────────────────────────────
  router.get('/access-history', async (req, res) => {
    const user = await resolveAuthenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

    const cached = auditResponseCache.get(user, 'access-history');
    if (cached) return res.json(cached);

    const [logsRes, docsRes, usersRes] = await Promise.all([
      supabaseRepo.listAuditLogs({ limit: 200, lightweight: true }),
      supabaseRepo.listDocuments(),
      isAdminOrHod(user) ? supabaseRepo.listProfiles() : Promise.resolve({ ok: true, users: [user] }),
    ]);

    const docs = docsRes.ok ? docsRes.documents : [];
    const docMap = new Map(docs.map((d) => [d.id, d]));
    const users = usersRes.ok ? usersRes.users : [];
    const deptDocIds = new Set(filterItemsByAdminScope(docs, user).map((d) => d.id));
    const ownedDocIds = new Set(
      docs
        .filter((d) => d.ownerId === user.id || (d.ownerEmail || '').toLowerCase() === (user.email || '').toLowerCase())
        .map((d) => d.id)
    );
    const deptUserEmails = new Set(filterItemsByAdminScope(users, user).map((u) => (u.email || '').toLowerCase()));

    let logs = (logsRes.ok ? logsRes.logs : []).filter((l) => Boolean(l.documentId) || /(document|file|permission|upload|download|open|preview|archive)/i.test(l.action || ''));

    if (user.role === 'head_of_dept') {
      logs = logs.filter(
        (l) =>
          (l.documentId && deptDocIds.has(l.documentId)) ||
          canManageDepartmentScope(user, l.resource) ||
          (l.actorEmail && deptUserEmails.has(l.actorEmail.toLowerCase()))
      );
    } else if (user.role !== 'admin') {
      const email = (user.email || '').toLowerCase();
      logs = logs.filter(
        (l) =>
          l.actorId === user.id ||
          (l.actorEmail || '').toLowerCase() === email ||
          (l.documentId && ownedDocIds.has(l.documentId))
      );
    }

    const events = logs.map((l) => {
      const doc = l.documentId ? docMap.get(l.documentId) : null;
      return {
        id: l.id,
        userName: l.actor || l.user,
        userId: l.actorId || '—',
        userEmail: isAdminOrHod(user) ? l.actorEmail : undefined,
        department: doc?.department || l.resource || 'General',
        action: l.action,
        fileTitle: l.item,
        documentId: l.documentId || '—',
        ipAddress: isAdminOrHod(user) || l.actorId === user.id ? l.ipAddress : 'Protected',
        outcome: l.outcome,
        occurredAt: l.timestamp,
        timeLabel: l.time,
        details: l.details || {},
      };
    });

    const payload = { success: true, events };
    auditResponseCache.set(user, 'access-history', payload, 15000);
    return res.json(payload);
  });

  // ── 11. USER-FIRST AUDIT OVERVIEW & DRILL-DOWN (PHASE 6) ─────────────────
  router.get('/audit/users-summary', async (req, res) => {
    const user = await resolveAuthenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });
    if (!isAdminOrHod(user)) {
      return res.status(403).json({ success: false, message: 'Administrator or HOD access required.' });
    }

    const search = (req.query.search || '').toString().trim().toLowerCase();
    const deptFilter = (req.query.department || 'ALL').toString().trim().toLowerCase();
    const cacheKey = `audit-users:${search}:${deptFilter}`;
    const cached = auditResponseCache.get(user, cacheKey);
    if (cached) return res.json(cached);

    const [profilesRes, logsRes] = await Promise.all([
      supabaseRepo.listProfiles(),
      supabaseRepo.listAuditLogs({ limit: 250, lightweight: true }),
    ]);

    const allUsers = profilesRes.ok ? profilesRes.users : [];
    const scopedUsers = isFullAdmin(user) ? allUsers : filterItemsByAdminScope(allUsers, user);
    const logs = logsRes.ok ? logsRes.logs : [];

    const searchQ = (req.query.search || '').toString().trim().toLowerCase();
    const deptFilterQ = (req.query.department || 'ALL').toString().trim().toLowerCase();

    const rows = scopedUsers
      .filter((u) => {
        if (deptFilterQ !== 'all' && (u.department || '').toLowerCase() !== deptFilterQ) return false;
        if (searchQ) {
          const hay = `${u.name} ${u.email} ${u.id} ${u.role} ${u.department}`.toLowerCase();
          if (!hay.includes(searchQ)) return false;
        }
        return true;
      })
      .map((u) => {
        const email = (u.email || '').toLowerCase();
        const userLogs = logs.filter(
          (l) => l.actorId === u.id || (l.actorEmail || '').toLowerCase() === email
        );
        return {
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          department: u.department,
          status: u.status,
          totalActions: userLogs.length,
          lastActive: userLogs[0]?.time || u.lastActive || 'No recorded actions',
          lastOccurredAt: userLogs[0]?.timestamp || u.createdAt,
        };
      })
      .sort((a, b) => b.totalActions - a.totalActions);

    const outPayload = { success: true, users: rows };
    auditResponseCache.set(user, `audit-users:${searchQ}:${deptFilterQ}`, outPayload, 15000);
    return res.json(outPayload);
  });

  router.get('/audit/users/:userId', async (req, res) => {
    const admin = await resolveAuthenticatedUser(req);
    if (!admin) return res.status(401).json({ success: false, message: 'Authentication required.' });
    if (!isAdminOrHod(admin)) {
      return res.status(403).json({ success: false, message: 'Administrator or HOD access required.' });
    }

    const targetRes = await supabaseRepo.getProfileById(req.params.userId);
    if (!targetRes.ok || !targetRes.profile) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const target = targetRes.profile;
    if (!canManageDepartmentScope(admin, target.department)) {
      return res.status(403).json({
        success: false,
        message: 'User audit history belongs to another department outside your scope.',
      });
    }

    const logsRes = await supabaseRepo.listAuditLogs({ limit: 200, actorId: target.id });
    let userLogs = logsRes.ok ? logsRes.logs : [];
    if (userLogs.length === 0 && target.email) {
      const fallbackEmail = await supabaseRepo.listAuditLogs({ limit: 150, actorEmail: target.email });
      if (fallbackEmail.ok) userLogs = fallbackEmail.logs;
    }

    const q = (req.query.search || '').toString().trim().toLowerCase();
    const action = (req.query.action || 'ALL').toString();
    const dateFrom = req.query.dateFrom ? new Date(req.query.dateFrom.toString()) : null;
    const dateTo = req.query.dateTo ? new Date(req.query.dateTo.toString()) : null;
    if (dateTo && !Number.isNaN(dateTo.getTime())) dateTo.setHours(23, 59, 59, 999);

    if (action !== 'ALL') {
      userLogs = userLogs.filter((l) => l.action === action);
    }
    if (dateFrom && !Number.isNaN(dateFrom.getTime())) {
      userLogs = userLogs.filter((l) => l.timestamp && new Date(l.timestamp) >= dateFrom);
    }
    if (dateTo && !Number.isNaN(dateTo.getTime())) {
      userLogs = userLogs.filter((l) => l.timestamp && new Date(l.timestamp) <= dateTo);
    }
    if (q) {
      userLogs = userLogs.filter((l) =>
        `${l.action} ${l.item} ${l.resource} ${l.ipAddress} ${l.documentId || ''}`.toLowerCase().includes(q)
      );
    }

    return res.json({
      success: true,
      targetUser: target,
      logs: userLogs,
    });
  });

  // ── 12. SIMPLIFIED STORAGE SUMMARY (PHASE 4D) ────────────────────────────
  router.get('/admin/storage-summary', async (req, res) => {
    const user = await resolveAuthenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });
    if (!isAdminOrHod(user)) {
      return res.status(403).json({ success: false, message: 'Administrator or HOD access required.' });
    }

    const [status, docsRes, settingsRes, logsRes, permsRes] = await Promise.all([
      getActiveSupabaseStatus(),
      supabaseRepo.listDocuments(),
      supabaseRepo.getSettings(),
      supabaseRepo.listAuditLogs(250),
      extendedRepo.listAllPermissions(isFullAdmin(user) ? null : user.department),
    ]);

    const docs = filterItemsByAdminScope(docsRes.ok ? docsRes.documents : [], user);
    const usedBytes = docs.reduce((s, d) => s + (Number(d.fileSizeBytes) || 0), 0);
    const settings = settingsRes.ok && settingsRes.settings ? settingsRes.settings : database.settings;
    const logs = logsRes.ok ? logsRes.logs : [];

    return res.json({
      success: true,
      storage: {
        usedBytes,
        fileCount: docs.length,
        bucketPrivate: true,
        storageHealth: status.active && status.storageReady ? 'Healthy' : status.status || 'Unavailable',
        allowedExtensions:
          settings.allowedExtensions || 'pdf,doc,docx,xls,xlsx,ppt,pptx,png,jpg,jpeg,webp,txt,csv',
        maxUploadMb: Number(settings.maxUploadMb || 25),
        retentionDays: Number(settings.retentionDays || 365),
        recentDownloadsCount: logs.filter((l) => (l.action || '').toLowerCase().includes('download')).length,
        failedUploadsCount: logs.filter(
          (l) =>
            (l.action || '').toLowerCase().includes('upload') &&
            (l.outcome || '').toLowerCase() !== 'success'
        ).length,
        accessGrantsCount: permsRes.ok ? permsRes.permissions.length : 0,
      },
    });
  });

  return router;
}

export default createWorkspaceExtensionsRouter;
