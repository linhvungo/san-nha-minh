import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

function createGasMockEnv() {
  const sheetsMap = new Map<string, any[][]>();
  const cacheStore = new Map<string, string>();
  let uuidCounter = 0;

  function makeRange(grid: any[][], row: number, col: number, numRows: number, numCols: number) {
    return {
      getValues() {
        const out: any[][] = [];
        for (let r = 0; r < numRows; r++) {
          const srcRow = grid[row - 1 + r] || [];
          const copy: any[] = [];
          for (let c = 0; c < numCols; c++) {
            const val = srcRow[col - 1 + c];
            copy.push(val === undefined ? '' : val);
          }
          out.push(copy);
        }
        return out;
      },
      setValues(vals: any[][]) {
        for (let r = 0; r < vals.length; r++) {
          const tr = row - 1 + r;
          while (grid.length <= tr) grid.push([]);
          for (let c = 0; c < vals[r].length; c++) {
            let v = vals[r][c];
            // Emulate Google Sheets stripping leading text apostrophe
            if (typeof v === 'string' && v.startsWith("'")) v = v.slice(1);
            grid[tr][col - 1 + c] = v;
          }
        }
        return this;
      },
      setBackground() { return this; },
      setFontColor() { return this; },
      setFontWeight() { return this; },
      setFontSize() { return this; },
      setVerticalAlignment() { return this; }
    };
  }

  function makeSheet(name: string) {
    if (!sheetsMap.has(name)) sheetsMap.set(name, []);
    const grid = sheetsMap.get(name)!;
    return {
      _grid: grid,
      getName: () => name,
      getLastRow: () => grid.length,
      getLastColumn: () => grid.reduce((m, r) => Math.max(m, r.length), 0),
      getRange: (row: number, col: number, numRows = 1, numCols = 1) => makeRange(grid, row, col, numRows, numCols),
      appendRow(rowVals: any[]) {
        grid.push(rowVals.map((v) => (typeof v === 'string' && v.startsWith("'") ? v.slice(1) : v)));
      },
      deleteRow(rowIndex: number) {
        grid.splice(rowIndex - 1, 1);
      },
      insertColumnBefore(colIndex: number) {
        for (const r of grid) {
          r.splice(colIndex - 1, 0, '');
        }
      },
      setFrozenRows() {},
      setRowHeight() {}
    };
  }

  const ss = {
    getSheetByName: (name: string) => (sheetsMap.has(name) ? makeSheet(name) : null),
    insertSheet: (name: string) => makeSheet(name),
    getSheets: () => Array.from(sheetsMap.keys()).map((n) => makeSheet(n)),
    deleteSheet: (sh: any) => sheetsMap.delete(sh.getName())
  };

  let lockHeld = false;
  const context: Record<string, any> = {
    console,
    Date,
    Math,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    RegExp,
    Error,
    isNaN,
    encodeURIComponent,
    decodeURIComponent,
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ss,
      getUi: () => ({ createMenu: () => ({ addItem: () => ({ addItem: () => ({ addToUi() {} }) }) }) })
    },
    LockService: {
      getScriptLock: () => ({
        tryLock: () => {
          if (lockHeld) return false;
          lockHeld = true;
          return true;
        },
        waitLock: () => {
          lockHeld = true;
        },
        releaseLock: () => {
          lockHeld = false;
        }
      })
    },
    CacheService: {
      getScriptCache: () => ({
        get: (k: string) => cacheStore.get(k) ?? null,
        put: (k: string, v: string) => { cacheStore.set(k, String(v)); },
        remove: (k: string) => { cacheStore.delete(k); },
        removeAll: (keys: string[]) => { keys.forEach((k) => cacheStore.delete(k)); }
      })
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF_8' },
      getUuid: () => crypto.randomUUID(),
      computeDigest: (_alg: string, input: string) => {
        const buf = crypto.createHash('sha256').update(input, 'utf8').digest();
        return Array.from(buf).map((b) => (b > 127 ? b - 256 : b));
      },
      formatDate: (d: Date, _tz: string, pattern: string) => {
        const pad = (n: number) => (n < 10 ? '0' + n : String(n));
        const yyyy = String(d.getFullYear());
        const yy = yyyy.slice(-2);
        const MM = pad(d.getMonth() + 1);
        const dd = pad(d.getDate());
        const HH = pad(d.getHours());
        const mm = pad(d.getMinutes());
        const ss = pad(d.getSeconds());
        return pattern
          .replace('yyyy', yyyy)
          .replace('yy', yy)
          .replace('MM', MM)
          .replace('dd', dd)
          .replace('HH', HH)
          .replace('mm', mm)
          .replace('ss', ss);
      }
    },
    HtmlService: {
      XFrameOptionsMode: { ALLOWALL: 'ALLOWALL' },
      createTemplateFromFile: () => ({
        evaluate: () => ({
          setTitle() { return this; },
          setXFrameOptionsMode() { return this; },
          addMetaTag() { return this; }
        })
      }),
      createHtmlOutputFromFile: () => ({ getContent: () => '' })
    }
  };

  vm.createContext(context);
  const gasFiles = [
    'DbHelper.gs',
    'Code.gs',
    'AuthService.gs',
    'BookingService.gs',
    'MatchmakingService.gs',
    'PosInventoryService.gs',
    'CustomerFinanceService.gs'
  ];
  for (const file of gasFiles) {
    const code = fs.readFileSync(path.resolve('gas-app', file), 'utf8');
    vm.runInContext(code, context, { filename: file });
  }

  return { ctx: context, ss, sheetsMap, cacheStore };
}

