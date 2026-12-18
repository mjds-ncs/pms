/**
 * PROPERTY MANAGEMENT SYSTEM - Google Apps Script API (READ-ONLY)
 *
 * Script Properties (Project Settings > Script Properties):
 *   SPREADSHEET_ID   (required) ID of the Google Spreadsheet
 *   API_SECRET       (required) Shared secret, must match API_SECRET in .env.local / Vercel
 *   EXCLUDED_SHEETS  (optional) Comma-separated worksheet names to skip, e.g. "UPDATED"
 *
 * This script never writes, updates, or deletes spreadsheet data.
 */

// Header aliases (lowercase, whitespace-collapsed). Matching is done on header text first.
var FIELD_ALIASES = {
  department: ['department'],
  personInCharge: ['person in charged', 'person in charge', 'pic'],
  assetCategory: ['asset category', 'category'],
  item: ['item', 'item name'],
  brandModel: ['brand/model', 'brand / model', 'brand model', 'brand'],
  description: ['description'],
  itemCode: ['item code', 'code'],
  goodPct: ['good (%)', 'good %'],
  good: ['good'],
  forRepairPct: ['for repair (%)', 'for repair %'],
  forRepair: ['for repair'],
  missingPct: ['missing (%)', 'missing %'],
  missing: ['missing'],
  damagedPct: ['damaged/to condemn (%)', 'damaged (%)'],
  damaged: ['damaged/to condemn', 'damaged to condemn', 'damaged'],
  totalPct: ['total quantity (%)', 'total qty (%)'],
  totalQty: ['total quantity', 'total qty'],
  unitCost: ['unit cost'],
  totalCost: ['total cost'],
  dateLedger: ['date ledger', 'ledger date'],
  datePurchased: ['date purchased', 'purchase date'],
  requestor: ['requestor', 'requester'],
  remarks: ['remarks', 'remark'],
  verification: ['verification status', 'verification'],
  qrLink: ['qr link', 'qr code', 'qr']
};

// Fallback column positions (0-based) from the reference layout A..Y.
// Used only for a field whose header text was not recognized.
var FALLBACK_INDEX = {
  department: 0, personInCharge: 1, assetCategory: 2, item: 3, brandModel: 4,
  description: 5, itemCode: 6, goodPct: 7, good: 8, forRepairPct: 9, forRepair: 10,
  missingPct: 11, missing: 12, damagedPct: 13, damaged: 14, totalPct: 15, totalQty: 16,
  unitCost: 17, totalCost: 18, dateLedger: 19, datePurchased: 20, requestor: 21,
  remarks: 22, verification: 23, qrLink: 24
};

var MIN_HEADER_HITS = 3;      // a row must match at least this many headers to count as the header row
var HEADER_SEARCH_ROWS = 10;  // header row is searched within the first N rows

/* ------------------------------ Entry points ------------------------------ */

function doGet(e) { return handleRequest_(e); }
function doPost(e) { return handleRequest_(e); }

function handleRequest_(e) {
  try {
    var p = (e && e.parameter) || {};
    if (!isAuthorized_(p.secret)) {
      return json_(false, 'Unauthorized', []);
    }
    switch (p.action) {
      case 'getDepartments':
        return json_(true, 'Departments retrieved', getDepartments_());
      case 'getDashboardStats':
        return json_(true, 'Dashboard statistics retrieved', getDashboardStats_());
      case 'getDepartmentRecords':
        return json_(true, 'Records retrieved successfully', getDepartmentRecords_(p.department));
      case 'getInventoryDetails':
        return json_(true, 'Record retrieved successfully', getInventoryDetails_(p.id));
      case 'searchInventory':
        return json_(true, 'Search complete', searchInventory_(p.q, Number(p.limit) || 200));
      default:
        return json_(false, 'Unknown action', []);
    }
  } catch (err) {
    console.error('API error: ' + (err && err.message));
    return json_(false, 'Unable to retrieve records', []);
  }
}

function json_(success, message, data) {
  return ContentService.createTextOutput(JSON.stringify({
    success: success, message: message, data: data
  })).setMimeType(ContentService.MimeType.JSON);
}

function isAuthorized_(secret) {
  var expected = PropertiesService.getScriptProperties().getProperty('API_SECRET');
  return !!expected && secret === expected;
}

/* ------------------------------ Spreadsheet access ------------------------------ */

