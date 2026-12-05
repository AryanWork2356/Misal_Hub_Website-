/**
 * MISAL HUB — Petpooja POS bookkeeping. A SECOND file in the same Apps Script project as Code.gs.
 *
 * OFF unless the script property  PETPOOJA = YES. While off, nothing here reads or writes anything.
 *
 * It keeps its own tab ("Petpooja"), one row per order: payment status, POS status, attempts and problems.
 * The Orders tab keeps its layout; only Progress / ETA / Message are filled in when Petpooja reports back.
 *
 * POS status:  NOT SENT -> SENDING -> SENT
 *              RETRY      certainly not delivered; will be tried again
 *              FAILED     Petpooja or our check refused it; fix, then set back to NOT SENT
 *              CHECK POS  we cannot know whether it arrived: LOOK AT THE POS before doing anything
 *              MANUAL     retries used up: enter the order on the POS by hand
 *              SKIPPED    never meant for the POS (test item, cancelled order)
 *
 * Script properties used: PETPOOJA, PETPOOJA_RETRY_URL, PETPOOJA_CRON_SECRET (see docs/PETPOOJA.md).
 */

var PP_TAB = 'Petpooja';
var PP_HEADERS = ['Razorpay order id', 'Order ref', 'Payment status', 'Payment id', 'POS status', 'Attempts', 'Next try at', 'Claimed at',
  'Petpooja order id', 'Last problem', 'POS stage', 'Our message', 'Order data', 'Updated'];
var PP = { rzp: 1, ref: 2, pay: 3, paymentId: 4, pos: 5, attempts: 6, next: 7, claimed: 8, posId: 9, problem: 10, stage: 11, message: 12, data: 13, updated: 14 };
var PP_RETRY_MINUTES = [1, 5, 10, 15];        // waits after attempts 1-4; a 5th failure goes to MANUAL
var PP_STALE_MINUTES = 5;                     // "SENDING" longer than this: the sender died, the outcome is unknown
var PP_STAGE = { accepted: 1, ready: 2, dispatched: 3, delivered: 4, cancelled: 9 };

function ppOn_() { return prop_('PETPOOJA').toUpperCase().trim() === 'YES'; }
function ppSheet_() { return sheet_(PP_TAB, PP_HEADERS); }
function ppMillis_(v) { return v ? new Date(v).getTime() || 0 : 0; }

function ppFind_(sh, col, value) {
  if (!value || sh.getLastRow() < 2) return 0;
  var hit = sh.getRange(2, col, sh.getLastRow() - 1, 1).createTextFinder(String(value)).matchEntireCell(true).findNext();
  return hit ? hit.getRow() : 0;
}

function ppRead_(sh, row) {
  var v = sh.getRange(row, 1, 1, PP_HEADERS.length).getValues()[0], o = { row: row };
  for (var k in PP) o[k] = v[PP[k] - 1];
  return o;
}

function ppWrite_(sh, row, changes) {
  for (var k in changes) sh.getRange(row, PP[k]).setValue(changes[k]);
  sh.getRange(row, PP.updated).setValue(new Date());
}

/** The Orders row that belongs to a Razorpay order, or null. */
function ppOrder_(rzp) {
  var sh = sheet_(ORDERS, ORDER_HEADERS);
  var row = ppFind_(sh, 4, rzp);
  return row ? { sh: sh, row: row, v: sh.getRange(row, 1, 1, ORDER_HEADERS.length).getValues()[0] } : null;
}

function ppAlert_(subject, text) {
  try { MailApp.sendEmail(orderEmails_(), 'Misal Hub POS: ' + subject, text); }
  catch (err) { Logger.log('POS alert not sent: ' + subject + ' — ' + err); }
}

/** Called by Code.gs right after a new order row is written. Must never break order creation. */
function petpoojaOnCreated_(d) {
  try {
    if (!ppOn_() || !d.razorpayOrderId || /^TEST-/.test(String(d.razorpayOrderId))) return;
    var sh = ppSheet_();
    if (ppFind_(sh, PP.rzp, d.razorpayOrderId)) return;
    var gps = /query=(-?[\d.]+),(-?[\d.]+)/.exec(String(d.mapLink || ''));
    var data = {
      lines: (d.items || []).map(function (l) { return { id: l.id, name: l.name, mode: l.mode, qty: l.qty, unit: l.unit, total: l.total }; }),
      lat: gps ? gps[1] : '', lng: gps ? gps[2] : '', createdAt: new Date().getTime()
    };
    var row = [];
    row[PP.rzp - 1] = cell_(d.razorpayOrderId); row[PP.ref - 1] = cell_(d.ref); row[PP.pay - 1] = 'PENDING'; row[PP.paymentId - 1] = '';
    row[PP.pos - 1] = 'NOT SENT'; row[PP.attempts - 1] = 0; row[PP.next - 1] = ''; row[PP.claimed - 1] = ''; row[PP.posId - 1] = '';
    row[PP.problem - 1] = ''; row[PP.stage - 1] = 0; row[PP.message - 1] = ''; row[PP.data - 1] = JSON.stringify(data); row[PP.updated - 1] = new Date();
    sh.appendRow(row);
  } catch (err) { Logger.log('Petpooja row not written for ' + d.ref + ': ' + err); }
}