test('appsscript.json and scripts.html are syntactically valid', () => {
  const manifest = JSON.parse(fs.readFileSync(path.resolve('gas-app/appsscript.json'), 'utf8'));
  assert.equal(manifest.timeZone, 'Asia/Ho_Chi_Minh');
  assert.equal(manifest.runtimeVersion, 'V8');
  assert.equal(manifest.webapp.executeAs, 'USER_DEPLOYING');

  const scriptsHtml = fs.readFileSync(path.resolve('gas-app/scripts.html'), 'utf8');
  const match = scriptsHtml.match(/<script>([\s\S]*)<\/script>/);
  assert.ok(match, 'scripts.html must contain a <script> tag');
  assert.doesNotThrow(() => new vm.Script(match[1], { filename: 'scripts.html' }));

  const indexHtml = fs.readFileSync(path.resolve('gas-app/index.html'), 'utf8');
  assert.ok(indexHtml.includes("include('styles')"));
  assert.ok(indexHtml.includes("include('scripts')"));
});

test('setupDatabase creates all 10 sheets with exact sample records', () => {
  const { ctx, sheetsMap } = createGasMockEnv();
  const res = ctx.setupDatabase();
  assert.equal(res.ok, true);
  assert.equal(sheetsMap.size, 10);
  assert.equal(ctx.readAllRows_('Courts').length, 6);
  assert.equal(ctx.readAllRows_('Users').length, 2);
  assert.equal(ctx.readAllRows_('Inventory').length, 8);
  assert.equal(ctx.readAllRows_('Customers').length, 6);
  assert.ok(ctx.readAllRows_('Pricing').length >= 12);
});

