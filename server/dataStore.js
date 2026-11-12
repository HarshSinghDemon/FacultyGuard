/**
 * LAYER 4 — DATA STORAGE & PERSISTENCE
 * Purpose: Provides in-memory encrypted repository for users, documents, audit logs, and alerts.
 * Rule: Layer 4 does not know about HTTP or routing; accessed exclusively by Layer 2 and Layer 3.
 */

import crypto from 'crypto';

// Secret key for AES-256 file encryption at rest
const ENCRYPTION_SECRET = process.env.FILE_SECRET || 'faculty-guard-aes-256-master-key-seed-0987';

/**
 * Encrypts payload with simulated AES-256-GCM
 * @param {string} textContent 
 * @returns {{ encryptedData: string, iv: string, checksum: string }}
 */
export function encryptFilePayload(textContent) {
  const iv = crypto.randomBytes(16);
  const key = crypto.createHash('sha256').update(ENCRYPTION_SECRET).digest();
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  let encrypted = cipher.update(textContent, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const checksum = crypto.createHash('sha256').update(textContent).digest('hex');

  return {
    encryptedData: encrypted,
    iv: iv.toString('hex'),
    checksum: `sha256:${checksum.substring(0, 16)}...`
  };
}

// Initial In-Memory State matching academic screenshots
export const database = {
  users: [
    {
      id: 'usr_1',
      name: 'Ananya Roy',
      department: 'Physics',
      email: 'ananya.roy@college.edu',
      role: 'faculty',
      status: 'active',
      emailVerified: true,
      lastActive: 'Today, 9:02 am',
      avatar: 'AR',
      notification_preferences: {
        weekly_report: true,
        high_risk_alert: true,
        daily_burst_alert: false
      }
    },
    {
      id: 'usr_2',
      name: 'Rahul Sen',
      department: 'English',
      email: 'rahul.sen@college.edu',
      role: 'faculty',
      status: 'active',
      emailVerified: true,
      lastActive: 'Today, 10:42 am',
      avatar: 'RS',
      notification_preferences: {
        weekly_report: true,
        high_risk_alert: true,
        daily_burst_alert: false
      }
    },
    {
      id: 'usr_3',
      name: 'Meera Nair',
      department: 'Chemistry',
      email: 'meera.nair@college.edu',
      role: 'faculty',
      status: 'active',
      emailVerified: true,
      lastActive: 'Today, 10:37 am',
      avatar: 'MN'
    },
    {
      id: 'usr_4',
      name: 'Imran Sheikh',
      department: 'Mathematics',
      email: 'imran.sheikh@college.edu',
      role: 'faculty',
      status: 'active',
      emailVerified: true,
      lastActive: 'Today, 10:12 am',
      avatar: 'IS'
    },
    {
      id: 'usr_5',
      name: 'Priya Banerjee',
      department: 'Registrar office',
      email: 'priya.banerjee@college.edu',
      role: 'admin',
      status: 'active',
      emailVerified: true,
      lastActive: 'Today, 10:20 am',
      avatar: 'PB'
    },
    {
      id: 'usr_6',
      name: 'Dev Mukherjee',
      department: 'Biology',
      email: 'dev.mukherjee@college.edu',
      role: 'faculty',
      status: 'locked',
      emailVerified: true,
      lastActive: '12 Sep',
      avatar: 'DM'
    },
    {
      id: 'usr_7',
      name: 'Sana Khan',
      department: 'Computer Science',
      email: 'sana.khan@college.edu',
      role: 'faculty',
      status: 'active',
      emailVerified: true,
      lastActive: 'Today, 9:58 am',
      avatar: 'SK'
    }
  ],

  categories: [
    { id: 'cat_1', name: 'Exam paper', description: 'Semester exams, midterms, question banks, and solution rubrics', documentCount: 4 },
    { id: 'cat_2', name: 'Research', description: 'Grant applications, active manuscripts, experimental data', documentCount: 3 },
    { id: 'cat_3', name: 'Curriculum & Syllabus', description: 'Official course syllabi, lecture series, textbook selections', documentCount: 2 },
    { id: 'cat_4', name: 'Lab Manual', description: 'Safety protocols, experimental steps, instrumentation guides', documentCount: 2 },
    { id: 'cat_5', name: 'Administrative', description: 'Board of studies minutes, departmental clearance archives', documentCount: 2 }
  ],

  folders: [
    { id: 'fld_1', name: 'Semester 3 Finals', department: 'Physics', category: 'Exam paper', description: 'Fall semester examinations and master grading keys' },
    { id: 'fld_2', name: 'Thin Film Grants', department: 'Physics', category: 'Research', description: 'DST-SERB sponsored project documentation' },
    { id: 'fld_3', name: 'Undergraduate Protocols', department: 'Physics', category: 'Lab Manual', description: 'Optics and solid-state laboratory instructions' },
    { id: 'fld_4', name: 'Victorian Literature', department: 'English', category: 'Curriculum & Syllabus', description: 'Reading lists, lecture notes and seminar prompts' },
    { id: 'fld_5', name: 'Organic Synthesis', department: 'Chemistry', category: 'Research', description: 'Spectroscopy readings and compound safety records' }
  ],

  documents: [
    {
      id: 'doc_1',
      title: 'Physics Sem 3 paper.pdf',
      description: 'End-semester evaluation question paper for Quantum Mechanics III.',
      ownerId: 'usr_1',
      ownerName: 'Ananya Roy',
      ownerEmail: 'ananya.roy@college.edu',
      department: 'Physics',
      category: 'Exam paper',
      folder: 'Semester 3 Finals',
      fileFormat: 'PDF',
      academicYear: '2025-2026',
      status: 'active',
      securityClassification: 'Restricted',
      accessLevel: 'Only me',
      uploadDate: '12 Sep',
      openCount: 3,
      fileSize: '2.4 MB',
      checksum: 'sha256:7f9a2b8e3c1d4e5f'
    },
    {
      id: 'doc_2',
      title: 'Physics Sem 3 answer key.pdf',
      description: 'Confidential rubric and numerical problem solutions for Sem 3 Physics.',
      ownerId: 'usr_1',
      ownerName: 'Ananya Roy',
      ownerEmail: 'ananya.roy@college.edu',
      department: 'Physics',
      category: 'Exam paper',
      folder: 'Semester 3 Finals',
      fileFormat: 'PDF',
      academicYear: '2025-2026',
      status: 'active',
      securityClassification: 'Restricted',
      accessLevel: 'Only me',
      uploadDate: '12 Sep',
      openCount: 1,
      fileSize: '1.1 MB',
      checksum: 'sha256:a1b2c3d4e5f67890'
    },
    {
      id: 'doc_3',
      title: 'Sem 2 question bank.xlsx',
      description: 'Multiple-choice and analytical question repository for Semester II.',
      ownerId: 'usr_1',
      ownerName: 'Ananya Roy',
      ownerEmail: 'ananya.roy@college.edu',
      department: 'Physics',
      category: 'Exam paper',
      folder: 'Semester 3 Finals',
      fileFormat: 'XLSX',
      academicYear: '2025-2026',
      status: 'active',
      securityClassification: 'Internal',
      accessLevel: 'My department',
      uploadDate: '2 Sep',
      openCount: 5,
      fileSize: '840 KB',
      checksum: 'sha256:3c4d5e6f7a8b9c0d'
    },
    {
      id: 'doc_4',
      title: 'Thin film study draft.pdf',
      description: 'Draft manuscript on nanoscale zinc oxide thin film deposition.',
      ownerId: 'usr_1',
      ownerName: 'Ananya Roy',
      ownerEmail: 'ananya.roy@college.edu',
      department: 'Physics',
      category: 'Research',
      folder: 'Thin Film Grants',
      fileFormat: 'PDF',
      academicYear: '2025-2026',
      status: 'active',
      securityClassification: 'Confidential',
      accessLevel: 'Chosen people',
      chosenPeople: ['meera.nair@college.edu', 'ananya.roy@college.edu'],
      uploadDate: '28 Aug',
      openCount: 7,
      fileSize: '14.2 MB',
      checksum: 'sha256:9e8d7c6b5a4f3e2d'
    },
    {
      id: 'doc_5',
      title: 'Grant proposal 2026.docx',
      description: 'Departmental instrumentation grant application for laser interferometry.',
      ownerId: 'usr_1',
      ownerName: 'Ananya Roy',
      ownerEmail: 'ananya.roy@college.edu',
      department: 'Physics',
      category: 'Research',
      folder: 'Thin Film Grants',
      fileFormat: 'DOCX',
      academicYear: '2025-2026',
      status: 'active',
      securityClassification: 'Confidential',
      accessLevel: 'Only me',
      uploadDate: '20 Aug',
      openCount: 2,
      fileSize: '3.6 MB',
      checksum: 'sha256:1a2b3c4d5e6f7a8b'
    },
    {
      id: 'doc_6',
      title: 'Optics lab manual.docx',
      description: 'Undergraduate student instruction sheet for diffraction grating experiments.',
      ownerId: 'usr_1',
      ownerName: 'Ananya Roy',
      ownerEmail: 'ananya.roy@college.edu',
      department: 'Physics',
      category: 'Lab Manual',
      folder: 'Undergraduate Protocols',
      fileFormat: 'DOCX',
      academicYear: '2025-2026',
      status: 'active',
      securityClassification: 'Internal',
      accessLevel: 'My department',
      uploadDate: '9 Aug',
      openCount: 12,
      fileSize: '5.8 MB',
      checksum: 'sha256:5b6c7d8e9f0a1b2c'
    },
    {
      id: 'doc_7',
      title: 'English Sem 2 syllabus.pdf',
      description: 'Course outline and required critical readings for English Literature Sem 2.',
      ownerId: 'usr_2',
      ownerName: 'Rahul Sen',
      ownerEmail: 'rahul.sen@college.edu',
      department: 'English',
      category: 'Curriculum & Syllabus',
      folder: 'Victorian Literature',
      fileFormat: 'PDF',
      academicYear: '2025-2026',
      status: 'active',
      securityClassification: 'Public',
      accessLevel: 'Institution',
      uploadDate: '15 Aug',
      openCount: 19,
      fileSize: '1.4 MB',
      checksum: 'sha256:7d8e9f0a1b2c3d4e'
    },
    {
      id: 'doc_8',
      title: 'Organic synthesis protocols.pdf',
      description: 'Catalytic reduction lab notes with safety thresholds for hazardous compounds.',
      ownerId: 'usr_3',
      ownerName: 'Meera Nair',
      ownerEmail: 'meera.nair@college.edu',
      department: 'Chemistry',
      category: 'Research',
      folder: 'Organic Synthesis',
      fileFormat: 'PDF',
      academicYear: '2025-2026',
      status: 'active',
      securityClassification: 'Confidential',
      accessLevel: 'My department',
      uploadDate: '18 Aug',
      openCount: 8,
      fileSize: '6.2 MB',
      checksum: 'sha256:8e9f0a1b2c3d4e5f'
    },
    {
      id: 'doc_9',
      title: 'Academic Council Minutes Sep 2026.pdf',
      description: 'Approved minutes and policy circulars from the university steering committee.',
      ownerId: 'usr_5',
      ownerName: 'Priya Banerjee',
      ownerEmail: 'priya.banerjee@college.edu',
      department: 'Registrar office',
      category: 'Administrative',
      folder: 'Administrative Archives',
      fileFormat: 'PDF',
      academicYear: '2025-2026',
      status: 'active',
      securityClassification: 'Internal',
      accessLevel: 'Institution',
      uploadDate: '5 Sep',
      openCount: 24,
      fileSize: '3.1 MB',
      checksum: 'sha256:4a5b6c7d8e9f0a1b'
    }
  ],

  alerts: [
    {
      id: 'alt_1',
      title: '41 exam papers opened in 6 minutes',
      subtitle: 'Prof. Rahul Sen, English. 10:42 am',
      time: '10:42 am',
      userName: 'Rahul Sen',
      userTitle: 'Prof. Rahul Sen, English',
      department: 'English',
      riskScore: 91,
      riskLevel: 'High risk',
      status: 'open',
      summary: 'Rapid sequential access to examination papers spanning 4 non-affiliated departments within a compressed 6-minute window.',
      shapFeatures: [
        { label: '41 papers opened in 6 minutes', weight: 0.34, direction: 'positive' },
        { label: 'Papers from 4 other departments', weight: 0.21, direction: 'positive' },
        { label: 'Usual pace is 2 papers a day', weight: 0.18, direction: 'positive' },
        { label: 'Same device as always', weight: -0.06, direction: 'negative' }
      ],
      detectorScores: {
        accessPattern: 0.78,
        fileActivityBurst: 0.94,
        emailClassifier: 0.05
      }
    },
    {
      id: 'alt_2',
      title: 'Possible impersonation email to the Registrar',
      subtitle: 'Sender posing as Prof. Imran Sheikh, 10:24 am',
      time: '10:24 am',
      userName: 'Imran Sheikh',
      userTitle: 'Prof. Imran Sheikh, Mathematics',
      department: 'Mathematics',
      riskScore: 74,
      riskLevel: 'High risk',
      status: 'open',
      summary: 'External email header mismatch attempting urgent administrative change of examination dispatch credentials.',
      shapFeatures: [
        { label: 'Sender domain does not match college MX', weight: 0.42, direction: 'positive' },
        { label: 'Urgent request for final exam schedule', weight: 0.28, direction: 'positive' },
        { label: 'Known communication recipient', weight: -0.08, direction: 'negative' }
      ],
      detectorScores: {
        accessPattern: 0.12,
        fileActivityBurst: 0.08,
        emailClassifier: 0.92
      }
    },
    {
      id: 'alt_3',
      title: 'Login from a new device',
      subtitle: 'Dr. Meera Nair, 10:37 am',
      time: '10:37 am',
      userName: 'Meera Nair',
      userTitle: 'Dr. Meera Nair, Chemistry',
      department: 'Chemistry',
      riskScore: 58,
      riskLevel: 'Elevated',
      status: 'open',
      summary: 'Authentication from unfamiliar Linux workstation with distinct IP subnet during lecture hours.',
      shapFeatures: [
        { label: 'Unrecognized device fingerprint', weight: 0.35, direction: 'positive' },
        { label: 'Normal off-campus network range', weight: 0.15, direction: 'positive' },
        { label: 'Valid primary credential verified', weight: -0.12, direction: 'negative' }
      ],
      detectorScores: {
        accessPattern: 0.65,
        fileActivityBurst: 0.14,
        emailClassifier: 0.02
      }
    },
    {
      id: 'alt_4',
      title: '1.8 GB of research files downloaded',
      subtitle: 'Dr. Sana Khan, 9:58 am',
      time: '9:58 am',
      userName: 'Sana Khan',
      userTitle: 'Dr. Sana Khan, Computer Science',
      department: 'Computer Science',
      riskScore: 47,
      riskLevel: 'Elevated',
      status: 'open',
      summary: 'Bulk transfer of confidential ML benchmark datasets to external USB mount.',
      shapFeatures: [
        { label: 'Volume is 5x daily departmental median', weight: 0.31, direction: 'positive' },
        { label: 'Own authorized research directory', weight: -0.19, direction: 'negative' },
        { label: 'Business hours access', weight: -0.05, direction: 'negative' }
      ],
      detectorScores: {
        accessPattern: 0.38,
        fileActivityBurst: 0.72,
        emailClassifier: 0.01
      }
    }
  ],

  auditLogs: [
    { id: 'aud_1', time: '10:42 am', user: 'Rahul Sen', action: 'Opened', item: 'English Sem 2 paper.pdf', risk: 91, riskLevel: 'High risk' },
    { id: 'aud_2', time: '10:42 am', user: 'Rahul Sen', action: 'Opened', item: 'Chemistry Sem 4 paper.pdf', risk: 91, riskLevel: 'High risk' },
    { id: 'aud_3', time: '10:37 am', user: 'Meera Nair', action: 'Logged in', item: 'New device', risk: 58, riskLevel: 'Elevated' },
    { id: 'aud_4', time: '10:31 am', user: 'Ananya Roy', action: 'Uploaded', item: 'Physics Sem 3 paper.pdf', risk: 6, riskLevel: 'Normal' },
    { id: 'aud_5', time: '10:12 am', user: 'Imran Sheikh', action: 'Opened', item: 'Algebra question bank.xlsx', risk: 9, riskLevel: 'Normal' },
    { id: 'aud_6', time: '9:58 am', user: 'Sana Khan', action: 'Downloaded', item: 'Lab 4 research folder', risk: 47, riskLevel: 'Elevated' },
    { id: 'aud_7', time: '9:41 am', user: 'Dev Mukherjee', action: 'Changed access', item: 'Biology Sem 1 paper.pdf', risk: 14, riskLevel: 'Normal' },
    { id: 'aud_8', time: '9:02 am', user: 'Ananya Roy', action: 'Logged in', item: 'Usual device', risk: 3, riskLevel: 'Normal' }
  ],

  facultyNotices: [
    {
      id: 'ntc_1',
      userId: 'usr_1',
      title: 'New device login on 16 Sep, 8:14 pm',
      description: 'Chrome on Windows. Was this you?',
      status: 'pending'
    }
  ],

  access_logs: [
    {
      id: 'acc_1',
      document_id: 'doc_1',
      documentTitle: 'Physics Sem 3 paper.pdf',
      user_id: 'usr_2',
      userName: 'Prof. Rahul Sen',
      department: 'English',
      action: 'Opened',
      risk_score: 0.91,
      occurred_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString()
    },
    {
      id: 'acc_2',
      document_id: 'doc_1',
      documentTitle: 'Physics Sem 3 paper.pdf',
      user_id: 'usr_1',
      userName: 'Dr. Ananya Roy',
      department: 'Physics',
      action: 'Uploaded',
      risk_score: 0.06,
      occurred_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString()
    },
    {
      id: 'acc_3',
      document_id: 'doc_4',
      documentTitle: 'Thin film study draft.pdf',
      user_id: 'usr_3',
      userName: 'Dr. Meera Nair',
      department: 'Chemistry',
      action: 'Downloaded',
      risk_score: 0.58,
      occurred_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString()
    },
    {
      id: 'acc_4',
      document_id: 'doc_3',
      documentTitle: 'Sem 2 question bank.xlsx',
      user_id: 'usr_4',
      userName: 'Prof. Imran Sheikh',
      department: 'Mathematics',
      action: 'Opened',
      risk_score: 0.09,
      occurred_at: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString()
    },
    {
      id: 'acc_5',
      document_id: 'doc_2',
      documentTitle: 'Physics Sem 3 answer key.pdf',
      user_id: 'usr_7',
      userName: 'Dr. Sana Khan',
      department: 'Computer Science',
      action: 'Opened',
      risk_score: 0.74,
      occurred_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString()
    },
    {
      id: 'acc_6',
      document_id: 'doc_1',
      documentTitle: 'Physics Sem 3 paper.pdf',
      user_id: 'usr_6',
      userName: 'Dr. Dev Mukherjee',
      department: 'Biology',
      action: 'Opened',
      risk_score: 0.14,
      occurred_at: new Date(Date.now() - 1000 * 60 * 60 * 60).toISOString()
    },
    {
      id: 'acc_7',
      document_id: 'doc_6',
      documentTitle: 'Optics lab manual.docx',
      user_id: 'usr_3',
      userName: 'Dr. Meera Nair',
      department: 'Chemistry',
      action: 'Downloaded',
      risk_score: 0.04,
      occurred_at: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString()
    },
    {
      id: 'acc_8',
      document_id: 'doc_5',
      documentTitle: 'Grant proposal 2026.docx',
      user_id: 'usr_5',
      userName: 'Priya Banerjee',
      department: 'Registrar office',
      action: 'Opened',
      risk_score: 0.08,
      occurred_at: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString()
    },
    {
      id: 'acc_9',
      document_id: 'doc_1',
      documentTitle: 'Physics Sem 3 paper.pdf',
      user_id: 'usr_2',
      userName: 'Prof. Rahul Sen',
      department: 'English',
      action: 'Opened',
      risk_score: 0.82,
      occurred_at: new Date(Date.now() - 1000 * 60 * 60 * 120).toISOString()
    },
    // Previous week entries for trend calculations
    {
      id: 'acc_10',
      document_id: 'doc_1',
      documentTitle: 'Physics Sem 3 paper.pdf',
      user_id: 'usr_4',
      userName: 'Prof. Imran Sheikh',
      department: 'Mathematics',
      action: 'Opened',
      risk_score: 0.05,
      occurred_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 8).toISOString()
    },
    {
      id: 'acc_11',
      document_id: 'doc_2',
      documentTitle: 'Physics Sem 3 answer key.pdf',
      user_id: 'usr_7',
      userName: 'Dr. Sana Khan',
      department: 'Computer Science',
      action: 'Opened',
      risk_score: 0.12,
      occurred_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 9).toISOString()
    },
    {
      id: 'acc_12',
      document_id: 'doc_4',
      documentTitle: 'Thin film study draft.pdf',
      user_id: 'usr_3',
      userName: 'Dr. Meera Nair',
      department: 'Chemistry',
      action: 'Downloaded',
      risk_score: 0.08,
      occurred_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString()
    }
  ],

  settings: {
    sensitivity: 'Medium',
    burstWindowMinutes: 10,
    burstThresholdCount: 5,
    allowedDomains: 'college.edu, univ.ac.in, iit.ac.in',
    sessionTimeout: 60,
    emergencyLockdown: false
  }
};
