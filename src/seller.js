'use strict';

/** The Seller API rejected the operation; the message explains why. */
class SellerError extends Error {}

/** Small client for the CCLicenses Seller API. Use it only on a computer or server you control. */
class SellerApi {
  constructor(url, sellerKey) {
    const { protocol, hostname } = new URL(url);
    if (protocol !== 'https:' && !['127.0.0.1', 'localhost'].includes(hostname)) throw new Error('SELLER_API_URL must use https: the seller key travels in each request.');
    if (!/^[0-9a-f]{32}$/i.test(sellerKey ?? '')) throw new Error('SELLER_KEY must have 32 characters.');
    this.url = url;
    this.sellerKey = sellerKey;
  }

  /**
   * requestId makes a write safe to repeat: with the same id the server returns the first result
   * again instead of, for example, creating a second key.
   */
  async call(body, requestId) {
    const response = await fetch(this.url, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
      headers: { 'Content-Type': 'application/json', 'X-Seller-Key': this.sellerKey, ...(requestId ? { 'Idempotency-Key': requestId } : {}) },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success !== true) throw new SellerError(data.message || `The license server answered ${response.status}.`);
    return data;
  }

  async create({ days, level, note }, requestId) {
    return (await this.call({ type: 'add', amount: 1, expiry: days, level, note }, requestId)).key;
  }

  info(key) { return this.call({ type: 'info', key }); }
  ban(key, reason, requestId) { return this.call({ type: 'ban', key, reason, userToo: true }, requestId); }
  unban(key, requestId) { return this.call({ type: 'unban', key, userToo: true }, requestId); }
  resetDevice(key, requestId) { return this.call({ type: 'resetuser', key }, requestId); }
  remove(key, requestId) { return this.call({ type: 'del', key, userToo: true }, requestId); }

  /** Adds days to a license that is already in use. Returns the new end date. */
  async extend(key, days, requestId) {
    const { usedby } = await this.info(key);
    if (!usedby) throw new SellerError('Nobody has used this key yet, so there is nothing to extend.');
    const { subscriptions } = await this.call({ type: 'userdata', user: usedby });
    const mine = subscriptions.filter((item) => item.key === key);
    if (!mine.length) throw new SellerError('This license has no subscription to extend.');
    let expiry = 0;
    for (const [index, item] of mine.entries()) {
      const result = await this.call({ type: 'extend', user: usedby, sub: item.subscription, expiry: days }, `${requestId}-${index}`);
      expiry = Math.max(expiry, Number(result.expiry));
    }
    return new Date(expiry * 1000);
  }
}

module.exports = { SellerApi, SellerError };