test('Auth & strict RBAC block STAFF and revoke locked accounts immediately', () => {
  const { ctx } = createGasMockEnv();
  ctx.setupDatabase();

  const badLogin = ctx.apiDispatcher('login', { username: 'admin', password: 'wrong' }, '');
  assert.equal(badLogin.ok, false);

  const ownerLogin = ctx.apiDispatcher('login', { username: 'admin', password: '123456' }, '');
  assert.equal(ownerLogin.ok, true);
  const ownerToken = ownerLogin.data.token;

  const staffLogin = ctx.apiDispatcher('login', { username: 'staff', password: '123456' }, '');
  assert.equal(staffLogin.ok, true);
  const staffToken = staffLogin.data.token;

  // STAFF blocked from every OWNER-only action
  for (const restricted of ['getTransactions', 'deleteTransaction', 'createExpense', 'getReports', 'updateSettings', 'manageUsers', 'getCostPrice']) {
    const res = ctx.apiDispatcher(restricted, {}, staffToken);
    assert.equal(res.ok, false, `Expected ${restricted} to reject STAFF`);
    assert.equal(res.code, 'FORBIDDEN');
  }

  // cost_price stripped for STAFF
  const staffInv = ctx.apiDispatcher('getInventory', {}, staffToken);
  assert.equal(staffInv.ok, true);
  assert.equal('cost_price' in staffInv.data[0], false);

  const ownerInv = ctx.apiDispatcher('getInventory', {}, ownerToken);
  assert.equal(ownerInv.ok, true);
  assert.equal('cost_price' in ownerInv.data[0], true);

  // Locking STAFF immediately invalidates active session token
  const lockRes = ctx.apiDispatcher('manageUsers', {
    subAction: 'update',
    user_id: staffLogin.data.user.user_id,
    is_active: false
  }, ownerToken);
  assert.equal(lockRes.ok, true);

  const afterLock = ctx.apiDispatcher('getCourtMap', {}, staffToken);
  assert.equal(afterLock.ok, false);
  assert.equal(afterLock.code, 'FORBIDDEN');
});

test('Header mapping survives inserted custom columns without shifting data', () => {
  const { ctx, ss } = createGasMockEnv();
  ctx.setupDatabase();
  const ownerLogin = ctx.apiDispatcher('login', { username: 'admin', password: '123456' }, '');
  const token = ownerLogin.data.token;

  // Insert 2 arbitrary custom columns at position 1 and position 5 in Bookings!
  const bkSheet = ss.getSheetByName('Bookings')!;
  bkSheet.insertColumnBefore(1);
  bkSheet.getRange(1, 1, 1, 1).setValues([['custom_prefix']]);
  bkSheet.insertColumnBefore(5);
  bkSheet.getRange(1, 5, 1, 1).setValues([['owner_secret_tag']]);

  const created = ctx.apiDispatcher('createBooking', {
    court_id: 'C3',
    play_date: '2026-12-30',
    start_time: '16:30',
    end_time: '18:00',
    customer_name: 'Anh Minh Header',
    customer_phone: '0909888777',
    deposit_amount: 50000,
    deposit_method: 'CASH'
  }, token);
  assert.equal(created.ok, true);
  // 30m @ 70k (35k) + 60m @ 120k (120k) = 155,000
  assert.equal(created.data.booking.court_fee, 155000);
  assert.equal(created.data.booking.debt_amount, 105000);

  // Set custom value in owner column and update booking -> custom column must stay intact
  const rows = ctx.readAllRows_('Bookings');
  const target = rows.find((r: any) => r.booking_id === created.data.booking.booking_id);
  bkSheet.getRange(target._rowIndex, 1, 1, 1).setValues([['KEEP-ME']]);

  const upd = ctx.apiDispatcher('updateBooking', {
    booking_id: created.data.booking.booking_id,
    note: 'Ghi chú mới'
  }, token);
  assert.equal(upd.ok, true);
  assert.equal(bkSheet.getRange(target._rowIndex, 1, 1, 1).getValues()[0][0], 'KEEP-ME');
  assert.equal(upd.data.booking.note, 'Ghi chú mới');
});

