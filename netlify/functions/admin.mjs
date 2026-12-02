import { createHash, timingSafeEqual, randomBytes } from 'node:crypto';
import { sendEmail, esc, SITE, fetchSettings, imagesBlock } from '../lib/email.mjs';
import { otpEmail, confirmationEmail } from './auth.mjs';

const REWARD_TYPES = ['rebat_yuran', 'voucher_buku', 'tng'];
const REWARD_CODE_PREFIX = { rebat_yuran: 'RB', voucher_buku: 'VB', tng: 'TNG' };
function newRewardCode(type, phone) {
  const prefix = REWARD_CODE_PREFIX[type] || 'RW';
  const letters = Array.from({ length: 4 }, () => String.fromCharCode(65 + Math.floor(Math.random() * 26))).join('');
  return `${prefix}-${String(phone ?? '0000').slice(-4)}-${letters}`;
}

const STATUSES = ['pending', 'approved', 'eligible', 'paid', 'rejected'];
const REFERRER_VERIFICATION_STATUSES = ['unverified', 'verified', 'rejected'];
const SETTINGS_KEYS = [
  'promo_enabled', 'promo_deadline', 'reward_before', 'reward_after', 'support_phone',
  'hero_badge_label', 'hero_title_line1', 'hero_title_line2', 'hero_subtitle',
  'how_it_works_title', 'how_it_works_subtitle',
  'step1_title', 'step1_desc', 'step2_title', 'step2_desc', 'step3_title', 'step3_desc',
  'cta_heading', 'cta_sub', 'cta_button_label',
  'syarat_items', 'reward_terms',
  'reward_terms_rebat_yuran', 'reward_terms_voucher_buku', 'reward_terms_tng',
  'login_hero_title_line1', 'login_hero_title_line2', 'login_hero_benefits',
  'reg_heading', 'reg_subtitle', 'reg_name_label', 'reg_submit_label',
  'dashboard_code_label', 'dashboard_share_heading',
  'promo_banner_text',
  'community_title', 'community_desc', 'community_button_label', 'community_link', 'community_color',
  'share_message_template',
  'faq1_q', 'faq1_a', 'faq2_q', 'faq2_a', 'faq3_q', 'faq3_a',
  'faq4_q', 'faq4_a', 'faq5_q', 'faq5_a', 'faq6_q', 'faq6_a',
  'otp_email_header_image', 'otp_email_heading', 'otp_email_desc', 'otp_email_image1', 'otp_email_image2',
  'welcome_email_header_image', 'welcome_email_heading', 'welcome_email_subtitle',
  'welcome_email_image1', 'welcome_email_image2',
  'approved_email_header_image', 'approved_email_heading', 'approved_email_subtitle',
  'approved_email_image1', 'approved_email_image2',
  'paid_email_header_image', 'paid_email_heading', 'paid_email_subtitle',
  'paid_email_image1', 'paid_email_image2',
  'reward_email_header_image', 'reward_email_image1', 'reward_email_image2',
  'reward_email_heading_rebat_yuran', 'reward_email_subtitle_rebat_yuran',
  'reward_email_heading_voucher_buku', 'reward_email_subtitle_voucher_buku',
  'reward_email_heading_tng', 'reward_email_subtitle_tng',
  'reward_whatsapp_template_rebat_yuran', 'reward_whatsapp_template_voucher_buku', 'reward_whatsapp_template_tng',
  'reward_poster_rebat_yuran', 'reward_poster_voucher_buku', 'reward_poster_tng',
  'wa_approved_message', 'wa_paid_message', 'wa_support_reply_message',
  'video_title', 'video_desc', 'video_url', 'video2_url',
  'privacy_policy_link',
  'footer_company_name', 'footer_registration_no', 'footer_address',
  'community_enabled',
  'google_sheet_url',
  'user_manual_link',
  'welcome_audio_enabled', 'welcome_audio_url', 'welcome_audio_label',
  'leads_referral_link',
  'register_url',
];
const COMMUNITY_COLORS = ['telegram', 'whatsapp', 'brand'];
const REQUIRED_IMAGE_SETTINGS = [
  'otp_email_header_image', 'welcome_email_header_image', 'approved_email_header_image', 'paid_email_header_image',
];
const OPTIONAL_IMAGE_SETTINGS = [
  'otp_email_image1', 'otp_email_image2',
  'welcome_email_image1', 'welcome_email_image2',
  'approved_email_image1', 'approved_email_image2',
  'paid_email_image1', 'paid_email_image2',
  'reward_email_header_image', 'reward_email_image1', 'reward_email_image2',
  'reward_poster_rebat_yuran', 'reward_poster_voucher_buku', 'reward_poster_tng',
];
const OPTIONAL_URL_SETTINGS = ['video_url', 'video2_url', 'privacy_policy_link', 'user_manual_link', 'welcome_audio_url', 'leads_referral_link', 'register_url'];
const OPTIONAL_TEXT_SETTINGS = [
  'video_title', 'video_desc', 'reward_terms_rebat_yuran', 'reward_terms_voucher_buku', 'reward_terms_tng',
  'reward_email_heading_rebat_yuran', 'reward_email_subtitle_rebat_yuran',
  'reward_email_heading_voucher_buku', 'reward_email_subtitle_voucher_buku',
  'reward_email_heading_tng', 'reward_email_subtitle_tng',
  'welcome_audio_label',
];
const TEXT_SETTINGS_MAX = {
  footer_company_name: 100, footer_registration_no: 60, footer_address: 200,
  hero_badge_label: 60, hero_title_line1: 60, hero_title_line2: 60, hero_subtitle: 300,
  how_it_works_title: 60, how_it_works_subtitle: 100,
  step1_title: 40, step1_desc: 200, step2_title: 40, step2_desc: 200, step3_title: 40, step3_desc: 200,
  cta_heading: 100, cta_sub: 150, cta_button_label: 60,
  syarat_items: 6000, reward_terms: 300,
  reward_terms_rebat_yuran: 2000, reward_terms_voucher_buku: 2000, reward_terms_tng: 2000,
  login_hero_title_line1: 60, login_hero_title_line2: 60, login_hero_benefits: 150,
  reg_heading: 80, reg_subtitle: 150, reg_name_label: 40, reg_submit_label: 40,
  dashboard_code_label: 60, dashboard_share_heading: 60,
  promo_banner_text: 200,
  community_title: 60, community_desc: 200, community_button_label: 60,
  share_message_template: 500,
  faq1_q: 150, faq1_a: 500, faq2_q: 150, faq2_a: 500, faq3_q: 150, faq3_a: 500,
  faq4_q: 150, faq4_a: 500, faq5_q: 150, faq5_a: 500, faq6_q: 150, faq6_a: 500,
  otp_email_header_image: 500, otp_email_heading: 80, otp_email_desc: 200,
  otp_email_image1: 500, otp_email_image2: 500,
  welcome_email_header_image: 500, welcome_email_heading: 80, welcome_email_subtitle: 200,
  welcome_email_image1: 500, welcome_email_image2: 500,
  approved_email_header_image: 500, approved_email_heading: 80, approved_email_subtitle: 200,
  approved_email_image1: 500, approved_email_image2: 500,
  paid_email_header_image: 500, paid_email_heading: 80, paid_email_subtitle: 200,
  paid_email_image1: 500, paid_email_image2: 500,
  reward_email_heading_rebat_yuran: 80, reward_email_subtitle_rebat_yuran: 300,
  reward_email_heading_voucher_buku: 80, reward_email_subtitle_voucher_buku: 300,
  reward_email_heading_tng: 80, reward_email_subtitle_tng: 300,
  reward_email_image1: 500, reward_email_image2: 500,
  reward_whatsapp_template_rebat_yuran: 500, reward_whatsapp_template_voucher_buku: 500, reward_whatsapp_template_tng: 500,
  wa_approved_message: 400, wa_paid_message: 400, wa_support_reply_message: 500,
  video_title: 80, video_desc: 200, video_url: 500, video2_url: 500,
  user_manual_link: 500, welcome_audio_url: 500, welcome_audio_label: 80,
};

const json = (status, body) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});

const digest = (s) => createHash('sha256').update(String(s)).digest();
const samePassword = (given, expected) => timingSafeEqual(digest(given), digest(expected));

function normalizePhone(raw) {
  const d = String(raw ?? '').replace(/\D/g, '');
  if (/^01\d{8,9}$/.test(d)) return d;
  if (/^601\d{8,9}$/.test(d)) return `0${d.slice(2)}`;
  return null;
}

async function promoSettings() {
  const out = { promo_enabled: 'false', promo_deadline: '2026-12-31T23:59:59+08:00', reward_before: 50, reward_after: 50 };
  const res = await sb('settings?select=key,value&key=in.(promo_enabled,promo_deadline,reward_before,reward_after)');
  if (res.ok) {
    for (const row of res.data || []) {
      out[row.key] = ['promo_enabled', 'promo_deadline'].includes(row.key) ? row.value : (Number(row.value) || out[row.key]);
    }
  }
  return out;
}