function getSpreadsheet_() {
  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('SPREADSHEET_ID is not configured');
  return SpreadsheetApp.openById(id);
}

function getExcludedSheets_() {
  var raw = PropertiesService.getScriptProperties().getProperty('EXCLUDED_SHEETS') || '';
  return raw.split(',').map(function (s) { return s.trim().toUpperCase(); }).filter(String);
}

// Reads every visible worksheet once per request. Nothing is written.
function loadAllSheets_() {
  var excluded = getExcludedSheets_();
  return getSpreadsheet_().getSheets()
    .filter(function (s) { return !s.isSheetHidden(); })
    .filter(function (s) { return excluded.indexOf(s.getName().trim().toUpperCase()) === -1; })
    .map(parseSheet_);
}

/* ------------------------------ Parsing ------------------------------ */

function normalize_(v) {
  return String(v === null || v === undefined ? '' : v).replace(/\s+/g, ' ').trim().toLowerCase();
}

function matchField_(header) {
  if (!header) return null;
  for (var key in FIELD_ALIASES) {
    if (FIELD_ALIASES[key].indexOf(header) !== -1) return key;
  }
  return null;
}

function findHeaderRow_(values) {
  var limit = Math.min(values.length, HEADER_SEARCH_ROWS);
  for (var r = 0; r < limit; r++) {
    var hits = 0;
    for (var c = 0; c < values[r].length; c++) {
      if (matchField_(normalize_(values[r][c]))) hits++;
    }
    if (hits >= MIN_HEADER_HITS) return r;
  }
  return -1;
}

function buildColumnMap_(headerRow) {
  var map = {};
  for (var i = 0; i < headerRow.length; i++) {
    var key = matchField_(normalize_(headerRow[i]));
    if (key && map[key] === undefined) map[key] = i;
  }
  for (var k in FALLBACK_INDEX) {
    if (map[k] === undefined) map[k] = FALLBACK_INDEX[k];
  }
  return map;
}

function parseSheet_(sheet) {
  var name = sheet.getName();
  var result = { name: name, hasHeader: false, records: [] };
  var values = sheet.getDataRange().getValues();
  if (values.length === 0) return result;

  var headerIndex = findHeaderRow_(values);
  if (headerIndex === -1) return result;

  result.hasHeader = true;
  var map = buildColumnMap_(values[headerIndex]);

  for (var r = headerIndex + 1; r < values.length; r++) {
    var row = values[r];
    var blank = true;
    for (var c = 0; c < row.length; c++) {
      if (String(row[c]).trim() !== '') { blank = false; break; }
    }
    if (blank) continue;

    var record = buildRecord_(row, map, name, r + 1);
    if (record) result.records.push(record);
  }
  return result;
}

function buildRecord_(row, map, sheetName, rowNumber) {
  function cell(key) {
    var i = map[key];
    return i < row.length ? row[i] : '';
  }

  var rec = {
    id: sheetName + '::' + rowNumber,
    department: sheetName,
    sheetRow: rowNumber,
    personInCharge: toText_(cell('personInCharge')),
    assetCategory: toText_(cell('assetCategory')),
    item: toText_(cell('item')),
    brandModel: toText_(cell('brandModel')),
    description: toText_(cell('description')),
    itemCode: toText_(cell('itemCode')),
    goodPct: toRaw_(cell('goodPct')),
    good: toQty_(cell('good')),
    forRepairPct: toRaw_(cell('forRepairPct')),
    forRepair: toQty_(cell('forRepair')),
    missingPct: toRaw_(cell('missingPct')),
    missing: toQty_(cell('missing')),
    damagedPct: toRaw_(cell('damagedPct')),
    damaged: toQty_(cell('damaged')),
    totalPct: toRaw_(cell('totalPct')),
    totalQty: toQty_(cell('totalQty')),
    unitCost: toMoney_(cell('unitCost')),
    totalCost: toMoney_(cell('totalCost')),
    dateLedger: toDate_(cell('dateLedger')),
    datePurchased: toDate_(cell('datePurchased')),
    requestor: toText_(cell('requestor')),
    remarks: toText_(cell('remarks')),
    verification: toText_(cell('verification')),
    qrLink: toHttpLink_(cell('qrLink'))
  };

  rec.isVerified = isVerified_(rec.verification);

  // A row is an inventory record only if it carries something meaningful.
  var meaningful = rec.item || rec.itemCode || rec.description || rec.totalQty;
  return meaningful ? rec : null;
}