test('calculateCourtFee handles cross-peak, weekend, holiday surcharge, fixed discount, and historical immutability', () => {
  const { ctx } = createGasMockEnv();
  ctx.setupDatabase();
  const ownerToken = ctx.apiDispatcher('login', { username: 'admin', password: '123456' }, '').data.token;

  // 2026-12-30 is Wednesday (WEEKDAY): 16:30-18:00 => 35k + 120k = 155k
  const wd = ctx.calculateCourtFee_('BADMINTON', '2026-12-30', '16:30', '18:00', 'SINGLE', '');
  assert.equal(wd.day_type, 'WEEKDAY');
  assert.equal(wd.court_fee, 155000);

  // Fixed discount 10%: raw 155k, discount round(15.5k)=16k => 139k (receipt math exact)
  const wdFixed = ctx.calculateCourtFee_('BADMINTON', '2026-12-30', '16:30', '18:00', 'FIXED', '');
  assert.equal(wdFixed.fixed_discount, 16000);
  assert.equal(wdFixed.court_fee, 139000);

  // Holiday 2026-01-01 (Thu): +20% on 120k/h for 1h = 144k
  const hol = ctx.calculateCourtFee_('BADMINTON', '2026-01-01', '18:00', '19:00', 'SINGLE', '');
  assert.equal(hol.is_holiday, true);
  assert.equal(hol.court_fee, 144000);

  // Weekend 2026-12-27 (Sunday): 17:00-19:00 = 2 * 130k = 260k
  const we = ctx.calculateCourtFee_('BADMINTON', '2026-12-27', '17:00', '19:00', 'SINGLE', '');
  assert.equal(we.day_type, 'WEEKEND');
  assert.equal(we.court_fee, 260000);

  // Book -> update Pricing rule -> old booking fee must remain immutable!
  const bk = ctx.apiDispatcher('createBooking', {
    court_id: 'C1', play_date: '2026-12-30', start_time: '10:00', end_time: '11:00', customer_name: 'Lịch sử Giá'
  }, ownerToken);
  assert.equal(bk.ok, true);
  assert.equal(bk.data.booking.court_fee, 70000);

  ctx.apiDispatcher('savePricingRule', {
    rule_id: 'P_BM_WD_1', sport_type: 'BADMINTON', day_type: 'WEEKDAY',
    start_time: '05:00', end_time: '17:00', price_per_hour: 95000, is_peak: false
  }, ownerToken);

  const oldDetail = ctx.apiDispatcher('getBookingDetail', { bookingId: bk.data.booking.booking_id }, ownerToken);
  assert.equal(oldDetail.data.booking.court_fee, 70000);

  const newFee = ctx.calculateCourtFee_('BADMINTON', '2026-12-30', '10:00', '11:00', 'SINGLE', '');
  assert.equal(newFee.court_fee, 95000);
});

test('Overlap conflict guard and recurring weekly booking dryRun + skip dates + single cancel', () => {
  const { ctx } = createGasMockEnv();
  ctx.setupDatabase();
  const token = ctx.apiDispatcher('login', { username: 'admin', password: '123456' }, '').data.token;

  // Create blocker on Tuesday 2026-12-29 at 18:00-19:00 on C3
  const first = ctx.apiDispatcher('createBooking', {
    court_id: 'C3', play_date: '2026-12-29', start_time: '18:00', end_time: '19:00', customer_name: 'Khách Chặn'
  }, token);
  assert.equal(first.ok, true);

  // Overlapping booking must be rejected
  const dup = ctx.apiDispatcher('createBooking', {
    court_id: 'C3', play_date: '2026-12-29', start_time: '18:30', end_time: '20:00', customer_name: 'Khách Trùng'
  }, token);
  assert.equal(dup.ok, false);
  assert.match(dup.error, /Sân đã có người đặt/);

  // extendBooking30 blocked when next 30m slot is occupied
  const blocker = ctx.apiDispatcher('createBooking', {
    court_id: 'C3', play_date: '2026-12-29', start_time: '19:00', end_time: '20:00', customer_name: 'Khách Tiếp Theo'
  }, token);
  assert.equal(blocker.ok, true);
  const extBlocked = ctx.apiDispatcher('extendBooking30', { bookingId: first.data.booking.booking_id }, token);
  assert.equal(extBlocked.ok, false);
  assert.match(extBlocked.error, /Sân đã có người đặt/);

  // Recurring Tue (2) & Thu (4) for 2 weeks from 2026-12-29: 4 candidates, 1 skipped (2026-12-29)
  const preview = ctx.apiDispatcher('createRecurringBookings', {
    court_id: 'C3', start_date: '2026-12-29', days_of_week: [2, 4], num_weeks: 2,
    start_time: '18:00', duration_hours: 2, customer_name: 'CLB Cố Định', dryRun: true
  }, token);
  assert.equal(preview.ok, true);
  assert.equal(preview.data.validCount, 3);
  assert.equal(preview.data.skippedCount, 1);
  assert.equal(preview.data.skippedDates[0].date, '2026-12-29');

  const created = ctx.apiDispatcher('createRecurringBookings', {
    court_id: 'C3', start_date: '2026-12-29', days_of_week: [2, 4], num_weeks: 2,
    start_time: '18:00', duration_hours: 2, customer_name: 'CLB Cố Định', dryRun: false
  }, token);
  assert.equal(created.ok, true);
  assert.equal(created.data.createdCount, 3);

  // Cancel 1 booking in the series -> remaining 2 stay BOOKED
  const seriesRows = ctx.readAllRows_('Bookings').filter((b: any) => b.series_id === created.data.series_id);
  assert.equal(seriesRows.length, 3);
  ctx.apiDispatcher('cancelBooking', { bookingId: seriesRows[0].booking_id }, token);
  const afterCancel = ctx.readAllRows_('Bookings').filter((b: any) => b.series_id === created.data.series_id && b.status !== 'CANCELLED');
  assert.equal(afterCancel.length, 2);
});