async function rewardFor(date) {
  const promo = await promoSettings();
  if (promo.promo_enabled === 'false') return promo.reward_before;
  return date <= new Date(promo.promo_deadline) ? promo.reward_before : promo.reward_after;
}

async function sb(path, { method = 'GET', body, prefer } = {}) {
  const url = process.env.SUPABASE_URL.replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const res = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...(prefer ? { Prefer: prefer } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  return { ok: res.ok, data };
}

// Kalau 2 referrer berlainan claim nama anak+centre yang sama, tandakan untuk disiasat
// admin sebelum sahkan mana-mana (mungkin satu daripada mereka tipu details anak orang lain).
function detectClashes(referrerRows) {
  const groups = new Map();
  for (const r of referrerRows) {
    if (!r.child_name || !r.centre) continue;
    const key = `${r.child_name.trim().toLowerCase()}|${r.centre.trim().toLowerCase()}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r.id);
  }
  const clashIds = new Set();
  for (const ids of groups.values()) {
    if (ids.length > 1) ids.forEach((id) => clashIds.add(id));
  }
  return clashIds;
}

async function list() {
  const [funnel, referrals, unknown, referrers, supportRequests, materials, infoPosts, googleSheetSetting, rewardCodes, leadsLinkSetting] = await Promise.all([
    sb('referral_funnel?select=*&order=registrations.desc,landings.desc'),
    sb('referrals?select=id,code,referee_name,referee_phone,status,sessions_attended,rejected_reason,reward,registered_at,referrers(name,phone,email)&order=registered_at.desc&limit=500'),
    sb('referral_events?select=code,created_at&referrer_id=is.null&order=created_at.desc&limit=20'),
    sb('referrers?select=*&order=created_at.desc&limit=500'),
    sb('support_requests?select=*&order=created_at.desc&limit=200'),
    sb('creative_materials?select=*&order=category.asc,sort_order.asc,created_at.desc&limit=500'),
    sb('community_info?select=*&order=created_at.desc&limit=200'),
    sb('settings?select=value&key=eq.google_sheet_url'),
    sb('reward_codes?select=*,referrers(name,phone,email),referrals(referee_name,referee_phone)&order=created_at.desc&limit=500'),
    sb('settings?select=value&key=eq.leads_referral_link'),
  ]);

  if (!funnel.ok) {
    console.error('referral_funnel error:', funnel.data);
    return json(502, { error: `Gagal baca funnel: ${funnel.data?.message || 'Unknown error'}` });
  }
  if (!referrals.ok) {
    console.error('referrals error:', referrals.data);
    return json(502, { error: `Gagal baca referrals: ${referrals.data?.message || 'Unknown error'}` });
  }
  if (!unknown.ok) {
    console.error('referral_events error:', unknown.data);
    return json(502, { error: `Gagal baca events: ${unknown.data?.message || 'Unknown error'}` });
  }

  if (!referrers.ok) {
    console.error('referrers error:', referrers.data);
    return json(502, { error: `Gagal baca referrers: ${referrers.data?.message || 'Unknown error'}` });
  }

  const clashIds = detectClashes(referrers.data || []);
  const referrersOut = (referrers.data || []).map((r) => ({ ...r, clash: clashIds.has(r.id) }));

  return json(200, {
    funnel: funnel.data,
    referrals: referrals.data,
    unknown: unknown.data,
    referrers: referrersOut,
    supportRequests: supportRequests.ok ? supportRequests.data : [],
    materials: materials.ok ? materials.data : [],
    infoPosts: infoPosts.ok ? infoPosts.data : [],
    googleSheetUrl: googleSheetSetting.ok ? (googleSheetSetting.data?.[0]?.value ?? '') : '',
    rewardCodes: rewardCodes.ok ? rewardCodes.data : [],
    leadsReferralLink: leadsLinkSetting.ok ? (leadsLinkSetting.data?.[0]?.value ?? '') : '',
  });
}

async function add(body) {
  const code = String(body.code ?? '').trim().toUpperCase();
  const phone = normalizePhone(body.phone);
  const name = String(body.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 80) || null;

  if (!/^MO-\d{4}-[A-Z]{4}$/.test(code)) return json(422, { error: 'Format kod tak sah. Contoh: MO-6789-HKSG' });
  if (!phone) return json(422, { error: 'Nombor telefon tak sah. Contoh: 0176629820' });

  const ref = await sb(`referrers?select=id,phone&code=eq.${code}`);
  if (!ref.ok) return json(502, { error: 'Gagal baca pangkalan data.' });
  const referrer = ref.data?.[0];
  if (!referrer) return json(404, { error: 'Kod tak dijumpai dalam sistem.' });
  if (referrer.phone === phone) return json(422, { error: 'Penjemput tak boleh rujuk nombor sendiri.' });

  const ins = await sb('referrals', {
    method: 'POST',
    prefer: 'return=representation',
    body: { referrer_id: referrer.id, code, referee_phone: phone, referee_name: name, reward: await rewardFor(new Date()) },
  });
  if (!ins.ok) {
    if (ins.data?.code === '23505') return json(409, { error: 'Nombor ini sudah pernah direkod.' });
    return json(502, { error: 'Gagal simpan rekod.' });
  }
  return json(200, { ok: true });
}

const DEFAULT_GOOGLE_SHEET_ID = '1NSi6hm2tVt1fyoqfFSgYRBiwNQfQ9lXjlTBKztsVGas';

function extractSheetInfo(url) {
  const idMatch = String(url ?? '').match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!idMatch) return null;
  const gidMatch = String(url ?? '').match(/[#&?]gid=(\d+)/);
  return { id: idMatch[1], gid: gidMatch ? gidMatch[1] : '0' };
}

// Matched by header text (not fixed column position) so the sync survives
// columns being added/reordered in the sheet. Header matching is
// case-insensitive and ignores spaces/punctuation.
const SHEET_HEADERS = {
  keyword: ['keyword'],
  phone: ['notelefon', 'nophone', 'phone'],
  name: ['parentsname', 'namaparents', 'nama'],
};
const normalizeHeader = (h) => String(h ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

function findColumns(headerRow) {
  const normalized = headerRow.map(normalizeHeader);
  const out = {};
  for (const [field, candidates] of Object.entries(SHEET_HEADERS)) {
    out[field] = normalized.findIndex((h) => candidates.includes(h));
  }
  return out;
}

function parseCsv(text) {
  // Minimal CSV parser handling quoted fields with commas/escaped quotes.
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') { inQuotes = false; }
      else field += c;
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ',') {
      row.push(field); field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      rows.push(row); row = [];
    } else {
      field += c;
    }
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

async function syncGoogleSheet() {
  const setRes = await sb('settings?select=value&key=eq.google_sheet_url');
  const configuredUrl = setRes.ok ? setRes.data?.[0]?.value : null;
  const sheet = (configuredUrl && extractSheetInfo(configuredUrl)) || { id: DEFAULT_GOOGLE_SHEET_ID, gid: '0' };

  const csvUrl = `https://docs.google.com/spreadsheets/d/${sheet.id}/export?format=csv&gid=${sheet.gid}`;
  const csvRes = await fetch(csvUrl);
  if (!csvRes.ok) return json(502, { error: 'Gagal baca Google Sheet.' });
  const csv = await csvRes.text();
  const allRows = parseCsv(csv);
  const headerRow = allRows[0] || [];
  const rows = allRows.slice(1);

  const col = findColumns(headerRow);
  if (col.keyword < 0 || col.phone < 0) {
    return json(502, { error: `Tak jumpa column "Keyword"/"No.Telefon" dalam sheet. Headers dijumpai: ${headerRow.join(', ')}` });
  }

  const referrersRes = await sb('referrers?select=id,code');
  if (!referrersRes.ok) return json(502, { error: 'Gagal baca pangkalan data penjemput.' });
  const codeToId = new Map((referrersRes.data || []).map((r) => [r.code, r.id]));

  let synced = 0;
  let skipped = 0;
  let backfilled = 0;
  const unknownCodes = new Set();
  const reward = await rewardFor(new Date());

  for (const row of rows) {
    const code = (row[col.keyword] || '').trim().toUpperCase();
    const phone = normalizePhone(row[col.phone] || '');
    const name = col.name >= 0 ? (row[col.name] || '').replace(/\s+/g, ' ').trim().slice(0, 80) || null : null;

    if (!code || !phone) { skipped++; continue; }

    const referrerId = codeToId.get(code);
    if (!referrerId) { unknownCodes.add(code); skipped++; continue; }

    const ins = await sb('referrals', {
      method: 'POST',
      body: { referrer_id: referrerId, code, referee_phone: phone, referee_name: name, reward, status: 'pending' },
    });
    if (ins.ok) { synced++; continue; }
    if (ins.data?.code !== '23505') { console.error('syncGoogleSheet insert error:', ins.data); continue; }

    // Already exists — backfill name if the sheet has one and the stored row doesn't.
    if (name) {
      const patch = await sb(`referrals?referee_phone=eq.${encodeURIComponent(phone)}&referee_name=is.null`, {
        method: 'PATCH',
        prefer: 'return=representation',
        body: { referee_name: name },
      });
      if (patch.ok && patch.data?.length) backfilled++;
      else skipped++;
    } else {
      skipped++;
    }
  }

  return json(200, { synced, skipped, backfilled, rowsProcessed: rows.length, unknownCodes: [...unknownCodes] });
}

// Leads Referral: paparan terus dalam admin panel (live fetch, tiada storan/table
// baru) daripada tab/sheet bernama "Referral" dalam Google Sheet yang admin bagi.
// Guna endpoint gviz supaya boleh fetch ikut NAMA tab terus, tak payah tahu gid.
const LEAD_TAB_NAME_CANDIDATES = ['Referral', 'referral', 'Referrals', 'REFERRAL', 'Leads Referral', 'Leads'];
const LEAD_HEADERS = {
  id: ['id'],
  public_reference: ['publicreference'],
  parent_name: ['parentname'],
  phone_e164: ['phonee164'],
  child_name: ['childname'],
  child_age_range: ['childagerange'],
  preferred_language: ['preferredlanguage'],
  support_needs: ['supportneeds'],
  utm_term: ['utmterm'],
};

function findLeadColumns(headerRow) {
  const normalized = headerRow.map(normalizeHeader);
  const out = {};
  for (const [field, candidates] of Object.entries(LEAD_HEADERS)) {
    out[field] = normalized.findIndex((h) => candidates.includes(h));
  }
  return out;
}

async function fetchLeadsSheetCsv(spreadsheetId) {
  for (const name of LEAD_TAB_NAME_CANDIDATES) {
    const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(name)}`;
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const text = await res.text();
      if (/^\s*<(!doctype|html)/i.test(text)) continue;
      return { csv: text, tabName: name };
    } catch {
      // cuba nama tab seterusnya
    }
  }
  return null;
}

async function getLeads() {
  const setRes = await sb('settings?select=value&key=eq.leads_referral_link');
  const link = setRes.ok ? setRes.data?.[0]?.value : '';
  if (!link) return json(400, { error: 'Sila simpan link Google Sheet leads dahulu.' });

  const info = extractSheetInfo(link);
  if (!info) return json(400, { error: 'Link Google Sheet tak sah.' });

  const found = await fetchLeadsSheetCsv(info.id);
  if (!found) {
    return json(502, { error: 'Gagal jumpa tab "Referral" dalam sheet ni. Pastikan sheet dikongsi "Anyone with link can view" dan ada tab bernama Referral.' });
  }

  const allRows = parseCsv(found.csv);
  const headerRow = allRows[0] || [];
  const dataRows = allRows.slice(1).filter((r) => r.some((c) => String(c ?? '').trim()));
  const col = findLeadColumns(headerRow);

  const leads = dataRows.map((row) => {
    const out = {};
    for (const field of Object.keys(LEAD_HEADERS)) {
      out[field] = col[field] >= 0 ? String(row[col[field]] ?? '').trim() : '';
    }
    return out;
  });

  return json(200, { leads, tabName: found.tabName });
}

async function setStatus(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id) || !STATUSES.includes(body.status)) return json(422, { error: 'Data status tak sah.' });

  const current = await sb(`referrals?select=status,sessions_attended,referrers(name,verification_status)&id=eq.${id}`);
  if (!current.ok) return json(502, { error: 'Gagal semak rujukan.' });
  const row = current.data?.[0];
  if (!row) return json(404, { error: 'Rujukan tak dijumpai.' });

  if (['approved', 'eligible', 'paid'].includes(body.status)) {
    const ref = row.referrers;
    if (ref && ref.verification_status !== 'verified') {
      return json(422, { error: `Referrer "${ref.name}" belum disahkan. Sahkan referrer tu dulu (bahagian Referrers) sebelum proses rujukan ni.` });
    }
  }

  if (body.status === 'eligible' && Number(row.sessions_attended || 0) < 3) {
    return json(422, { error: 'Rujukan perlu lengkap 3 sesi kehadiran sebelum layak menerima ganjaran.' });
  }

  if (body.status === 'paid' && row.status !== 'eligible' && row.status !== 'paid') {
    return json(422, { error: 'Tandakan syarat lengkap dan keluarkan ganjaran sebelum status Paid.' });
  }

  if (body.status === 'paid') {
    const rc = await sb(`reward_codes?select=id&referral_id=eq.${id}`);
    if (!rc.ok || !rc.data?.length) {
      return json(422, { error: 'Pilih dan keluarkan jenis ganjaran sebelum menandakan Paid.' });
    }
  }

  const patch = { status: body.status };
  patch.rejected_reason = body.status === 'rejected' ? (clean(body.reason, 300) || null) : null;

  const up = await sb(`referrals?id=eq.${id}`, {
    method: 'PATCH',
    prefer: 'return=representation',
    body: patch,
  });
  if (!up.ok) return json(502, { error: 'Gagal kemas kini status.' });
  if (!up.data?.length) return json(404, { error: 'Rujukan tak dijumpai.' });
  return json(200, { ok: true });
}

async function setSessions(body) {
  const id = Number(body.id);
  const sessions = Number(body.sessions);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });
  if (!Number.isInteger(sessions) || sessions < 0 || sessions > 3) {
    return json(422, { error: 'Kehadiran mesti antara 0 hingga 3 sesi.' });
  }

  const current = await sb(`referrals?select=status&id=eq.${id}`);
  if (!current.ok) return json(502, { error: 'Gagal semak rujukan.' });
  const row = current.data?.[0];
  if (!row) return json(404, { error: 'Rujukan tak dijumpai.' });

  const patch = { sessions_attended: sessions };
  if (sessions === 3 && row.status === 'approved') patch.status = 'eligible';
  if (sessions < 3 && row.status === 'eligible') patch.status = 'approved';

  const up = await sb(`referrals?id=eq.${id}`, {
    method: 'PATCH',
    prefer: 'return=representation',
    body: patch,
  });
  if (!up.ok) return json(502, { error: 'Gagal kemas kini kehadiran.' });
  if (!up.data?.length) return json(404, { error: 'Rujukan tak dijumpai.' });
  return json(200, { ok: true });
}

async function changeReferrerCode(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });

  const oldCodeTyped = String(body.oldCode ?? '').trim().toUpperCase();
  const newCode = String(body.newCode ?? '').trim().toUpperCase();
  if (!/^MO-\d{4}-[A-Z]{4}$/.test(newCode)) return json(422, { error: 'Format kod baru tak sah. Contoh: MO-6789-HKSG' });

  const cur = await sb(`referrers?select=code&id=eq.${id}`);
  if (!cur.ok) return json(502, { error: 'Gagal baca rekod.' });
  const referrer = cur.data?.[0];
  if (!referrer) return json(404, { error: 'Penjemput tak dijumpai.' });
  if (oldCodeTyped !== referrer.code) return json(422, { error: 'Kod lama tak sepadan. Sila taip kod rujukan semasa dengan betul untuk sahkan.' });
  if (newCode === referrer.code) return json(422, { error: 'Kod baru sama dengan kod semasa.' });

  const oldCode = referrer.code;

  const up = await sb(`referrers?id=eq.${id}`, { method: 'PATCH', prefer: 'return=representation', body: { code: newCode } });
  if (!up.ok) {
    if (up.data?.code === '23505') return json(409, { error: 'Kod ini sudah digunakan penjemput lain.' });
    console.error('changeReferrerCode (referrers) error:', up.data);
    return json(502, { error: `Gagal tukar kod: ${up.data?.message || 'Unknown error'}` });
  }
  if (!up.data?.length) return json(404, { error: 'Penjemput tak dijumpai.' });

  const upReferrals = await sb(`referrals?code=eq.${oldCode}`, { method: 'PATCH', body: { code: newCode } });
  if (!upReferrals.ok) console.error('changeReferrerCode (referrals) error:', upReferrals.data);
  const upEvents = await sb(`referral_events?code=eq.${oldCode}`, { method: 'PATCH', body: { code: newCode } });
  if (!upEvents.ok) console.error('changeReferrerCode (referral_events) error:', upEvents.data);

  return json(200, { ok: true, oldCode, newCode });
}

async function verifyReferrer(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });

  const up = await sb(`referrers?id=eq.${id}`, {
    method: 'PATCH',
    prefer: 'return=representation',
    body: { verification_status: 'verified', verification_note: clean(body.note, 300) || null },
  });
  if (!up.ok) {
    console.error('verifyReferrer error:', up.data);
    return json(502, { error: `Gagal sahkan referrer: ${up.data?.message || 'Unknown error'}` });
  }
  if (!up.data?.length) return json(404, { error: 'Referrer tak dijumpai.' });

  const ref = up.data[0];
  if (ref.email) {
    const emailSettings = await fetchSettings([
      'community_link', 'welcome_email_header_image', 'welcome_email_heading',
      'welcome_email_subtitle', 'welcome_email_image1', 'welcome_email_image2',
    ]);
    const html = confirmationEmail({ name: ref.name, code: ref.code, phone: ref.phone, email: ref.email, s: emailSettings });
    const sent = await sendEmail(ref.email, `Akaun Disahkan — Kod Rujukan ${ref.code}`, html);
    if (!sent.ok) console.error('verifyReferrer: gagal hantar emel kelulusan:', sent.error);
  }
  return json(200, { ok: true });
}

async function redeemReward(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });

  const up = await sb(`reward_codes?id=eq.${id}&status=eq.issued`, {
    method: 'PATCH',
    prefer: 'return=representation',
    body: { status: 'redeemed', redeemed_at: new Date().toISOString(), redeemed_note: clean(body.note, 300) || null },
  });
  if (!up.ok) {
    console.error('redeemReward error:', up.data);
    return json(502, { error: `Gagal tebus kod: ${up.data?.message || 'Unknown error'}` });
  }
  if (!up.data?.length) return json(404, { error: 'Kod tak dijumpai atau dah ditebus.' });

  const referralId = up.data[0].referral_id;
  const upReferral = await sb(`referrals?id=eq.${referralId}`, { method: 'PATCH', body: { status: 'paid' } });
  if (!upReferral.ok) console.error('redeemReward: gagal kemas kini status rujukan:', upReferral.data);

  return json(200, { ok: true });
}

async function changeRewardType(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });
  const type = String(body.type ?? '').trim();
  if (!REWARD_TYPES.includes(type)) return json(422, { error: 'Jenis ganjaran tak sah.' });

  const cur = await sb(`reward_codes?id=eq.${id}&select=status,code,referrers(phone)`);
  if (!cur.ok) return json(502, { error: 'Gagal baca rekod.' });
  const row = cur.data?.[0];
  if (!row) return json(404, { error: 'Kod tak dijumpai.' });
  if (row.status !== 'issued') return json(422, { error: 'Kod yang dah ditebus tak boleh tukar jenis.' });

  const newCode = newRewardCode(type, row.referrers?.phone);
  const up = await sb(`reward_codes?id=eq.${id}`, {
    method: 'PATCH',
    prefer: 'return=representation',
    body: { type, code: newCode },
  });
  if (!up.ok) {
    console.error('changeRewardType error:', up.data);
    return json(502, { error: `Gagal tukar jenis: ${up.data?.message || 'Unknown error'}` });
  }
  return json(200, { ok: true, code: newCode });
}

async function publishReward(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });

  const cur = await sb(`reward_codes?id=eq.${id}&select=published_at`);
  if (!cur.ok) return json(502, { error: 'Gagal baca rekod.' });
  const row = cur.data?.[0];
  if (!row) return json(404, { error: 'Kod tak dijumpai.' });
  if (row.published_at) return json(200, { ok: true, publishedAt: row.published_at });

  const now = new Date().toISOString();
  const up = await sb(`reward_codes?id=eq.${id}`, {
    method: 'PATCH',
    prefer: 'return=representation',
    body: { published_at: now },
  });
  if (!up.ok) {
    console.error('publishReward error:', up.data);
    return json(502, { error: `Gagal terbitkan poster: ${up.data?.message || 'Unknown error'}` });
  }
  return json(200, { ok: true, publishedAt: now });
}

async function sendRewardEmail(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });
  const posterBase64 = String(body.posterBase64 ?? '');
  if (!posterBase64) return json(422, { error: 'Poster tak sah.' });

  const cur = await sb(`reward_codes?id=eq.${id}&select=type,code,referrers(name,email)`);
  if (!cur.ok) return json(502, { error: 'Gagal baca rekod.' });
  const row = cur.data?.[0];
  if (!row) return json(404, { error: 'Kod tak dijumpai.' });
  const referrer = row.referrers;
  if (!referrer?.email) return json(422, { error: 'Referrer ni takde emel didaftarkan.' });

  const REWARD_TYPE_NAMES = { rebat_yuran: 'Rebat Yuran', voucher_buku: 'Voucher Buku', tng: "Touch 'n Go" };
  const typeLabel = REWARD_TYPE_NAMES[row.type] || row.type;
  const fill = (tpl) => String(tpl ?? '').replace(/\{type\}/g, typeLabel).replace(/\{name\}/g, referrer.name || '');
  const REWARD_EMAIL_DEFAULTS = {
    rebat_yuran: {
      heading: '🎁 Ganjaran Rebat Yuran Anda',
      subtitle: 'Tahniah! Poster (lengkap dengan kod) disertakan. Rebat akan direkodkan automatik pada bil yuran bulan berikutnya — anda tak perlu buat apa-apa untuk menebus.',
    },
    voucher_buku: {
      heading: '🎁 Ganjaran Voucher Buku Anda',
      subtitle: 'Tahniah! Poster (lengkap dengan kod & tarikh luput) disertakan. Untuk menebus, hubungi Admin Operation melalui WhatsApp dengan kod voucher anda.',
    },
    tng: {
      heading: "🎁 Ganjaran Touch 'n Go Anda",
      subtitle: 'Tahniah! Poster disertakan. Pindahan ke akaun Touch \'n Go eWallet anda diproses secara berkumpulan pada 1hb-5hb bulan berikutnya.',
    },
  };
  const emailSettings = await fetchSettings([
    'reward_email_header_image', 'reward_email_image1', 'reward_email_image2',
    `reward_email_heading_${row.type}`, `reward_email_subtitle_${row.type}`,
  ]);
  const headerImage = emailSettings.reward_email_header_image || `${SITE}/logo-mindaoptima.webp`;
  const typeDefaults = REWARD_EMAIL_DEFAULTS[row.type] || {};
  const heading = fill(emailSettings[`reward_email_heading_${row.type}`] || typeDefaults.heading || '🎁 Ganjaran {type} Anda');
  const subtitle = fill(emailSettings[`reward_email_subtitle_${row.type}`] || typeDefaults.subtitle || 'Tahniah! Ganjaran anda telah disahkan — poster (lengkap dengan kod) disertakan dalam emel ini.');
  const images = imagesBlock(emailSettings.reward_email_image1, emailSettings.reward_email_image2);

  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;max-width:560px;margin:auto;background:#ffffff;padding:0;color:#1e293b">
      <div style="text-align:center">
        <img src="${esc(headerImage)}" alt="Minda Optima" style="width:100%;max-width:560px;display:block">
      </div>
      <div style="padding:40px 24px">
        <h1 style="font-size:24px;font-weight:700;color:#1e293b;margin:0 0 8px 0;text-align:center">${esc(heading)}</h1>
        <p style="font-size:14px;color:#64748b;margin:0 0 24px 0;text-align:center;line-height:1.6">${esc(subtitle)}</p>
        <p style="font-size:13px;color:#64748b;text-align:center">Jika ada sebarang pertanyaan atau nak menebus, sila hubungi Admin Operation melalui WhatsApp.</p>${images}
      </div>
      <div style="background:#1a1a1a;color:white;padding:24px;text-align:center;font-size:12px">
        <p style="color:#999;font-size:11px;margin:0">© 2026 Minda Optima</p>
      </div>
    </div>`;

  const sent = await sendEmail(referrer.email, fill('🎁 Ganjaran {type} Anda — Minda Optima'), html, [
    { filename: 'poster-ganjaran.png', contentBase64: posterBase64 },
  ]);
  if (!sent.ok) return json(502, { error: sent.error || 'Gagal hantar emel.' });
  return json(200, { ok: true, to: referrer.email });
}

async function rejectReferrer(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });

  const up = await sb(`referrers?id=eq.${id}`, {
    method: 'PATCH',
    prefer: 'return=representation',
    body: { verification_status: 'rejected', verification_note: clean(body.note, 300) || null },
  });
  if (!up.ok) {
    console.error('rejectReferrer error:', up.data);
    return json(502, { error: `Gagal tolak referrer: ${up.data?.message || 'Unknown error'}` });
  }
  if (!up.data?.length) return json(404, { error: 'Referrer tak dijumpai.' });

  // Cascade: tolak semua rujukan PENDING bawah referrer ni sekali. Rujukan yang dah
  // approved/paid sebelum ni TAK disentuh — perlu keputusan manual berasingan untuk itu.
  const cascade = await sb(`referrals?referrer_id=eq.${id}&status=eq.pending`, {
    method: 'PATCH',
    prefer: 'return=representation',
    body: { status: 'rejected' },
  });
  return json(200, { ok: true, cascaded: cascade.ok ? (cascade.data?.length || 0) : 0 });
}