/** All website -> script calls whose action starts with pos_ (Code.gs has already checked the secret and holds the lock). */
function petpoojaPost_(d) {
  if (!ppOn_()) return { ok: false, error: 'petpooja is off' };
  if (d.action === 'pos_payment') return ppPayment_(d);
  if (d.action === 'pos_claim') return ppClaim_(d);
  if (d.action === 'pos_result') return ppResult_(d);
  if (d.action === 'pos_due') return ppDue_();
  if (d.action === 'pos_callback') return ppCallback_(d);
  return { ok: false, error: 'unknown action' };
}

/**
 * A payment fact the website has already confirmed with Razorpay.
 * PENDING -> PAID | FAILED;  FAILED -> PAID;  PAID -> REFUNDED.  A late "failed" never undoes PAID.
 */
function ppPayment_(d) {
  var sh = ppSheet_();
  var row = ppFind_(sh, PP.rzp, d.razorpayOrderId);
  if (!row) return { ok: true, found: false };
  var p = ppRead_(sh, row), order = ppOrder_(d.razorpayOrderId);
  var status = String(p.pay);

  if (d.event === 'failed') {
    if (status === 'PENDING' || status === 'FAILED') ppWrite_(sh, row, { pay: 'FAILED', problem: cell_('Payment failed. ' + (d.reason || '')) });
    return { ok: true, found: true, accepted: true, paymentStatus: String(ppRead_(sh, row).pay) };
  }

  if (!order) return { ok: false, error: 'order row missing' };
  var expected = Math.round(Number(order.v[16]) * 100);

  if (d.event === 'captured') {
    if (status === 'REFUNDED') return { ok: true, found: true, accepted: false, reason: 'already refunded' };
    if (Number(d.amountPaise) !== expected) {
      var wrong = 'Amount mismatch: paid ' + (Number(d.amountPaise) / 100) + ', order total ' + (expected / 100) + ' (payment ' + d.paymentId + ')';
      if (String(p.problem) !== wrong) { ppWrite_(sh, row, { problem: wrong }); ppAlert_('payment amount does not match order ' + p.ref, wrong + '\nThe order was NOT sent to the POS. Check Razorpay.'); }
      return { ok: true, found: true, accepted: false, reason: 'amount mismatch' };
    }
    if (status === 'PAID') {
      if (p.paymentId && d.paymentId && String(p.paymentId) !== String(d.paymentId)) {
        var twice = 'Second payment ' + d.paymentId + ' for the same order (first ' + p.paymentId + ')';
        if (String(p.problem) !== twice) { ppWrite_(sh, row, { problem: twice }); ppAlert_('order ' + p.ref + ' paid twice', twice + '\nRefund one of them in Razorpay.'); }
      }
      return { ok: true, found: true, accepted: true, paymentStatus: 'PAID', already: true };
    }
    ppWrite_(sh, row, { pay: 'PAID', paymentId: cell_(d.paymentId), problem: '' });
    return { ok: true, found: true, accepted: true, paymentStatus: 'PAID' };
  }

  if (d.event === 'refunded') {
    if (status === 'REFUNDED') return { ok: true, found: true, accepted: true, paymentStatus: status, already: true };
    if (Number(d.refundedPaise) >= expected) {
      ppWrite_(sh, row, { pay: 'REFUNDED' });
      if (String(p.pos) === 'SENT' && Number(p.stage) < PP_STAGE.delivered) ppAlert_('order ' + p.ref + ' was refunded', 'It is on the POS. Cancel it there if it should not be made.');
      return { ok: true, found: true, accepted: true, paymentStatus: 'REFUNDED' };
    }
    ppWrite_(sh, row, { problem: 'Partly refunded: Rs ' + (Number(d.refundedPaise) / 100) });
    return { ok: true, found: true, accepted: true, paymentStatus: status };
  }
  return { ok: false, error: 'unknown payment event' };
}