test('FIFO debt settlement, POS stock deduction, transaction rollback, and reports KPI', () => {
  const { ctx } = createGasMockEnv();
  ctx.setupDatabase();
  const token = ctx.apiDispatcher('login', { username: 'admin', password: '123456' }, '').data.token;

  // Create 2 unpaid bookings on weekdays (2026-12-21 Mon & 2026-12-22 Tue: 2h * 70k = 140k each)
  const bOld = ctx.apiDispatcher('createBooking', {
    court_id: 'C1', play_date: '2026-12-21', start_time: '08:00', end_time: '10:00',
    customer_name: 'Chú Năm FIFO', customer_phone: '0901234999'
  }, token);
  const bNew = ctx.apiDispatcher('createBooking', {
    court_id: 'C1', play_date: '2026-12-22', start_time: '08:00', end_time: '10:00',
    customer_name: 'Chú Năm FIFO', customer_phone: '0901234999'
  }, token);
  assert.equal(bOld.data.booking.debt_amount, 140000);
  assert.equal(bNew.data.booking.debt_amount, 140000);

  // Collect 160k -> bOld becomes PAID (0 debt), bNew becomes PARTIAL (120k debt)
  const fifo = ctx.apiDispatcher('collectCustomerDebt', {
    customer_id: bOld.data.booking.customer_id,
    pay_amount: 160000,
    payment_method: 'TRANSFER'
  }, token);
  assert.equal(fifo.ok, true);
  assert.equal(fifo.data.remaining_debt, 120000);
  assert.equal(fifo.data.settled_bookings[0].booking_id, bOld.data.booking.booking_id);
  assert.equal(fifo.data.settled_bookings[0].payment_status, 'PAID');
  assert.equal(fifo.data.settled_bookings[1].booking_id, bNew.data.booking.booking_id);
  assert.equal(fifo.data.settled_bookings[1].payment_status, 'PARTIAL');

  // POS retail deducts SALE stock and writes RETAIL_POS income
  const aquaBefore = ctx.readAllRows_('Inventory').find((i: any) => i.item_id === 'I_AQUA').stock_qty;
  const retail = ctx.apiDispatcher('createRetailOrder', {
    items: [{ item_id: 'I_AQUA', qty: 3 }],
    paymentMethod: 'CASH'
  }, token);
  assert.equal(retail.ok, true);
  assert.equal(retail.data.total, 30000);
  const aquaAfter = ctx.readAllRows_('Inventory').find((i: any) => i.item_id === 'I_AQUA').stock_qty;
  assert.equal(aquaAfter, aquaBefore - 3);

  // Import stock increments qty and writes EXPENSE
  const imp = ctx.apiDispatcher('importStock', {
    item_id: 'I_AQUA', qty: 10, unit_cost: 4500, record_expense: true, payment_method: 'CASH'
  }, token);
  assert.equal(imp.ok, true);
  assert.equal(imp.data.expense_amount, 45000);
  assert.equal(imp.data.item.stock_qty, aquaAfter + 10);

  // Delete COURT_PAYMENT transaction rolls back booking debt
  const checkout = ctx.apiDispatcher('checkoutBooking', {
    booking_id: bNew.data.booking.booking_id, pay_amount: 120000, payment_method: 'CASH', complete_court: true
  }, token);
  assert.equal(checkout.data.remaining_debt, 0);
  const txRow = ctx.readAllRows_('Transactions').find((t: any) => t.ref_id === bNew.data.booking.booking_id && t.category === 'COURT_PAYMENT');
  assert.ok(txRow);
  const delRes = ctx.apiDispatcher('deleteTransaction', { txId: txRow.tx_id }, token);
  assert.equal(delRes.ok, true);
  const bNewAfter = ctx.findRowByKey_('Bookings', 'booking_id', bNew.data.booking.booking_id);
  assert.equal(bNewAfter.debt_amount, 120000);
  assert.equal(bNewAfter.payment_status, 'PARTIAL');

  // Reports endpoint returns KPIs, weekly bar, court doughnut, and heatmap
  const rep = ctx.apiDispatcher('getReports', {
    startDate: '2026-12-01', endDate: '2026-12-31', sportType: 'ALL'
  }, token);
  assert.equal(rep.ok, true);
  assert.ok(rep.data.kpis.total_revenue > 0);
  assert.ok(rep.data.kpis.occupancy_pct >= 0 && rep.data.kpis.occupancy_pct <= 100);
  assert.equal(rep.data.heatmap.days.length, 7);
});