const confirmsDelete = (body) => String(body.confirm ?? '').trim().toLowerCase() === 'delete';

async function deleteReferral(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });
  if (!confirmsDelete(body)) return json(422, { error: 'Taip "delete" untuk sahkan.' });

  const del = await sb(`referrals?id=eq.${id}`, { method: 'DELETE', prefer: 'return=representation' });
  if (!del.ok) {
    console.error('deleteReferral error:', del.data);
    return json(502, { error: `Gagal padam rujukan: ${del.data?.message || 'Unknown error'}` });
  }
  if (!del.data?.length) return json(404, { error: 'Rujukan tak dijumpai.' });
  return json(200, { ok: true });
}

async function deleteReferrer(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });
  if (!confirmsDelete(body)) return json(422, { error: 'Taip "delete" untuk sahkan.' });

  const delReferrals = await sb(`referrals?referrer_id=eq.${id}`, { method: 'DELETE' });
  if (!delReferrals.ok) {
    console.error('deleteReferrer (referrals) error:', delReferrals.data);
    return json(502, { error: 'Gagal padam rujukan penjemput.' });
  }

  const del = await sb(`referrers?id=eq.${id}`, { method: 'DELETE', prefer: 'return=representation' });
  if (!del.ok) {
    console.error('deleteReferrer error:', del.data);
    return json(502, { error: `Gagal padam penjemput: ${del.data?.message || 'Unknown error'}` });
  }
  if (!del.data?.length) return json(404, { error: 'Penjemput tak dijumpai.' });
  return json(200, { ok: true });
}

