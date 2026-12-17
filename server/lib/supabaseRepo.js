/**
 * LAYER 4 — TRUSTED SERVER-SIDE SUPABASE REPOSITORY
 * Executes privileged Postgres & Storage operations strictly on the server
 * after Firebase / session authentication and RBAC authorization.
 */

import crypto from 'crypto';
import {
  supabaseClient,
  DOCUMENTS_BUCKET,
  ensurePrivateDocumentsBucket,
} from './supabase.js';
import { formatBytesLabel } from './multipart.js';
import { formatIpForUi, invalidateProfileAuthCache } from './sessionAuth.js';
import { auditResponseCache } from './responseCache.js';

function mapProfileRow(row) {
  if (!row) return null;
  const name = row.full_name || row.email?.split('@')[0] || 'Faculty Member';
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'FG';
  return {
    id: row.id,
    firebaseUid: row.firebase_uid || null,
    name,
    email: row.email,
    department: row.department_name || 'Physics',
    departmentId: row.department_id || null,
    designation: row.designation || '',
    role: row.role || 'faculty',
    status: row.status || 'active',
    emailVerified: Boolean(row.email_verified),
    archivedAt: row.archived_at || null,
    tokenInvalidatedAt: row.token_invalidated_at || null,
    suspensionReason: row.suspension_reason || '',
    suspendedBy: row.suspended_by || null,
    suspendedAt: row.suspended_at || null,
    avatarUrl: row.avatar_url || null,
    avatar: initials,
    notification_preferences: row.notification_preferences || {
      weekly_report: true,
      high_risk_alert: true,
      daily_burst_alert: false,
    },
    createdAt: row.created_at,
    lastActive: row.last_active_at
      ? new Date(row.last_active_at).toLocaleString()
      : 'Recently',
  };
}

function mapDocumentRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    ownerEmail: row.owner_email,
    department: row.department,
    category: row.category,
    folder: row.folder || '',
    fileFormat: row.file_format || 'PDF',
    mimeType: row.mime_type || 'application/octet-stream',
    fileSizeBytes: row.file_size_bytes || 0,
    fileSize: row.file_size_label || formatBytesLabel(row.file_size_bytes || 0),
    academicYear: row.academic_year || '2025-2026',
    status: row.status || 'active',
    approvalStatus: row.approval_status || 'not_required',
    archivedAt: row.archived_at || null,
    securityClassification: row.security_classification || 'Restricted',
    accessLevel: row.access_level || 'Only me',
    chosenPeople: Array.isArray(row.chosen_people) ? row.chosen_people : [],
    storageBucket: row.storage_bucket || DOCUMENTS_BUCKET,
    storagePath: row.storage_path,
    checksum: row.checksum || '',
    openCount: row.open_count || 0,
    accessCount: row.open_count || 0,
    thresholds: row.thresholds || {
      maxDownloadsPerDay: 5,
      maxSizeMB: 25,
      allowedHours: '08:00 - 20:00',
    },
    uploadDate: row.created_at
      ? new Date(row.created_at).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const supabaseRepo = {
  isReady() {
    return Boolean(supabaseClient);
  },

  // ── INSTITUTIONS & DEPARTMENTS ────────────────────────────────────────────
  async getConfiguredInstitution({
    institutionId = process.env.INSTITUTION_ID || null,
    institutionSlug = process.env.INSTITUTION_SLUG || 'default-institution',
  } = {}) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    try {
      let query = supabaseClient.from('institutions').select('id, name, slug, domain');
      if (institutionId) {
        query = query.eq('id', String(institutionId).trim());
      } else {
        query = query.eq('slug', String(institutionSlug).trim() || 'default-institution');
      }
      const { data, error } = await query.maybeSingle();
      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (msg.includes('does not exist') || msg.includes('schema cache')) {
          return { ok: true, institution: null, legacySchema: true };
        }
        return { ok: false, reason: 'DB_ERROR', error: error.message };
      }
      if (!data) {
        return { ok: false, reason: 'INSTITUTION_NOT_CONFIGURED' };
      }
      return { ok: true, institution: data };
    } catch (err) {
      return { ok: false, reason: 'DB_ERROR', error: err.message };
    }
  },

  async listPublicDepartments({ institutionId = null, institutionSlug = null } = {}) {
    if (!supabaseClient) {
      return {
        ok: false,
        state: 'config_error',
        code: 'SUPABASE_NOT_CONFIGURED',
        departments: [],
      };
    }

    const instRes = await this.getConfiguredInstitution({
      ...(institutionId ? { institutionId } : {}),
      ...(institutionSlug ? { institutionSlug } : {}),
    });

    if (!instRes.ok) {
      return {
        ok: false,
        state: instRes.reason === 'INSTITUTION_NOT_CONFIGURED' ? 'config_error' : 'connection_error',
        code: instRes.reason || 'INSTITUTION_ERROR',
        error: instRes.error,
        departments: [],
      };
    }

    const inst = instRes.institution;
    let q = supabaseClient
      .from('departments')
      .select('id, name, code')
      .is('archived_at', null)
      .order('name', { ascending: true });

    if (inst?.id) {
      q = q.eq('institution_id', inst.id);
    }

    let { data, error } = await q;

    // Graceful fallback ONLY if Migration 002 columns (archived_at / institution_id) are absent
    if (error) {
      const msg = (error.message || '').toLowerCase();
      if (msg.includes('column') && (msg.includes('archived_at') || msg.includes('institution_id'))) {
        ({ data, error } = await supabaseClient
          .from('departments')
          .select('id, name, code')
          .order('name', { ascending: true }));
      }
    }

    if (error) {
      return {
        ok: false,
        state: 'connection_error',
        code: error.code || 'DATABASE_QUERY_FAILED',
        error: error.message,
        departments: [],
      };
    }

    const departments = (data || []).map((d) => ({
      id: d.id,
      name: d.name,
      code: d.code || '',
    }));

    return {
      ok: true,
      state: departments.length > 0 ? 'ready' : 'empty',
      institution: inst ? { id: inst.id, name: inst.name } : null,
      departments,
    };
  },

  async resolveActiveDepartment({ departmentId = null, departmentName = null, institutionId = null } = {}) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const cleanId = departmentId ? String(departmentId).trim() : '';
    const cleanName = departmentName ? String(departmentName).trim() : '';
    if (!cleanId && !cleanName) return { ok: false, reason: 'MISSING_DEPARTMENT' };

    const instRes = await this.getConfiguredInstitution(institutionId ? { institutionId } : {});
    if (!instRes.ok) return { ok: false, reason: instRes.reason || 'INSTITUTION_ERROR' };
    const inst = instRes.institution;

    let q = supabaseClient
      .from('departments')
      .select('id, name, code, institution_id, archived_at')
      .is('archived_at', null);

    if (inst?.id) {
      q = q.eq('institution_id', inst.id);
    }
    if (cleanId) {
      q = q.eq('id', cleanId);
    } else {
      q = q.ilike('name', cleanName);
    }

    let { data, error } = await q.maybeSingle();
    if (error && (error.message || '').toLowerCase().includes('archived_at')) {
      let fq = supabaseClient.from('departments').select('id, name, code');
      fq = cleanId ? fq.eq('id', cleanId) : fq.ilike('name', cleanName);
      ({ data, error } = await fq.maybeSingle());
    }

    if (error || !data) {
      return { ok: false, reason: 'INVALID_OR_INACTIVE_DEPARTMENT' };
    }
    if (cleanName && data.name.toLowerCase() !== cleanName.toLowerCase()) {
      return { ok: false, reason: 'DEPARTMENT_MISMATCH' };
    }
    return {
      ok: true,
      department: {
        id: data.id,
        name: data.name,
        code: data.code || '',
        institutionId: data.institution_id || inst?.id || null,
      },
    };
  },

  async listDepartments({ includeArchived = true } = {}) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    let q = supabaseClient
      .from('departments')
      .select('*')
      .order('name', { ascending: true });
    if (!includeArchived) {
      q = q.is('archived_at', null);
    }
    const { data, error } = await q;
    if (error) return { ok: false, error: error.message };
    return { ok: true, departments: data || [] };
  },

  async createDepartment({ name, code, description = '', institutionId = null }) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const cleanName = name.trim();
    const cleanCode = (code || cleanName.slice(0, 3)).toUpperCase();

    const instRes = await this.getConfiguredInstitution(institutionId ? { institutionId } : {});
    const resolvedInstId = instRes.ok && instRes.institution?.id ? instRes.institution.id : null;

    // Prevent case-insensitive duplicate department names
    const { data: dup } = await supabaseClient
      .from('departments')
      .select('id, name')
      .ilike('name', cleanName)
      .maybeSingle();
    if (dup) {
      return { ok: false, status: 409, error: `A department named "${dup.name}" already exists.` };
    }

    const insertRow = {
      name: cleanName,
      code: cleanCode,
      description,
      ...(resolvedInstId ? { institution_id: resolvedInstId } : {}),
    };

    let { data, error } = await supabaseClient
      .from('departments')
      .insert(insertRow)
      .select('*')
      .single();

    if (error && (error.message || '').toLowerCase().includes('institution_id')) {
      ({ data, error } = await supabaseClient
        .from('departments')
        .insert({ name: cleanName, code: cleanCode, description })
        .select('*')
        .single());
    }

    if (error) return { ok: false, error: error.message };
    return { ok: true, department: data };
  },

  async deleteDepartment(id) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const { error } = await supabaseClient.from('departments').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  // ── PROFILES & USERS ──────────────────────────────────────────────────────
  async getProfileByEmail(email) {
    if (!supabaseClient || !email) return { ok: false };
    const { data, error } = await supabaseClient
      .from('profiles')
      .select('*')
      .eq('email', email.trim().toLowerCase())
      .maybeSingle();
    if (error) return { ok: false, error: error.message };
    return { ok: true, profile: mapProfileRow(data) };
  },

  async getProfileById(id) {
    if (!supabaseClient || !id) return { ok: false };
    const { data, error } = await supabaseClient
      .from('profiles')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) return { ok: false, error: error.message };
    return { ok: true, profile: mapProfileRow(data) };
  },

  async upsertProfile({
    email,
    fullName,
    departmentName,
    departmentId: explicitDepartmentId = null,
    firebaseUid = null,
    role = 'faculty',
    status = 'active',
    emailVerified = false,
  }) {
    if (!supabaseClient || !email) return { ok: false };
    const normalizedEmail = email.trim().toLowerCase();

    // Look up existing to never silently overwrite an existing elevated role on regular login
    const { data: existing } = await supabaseClient
      .from('profiles')
      .select('*')
      .eq('email', normalizedEmail)
      .maybeSingle();

    let departmentId = explicitDepartmentId || existing?.department_id || null;
    let resolvedDeptName = departmentName ? departmentName.trim() : null;
    if (departmentId || resolvedDeptName) {
      let dq = supabaseClient.from('departments').select('id, name');
      dq = departmentId ? dq.eq('id', departmentId) : dq.ilike('name', resolvedDeptName);
      const { data: dept } = await dq.maybeSingle();
      if (dept) {
        departmentId = dept.id;
        resolvedDeptName = dept.name;
      }
    }

    if (existing) {
      const updates = {
        updated_at: new Date().toISOString(),
        last_active_at: new Date().toISOString(),
      };
      if (fullName) updates.full_name = fullName.trim();
      if (resolvedDeptName) {
        updates.department_name = resolvedDeptName;
        updates.department_id = departmentId;
      }
      if (firebaseUid && !existing.firebase_uid) updates.firebase_uid = firebaseUid;
      if (emailVerified) {
        updates.email_verified = true;
        if (existing.status === 'pending_verification') updates.status = 'active';
      }

      const { data, error } = await supabaseClient
        .from('profiles')
        .update(updates)
        .eq('id', existing.id)
        .select('*')
        .single();
      if (error) return { ok: false, error: error.message };
      return { ok: true, profile: mapProfileRow(data) };
    }

    const { data, error } = await supabaseClient
      .from('profiles')
      .insert({
        email: normalizedEmail,
        firebase_uid: firebaseUid,
        full_name: (fullName || normalizedEmail.split('@')[0]).trim(),
        department_id: departmentId,
        department_name: (resolvedDeptName || 'Physics').trim(),
        role,
        status,
        email_verified: Boolean(emailVerified),
      })
      .select('*')
      .single();

    if (error) return { ok: false, error: error.message };
    return { ok: true, profile: mapProfileRow(data) };
  },

  async updateProfileFields(id, updates) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const payload = { updated_at: new Date().toISOString() };
    if (updates.name !== undefined) payload.full_name = updates.name.trim();
    if (updates.department !== undefined) {
      payload.department_name = updates.department.trim();
      const { data: dept } = await supabaseClient
        .from('departments')
        .select('id')
        .ilike('name', updates.department.trim())
        .maybeSingle();
      if (dept) payload.department_id = dept.id;
    }
    if (updates.role !== undefined) payload.role = updates.role;
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.avatarUrl !== undefined) payload.avatar_url = updates.avatarUrl;
    if (updates.designation !== undefined) payload.designation = updates.designation.trim();
    if (updates.archivedAt !== undefined) payload.archived_at = updates.archivedAt;
    if (updates.tokenInvalidatedAt !== undefined) payload.token_invalidated_at = updates.tokenInvalidatedAt;
    if (updates.suspensionReason !== undefined) payload.suspension_reason = updates.suspensionReason;
    if (updates.suspendedBy !== undefined) payload.suspended_by = updates.suspendedBy;
    if (updates.suspendedAt !== undefined) payload.suspended_at = updates.suspendedAt;
    if (updates.notification_preferences !== undefined) {
      payload.notification_preferences = updates.notification_preferences;
    }

    const optionalCols = [
      'designation',
      'token_invalidated_at',
      'suspension_reason',
      'suspended_by',
      'suspended_at',
      'archived_at',
    ];

    let res = await supabaseClient
      .from('profiles')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    for (let attempt = 0; attempt < optionalCols.length && res.error; attempt++) {
      const msg = (res.error.message || '').toLowerCase();
      const missingCol = optionalCols.find((col) => col in payload && msg.includes(col));
      if (!missingCol) break;
      delete payload[missingCol];
      res = await supabaseClient
        .from('profiles')
        .update(payload)
        .eq('id', id)
        .select('*')
        .single();
    }

    if (res.error) return { ok: false, error: res.error.message };
    const mapped = mapProfileRow(res.data);
    invalidateProfileAuthCache(mapped);
    return { ok: true, profile: mapped };
  },

  async listProfiles() {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const { data, error } = await supabaseClient
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return { ok: false, error: error.message };
    return { ok: true, users: (data || []).map(mapProfileRow) };
  },

  // ── CATEGORIES & FOLDERS ──────────────────────────────────────────────────
  async listCategories() {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const { data, error } = await supabaseClient
      .from('document_categories')
      .select('*')
      .order('name', { ascending: true });
    if (error) return { ok: false, error: error.message };
    return { ok: true, categories: data || [] };
  },

  async createCategory({ name, description = '' }) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const { data, error } = await supabaseClient
      .from('document_categories')
      .insert({ name: name.trim(), description })
      .select('*')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, category: data };
  },

  async listFolders(department = null) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    let query = supabaseClient.from('document_folders').select('*').order('name', { ascending: true });
    if (department) {
      query = query.eq('department', department);
    }
    const { data, error } = await query;
    if (error) return { ok: false, error: error.message };
    return { ok: true, folders: data || [] };
  },

  async createFolder({ name, department, category, description = '', createdByEmail = '' }) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const { data, error } = await supabaseClient
      .from('document_folders')
      .insert({
        name: name.trim(),
        department: department || 'General',
        category: category || 'General',
        description,
        created_by_email: createdByEmail,
      })
      .select('*')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, folder: data };
  },

  // ── DOCUMENTS & PRIVATE STORAGE ───────────────────────────────────────────
  async listDocuments() {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const { data, error } = await supabaseClient
      .from('documents')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return { ok: false, error: error.message };
    return { ok: true, documents: (data || []).map(mapDocumentRow) };
  },

  async getDocumentById(id) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const { data, error } = await supabaseClient
      .from('documents')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) return { ok: false, error: error.message };
    return { ok: true, document: mapDocumentRow(data) };
  },

  async uploadDocument({
    fileBuffer,
    originalName,
    mimeType,
    title,
    description = '',
    owner,
    department,
    category = 'Exam paper',
    folder = '',
    accessLevel = 'Only me',
    academicYear = '2025-2026',
    securityClassification = 'Restricted',
  }) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };

    const bucketStatus = await ensurePrivateDocumentsBucket();
    if (!bucketStatus.ok) {
      return { ok: false, error: `Storage bucket unavailable: ${bucketStatus.reason}` };
    }

    const safeFileName = (originalName || title || 'document.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
    const deptSlug = (department || 'general').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const storagePath = `${deptSlug}/${Date.now()}_${crypto.randomBytes(4).toString('hex')}_${safeFileName}`;
    const ext = safeFileName.includes('.') ? safeFileName.split('.').pop().toUpperCase() : 'FILE';
    const checksumHex = crypto.createHash('sha256').update(fileBuffer).digest('hex');
    const checksum = `sha256:${checksumHex.substring(0, 16)}`;

    // 1. Upload binary file to private Supabase Storage bucket
    const { error: uploadErr } = await supabaseClient.storage
      .from(DOCUMENTS_BUCKET)
      .upload(storagePath, fileBuffer, {
        contentType: mimeType || 'application/octet-stream',
        upsert: false,
      });

    if (uploadErr) {
      return { ok: false, error: `Storage upload failed: ${uploadErr.message}` };
    }

    // 2. Insert metadata into PostgreSQL (with orphan cleanup rollback on error)
    const { data, error: dbErr } = await supabaseClient
      .from('documents')
      .insert({
        title: (title || originalName || safeFileName).trim(),
        description: description.trim(),
        owner_id: owner?.id && /^[0-9a-f-]{36}$/i.test(owner.id) ? owner.id : null,
        owner_name: owner?.name || 'Faculty Member',
        owner_email: owner?.email || 'unknown@college.edu',
        department: department || owner?.department || 'Physics',
        category,
        folder,
        file_format: ext,
        mime_type: mimeType || 'application/octet-stream',
        file_size_bytes: fileBuffer.length,
        file_size_label: formatBytesLabel(fileBuffer.length),
        academic_year: academicYear,
        status: 'active',
        security_classification: securityClassification,
        access_level: accessLevel,
        chosen_people: [],
        storage_bucket: DOCUMENTS_BUCKET,
        storage_path: storagePath,
        checksum,
      })
      .select('*')
      .single();

    if (dbErr) {
      // Rollback: remove orphan storage object so Storage & DB stay consistent
      await supabaseClient.storage.from(DOCUMENTS_BUCKET).remove([storagePath]).catch(() => {});
      return { ok: false, error: `Database insert failed: ${dbErr.message}` };
    }

    return { ok: true, document: mapDocumentRow(data) };
  },

  async updateDocument(id, updates) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const payload = { updated_at: new Date().toISOString() };
    if (updates.title !== undefined) payload.title = updates.title.trim();
    if (updates.description !== undefined) payload.description = updates.description;
    if (updates.category !== undefined) payload.category = updates.category;
    if (updates.folder !== undefined) payload.folder = updates.folder;
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.accessLevel !== undefined) payload.access_level = updates.accessLevel;
    if (updates.chosenPeople !== undefined) payload.chosen_people = updates.chosenPeople;
    if (updates.thresholds !== undefined) payload.thresholds = updates.thresholds;
    if (updates.securityClassification !== undefined) {
      payload.security_classification = updates.securityClassification;
    }
    if (updates.approvalStatus !== undefined) payload.approval_status = updates.approvalStatus;
    if (updates.archivedAt !== undefined) payload.archived_at = updates.archivedAt;

    let res = await supabaseClient
      .from('documents')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();
    if (res.error && (res.error.message || '').toLowerCase().includes('column')) {
      delete payload.approval_status;
      delete payload.archived_at;
      res = await supabaseClient
        .from('documents')
        .update(payload)
        .eq('id', id)
        .select('*')
        .single();
    }
    if (res.error) return { ok: false, error: res.error.message };
    return { ok: true, document: mapDocumentRow(res.data) };
  },

  async incrementDocumentOpen(id, currentCount = 0) {
    if (!supabaseClient) return;
    await supabaseClient
      .from('documents')
      .update({ open_count: currentCount + 1, updated_at: new Date().toISOString() })
      .eq('id', id);
  },

  async deleteDocument(id, storagePath) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    if (storagePath) {
      await supabaseClient.storage.from(DOCUMENTS_BUCKET).remove([storagePath]);
    }
    const { error } = await supabaseClient.from('documents').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },

  async createSignedUrl(storagePath, expiresInSeconds = 120, downloadName = null) {
    if (!supabaseClient || !storagePath) return { ok: false, error: 'Storage path missing' };
    const options = downloadName ? { download: downloadName } : undefined;
    const { data, error } = await supabaseClient.storage
      .from(DOCUMENTS_BUCKET)
      .createSignedUrl(storagePath, expiresInSeconds, options);
    if (error) return { ok: false, error: error.message };
    return { ok: true, signedUrl: data.signedUrl, expiresIn: expiresInSeconds };
  },

  // ── GRANULAR DOCUMENT PERMISSIONS ─────────────────────────────────────────
  async getDocumentPermissions(documentId) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const { data, error } = await supabaseClient
      .from('document_permissions')
      .select('*')
      .eq('document_id', documentId)
      .order('created_at', { ascending: true });
    if (error) return { ok: false, error: error.message };
    return { ok: true, permissions: data || [] };
  },

  async syncDocumentPermissions(documentId, { accessLevel, chosenPeople = [], thresholds, grantedByEmail }) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };

    const docRes = await this.updateDocument(documentId, {
      accessLevel,
      chosenPeople,
      thresholds,
    });
    if (!docRes.ok) return docRes;

    // Replace explicit grantee entries for this document
    await supabaseClient.from('document_permissions').delete().eq('document_id', documentId);

    if (accessLevel === 'Chosen people' && Array.isArray(chosenPeople) && chosenPeople.length > 0) {
      const rows = chosenPeople
        .filter((e) => typeof e === 'string' && e.trim())
        .map((email) => ({
          document_id: documentId,
          grantee_email: email.trim().toLowerCase(),
          permission_level: 'view',
          granted_by_email: grantedByEmail || 'system@college.edu',
        }));
      if (rows.length > 0) {
        await supabaseClient.from('document_permissions').insert(rows);
      }
    }

    return { ok: true, document: docRes.document };
  },

  // ── AUDIT LOGS, ALERTS & NOTICES ──────────────────────────────────────────
  async addAuditLog({
    actorId = null,
    actorName,
    actorEmail = null,
    actorRole = 'faculty',
    action,
    item,
    resource = null,
    documentId = null,
    ipAddress = null,
    geoLocation = null,
    requestId = null,
    outcome = 'Success',
    riskScore = 0,
    riskLevel = 'Normal',
    details = {},
  }) {
    if (!supabaseClient) return { ok: false };
    auditResponseCache.invalidateAll();
    const validActorId = actorId && /^[0-9a-f-]{36}$/i.test(actorId) ? actorId : null;
    const validDocId = documentId && /^[0-9a-f-]{36}$/i.test(documentId) ? documentId : null;
    const storedIp = ipAddress === '127.0.0.1' || ipAddress === '::1' || ipAddress === '—' ? null : ipAddress;
    const enrichedDetails = {
      ...(details || {}),
      ...(geoLocation ? { geoLocation } : {}),
      ...(requestId ? { requestId } : {}),
    };
    let { data, error } = await supabaseClient
      .from('audit_logs')
      .insert({
        actor_id: validActorId,
        actor_name: actorName || 'System',
        actor_email: actorEmail,
        actor_role: actorRole,
        action,
        item,
        resource,
        document_id: validDocId,
        ip_address: storedIp,
        geo_location: geoLocation,
        request_id: requestId,
        outcome,
        risk_score: riskScore,
        risk_level: riskLevel,
        details: enrichedDetails,
      })
      .select('*')
      .single();

    if (error && (error.message || '').toLowerCase().includes('geo_location')) {
      ({ data, error } = await supabaseClient
        .from('audit_logs')
        .insert({
          actor_id: validActorId,
          actor_name: actorName || 'System',
          actor_email: actorEmail,
          actor_role: actorRole,
          action,
          item,
          resource,
          document_id: validDocId,
          ip_address: storedIp,
          outcome,
          risk_score: riskScore,
          risk_level: riskLevel,
          details: enrichedDetails,
        })
        .select('*')
        .single());
    }
    if (error) return { ok: false, error: error.message };
    return { ok: true, log: data };
  },

  async listAuditLogs(limitOrOpts = 300) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const opts =
      typeof limitOrOpts === 'number'
        ? { limit: limitOrOpts, actorId: null, actorEmail: null, lightweight: false }
        : {
            limit: limitOrOpts?.limit ?? 200,
            actorId: limitOrOpts?.actorId ?? null,
            actorEmail: limitOrOpts?.actorEmail ?? null,
            lightweight: Boolean(limitOrOpts?.lightweight),
          };

    const cols = opts.lightweight
      ? 'id,actor_id,actor_name,actor_email,actor_role,action,item,resource,document_id,ip_address,outcome,risk_score,risk_level,occurred_at'
      : '*';

    let q = supabaseClient
      .from('audit_logs')
      .select(cols)
      .order('occurred_at', { ascending: false })
      .limit(opts.limit);

    if (opts.actorId) q = q.eq('actor_id', opts.actorId);
    if (opts.actorEmail) q = q.ilike('actor_email', opts.actorEmail);

    const { data, error } = await q;
    if (error) return { ok: false, error: error.message };
    const logs = (data || []).map((row, idx) => {
      const uiIp = formatIpForUi(row.ip_address);
      const geo = row.geo_location || row.details?.geoLocation || null;
      return {
        id: row.id,
        eventId: row.id.slice(0, 8).toUpperCase(),
        actorId: row.actor_id || null,
        userId: row.actor_id || null,
        time: new Date(row.occurred_at).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }),
        timestamp: row.occurred_at,
        occurred_at: row.occurred_at,
        user: row.actor_name,
        actor: row.actor_name,
        actorEmail: row.actor_email,
        role: row.actor_role,
        action: row.action,
        item: row.item,
        target: row.item,
        resource: row.resource || row.item,
        documentId: row.document_id || null,
        document_id: row.document_id || null,
        ip: uiIp,
        ipAddress: uiIp,
        rawIp: row.ip_address || null,
        geoLocation: geo,
        requestId: row.request_id || row.details?.requestId || null,
        outcome: row.outcome,
        risk: row.risk_score,
        riskScore: row.risk_score,
        risk_score: (row.risk_score || 0) / 100,
        riskLevel: row.risk_level,
        details: row.details || {},
        idx,
      };
    });
    return { ok: true, logs };
  },

  async listAlerts() {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const { data, error } = await supabaseClient
      .from('security_alerts')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return { ok: false, error: error.message };
    return {
      ok: true,
      alerts: (data || []).map((row) => ({
        id: row.id,
        documentId: row.document_id,
        item: row.document_title || row.title,
        title: row.title,
        userId: row.user_id,
        userName: row.user_name,
        user: row.user_name,
        department: row.department,
        summary: row.plain_summary,
        technicalSummary: row.technical_summary,
        riskScore: row.risk_score,
        riskLevel: row.risk_level,
        status: row.status === 'resolved' ? 'Resolved' : row.status === 'dismissed' ? 'Dismissed' : 'Open',
        shapFeatures: row.shap_features || [],
        time: new Date(row.created_at).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }),
      })),
    };
  },

  async updateAlertAction(alertId, action) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const status = action === 'dismiss' ? 'dismissed' : 'resolved';
    const { data, error } = await supabaseClient
      .from('security_alerts')
      .update({ status, resolved_at: new Date().toISOString() })
      .eq('id', alertId)
      .select('*')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, alert: data };
  },

  async listNotices(email) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    let query = supabaseClient
      .from('faculty_notices')
      .select('*')
      .order('created_at', { ascending: false });
    if (email) {
      query = query.eq('user_email', email.trim().toLowerCase());
    }
    const { data, error } = await query;
    if (error) return { ok: false, error: error.message };
    return { ok: true, notices: data || [] };
  },

  async respondNotice(id, confirmed) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const status = confirmed ? 'confirmed_by_user' : 'flagged_unauthorized';
    const { data, error } = await supabaseClient
      .from('faculty_notices')
      .update({ status })
      .eq('id', id)
      .select('*')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, notice: data };
  },

  async getSettings() {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const { data, error } = await supabaseClient
      .from('institutional_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();
    if (error) return { ok: false, error: error.message };
    if (!data) return { ok: true, settings: null };
    return {
      ok: true,
      settings: {
        sensitivity: data.sensitivity,
        burstWindowMinutes: data.burst_window_minutes,
        burstThresholdCount: data.burst_threshold_count,
        allowedDomains: data.allowed_domains,
        sessionTimeout: data.session_timeout_minutes,
        emergencyLockdown: data.emergency_lockdown,
        approvalRequired: Boolean(data.approval_required ?? false),
        allowedExtensions:
          data.allowed_extensions || 'pdf,doc,docx,xls,xlsx,ppt,pptx,png,jpg,jpeg,webp,txt,csv',
        maxUploadMb: Number(data.max_upload_mb || 25),
        retentionDays: Number(data.retention_days || 365),
        notificationPolicy: data.notification_policy || 'digest_and_alerts',
      },
    };
  },

  async saveSettings(settings) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const baseRow = {
      id: 'default',
      sensitivity: settings.sensitivity || 'Medium',
      burst_window_minutes: Number(settings.burstWindowMinutes || 10),
      burst_threshold_count: Number(settings.burstThresholdCount || 5),
      allowed_domains: settings.allowedDomains || 'college.edu',
      session_timeout_minutes: Number(settings.sessionTimeout || 60),
      emergency_lockdown: Boolean(settings.emergencyLockdown),
      updated_at: new Date().toISOString(),
    };

    const fullRow = {
      ...baseRow,
      approval_required: Boolean(settings.approvalRequired ?? false),
      allowed_extensions:
        settings.allowedExtensions || 'pdf,doc,docx,xls,xlsx,ppt,pptx,png,jpg,jpeg,webp,txt,csv',
      max_upload_mb: Number(settings.maxUploadMb || 25),
      retention_days: Number(settings.retentionDays || 365),
      notification_policy: settings.notificationPolicy || 'digest_and_alerts',
    };

    let res = await supabaseClient
      .from('institutional_settings')
      .upsert(fullRow)
      .select('*')
      .single();

    if (res.error && (res.error.message || '').toLowerCase().includes('column')) {
      res = await supabaseClient
        .from('institutional_settings')
        .upsert(baseRow)
        .select('*')
        .single();
    }

    if (res.error) return { ok: false, error: res.error.message };
    return {
      ok: true,
      settings: {
        sensitivity: res.data.sensitivity,
        burstWindowMinutes: res.data.burst_window_minutes,
        burstThresholdCount: res.data.burst_threshold_count,
        allowedDomains: res.data.allowed_domains,
        sessionTimeout: res.data.session_timeout_minutes,
        emergencyLockdown: res.data.emergency_lockdown,
        approvalRequired: Boolean(res.data.approval_required ?? settings.approvalRequired ?? false),
        allowedExtensions:
          res.data.allowed_extensions || settings.allowedExtensions || 'pdf,doc,docx,xls,xlsx,ppt,pptx,png,jpg,jpeg,webp,txt,csv',
        maxUploadMb: Number(res.data.max_upload_mb || settings.maxUploadMb || 25),
        retentionDays: Number(res.data.retention_days || settings.retentionDays || 365),
        notificationPolicy: res.data.notification_policy || settings.notificationPolicy || 'digest_and_alerts',
      },
    };
  },

  // ── WEBAUTHN PASSKEYS ─────────────────────────────────────────────────────
  async listWebAuthnCredentials(userEmailOrId) {
    if (!supabaseClient || !userEmailOrId) return { ok: false, reason: 'NOT_CONFIGURED', credentials: [] };
    const clean = String(userEmailOrId).trim();
    const isUuid = /^[0-9a-f-]{36}$/i.test(clean);
    const query = supabaseClient
      .from('webauthn_credentials')
      .select('*')
      .order('created_at', { ascending: false });
    const { data, error } = isUuid
      ? await query.eq('user_id', clean)
      : await query.eq('user_email', clean.toLowerCase());

    if (error) {
      const msg = (error.message || '').toLowerCase();
      if (msg.includes('does not exist') || msg.includes('schema cache')) {
        return { ok: false, migrationRequired: true, credentials: [] };
      }
      return { ok: false, error: error.message, credentials: [] };
    }

    return {
      ok: true,
      credentials: (data || []).map((row) => ({
        id: row.id,
        userId: row.user_id,
        userEmail: row.user_email,
        name: row.device_name,
        publicKeyPem: row.public_key_pem,
        algorithm: row.algorithm,
        signCount: Number(row.sign_count || 0),
        transports: Array.isArray(row.transports) ? row.transports : [],
        aaguid: row.aaguid || '',
        backedUp: Boolean(row.backed_up),
        lastUsed: row.last_used_at ? new Date(row.last_used_at).toLocaleString() : 'Never used',
        createdAt: row.created_at,
      })),
    };
  },

  async getWebAuthnCredentialById(id) {
    if (!supabaseClient || !id) return { ok: false, credential: null };
    const { data, error } = await supabaseClient
      .from('webauthn_credentials')
      .select('*')
      .eq('id', String(id).trim())
      .maybeSingle();

    if (error || !data) {
      return { ok: false, credential: null, error: error?.message };
    }

    return {
      ok: true,
      credential: {
        id: data.id,
        userId: data.user_id,
        userEmail: data.user_email,
        name: data.device_name,
        publicKeyPem: data.public_key_pem,
        algorithm: data.algorithm,
        signCount: Number(data.sign_count || 0),
        transports: Array.isArray(data.transports) ? data.transports : [],
        aaguid: data.aaguid || '',
        backedUp: Boolean(data.backed_up),
        lastUsed: data.last_used_at ? new Date(data.last_used_at).toLocaleString() : 'Never used',
        createdAt: data.created_at,
      },
    };
  },

  async saveWebAuthnCredential(cred) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const { data, error } = await supabaseClient
      .from('webauthn_credentials')
      .insert({
        id: cred.id,
        user_id: cred.userId,
        user_email: cred.userEmail.toLowerCase().trim(),
        device_name: cred.name || 'Passkey',
        public_key_pem: cred.publicKeyPem,
        algorithm: cred.algorithm || -7,
        sign_count: Number(cred.signCount || 0),
        transports: cred.transports || [],
        aaguid: cred.aaguid || '',
        backed_up: Boolean(cred.backedUp),
      })
      .select('*')
      .single();

    if (error) {
      const msg = (error.message || '').toLowerCase();
      if (msg.includes('does not exist') || msg.includes('schema cache')) {
        return { ok: false, migrationRequired: true, error: 'webauthn_credentials table requires Migration 003.' };
      }
      return { ok: false, error: error.message };
    }
    return { ok: true, credential: data };
  },

  async updateWebAuthnSignCount(id, nextSignCount) {
    if (!supabaseClient) return { ok: false };
    const { error } = await supabaseClient
      .from('webauthn_credentials')
      .update({
        sign_count: Number(nextSignCount || 0),
        last_used_at: new Date().toISOString(),
      })
      .eq('id', id);
    return { ok: !error };
  },

  async deleteWebAuthnCredential(id, userId) {
    if (!supabaseClient) return { ok: false, reason: 'NOT_CONFIGURED' };
    const { error } = await supabaseClient
      .from('webauthn_credentials')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },
};

export default supabaseRepo;