test('Matchmaking workflow transitions OPEN -> FULL and blocks double payment', () => {
  const { ctx } = createGasMockEnv();
  ctx.setupDatabase();
  const token = ctx.apiDispatcher('login', { username: 'staff', password: '123456' }, '').data.token;

  const created = ctx.apiDispatcher('createMatchmaking', {
    court_id: 'C2', play_date: '2026-12-30', start_time: '18:00', end_time: '20:00',
    skill_level: 'Newbie', needed_players: 2, fee_per_player: 60000
  }, token);
  assert.equal(created.ok, true);
  assert.equal(created.data.status, 'OPEN');

  const p1 = ctx.apiDispatcher('addMatchParticipant', {
    match_id: created.data.match_id, name: 'An', phone: '0901000111'
  }, token);
  assert.equal(p1.data.status, 'OPEN');

  const p2 = ctx.apiDispatcher('addMatchParticipant', {
    match_id: created.data.match_id, name: 'Bình', phone: '0901000222'
  }, token);
  assert.equal(p2.data.status, 'FULL');

  const pid = p2.data.participants[0].id;
  const paid = ctx.apiDispatcher('payMatchParticipant', {
    matchId: created.data.match_id, participantId: pid, method: 'TRANSFER'
  }, token);
  assert.equal(paid.ok, true);
  assert.equal(paid.data.paid_count, 1);

  const dupPay = ctx.apiDispatcher('payMatchParticipant', {
    matchId: created.data.match_id, participantId: pid, method: 'CASH'
  }, token);
  assert.equal(dupPay.ok, false);
});

test('Checking out a booking (COMPLETED) releases the court for new bookings', () => {
  const { ctx } = createGasMockEnv();
  ctx.setupDatabase();
  const token = ctx.apiDispatcher('login', { username: 'admin', password: '123456' }, '').data.token;

  // Create & check in booking on C1 from 19:00-21:00
  const created = ctx.apiDispatcher('createBooking', {
    court_id: 'C1', play_date: '2026-12-31', start_time: '19:00', end_time: '21:00',
    customer_name: 'Khách Về Sớm', check_in_now: true
  }, token);
  assert.equal(created.ok, true);

  // While PLAYING, 20:30-21:30 must show unavailable
  const availBefore = ctx.apiDispatcher('checkCourtAvailability', {
    playDate: '2026-12-31', startTime: '20:30', endTime: '21:30'
  }, token);
  const c1Before = availBefore.data.find((c: any) => c.court_id === 'C1');
  assert.equal(c1Before.available, false);

  // Checkout and complete court
  const checkout = ctx.apiDispatcher('checkoutBooking', {
    booking_id: created.data.booking.booking_id,
    pay_amount: created.data.booking.court_fee,
    payment_method: 'CASH',
    complete_court: true
  }, token);
  assert.equal(checkout.ok, true);
  assert.equal(checkout.data.booking.status, 'COMPLETED');

  // After COMPLETED, 20:30-21:30 must be released and bookable again
  const availAfter = ctx.apiDispatcher('checkCourtAvailability', {
    playDate: '2026-12-31', startTime: '20:30', endTime: '21:30'
  }, token);
  const c1After = availAfter.data.find((c: any) => c.court_id === 'C1');
  assert.equal(c1After.available, true);
  assert.equal(c1After.conflict_text, 'Trống');

  const rebook = ctx.apiDispatcher('createBooking', {
    court_id: 'C1', play_date: '2026-12-31', start_time: '20:30', end_time: '21:30',
    customer_name: 'Khách Mới Vào Sân'
  }, token);
  assert.equal(rebook.ok, true);
});