const clean = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

async function resendOtp(body) {
  const phone = normalizePhone(body.phone);
  const email = String(body.email ?? '').trim().toLowerCase();
  if (!phone) return json(422, { error: 'Nombor telefon tak sah. Contoh: 0176629820' });
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(422, { error: 'Emel tak sah.' });

  const otpRes = await sb('rpc/send_otp', { method: 'POST', body: { p_phone: phone, p_email: email } });
  const r = otpRes.data;
  if (!otpRes.ok || !r?.ok) {
    const reason = { invalid_phone: 'Nombor telefon tak sah.', invalid_email: 'Emel tak sah.' }[r?.reason];
    return json(422, { error: reason || 'Gagal jana OTP.' });
  }

  const emailSettings = await fetchSettings(['otp_email_header_image', 'otp_email_heading', 'otp_email_desc', 'otp_email_image1', 'otp_email_image2']);
  const emailRes = await sendEmail(r.email, 'Kod OTP Referral Anda — Minda Optima', otpEmail({ otp: r.otp, s: emailSettings }));
  if (!emailRes.ok) return json(502, { error: emailRes.error });

  return json(200, { ok: true, phone: r.phone, email: r.email });
}

async function resendWelcome(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });

  const r = await sb(`referrers?select=name,code,phone,email,occupation&id=eq.${id}`);
  if (!r.ok) return json(502, { error: 'Gagal baca rekod.' });
  const ref = r.data?.[0];
  if (!ref) return json(404, { error: 'Penjemput tak dijumpai.' });
  if (!ref.email) return json(422, { error: 'Penjemput ni tiada emel direkod.' });

  const emailSettings = await fetchSettings([
    'community_link', 'welcome_email_header_image', 'welcome_email_heading',
    'welcome_email_subtitle', 'welcome_email_image1', 'welcome_email_image2',
  ]);
  const html = confirmationEmail({ ...ref, s: emailSettings });
  const sent = await sendEmail(ref.email, `Pendaftaran Berjaya — Kod Rujukan ${ref.code}`, html);
  if (!sent.ok) return json(502, { error: sent.error });
  return json(200, { ok: true, to: ref.email });
}

