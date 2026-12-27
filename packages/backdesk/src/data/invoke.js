// Invoke an Express-style handler `(req, res)` outside of Express and resolve with
// `{ status, body }` once the handler responded. Used by the MCP tools to reuse the
// connector controllers without duplicating their logic.
const DEFAULT_TIMEOUT = 30000;

module.exports = (handler, { params = {}, query = {}, headers = {}, body = {}, timeout = DEFAULT_TIMEOUT } = {}) => {
  return new Promise((resolve, reject) => {
    let statusCode = 200;
    let done = false;
    let timer = null;

    const finish = payload => {
      if (done) {
        return;
      }
      done = true;
      if (timer) {
        clearTimeout(timer);
      }
      resolve({ status: statusCode, body: typeof payload === 'undefined' ? null : payload });
    };

    const req = {
      method: 'GET',
      params,
      query,
      headers,
      body,
      ip: ''
    };

    const res = {
      status(code) {
        statusCode = code;
        return res;
      },
      json(payload) {
        finish(payload);
        return res;
      },
      send(payload) {
        finish(payload);
        return res;
      },
      end() {
        finish(null);
        return res;
      },
      set() {
        return res;
      },
      setHeader() {
        return res;
      }
    };

    timer = setTimeout(() => {
      if (!done) {
        done = true;
        reject(new Error('Handler timeout'));
      }
    }, timeout);

    Promise.resolve()
      .then(() => handler(req, res, err => {
        if (err) {
          reject(err);
        }
      }))
      .catch(err => {
        if (!done) {
          done = true;
          if (timer) {
            clearTimeout(timer);
          }
          reject(err);
        }
      });
  });
};
