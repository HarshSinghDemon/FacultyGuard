/**
 * LAYER 4 — EXTENDED TRUSTED SUPABASE REPOSITORY
 * Handles institutional lifecycle extensions (Department archive/rename/dependency checks,
 * granular ACLs, document file replacement, approval queue, announcements, support tickets).
 */

import crypto from 'crypto';
import { supabaseClient, DOCUMENTS_BUCKET, ensurePrivateDocumentsBucket } from './supabase.js';
import { formatBytesLabel } from './multipart.js';
import { supabaseRepo } from './supabaseRepo.js';

function isMissingRelationOrColumn(error) {
  const msg = (error?.message || '').toLowerCase();
  return (
    msg.includes('does not exist') ||
    msg.includes('could not find the') ||
    msg.includes('schema cache')
  );
}

export const extendedRepo = {
  // ── DEPARTMENTS: RENAME, ARCHIVE & DEPENDENCY GUARD ──────────────────────
  async getDepartmentById(id) {
    if (!supabaseClient || !id) return { ok: false };
    const { data, error } = await supabaseClient
      .from('departments')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) return { ok: false, error: error.message };
    return { ok: true, department: data };
  },

  async updateDepartment(id, { name, code, description, institutionId = undefined }) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const existingRes = await this.getDepartmentById(id);
    if (!existingRes.ok || !existingRes.department) {
      return { ok: false, error: 'Department not found.' };
    }
    const oldName = existingRes.department.name;

    const payload = {};
    if (name !== undefined && name.trim()) {
      const cleanName = name.trim();
      const { data: dup } = await supabaseClient
        .from('departments')
        .select('id, name')
        .ilike('name', cleanName)
        .neq('id', id)
        .maybeSingle();
      if (dup) {
        return { ok: false, error: `A department named "${dup.name}" already exists.` };
      }
      payload.name = cleanName;
    }
    if (code !== undefined) payload.code = code.trim().toUpperCase();
    if (description !== undefined) payload.description = description;
    if (institutionId !== undefined && institutionId) payload.institution_id = institutionId;

    const { data, error } = await supabaseClient
      .from('departments')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();
    if (error) return { ok: false, error: error.message };

    // Keep linked profiles & documents consistent when department is renamed
    if (payload.name && payload.name !== oldName) {
      await supabaseClient
        .from('profiles')
        .update({ department_name: payload.name, updated_at: new Date().toISOString() })
        .eq('department_name', oldName);
      await supabaseClient
        .from('documents')
        .update({ department: payload.name, updated_at: new Date().toISOString() })
        .eq('department', oldName);
    }

    return { ok: true, department: data, previousName: oldName };
  },

  async getDepartmentDependencies(id, departmentName) {
    if (!supabaseClient) return { ok: false, profileCount: 0, documentCount: 0 };
    const [{ count: profileCount }, { count: documentCount }] = await Promise.all([
      supabaseClient
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('department_name', departmentName),
      supabaseClient
        .from('documents')
        .select('id', { count: 'exact', head: true })
        .eq('department', departmentName),
    ]);
    return {
      ok: true,
      profileCount: profileCount || 0,
      documentCount: documentCount || 0,
    };
  },

  async archiveDepartment(id, actorEmail, archived = true) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const { data, error } = await supabaseClient
      .from('departments')
      .update({
        archived_at: archived ? new Date().toISOString() : null,
        archived_by: archived ? actorEmail : null,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error && isMissingRelationOrColumn(error)) {
      return {
        ok: false,
        migrationRequired: true,
        error: 'Archive column missing. Please run migration 002_rbac_approvals_announcements_support.sql in Supabase.',
      };
    }
    if (error) return { ok: false, error: error.message };
    return { ok: true, department: data };
  },

  // ── DOCUMENT BINARY REPLACEMENT & ARCHIVE ────────────────────────────────
  async replaceDocumentBinary(doc, { fileBuffer, originalName, mimeType }) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const bucketStatus = await ensurePrivateDocumentsBucket();
    if (!bucketStatus.ok) {
      return { ok: false, error: `Storage bucket unavailable: ${bucketStatus.reason}` };
    }

    const safeFileName = (originalName || doc.title || 'document.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
    const deptSlug = (doc.department || 'general').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const newPath = `${deptSlug}/${Date.now()}_${crypto.randomBytes(4).toString('hex')}_${safeFileName}`;
    const ext = safeFileName.includes('.') ? safeFileName.split('.').pop().toUpperCase() : doc.fileFormat;
    const checksumHex = crypto.createHash('sha256').update(fileBuffer).digest('hex');
    const checksum = `sha256:${checksumHex.substring(0, 16)}`;

    const { error: uploadErr } = await supabaseClient.storage
      .from(DOCUMENTS_BUCKET)
      .upload(newPath, fileBuffer, {
        contentType: mimeType || 'application/octet-stream',
        upsert: false,
      });

    if (uploadErr) {
      return { ok: false, error: `Replacement upload failed: ${uploadErr.message}` };
    }

    const { data, error: dbErr } = await supabaseClient
      .from('documents')
      .update({
        storage_path: newPath,
        file_format: ext,
        mime_type: mimeType || 'application/octet-stream',
        file_size_bytes: fileBuffer.length,
        file_size_label: formatBytesLabel(fileBuffer.length),
        checksum,
        updated_at: new Date().toISOString(),
      })
      .eq('id', doc.id)
      .select('*')
      .single();

    if (dbErr) {
      await supabaseClient.storage.from(DOCUMENTS_BUCKET).remove([newPath]).catch(() => {});
      return { ok: false, error: `Metadata update failed: ${dbErr.message}` };
    }

    // Remove superseded storage binary safely after metadata update succeeds
    if (doc.storagePath && doc.storagePath !== newPath) {
      await supabaseClient.storage.from(DOCUMENTS_BUCKET).remove([doc.storagePath]).catch(() => {});
    }

    const mapped = await supabaseRepo.getDocumentById(data.id);
    return { ok: true, document: mapped.document };
  },

  // ── GRANULAR PERMISSIONS (GRANT / REVOKE / SHARED WITH ME) ───────────────
  async listAllPermissions(departmentFilter = null) {
    if (!supabaseClient) return { ok: false, permissions: [] };
    const { data, error } = await supabaseClient
      .from('document_permissions')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return { ok: false, error: error.message, permissions: [] };
    let rows = data || [];
    if (departmentFilter) {
      const docsRes = await supabaseRepo.listDocuments();
      const deptDocIds = new Set(
        (docsRes.ok ? docsRes.documents : [])
          .filter((d) => (d.department || '').toLowerCase() === departmentFilter.toLowerCase())
          .map((d) => d.id)
      );
      rows = rows.filter((r) => deptDocIds.has(r.document_id));
    }
    return { ok: true, permissions: rows };
  },

  async grantPermission({
    documentId,
    granteeEmail = null,
    granteeDepartment = null,
    permissionLevel = 'view',
    canView = true,
    canDownload = true,
    canEdit = false,
    expiresAt = null,
    grantedByEmail,
  }) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const baseRow = {
      document_id: documentId,
      grantee_email: granteeEmail ? granteeEmail.trim().toLowerCase() : null,
      grantee_department: granteeDepartment ? granteeDepartment.trim() : null,
      permission_level: permissionLevel,
      granted_by_email: (grantedByEmail || 'admin@college.edu').trim().toLowerCase(),
    };

    const fullRow = {
      ...baseRow,
      can_view: Boolean(canView),
      can_download: Boolean(canDownload),
      can_edit: Boolean(canEdit),
      expires_at: expiresAt || null,
    };

    let res = await supabaseClient.from('document_permissions').insert(fullRow).select('*').single();
    if (res.error && isMissingRelationOrColumn(res.error)) {
      res = await supabaseClient.from('document_permissions').insert(baseRow).select('*').single();
    }
    if (res.error) return { ok: false, error: res.error.message };
    return { ok: true, permission: res.data };
  },

  async revokePermission(permissionId, documentId = null) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    let query = supabaseClient.from('document_permissions').delete().eq('id', permissionId);
    if (documentId) query = query.eq('document_id', documentId);
    const { error } = await query;
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  // ── APPROVAL WORKFLOW (SUBMISSIONS & REVIEW DECISIONS) ───────────────────
  async listSubmissions({ user = null, status = null } = {}) {
    if (!supabaseClient) return { ok: false, submissions: [] };
    let query = supabaseClient
      .from('document_submissions')
      .select('*')
      .order('submitted_at', { ascending: false });

    if (status && status !== 'All') {
      query = query.eq('status', status);
    }

    const { data, error } = await query;
    if (error) {
      if (isMissingRelationOrColumn(error)) {
        return { ok: true, submissions: [], migrationRequired: true };
      }
      return { ok: false, error: error.message, submissions: [] };
    }

    let rows = data || [];
    if (user) {
      if (user.role === 'faculty') {
        const email = user.email.toLowerCase();
        rows = rows.filter((r) => (r.submitter_email || '').toLowerCase() === email);
      } else if (user.role === 'head_of_dept') {
        const dept = (user.department || '').toLowerCase();
        rows = rows.filter((r) => (r.department || '').toLowerCase() === dept);
      }
    }
    return { ok: true, submissions: rows };
  },

  async submitDocumentForReview({ document, submitter, notes = '' }) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const { data: prior } = await supabaseClient
      .from('document_submissions')
      .select('id, version_number')
      .eq('document_id', document.id)
      .order('version_number', { ascending: false })
      .limit(1);

    const nextVersion = prior?.[0]?.version_number ? prior[0].version_number + 1 : 1;

    const { data, error } = await supabaseClient
      .from('document_submissions')
      .insert({
        document_id: document.id,
        document_title: document.title,
        department: document.department,
        submitter_id: /^[0-9a-f-]{36}$/i.test(submitter.id || '') ? submitter.id : null,
        submitter_email: submitter.email.toLowerCase(),
        submitter_name: submitter.name,
        status: 'pending',
        submission_notes: notes.trim(),
        version_number: nextVersion,
      })
      .select('*')
      .single();

    if (error) {
      if (isMissingRelationOrColumn(error)) {
        return {
          ok: false,
          migrationRequired: true,
          error: 'Approval tables are not yet created. Run migration 002 in Supabase SQL Editor.',
        };
      }
      return { ok: false, error: error.message };
    }

    await supabaseClient
      .from('documents')
      .update({ approval_status: 'pending', updated_at: new Date().toISOString() })
      .eq('id', document.id);

    return { ok: true, submission: data };
  },

  async reviewSubmission(submissionId, { decision, decisionNotes = '', reviewer }) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const statusMap = {
      approve: 'approved',
      approved: 'approved',
      reject: 'rejected',
      rejected: 'rejected',
      request_changes: 'changes_requested',
      changes_requested: 'changes_requested',
    };
    const nextStatus = statusMap[(decision || '').toLowerCase()];
    if (!nextStatus) return { ok: false, error: 'Invalid review decision.' };

    const { data, error } = await supabaseClient
      .from('document_submissions')
      .update({
        status: nextStatus,
        decision_notes: decisionNotes.trim(),
        reviewer_id: /^[0-9a-f-]{36}$/i.test(reviewer.id || '') ? reviewer.id : null,
        reviewer_email: reviewer.email.toLowerCase(),
        reviewer_name: reviewer.name,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', submissionId)
      .select('*')
      .single();

    if (error) return { ok: false, error: error.message };

    await supabaseClient
      .from('documents')
      .update({ approval_status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', data.document_id);

    return { ok: true, submission: data };
  },

  // ── NOTICES & ANNOUNCEMENTS ──────────────────────────────────────────────
  async addNotice({ userEmail, type = 'security_notice', title, description, severity = 'normal' }) {
    if (!supabaseClient || !userEmail) return { ok: false };
    const { data, error } = await supabaseClient
      .from('faculty_notices')
      .insert({
        user_email: userEmail.trim().toLowerCase(),
        type,
        title,
        description,
        severity,
        status: 'pending',
      })
      .select('*')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, notice: data };
  },

  async listAnnouncements(user = null) {
    if (!supabaseClient) return { ok: false, announcements: [] };
    const { data, error } = await supabaseClient
      .from('announcements')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      if (isMissingRelationOrColumn(error)) {
        return { ok: true, announcements: [], migrationRequired: true };
      }
      return { ok: false, error: error.message, announcements: [] };
    }

    const { data: reads } = await supabaseClient.from('announcement_reads').select('*');
    const readMap = new Map();
    for (const r of reads || []) {
      const list = readMap.get(r.announcement_id) || [];
      list.push(r.user_email.toLowerCase());
      readMap.set(r.announcement_id, list);
    }

    let rows = (data || []).map((a) => {
      const readers = readMap.get(a.id) || [];
      return {
        ...a,
        readCount: readers.length,
        isRead: user?.email ? readers.includes(user.email.toLowerCase()) : false,
      };
    });

    if (user && user.role !== 'admin') {
      const dept = (user.department || '').toLowerCase();
      rows = rows.filter(
        (a) => a.scope === 'institution' || (a.department || '').toLowerCase() === dept
      );
    }

    return { ok: true, announcements: rows };
  },

  async createAnnouncement({ title, body, scope = 'institution', department = null, priority = 'normal', author }) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const { data, error } = await supabaseClient
      .from('announcements')
      .insert({
        title: title.trim(),
        body: body.trim(),
        scope,
        department: scope === 'department' ? department : null,
        priority,
        author_email: author.email.toLowerCase(),
        author_name: author.name,
      })
      .select('*')
      .single();

    if (error) {
      if (isMissingRelationOrColumn(error)) {
        return {
          ok: false,
          migrationRequired: true,
          error: 'Announcements table requires migration 002 in Supabase SQL Editor.',
        };
      }
      return { ok: false, error: error.message };
    }
    return { ok: true, announcement: data };
  },

  async markAnnouncementRead(announcementId, userEmail) {
    if (!supabaseClient || !userEmail) return { ok: false };
    const { error } = await supabaseClient.from('announcement_reads').upsert({
      announcement_id: announcementId,
      user_email: userEmail.trim().toLowerCase(),
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  // ── SUPPORT TICKETS & EXCEPTIONS ─────────────────────────────────────────
  async listSupportTickets(user = null) {
    if (!supabaseClient) return { ok: false, tickets: [] };
    const { data, error } = await supabaseClient
      .from('support_tickets')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      if (isMissingRelationOrColumn(error)) {
        return { ok: true, tickets: [], migrationRequired: true };
      }
      return { ok: false, error: error.message, tickets: [] };
    }

    let rows = data || [];
    if (user) {
      if (user.role === 'faculty') {
        const email = user.email.toLowerCase();
        rows = rows.filter((t) => (t.user_email || '').toLowerCase() === email);
      } else if (user.role === 'head_of_dept') {
        const dept = (user.department || '').toLowerCase();
        rows = rows.filter((t) => (t.department || '').toLowerCase() === dept);
      }
    }
    return { ok: true, tickets: rows };
  },

  async createSupportTicket({ user, category = 'upload_issue', subject, message, relatedDocumentId = null }) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const validDocId = relatedDocumentId && /^[0-9a-f-]{36}$/i.test(relatedDocumentId) ? relatedDocumentId : null;
    const { data, error } = await supabaseClient
      .from('support_tickets')
      .insert({
        user_id: /^[0-9a-f-]{36}$/i.test(user.id || '') ? user.id : null,
        user_email: user.email.toLowerCase(),
        user_name: user.name,
        department: user.department || 'General',
        category,
        subject: subject.trim(),
        message: message.trim(),
        related_document_id: validDocId,
        status: 'open',
      })
      .select('*')
      .single();

    if (error) {
      if (isMissingRelationOrColumn(error)) {
        return {
          ok: false,
          migrationRequired: true,
          error: 'Support tickets table requires migration 002 in Supabase SQL Editor.',
        };
      }
      return { ok: false, error: error.message };
    }
    return { ok: true, ticket: data };
  },

  async updateSupportTicket(id, { status, resolutionNotes, resolvedBy }) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const payload = { updated_at: new Date().toISOString() };
    if (status) payload.status = status;
    if (resolutionNotes !== undefined) payload.resolution_notes = resolutionNotes.trim();
    if (resolvedBy) payload.resolved_by = resolvedBy;

    const { data, error } = await supabaseClient
      .from('support_tickets')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, ticket: data };
  },
};

export default extendedRepo;