async function markSupportHandled(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });
  const handled = body.handled !== false;

  const up = await sb(`support_requests?id=eq.${id}`, { method: 'PATCH', prefer: 'return=representation', body: { handled } });
  if (!up.ok) {
    console.error('markSupportHandled error:', up.data);
    return json(502, { error: 'Gagal kemas kini status.' });
  }
  if (!up.data?.length) return json(404, { error: 'Permintaan tak dijumpai.' });
  return json(200, { ok: true });
}

async function getScreenshotUrl(body) {
  const path = String(body.path ?? '').trim();
  if (!path) return json(422, { error: 'Path tak sah.' });

  const url = process.env.SUPABASE_URL.replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const res = await fetch(`${url}/storage/v1/object/sign/support-screenshots/${path}`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ expiresIn: 300 }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.signedURL) {
    console.error('getScreenshotUrl error:', res.status, data);
    return json(502, { error: 'Gagal jana link gambar.' });
  }
  return json(200, { url: `${url}/storage/v1${data.signedURL}` });
}

const MATERIAL_CATEGORIES = ['image', 'text', 'video'];
const MATERIAL_FILE_TYPES = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov',
};
const MAX_MATERIAL_BYTES = 40 * 1024 * 1024;

async function addMaterial(body) {
  const category = String(body.category ?? '').trim();
  if (!MATERIAL_CATEGORIES.includes(category)) return json(422, { error: 'Kategori tak sah.' });
  const title = String(body.title ?? '').trim().slice(0, 120);
  if (title.length < 2) return json(422, { error: 'Tajuk diperlukan.' });
  const description = String(body.description ?? '').trim().slice(0, 2000) || null;

  let textContent = null;
  let filePath = null;

  if (category === 'text') {
    textContent = String(body.textContent ?? '').trim().slice(0, 2000);
    if (textContent.length < 2) return json(422, { error: 'Teks copywriting diperlukan.' });
  } else if (body.fileUrl) {
    const fileUrl = String(body.fileUrl).trim();
    if (!/^https:\/\//.test(fileUrl)) return json(422, { error: 'Link kena mula dengan https://' });
    filePath = fileUrl;
  } else {
    const ext = MATERIAL_FILE_TYPES[body.fileType];
    if (!ext) return json(422, { error: 'Jenis fail tak disokong.' });
    let buf;
    try {
      buf = Buffer.from(String(body.fileBase64 ?? ''), 'base64');
    } catch {
      return json(422, { error: 'Fail tak sah.' });
    }
    if (!buf.length) return json(422, { error: 'Fail tak sah.' });
    if (buf.length > MAX_MATERIAL_BYTES) return json(422, { error: 'Saiz fail terlalu besar (maks 40MB).' });

    const path = `${category}/${Date.now()}-${randomBytes(6).toString('hex')}.${ext}`;
    const url = process.env.SUPABASE_URL.replace(/\/+$/, '');
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const up = await fetch(`${url}/storage/v1/object/creative-materials/${path}`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': body.fileType },
      body: buf,
    });
    if (!up.ok) {
      console.error('material upload failed:', up.status, await up.text().catch(() => ''));
      return json(502, { error: 'Gagal muat naik fail.' });
    }
    filePath = path;
  }

  const ins = await sb('creative_materials', {
    method: 'POST',
    prefer: 'return=representation',
    body: { category, title, description, text_content: textContent, file_path: filePath },
  });
  if (!ins.ok) {
    console.error('addMaterial insert error:', ins.data);
    return json(502, { error: 'Gagal simpan bahan.' });
  }
  return json(200, { ok: true, material: ins.data?.[0] });
}

async function editMaterial(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });
  const f = body.fields ?? {};
  const patch = {};

  if ('title' in f) {
    patch.title = String(f.title ?? '').trim().slice(0, 120);
    if (patch.title.length < 2) return json(422, { error: 'Tajuk diperlukan.' });
  }
  if ('description' in f) patch.description = String(f.description ?? '').trim().slice(0, 2000) || null;
  if ('textContent' in f) {
    patch.text_content = String(f.textContent ?? '').trim().slice(0, 2000);
    if (patch.text_content.length < 2) return json(422, { error: 'Teks copywriting diperlukan.' });
  }
  if (!Object.keys(patch).length) return json(422, { error: 'Tiada perubahan.' });

  const up = await sb(`creative_materials?id=eq.${id}`, { method: 'PATCH', prefer: 'return=representation', body: patch });
  if (!up.ok) {
    console.error('editMaterial error:', up.data);
    return json(502, { error: `Gagal kemas kini bahan: ${up.data?.message || 'Unknown error'}` });
  }
  if (!up.data?.length) return json(404, { error: 'Bahan tak dijumpai.' });
  return json(200, { ok: true });
}