/* ------------------------------ Value normalizers ------------------------------ */

function toText_(v) {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return toDate_(v);
  var s = String(v).trim();
  return s === '' ? null : s;
}

function toRaw_(v) {
  if (typeof v === 'number') return v;
  return toText_(v);
}

function toQty_(v) {
  if (typeof v === 'number') return v;
  var s = String(v === null || v === undefined ? '' : v).replace(/[,\s]/g, '');
  if (s === '') return null;
  var n = parseFloat(s);
  return isNaN(n) ? null : n;
}

function toMoney_(v) {
  if (typeof v === 'number') return v;
  var s = String(v === null || v === undefined ? '' : v).replace(/[₱,\s]/g, '');
  if (s === '') return null;
  var n = parseFloat(s);
  return isNaN(n) ? null : n;
}

function toDate_(v) {
  if (v instanceof Date) {
    return Utilities.formatDate(v, Session.getScriptTimeZone() || 'Asia/Manila', 'yyyy-MM-dd');
  }
  return toText_(v);
}

function toHttpLink_(v) {
  var s = toText_(v);
  return s && /^https?:\/\//i.test(s) ? s : null;
}

function isVerified_(status) {
  var s = normalize_(status);
  if (!s) return false;
  if (/not|unverified|pending|unchecked/.test(s)) return false;
  return /verified|yes|done|complete|checked/.test(s);
}

/* ------------------------------ Actions ------------------------------ */

function summarize_(sheet) {
  var s = {
    name: sheet.name,
    hasHeader: sheet.hasHeader,
    recordCount: sheet.records.length,
    totalQuantity: 0, good: 0, forRepair: 0, missing: 0, damaged: 0,
    verifiedCount: 0, totalCost: 0
  };
  sheet.records.forEach(function (r) {
    s.totalQuantity += r.totalQty || 0;
    s.good += r.good || 0;
    s.forRepair += r.forRepair || 0;
    s.missing += r.missing || 0;
    s.damaged += r.damaged || 0;
    s.totalCost += r.totalCost || 0;
    if (r.isVerified) s.verifiedCount++;
  });
  return s;
}

function getDepartments_() {
  return loadAllSheets_().map(summarize_);
}

function getDashboardStats_() {
  var stats = {
    totalDepartments: 0, totalRecords: 0, totalQuantity: 0, totalGood: 0,
    totalForRepair: 0, totalMissing: 0, totalDamaged: 0, totalVerified: 0, totalCost: 0
  };
  loadAllSheets_().forEach(function (sheet) {
    var s = summarize_(sheet);
    if (sheet.hasHeader) stats.totalDepartments++;
    stats.totalRecords += s.recordCount;
    stats.totalQuantity += s.totalQuantity;
    stats.totalGood += s.good;
    stats.totalForRepair += s.forRepair;
    stats.totalMissing += s.missing;
    stats.totalDamaged += s.damaged;
    stats.totalVerified += s.verifiedCount;
    stats.totalCost += s.totalCost;
  });
  return stats;
}

function getDepartmentRecords_(department) {
  var name = normalize_(department);
  if (!name) throw new Error('Department is required');
  var match = loadAllSheets_().filter(function (s) { return normalize_(s.name) === name; })[0];
  if (!match) throw new Error('Department not found');
  return match.records;
}

function getInventoryDetails_(id) {
  var m = /^(.+)::(\d+)$/.exec(String(id || ''));
  if (!m) throw new Error('Invalid record id');
  var sheet = loadAllSheets_().filter(function (s) { return s.name === m[1]; })[0];
  if (!sheet) throw new Error('Department not found');
  var record = sheet.records.filter(function (r) { return r.id === id; })[0];
  if (!record) throw new Error('Record not found');
  return record;
}

function searchInventory_(query, limit) {
  var term = normalize_(query);
  if (term.length < 2) throw new Error('Search term must be at least 2 characters');
  var results = [];
  loadAllSheets_().forEach(function (sheet) {
    sheet.records.forEach(function (r) {
      if (results.length >= limit) return;
      var haystack = [r.itemCode, r.description, r.item, r.brandModel, r.department, r.personInCharge];
      for (var i = 0; i < haystack.length; i++) {
        if (haystack[i] && String(haystack[i]).toLowerCase().indexOf(term) !== -1) {
          results.push(r);
          return;
        }
      }
    });
  });
  return results;
}