test('13-month Bootstrap RBAC, Booking + Matchmaking 1-click, NO_SHOW & self password change', () => {
  const { ctx } = createGasMockEnv();
  ctx.setupDatabase();
  const ownerToken = ctx.apiDispatcher('login', { username: 'admin', password: '123456' }, '').data.token;
  const staffToken = ctx.apiDispatcher('login', { username: 'staff', password: '123456' }, '').data.token;

  const ownerBoot = ctx.apiDispatcher('getBootstrap', {}, ownerToken);
  assert.equal(ownerBoot.ok, true);
  assert.ok(Array.isArray(ownerBoot.data.bookings) && ownerBoot.data.bookings.length > 0);
  assert.ok(Array.isArray(ownerBoot.data.matchmaking) && ownerBoot.data.matchmaking.length > 0);
  assert.ok(Array.isArray(ownerBoot.data.customers) && ownerBoot.data.customers[0].customer_group);
  assert.ok(ownerBoot.data.transactions.some((t: any) => t.tx_type === 'EXPENSE'));

  // STAFF bootstrap must never leak EXPENSE transactions or order item unit_cost
  const staffBoot = ctx.apiDispatcher('getBootstrap', {}, staffToken);
  assert.equal(staffBoot.ok, true);
  assert.equal(staffBoot.data.transactions.some((t: any) => t.tx_type === 'EXPENSE'), false);
  assert.equal('unit_cost' in staffBoot.data.orderItems[0], false);

  // Create booking with open_matchmaking: true + include_sync: true
  const bkWithMatch = ctx.apiDispatcher('createBooking', {
    court_id: 'C3', play_date: '2026-12-31', start_time: '14:00', end_time: '16:00',
    customer_name: 'CLB Giao Lưu', customer_phone: '0911222333',
    open_matchmaking: true, match_needed_players: 6, match_skill_level: 'Khá',
    include_sync: true
  }, staffToken);
  assert.equal(bkWithMatch.ok, true);
  assert.ok(bkWithMatch.data.created_match);
  assert.equal(bkWithMatch.data.created_match.needed_players, 6);
  assert.ok(bkWithMatch.data.sync);

  // Cancel with NO_SHOW increments cancelled_count in Reports
  const noShow = ctx.apiDispatcher('cancelBooking', {
    bookingId: bkWithMatch.data.booking.booking_id,
    reason: 'NO_SHOW'
  }, staffToken);
  assert.equal(noShow.ok, true);
  assert.match(noShow.data.booking.note, /Khách không tới/);

  const rep = ctx.apiDispatcher('getReports', {
    startDate: '2026-12-01', endDate: '2026-12-31', sportType: 'ALL'
  }, ownerToken);
  assert.equal(rep.ok, true);
  assert.ok(rep.data.kpis.cancelled_count >= 1);
  assert.ok(rep.data.weekly_revenue.every((w: any) => typeof w.court_amount === 'number' && typeof w.items_amount === 'number'));

  // Self-service password change for STAFF
  const pwdChange = ctx.apiDispatcher('changeMyPassword', {
    old_password: '123456', new_password: 'newpass99'
  }, staffToken);
  assert.equal(pwdChange.ok, true);
  const relogin = ctx.apiDispatcher('login', { username: 'staff', password: 'newpass99' }, '');
  assert.equal(relogin.ok, true);
});