async function deleteMaterial(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });
  if (!confirmsDelete(body)) return json(422, { error: 'Taip "delete" untuk sahkan.' });

  const found = await sb(`creative_materials?id=eq.${id}&select=file_path`);
  if (!found.ok || !found.data?.length) return json(404, { error: 'Bahan tak dijumpai.' });
  const filePath = found.data[0].file_path;

  const del = await sb(`creative_materials?id=eq.${id}`, { method: 'DELETE' });
  if (!del.ok) {
    console.error('deleteMaterial error:', del.data);
    return json(502, { error: 'Gagal padam bahan.' });
  }

  if (filePath) {
    const url = process.env.SUPABASE_URL.replace(/\/+$/, '');
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    await fetch(`${url}/storage/v1/object/creative-materials/${filePath}`, {
      method: 'DELETE',
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    }).catch(() => {});
  }
  return json(200, { ok: true });
}

async function addInfo(body) {
  const title = String(body.title ?? '').trim().slice(0, 120);
  const infoBody = String(body.body ?? '').trim().slice(0, 2000);
  if (title.length < 2) return json(422, { error: 'Tajuk diperlukan.' });
  if (infoBody.length < 2) return json(422, { error: 'Kandungan diperlukan.' });

  let filePath = null;
  if (body.fileUrl) {
    const fileUrl = String(body.fileUrl).trim();
    if (!/^https:\/\//.test(fileUrl)) return json(422, { error: 'Link kena mula dengan https://' });
    filePath = fileUrl;
  } else if (body.fileType) {
    const ext = MATERIAL_FILE_TYPES[body.fileType];
    if (!ext) return json(422, { error: 'Jenis fail tak disokong.' });
    let buf;
    try {
      buf = Buffer.from(String(body.fileBase64 ?? ''), 'base64');
    } catch {
      return json(422, { error: 'Fail tak sah.' });
    }
    if (!buf.length) return json(422, { error: 'Fail tak sah.' });
    if (buf.length > MAX_MATERIAL_BYTES) return json(422, { error: 'Saiz fail terlalu besar (maks 40MB).' });

    const path = `info/${Date.now()}-${randomBytes(6).toString('hex')}.${ext}`;
    const url = process.env.SUPABASE_URL.replace(/\/+$/, '');
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const up = await fetch(`${url}/storage/v1/object/creative-materials/${path}`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': body.fileType },
      body: buf,
    });
    if (!up.ok) {
      console.error('info upload failed:', up.status, await up.text().catch(() => ''));
      return json(502, { error: 'Gagal muat naik fail.' });
    }
    filePath = path;
  }

  const ins = await sb('community_info', { method: 'POST', prefer: 'return=representation', body: { title, body: infoBody, file_path: filePath } });
  if (!ins.ok) {
    console.error('addInfo insert error:', ins.data);
    return json(502, { error: 'Gagal simpan pengumuman.' });
  }
  return json(200, { ok: true, post: ins.data?.[0] });
}

async function editInfo(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });
  const f = body.fields ?? {};
  const patch = {};

  if ('title' in f) {
    patch.title = String(f.title ?? '').trim().slice(0, 120);
    if (patch.title.length < 2) return json(422, { error: 'Tajuk diperlukan.' });
  }
  if ('body' in f) {
    patch.body = String(f.body ?? '').trim().slice(0, 2000);
    if (patch.body.length < 2) return json(422, { error: 'Kandungan diperlukan.' });
  }
  if (!Object.keys(patch).length) return json(422, { error: 'Tiada perubahan.' });

  const up = await sb(`community_info?id=eq.${id}`, { method: 'PATCH', prefer: 'return=representation', body: patch });
  if (!up.ok) {
    console.error('editInfo error:', up.data);
    return json(502, { error: `Gagal kemas kini pengumuman: ${up.data?.message || 'Unknown error'}` });
  }
  if (!up.data?.length) return json(404, { error: 'Pengumuman tak dijumpai.' });
  return json(200, { ok: true });
}

async function deleteInfo(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });
  if (!confirmsDelete(body)) return json(422, { error: 'Taip "delete" untuk sahkan.' });

  const found = await sb(`community_info?id=eq.${id}&select=file_path`);
  if (!found.ok || !found.data?.length) return json(404, { error: 'Pengumuman tak dijumpai.' });
  const filePath = found.data[0].file_path;

  const del = await sb(`community_info?id=eq.${id}`, { method: 'DELETE' });
  if (!del.ok) {
    console.error('deleteInfo error:', del.data);
    return json(502, { error: 'Gagal padam pengumuman.' });
  }

  if (filePath && !/^https?:\/\//.test(filePath)) {
    const url = process.env.SUPABASE_URL.replace(/\/+$/, '');
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    await fetch(`${url}/storage/v1/object/creative-materials/${filePath}`, {
      method: 'DELETE',
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    }).catch(() => {});
  }
  return json(200, { ok: true });
}

async function editReferrer(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });
  const f = body.fields ?? {};
  const patch = {};

  if ('name' in f) {
    patch.name = clean(f.name, 80);
    if (patch.name.length < 2) return json(422, { error: 'Nama terlalu pendek.' });
  }
  if ('phone' in f) {
    patch.phone = normalizePhone(f.phone);
    if (!patch.phone) return json(422, { error: 'Nombor telefon tak sah. Contoh: 0176629820' });
  }
  if ('email' in f) {
    patch.email = clean(f.email, 100).toLowerCase() || null;
    if (patch.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(patch.email)) return json(422, { error: 'Emel tak sah.' });
  }
  if ('occupation' in f) patch.occupation = clean(f.occupation, 50) || null;
  if ('child_name' in f) patch.child_name = clean(f.child_name, 80) || null;
  if ('enroll_year' in f) {
    const year = clean(f.enroll_year, 4);
    if (year && !/^\d{4}$/.test(year)) return json(422, { error: 'Tahun hantar anak tak sah. Contoh: 2025' });
    patch.enroll_year = year || null;
  }
  if ('centre' in f) patch.centre = clean(f.centre, 100) || null;
  if (!Object.keys(patch).length) return json(422, { error: 'Tiada perubahan.' });

  const up = await sb(`referrers?id=eq.${id}`, { method: 'PATCH', prefer: 'return=representation', body: patch });
  if (!up.ok) {
    if (up.data?.code === '23505') return json(409, { error: 'Nombor telefon ini sudah digunakan penjemput lain.' });
    console.error('editReferrer error:', up.data);
    return json(502, { error: `Gagal kemas kini penjemput: ${up.data?.message || 'Unknown error'}` });
  }
  if (!up.data?.length) return json(404, { error: 'Penjemput tak dijumpai.' });
  return json(200, { ok: true });
}

async function editReferee(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });
  const f = body.fields ?? {};
  const patch = {};

  if ('name' in f) patch.referee_name = clean(f.name, 80) || null;
  if ('phone' in f) {
    patch.referee_phone = normalizePhone(f.phone);
    if (!patch.referee_phone) return json(422, { error: 'Nombor telefon tak sah. Contoh: 0176629820' });
  }
  if ('reward' in f) {
    const n = Number(f.reward);
    if (!Number.isInteger(n) || n < 0 || n > 10000) return json(422, { error: 'Jumlah reward tak sah.' });
    patch.reward = n;
  }
  if (!Object.keys(patch).length) return json(422, { error: 'Tiada perubahan.' });

  const up = await sb(`referrals?id=eq.${id}`, { method: 'PATCH', prefer: 'return=representation', body: patch });
  if (!up.ok) {
    if (up.data?.code === '23505') return json(409, { error: 'Nombor ini sudah pernah direkod.' });
    console.error('editReferee error:', up.data);
    return json(502, { error: `Gagal kemas kini rakan: ${up.data?.message || 'Unknown error'}` });
  }
  if (!up.data?.length) return json(404, { error: 'Rujukan tak dijumpai.' });
  return json(200, { ok: true });
}