/** The one gate to Petpooja. Runs inside the script lock, so only one caller can ever win an order. */
function ppClaim_(d) {
  var sh = ppSheet_();
  var row = ppFind_(sh, PP.rzp, d.razorpayOrderId);
  if (!row) return { ok: true, claimed: false, reason: 'unknown order' };
  var p = ppRead_(sh, row);
  if (String(p.pay) !== 'PAID') return { ok: true, claimed: false, reason: 'payment is ' + p.pay };
  if (String(p.pos) !== 'NOT SENT' && String(p.pos) !== 'RETRY') return { ok: true, claimed: false, reason: 'POS status is ' + p.pos };
  if (ppMillis_(p.next) > new Date().getTime()) return { ok: true, claimed: false, reason: 'waiting to retry' };

  var order = ppOrder_(d.razorpayOrderId);
  var stop = function (pos, why, alert) {
    ppWrite_(sh, row, { pos: pos, problem: why });
    if (alert) ppAlert_('order ' + p.ref + ' was NOT sent', why + '\nEnter it on the POS by hand.');
    return { ok: true, claimed: false, reason: why };
  };
  if (!order) return stop('FAILED', 'Order row missing in the Orders tab', true);
  if (normProgress_(order.v[21]) === 'Cancelled') return stop('SKIPPED', 'Order is cancelled in the Orders tab', false);
  var data;
  try { data = JSON.parse(String(p.data)); } catch (err) { return stop('FAILED', 'Order data unreadable', true); }
  if (data.lines.some(function (l) { return l.id === 'test-1rs'; })) return stop('SKIPPED', 'Contains the payment test item', false);
  var refs = sh.getRange(2, PP.ref, sh.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < refs.length; i++) if (i + 2 !== row && String(refs[i][0]) === String(p.ref)) return stop('FAILED', 'Order reference ' + p.ref + ' is used by two orders', true);

  var attempt = Number(p.attempts) + 1;
  ppWrite_(sh, row, { pos: 'SENDING', attempts: attempt, claimed: new Date(), next: '' });
  var v = order.v;
  return {
    ok: true, claimed: true, attempt: attempt,
    order: {
      ref: String(p.ref), razorpayOrderId: String(p.rzp), paymentId: String(p.paymentId), createdAt: data.createdAt,
      name: String(v[6]), phone: String(v[7]), email: String(v[8]), type: String(v[9]), address: String(v[10]),
      lat: String(data.lat), lng: String(data.lng), subtotal: Number(v[14]), deliveryFee: Number(v[15]), total: Number(v[16]),
      notes: String(v[17] || ''), promo: String(v[18] || ''), discount: Number(v[19]) || 0, lines: data.lines
    }
  };
}

/** What happened to a claimed order: sent | retry | failed | unknown */
function ppResult_(d) {
  var sh = ppSheet_();
  var row = ppFind_(sh, PP.rzp, d.razorpayOrderId);
  if (!row) return { ok: false, error: 'unknown order' };
  var p = ppRead_(sh, row);
  if (d.outcome === 'sent') {          // always true information, even if it arrives late
    ppWrite_(sh, row, { pos: 'SENT', posId: cell_(d.petpoojaOrderId), problem: '', next: '' });
    return { ok: true, pos: 'SENT' };
  }
  if (String(p.pos) !== 'SENDING' || Number(p.attempts) !== Number(d.attempt)) return { ok: true, ignored: true, pos: String(p.pos) };
  var why = String(d.error || '').slice(0, 500);
  if (d.outcome === 'retry' && Number(p.attempts) <= PP_RETRY_MINUTES.length) {
    ppWrite_(sh, row, { pos: 'RETRY', problem: cell_(why), next: new Date(new Date().getTime() + PP_RETRY_MINUTES[Number(p.attempts) - 1] * 60000) });
    return { ok: true, pos: 'RETRY' };
  }
  var pos = d.outcome === 'retry' ? 'MANUAL' : d.outcome === 'unknown' ? 'CHECK POS' : 'FAILED';
  ppWrite_(sh, row, { pos: pos, problem: cell_(why), next: '' });
  ppAlert_('order ' + p.ref + (pos === 'CHECK POS' ? ' may or may not be on the POS' : ' did NOT reach the POS'),
    why + '\n\n' + (pos === 'CHECK POS' ? 'LOOK AT THE POS. Only if the order is not there, enter it by hand.' : 'Enter it on the POS by hand.') + '\nThe customer has paid. Details are in the Orders tab.');
  return { ok: true, pos: pos };
}

/** Rows that need work now. Also moves abandoned "SENDING" rows to CHECK POS (never resent automatically). */
function ppDue_() {
  var sh = ppSheet_(), due = [], now = new Date().getTime();
  for (var row = 2; row <= sh.getLastRow(); row++) {
    var p = ppRead_(sh, row), pos = String(p.pos);
    if (pos === 'SENDING' && now - ppMillis_(p.claimed) > PP_STALE_MINUTES * 60000) {
      ppWrite_(sh, row, { pos: 'CHECK POS', problem: 'Sending was interrupted' });
      ppAlert_('order ' + p.ref + ' may or may not be on the POS', 'Sending was interrupted. LOOK AT THE POS before entering it by hand.');
    } else if (String(p.pay) === 'PAID' && (pos === 'NOT SENT' || pos === 'RETRY') && ppMillis_(p.next) <= now && due.length < 5) {
      due.push(String(p.rzp));
    }
  }
  return { ok: true, due: due };
}