test('Multi-device Data Version pingSync does 0 Sheet reads when idle and syncs immediately on writes or onEdit', () => {
  const { ctx, ss } = createGasMockEnv();
  ctx.setupDatabase();
  const tokenA = ctx.apiDispatcher('login', { username: 'admin', password: '123456' }, '').data.token;
  const tokenB = ctx.apiDispatcher('login', { username: 'staff', password: '123456' }, '').data.token;

  const bootA = ctx.apiDispatcher('getBootstrap', {}, tokenA);
  const bootB = ctx.apiDispatcher('getBootstrap', {}, tokenB);
  assert.ok(bootA.data.dataVersion);
  assert.equal(bootA.data.dataVersion, bootB.data.dataVersion);
  const ver1 = bootA.data.dataVersion;
  const today = bootA.data.today;

  // Instrument ss.getSheetByName to prove pingSync touches 0 Sheets when nothing changed
  let sheetAccessCount = 0;
  const origGetSheet = ss.getSheetByName;
  ss.getSheetByName = (name: string) => {
    sheetAccessCount++;
    return origGetSheet(name);
  };

  const idlePing = ctx.apiDispatcher('pingSync', { version: ver1, today }, tokenB);
  assert.equal(idlePing.ok, true);
  assert.equal(idlePing.data.changed, false);
  assert.equal(sheetAccessCount, 0, 'Expected 0 Google Sheets accesses during unchanged pingSync');

  // Device A books a court -> dataVersion bumps automatically
  const writeA = ctx.apiDispatcher('createBooking', {
    court_id: 'C1', play_date: '2026-12-31', start_time: '09:00', end_time: '10:30',
    customer_name: 'Khách Đa Thiết Bị', include_sync: true
  }, tokenA);
  assert.equal(writeA.ok, true);
  const ver2 = writeA.data.sync.dataVersion;
  assert.notEqual(ver2, ver1);

  // Device A already has ver2 -> its next pingSync is unchanged (0 Sheet reads)
  sheetAccessCount = 0;
  const selfPingA = ctx.apiDispatcher('pingSync', { version: ver2, today }, tokenA);
  assert.equal(selfPingA.data.changed, false);
  assert.equal(sheetAccessCount, 0);

  // Device B still has ver1 -> its next pingSync detects change and receives full fresh snapshot with Device A's booking
  const syncPingB = ctx.apiDispatcher('pingSync', { version: ver1, today }, tokenB);
  assert.equal(syncPingB.ok, true);
  assert.equal(syncPingB.data.changed, true);
  assert.equal(syncPingB.data.dataVersion, ver2);
  assert.ok(syncPingB.data.sync.bookings.some((b: any) => b.customer_name === 'Khách Đa Thiết Bị'));

  // Direct manual edit in Google Sheets UI triggers onEdit -> bumps Data Version to ver3
  ctx.onEdit({});
  const afterManualSheetEdit = ctx.apiDispatcher('pingSync', { version: ver2, today }, tokenB);
  assert.equal(afterManualSheetEdit.ok, true);
  assert.equal(afterManualSheetEdit.data.changed, true);
  assert.notEqual(afterManualSheetEdit.data.dataVersion, ver2);

  // Regression: updateSettings with include_sync: true must be 100% JSON-serializable (no circular settings reference!)
  const updSettings = ctx.apiDispatcher('updateSettings', {
    settings: {
      venue_name: 'Sân Cầu Lông & Pickleball Minh An',
      venue_phone: '0909123456',
      open_time: '05:30',
      close_time: '22:30'
    },
    include_sync: true
  }, tokenA);
  assert.equal(updSettings.ok, true);
  const serialized = JSON.stringify(updSettings);
  const parsed = JSON.parse(serialized);
  assert.equal(parsed.data.venue_name, 'Sân Cầu Lông & Pickleball Minh An');
  assert.equal(parsed.data.sync.settings.venue_name, 'Sân Cầu Lông & Pickleball Minh An');
  assert.equal(parsed.data.sync.settings.open_time, '05:30');
});