async function notifyEmail(body) {
  const id = Number(body.id);
  if (!Number.isInteger(id)) return json(422, { error: 'ID tak sah.' });

  const r = await sb(`referrals?select=status,reward,referrers(name,email,phone),reward_codes(type,code,status)&id=eq.${id}`);
  if (!r.ok) return json(502, { error: 'Gagal baca rekod.' });
  const row = r.data?.[0];
  if (!row) return json(404, { error: 'Rujukan tak dijumpai.' });
  if (!['eligible', 'paid'].includes(row.status)) {
    return json(422, { error: 'Notification can only be sent for Eligible or Paid.' });
  }
  const ref = row.referrers;
  if (!ref?.email) return json(422, { error: 'This referrer has no email on file.' });

  const emailSettings = await fetchSettings([
    'approved_email_header_image', 'approved_email_heading', 'approved_email_subtitle',
    'approved_email_image1', 'approved_email_image2',
    'paid_email_header_image', 'paid_email_heading', 'paid_email_subtitle',
    'paid_email_image1', 'paid_email_image2',
  ]);

  const rewardCode = Array.isArray(row.reward_codes) ? row.reward_codes[0] : row.reward_codes;
  const REWARD_TYPE_NAMES = { rebat_yuran: 'Rebat Yuran', voucher_buku: 'Voucher Buku', tng: "Touch 'n Go" };
  const rewardTypeLabel = rewardCode ? (REWARD_TYPE_NAMES[rewardCode.type] || rewardCode.type) : null;

  let subject;
  let html;
  if (row.status === 'eligible') {
    const headerImage = emailSettings.approved_email_header_image || 'https://drive.google.com/uc?id=1QUvgbM8Cf6RNh0qn6K_e9GRTFzHFu4-F';
    const heading = emailSettings.approved_email_heading || '✓ Rujukan Anda Layak!';
    const subtitle = emailSettings.approved_email_subtitle || 'Tahniah! Rujukan anda telah disahkan memenuhi kriteria program kami.';
    const images = imagesBlock(emailSettings.approved_email_image1, emailSettings.approved_email_image2);
    subject = '✓ Rujukan Anda Layak';
    html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;max-width:560px;margin:auto;background:#ffffff;padding:0;color:#1e293b">
        <!-- Header Image -->
        <div style="text-align:center">
          <img src="${esc(headerImage)}" alt="Minda Optima" style="width:100%;max-width:560px;display:block">
        </div>

        <!-- Content -->
        <div style="padding:40px 24px">
          <!-- Greeting -->
          <h1 style="font-size:24px;font-weight:700;color:#1e293b;margin:0 0 8px 0;text-align:center">${esc(heading)}</h1>
          <p style="font-size:14px;color:#64748b;margin:0 0 32px 0;text-align:center;line-height:1.6">${esc(subtitle)}</p>

          <!-- Status Box -->
          <div style="background:linear-gradient(135deg,#10b981 0%,#059669 100%);border-radius:12px;padding:24px;margin:32px 0;text-align:center;color:white">
            <p style="font-size:14px;color:rgba(255,255,255,0.9);margin:0 0 12px 0;text-transform:uppercase;font-weight:700;letter-spacing:1px">Status Rujukan</p>
            <p style="font-size:32px;font-weight:900;margin:0">✓ Layak</p>
          </div>

          <!-- Reward Details -->
          <div style="background:#f9fafb;border-radius:8px;padding:20px;margin:32px 0;font-size:14px">
            <div style="display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #e2e8f0">
              <span style="color:#64748b">Ganjaran</span>
              <span style="font-weight:700;color:#0D2A5C">RM${esc(row.reward)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding:12px 0">
              <span style="color:#64748b">Tarikh Disahkan</span>
              <span style="font-weight:700;color:#0D2A5C">${new Date().toLocaleDateString('ms-MY')}</span>
            </div>
          </div>

          <!-- Timeline Info -->
          <div style="background:#f0fdf4;border-left:4px solid #10b981;padding:16px;border-radius:6px;margin:32px 0;font-size:13px;color:#065f46;line-height:1.6">
            <strong style="display:block;margin-bottom:8px">⏱️ Langkah Seterusnya:</strong>
            Sila log masuk ke dashboard anda untuk pilih jenis ganjaran (Rebat Yuran, Voucher Buku, atau Touch 'n Go). Admin kami akan hubungi anda melalui WhatsApp untuk proses penebusan.
          </div>

          <!-- CTA Button -->
          <div style="text-align:center;margin:32px 0">
            <a href="${SITE}/dashboard" style="display:inline-block;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:700;font-size:15px;background:linear-gradient(135deg,#0D2A5C 0%,#1a3a7a 100%);color:white">Buka Dashboard</a>
          </div>${images}
        </div>

        <!-- Footer -->
        <div style="background:#1a1a1a;color:white;padding:24px;text-align:center;font-size:12px">
          <div style="margin-bottom:12px">
            <a href="https://www.facebook.com/MindaOptimaOfficial" style="color:white;text-decoration:none;margin:0 6px">Facebook</a> •
            <a href="https://www.instagram.com/mindaoptima/" style="color:white;text-decoration:none;margin:0 6px">Instagram</a> •
            <a href="https://www.tiktok.com/@minda_optima" style="color:white;text-decoration:none;margin:0 6px">TikTok</a> •
            <a href="https://www.youtube.com/@mindaoptimahq" style="color:white;text-decoration:none;margin:0 6px">YouTube</a> •
            <a href="https://www.threads.com/@mindaoptima" style="color:white;text-decoration:none;margin:0 6px">Threads</a>
          </div>
          <p style="color:#999;font-size:11px;margin:0">© 2026 Minda Optima</p>
        </div>
      </div>`;
  } else {
    const acc = rewardTypeLabel ? `${rewardTypeLabel}${rewardCode.code ? ` (${esc(rewardCode.code)})` : ''}` : 'Ganjaran Digital';
    const headerImage = emailSettings.paid_email_header_image || 'https://drive.google.com/uc?id=12SPd0G_EfTz-_OdPcAba5xwMNzKBQ_ip';
    const heading = emailSettings.paid_email_heading || '🎉 Ganjaran Ditebus!';
    const subtitle = emailSettings.paid_email_subtitle || 'Ganjaran anda telah berjaya ditebus.';
    const images = imagesBlock(emailSettings.paid_email_image1, emailSettings.paid_email_image2);
    subject = '🎉 Pembayaran Reward Selesai';
    html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;max-width:560px;margin:auto;background:#ffffff;padding:0;color:#1e293b">
        <!-- Header Image -->
        <div style="text-align:center">
          <img src="${esc(headerImage)}" alt="Minda Optima" style="width:100%;max-width:560px;display:block">
        </div>

        <!-- Content -->
        <div style="padding:40px 24px">
          <!-- Greeting -->
          <h1 style="font-size:24px;font-weight:700;color:#1e293b;margin:0 0 8px 0;text-align:center">${esc(heading)}</h1>
          <p style="font-size:14px;color:#64748b;margin:0 0 32px 0;text-align:center;line-height:1.6">${esc(subtitle)}</p>

          <!-- Payment Status Box -->
          <div style="background:linear-gradient(135deg,#8b5cf6 0%,#7c3aed 100%);border-radius:12px;padding:24px;margin:32px 0;text-align:center;color:white">
            <p style="font-size:14px;color:rgba(255,255,255,0.9);margin:0 0 12px 0;text-transform:uppercase;font-weight:700;letter-spacing:1px">Status Pembayaran</p>
            <p style="font-size:32px;font-weight:900;margin:0">✓ Dibayar</p>
          </div>

          <!-- Payment Details -->
          <div style="background:#f9fafb;border-radius:8px;padding:20px;margin:32px 0;font-size:14px">
            <div style="display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #e2e8f0">
              <span style="color:#64748b">Jumlah Ganjaran</span>
              <span style="font-weight:700;color:#0D2A5C">RM${esc(row.reward)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #e2e8f0">
              <span style="color:#64748b">Jenis Ganjaran</span>
              <span style="font-weight:700;color:#0D2A5C">${acc}</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding:12px 0">
              <span style="color:#64748b">Tarikh Ditebus</span>
              <span style="font-weight:700;color:#0D2A5C">${new Date().toLocaleDateString('ms-MY')}</span>
            </div>
          </div>

          <!-- Confirmation Info -->
          <div style="background:#fdf4f5;border-left:4px solid #8b5cf6;padding:16px;border-radius:6px;margin:32px 0;font-size:13px;color:#581c87;line-height:1.6">
            <strong style="display:block;margin-bottom:8px">✓ Ganjaran Ditebus</strong>
            Terima kasih kerana menjadi sebahagian daripada komuniti Minda Optima!
          </div>

          <!-- CTA Button -->
          <div style="text-align:center;margin:32px 0">
            <a href="${SITE}/dashboard" style="display:inline-block;padding:14px 32px;border-radius:10px;text-decoration:none;font-weight:700;font-size:15px;background:linear-gradient(135deg,#0D2A5C 0%,#1a3a7a 100%);color:white">Buka Dashboard</a>
          </div>${images}
        </div>

        <!-- Footer -->
        <div style="background:#1a1a1a;color:white;padding:24px;text-align:center;font-size:12px">
          <div style="margin-bottom:12px">
            <a href="https://www.facebook.com/MindaOptimaOfficial" style="color:white;text-decoration:none;margin:0 6px">Facebook</a> •
            <a href="https://www.instagram.com/mindaoptima/" style="color:white;text-decoration:none;margin:0 6px">Instagram</a> •
            <a href="https://www.tiktok.com/@minda_optima" style="color:white;text-decoration:none;margin:0 6px">TikTok</a> •
            <a href="https://www.youtube.com/@mindaoptimahq" style="color:white;text-decoration:none;margin:0 6px">YouTube</a> •
            <a href="https://www.threads.com/@mindaoptima" style="color:white;text-decoration:none;margin:0 6px">Threads</a>
          </div>
          <p style="color:#999;font-size:11px;margin:0">© 2026 Minda Optima</p>
        </div>
      </div>`;
  }

  const sent = await sendEmail(ref.email, subject, html);
  if (!sent.ok) return json(502, { error: sent.error });
  return json(200, { ok: true, to: ref.email });
}

async function getSettings() {
  const res = await sb('settings?select=key,value');
  if (!res.ok) {
    console.error('getSettings error:', res.data);
    return json(502, { error: 'Gagal baca tetapan.' });
  }
  const out = {};
  for (const row of res.data || []) out[row.key] = row.value;
  return json(200, { settings: out });
}

function validateSetting(key, raw) {
  const v = String(raw ?? '').trim();
  if (REQUIRED_IMAGE_SETTINGS.includes(key)) {
    if (!/^https:\/\/\S+$/.test(v)) return { error: 'Link gambar tak sah. Kena mula dengan https://' };
    return { value: v };
  }
  if (OPTIONAL_IMAGE_SETTINGS.includes(key)) {
    if (v && !/^https:\/\/\S+$/.test(v)) return { error: 'Link gambar tak sah. Kena mula dengan https://' };
    return { value: v };
  }
  if (OPTIONAL_URL_SETTINGS.includes(key)) {
    if (v && !/^https:\/\/\S+$/.test(v)) return { error: 'Link tak sah. Kena mula dengan https://' };
    return { value: v };
  }
  if (key === 'promo_enabled' || key === 'community_enabled' || key === 'welcome_audio_enabled') {
    return { value: v === 'true' || v === 'on' || v === '1' ? 'true' : 'false' };
  }
  if (key === 'promo_deadline') {
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return { error: 'Tarikh tamat promo tak sah.' };
    return { value: d.toISOString() };
  }
  if (key === 'reward_before' || key === 'reward_after') {
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1 || n > 10000) return { error: 'Jumlah reward tak sah.' };
    return { value: String(n) };
  }
  if (key === 'support_phone') {
    const d = v.replace(/\D/g, '');
    if (!/^60\d{8,10}$/.test(d)) return { error: 'Nombor sokongan tak sah. Contoh: 60123456789' };
    return { value: d };
  }
  if (key === 'google_sheet_url') {
    if (!v) return { error: 'Link Google Sheet tak boleh kosong.' };
    if (!extractSheetInfo(v)) return { error: 'Link Google Sheet tak sah. Copy terus dari address bar bila sheet tu terbuka.' };
    return { value: v };
  }
  if (key === 'community_link') {
    if (v && !/^https:\/\/\S+$/.test(v)) return { error: 'Link komuniti tak sah. Kena mula dengan https://' };
    return { value: v };
  }
  if (key === 'community_color') {
    if (!COMMUNITY_COLORS.includes(v)) return { error: 'Warna komuniti tak sah.' };
    return { value: v };
  }
  if (key === 'share_message_template') {
    if (!v) return { error: 'Mesej share tak boleh kosong.' };
    if (v.length > TEXT_SETTINGS_MAX[key]) return { error: `Mesej share terlalu panjang (maks ${TEXT_SETTINGS_MAX[key]} aksara).` };
    if (!v.includes('{code}') || !v.includes('{url}')) {
      return { error: 'Mesej share kena ada token {code} dan {url} — jangan buang.' };
    }
    return { value: v };
  }
  const WA_REQUIRED_TOKENS = {
    reward_whatsapp_template_rebat_yuran: ['{name}'],
    reward_whatsapp_template_voucher_buku: ['{name}'],
    reward_whatsapp_template_tng: ['{name}'],
    wa_approved_message: ['{name}', '{reward}'],
    wa_paid_message: ['{name}', '{reward}'],
    wa_support_reply_message: ['{name}', '{problem}'],
  };
  if (key in WA_REQUIRED_TOKENS) {
    if (!v) return { value: v };
    if (v.length > TEXT_SETTINGS_MAX[key]) return { error: `Mesej WhatsApp terlalu panjang (maks ${TEXT_SETTINGS_MAX[key]} aksara).` };
    const missing = WA_REQUIRED_TOKENS[key].filter((t) => !v.includes(t));
    if (missing.length) return { error: `Mesej WhatsApp kena ada token ${missing.join(', ')} — jangan buang.` };
    return { value: v };
  }
  if (key in TEXT_SETTINGS_MAX) {
    if (!v && !OPTIONAL_TEXT_SETTINGS.includes(key)) return { error: 'Medan ini tak boleh kosong.' };
    if (v.length > TEXT_SETTINGS_MAX[key]) return { error: `Teks terlalu panjang (maks ${TEXT_SETTINGS_MAX[key]} aksara).` };
    return { value: v };
  }
  return { error: 'Tetapan tak dikenali.' };
}

async function saveSettings(body) {
  const fields = body.fields ?? {};
  const rows = [];
  for (const key of SETTINGS_KEYS) {
    if (!(key in fields)) continue;
    const { value, error } = validateSetting(key, fields[key]);
    if (error) return json(422, { error });
    rows.push({ key, value });
  }
  if (!rows.length) return json(422, { error: 'Tiada perubahan untuk disimpan.' });

  const up = await sb('settings', { method: 'POST', prefer: 'resolution=merge-duplicates', body: rows });
  if (!up.ok) {
    console.error('saveSettings error:', up.data);
    return json(502, { error: `Gagal simpan tetapan: ${up.data?.message || 'Unknown error'}` });
  }
  return json(200, { ok: true });
}

export default async (req) => {
  try {
    if (req.method !== 'POST') return json(405, { error: 'Kaedah tak dibenarkan.' });

    const missing = [];
    if (!process.env.ADMIN_PASSWORD) missing.push('ADMIN_PASSWORD');
    if (!process.env.SUPABASE_URL) missing.push('SUPABASE_URL');
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) missing.push('SUPABASE_SERVICE_ROLE_KEY');

    if (missing.length > 0) {
      console.error('Env vars missing:', missing);
      return json(500, { error: `Konfigurasi server belum lengkap: ${missing.join(', ')}` });
    }

    let body;
    try {
      body = await req.json();
    } catch (e) {
      console.error('JSON parse error:', e);
      return json(400, { error: 'Data tak sah.' });
    }

    if (typeof body.password !== 'string' || !samePassword(body.password, process.env.ADMIN_PASSWORD)) {
      return json(401, { error: 'Kata laluan salah.' });
    }

    if (body.action === 'list') return await list();
    if (body.action === 'add') return await add(body);
    if (body.action === 'sync-google-sheet') return await syncGoogleSheet();
    if (body.action === 'get-leads') return await getLeads();
    if (body.action === 'status') return await setStatus(body);
    if (body.action === 'sessions') return await setSessions(body);
    if (body.action === 'verify-referrer') return await verifyReferrer(body);
    if (body.action === 'reject-referrer') return await rejectReferrer(body);
    if (body.action === 'redeem-reward') return await redeemReward(body);
    if (body.action === 'change-reward-type') return await changeRewardType(body);
    if (body.action === 'publish-reward') return await publishReward(body);
    if (body.action === 'send-reward-email') return await sendRewardEmail(body);
    if (body.action === 'edit-referrer') return await editReferrer(body);
    if (body.action === 'change-referrer-code') return await changeReferrerCode(body);
    if (body.action === 'edit-referee') return await editReferee(body);
    if (body.action === 'delete-referral') return await deleteReferral(body);
    if (body.action === 'delete-referrer') return await deleteReferrer(body);
    if (body.action === 'resend-otp') return await resendOtp(body);
    if (body.action === 'resend-welcome') return await resendWelcome(body);
    if (body.action === 'mark-support-handled') return await markSupportHandled(body);
    if (body.action === 'get-screenshot-url') return await getScreenshotUrl(body);
    if (body.action === 'notify-email') return await notifyEmail(body);
    if (body.action === 'add-material') return await addMaterial(body);
    if (body.action === 'delete-material') return await deleteMaterial(body);
    if (body.action === 'add-info') return await addInfo(body);
    if (body.action === 'edit-info') return await editInfo(body);
    if (body.action === 'edit-material') return await editMaterial(body);
    if (body.action === 'delete-info') return await deleteInfo(body);
    if (body.action === 'get-settings') return await getSettings();
    if (body.action === 'save-settings') return await saveSettings(body);
    return json(400, { error: 'Tindakan tak dikenali.' });
  } catch (e) {
    console.error('Unhandled error:', e);
    return json(500, { error: `Ralat pelayan: ${e.message}` });
  }
};