/**
 * Status from Petpooja: -1 cancelled, 1/2/3 accepted, 5 food ready, 4 dispatched, 10 delivered.
 * Orders only move forward; repeats and late messages change nothing.
 */
function ppCallback_(d) {
  var sh = ppSheet_();
  var row = ppFind_(sh, PP.ref, d.ref);
  if (!row) return { ok: true, found: false };
  var p = ppRead_(sh, row), order = ppOrder_(p.rzp);
  if (!order) return { ok: true, found: false };
  var code = String(d.status);
  var kind = code === '-1' ? 'cancelled' : (code === '1' || code === '2' || code === '3') ? 'accepted' : code === '5' ? 'ready' : code === '4' ? 'dispatched' : code === '10' ? 'delivered' : '';
  if (!kind) return { ok: true, found: true, ignored: 'unknown status' };

  // hearing back about an order proves it arrived, so it must never be sent again
  if (String(p.pos) !== 'SENT' && String(p.pos) !== 'SKIPPED') ppWrite_(sh, row, { pos: 'SENT', next: '' });

  var stage = PP_STAGE[kind], had = Number(p.stage) || 0, now = normProgress_(order.v[21]);
  var closed = had >= PP_STAGE.delivered || now === 'Delivered' || now === 'Cancelled';   // staff or Petpooja already finished it
  if (stage <= had || closed) return { ok: true, found: true, ignored: 'late or repeated' };
  ppWrite_(sh, row, { stage: stage });

  var set = function (col, value) { order.sh.getRange(order.row, col).setValue(value); };
  var pickup = String(order.v[9]) === 'Pickup';
  var say = function (text) {            // never overwrite a message the staff typed themselves
    var current = String(order.v[24] || '');
    if (current && current !== String(p.message)) return;
    set(25, cell_(text)); ppWrite_(sh, row, { message: cell_(text) });
  };

  if (kind === 'accepted') {
    set(22, 'Preparing');
    var minutes = Number(pickup ? d.prepMinutes : (d.deliveryMinutes || d.prepMinutes));
    if (minutes > 0 && minutes <= 600 && !order.v[22]) { set(23, minutes); set(24, new Date()); order.sh.getRange(order.row, 23).setBackground(null).clearNote(); }
  } else if (kind === 'ready') {
    if (pickup) set(22, 'Ready for pickup'); else say('Your food is ready.');
  } else if (kind === 'dispatched') {
    set(22, 'Out for delivery');
    var rider = [d.riderName, d.riderPhone].filter(String).join(' ');
    if (rider.trim()) say('Delivery by ' + rider.trim());
  } else if (kind === 'delivered') {
    set(22, 'Delivered'); set(26, new Date());
  } else {
    set(22, 'Cancelled'); set(26, new Date());
    say('The restaurant could not take this order.' + (d.cancelReason ? ' Reason: ' + d.cancelReason : ''));
    if (String(p.pay) === 'PAID') ppAlert_('REFUND NEEDED for cancelled order ' + p.ref, 'Petpooja cancelled it. Reason: ' + (d.cancelReason || 'not given') + '\nRefund Rs ' + order.v[16] + ' in Razorpay, payment ' + p.paymentId + '.');
  }
  if (d.modified) ppAlert_('order ' + p.ref + ' was changed on the POS', 'Check whether the amount the customer paid (Rs ' + order.v[16] + ') is still correct.');
  return { ok: true, found: true, applied: kind };
}

/** Time-driven trigger: asks the website to (re)send anything that is due. Does nothing when there is no work. */
function petpoojaRetry() {
  if (!ppOn_() || !prop_('PETPOOJA_RETRY_URL')) return;
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PP_TAB);
  if (!sh) return;
  var now = new Date().getTime(), work = false;
  for (var row = 2; row <= sh.getLastRow() && !work; row++) {
    var p = ppRead_(sh, row), pos = String(p.pos);
    work = (pos === 'SENDING' && now - ppMillis_(p.claimed) > PP_STALE_MINUTES * 60000) ||
      (String(p.pay) === 'PAID' && (pos === 'NOT SENT' || pos === 'RETRY') && ppMillis_(p.next) <= now);
  }
  if (!work) return;
  UrlFetchApp.fetch(prop_('PETPOOJA_RETRY_URL'), { method: 'post', headers: { Authorization: 'Bearer ' + prop_('PETPOOJA_CRON_SECRET') }, muteHttpExceptions: true });
}

/** Run once from the editor when switching the integration on: calls petpoojaRetry every 5 minutes. */
function petpoojaInstallTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'petpoojaRetry') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('petpoojaRetry').timeBased().everyMinutes(5).create();
}
