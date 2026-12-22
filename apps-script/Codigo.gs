/* ===================== 00_Bcrypt.gs ===================== */
// bcrypt.js 3.0.3 UMD, npm bcryptjs. Distribución original con licencia BSD de tres cláusulas.
// Adaptación de Apps Script: el planificador asíncrono no está disponible en V8.
// GENERATED FILE. DO NOT EDIT.
(function (global, factory) {
  function preferDefault(exports) {
    return exports.default || exports;
  }
  if (typeof define === "function" && define.amd) {
    define(["crypto"], function (_crypto) {
      var exports = {};
      factory(exports, _crypto);
      return preferDefault(exports);
    });
  } else if (typeof exports === "object") {
    factory(exports, require("crypto"));
    if (typeof module === "object") module.exports = preferDefault(exports);
  } else {
    (function () {
      var exports = {};
      factory(exports, global.crypto);
      global.bcrypt = preferDefault(exports);
    })();
  }
})(
  typeof globalThis !== "undefined"
    ? globalThis
    : typeof self !== "undefined"
      ? self
      : this,
  function (_exports, _crypto) {
    "use strict";

    Object.defineProperty(_exports, "__esModule", {
      value: true,
    });
    _exports.compare = compare;
    _exports.compareSync = compareSync;
    _exports.decodeBase64 = decodeBase64;
    _exports.default = void 0;
    _exports.encodeBase64 = encodeBase64;
    _exports.genSalt = genSalt;
    _exports.genSaltSync = genSaltSync;
    _exports.getRounds = getRounds;
    _exports.getSalt = getSalt;
    _exports.hash = hash;
    _exports.hashSync = hashSync;
    _exports.setRandomFallback = setRandomFallback;
    _exports.truncates = truncates;
    _crypto = _interopRequireDefault(_crypto);
    function _interopRequireDefault(e) {
      return e && e.__esModule ? e : { default: e };
    }
    /*
   Copyright (c) 2012 Nevins Bartolomeo <nevins.bartolomeo@gmail.com>
   Copyright (c) 2012 Shane Girish <shaneGirish@gmail.com>
   Copyright (c) 2025 Daniel Wirtz <dcode@dcode.io>

   Redistribution and use in source and binary forms, with or without
   modification, are permitted provided that the following conditions
   are met:
   1. Redistributions of source code must retain the above copyright
   notice, this list of conditions and the following disclaimer.
   2. Redistributions in binary form must reproduce the above copyright
   notice, this list of conditions and the following disclaimer in the
   documentation and/or other materials provided with the distribution.
   3. The name of the author may not be used to endorse or promote products
   derived from this software without specific prior written permission.

   THIS SOFTWARE IS PROVIDED BY THE AUTHOR ``AS IS'' AND ANY EXPRESS OR
   IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES
   OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED.
   IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY DIRECT, INDIRECT,
   INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT
   NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
   DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
   THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
   (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF
   THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
   */

    // The Node.js crypto module is used as a fallback for the Web Crypto API. When
    // building for the browser, inclusion of the crypto module should be disabled,
    // which the package hints at in its package.json for bundlers that support it.

    /**
     * The random implementation to use as a fallback.
     * @type {?function(number):!Array.<number>}
     * @inner
     */
    var randomFallback = null;

    /**
     * Generates cryptographically secure random bytes.
     * @function
     * @param {number} len Bytes length
     * @returns {!Array.<number>} Random bytes
     * @throws {Error} If no random implementation is available
     * @inner
     */
    function randomBytes(len) {
      // Web Crypto API. Globally available in the browser and in Node.js >=23.
      try {
        return crypto.getRandomValues(new Uint8Array(len));
      } catch {}
      // Node.js crypto module for non-browser environments.
      try {
        return _crypto.default.randomBytes(len);
      } catch {}
      // Custom fallback specified with `setRandomFallback`.
      if (!randomFallback) {
        throw Error(
          "Neither WebCryptoAPI nor a crypto module is available. Use bcrypt.setRandomFallback to set an alternative",
        );
      }
      return randomFallback(len);
    }

    /**
     * Sets the pseudo random number generator to use as a fallback if neither node's `crypto` module nor the Web Crypto
     *  API is available. Please note: It is highly important that the PRNG used is cryptographically secure and that it
     *  is seeded properly!
     * @param {?function(number):!Array.<number>} random Function taking the number of bytes to generate as its
     *  sole argument, returning the corresponding array of cryptographically secure random byte values.
     * @see http://nodejs.org/api/crypto.html
     * @see http://www.w3.org/TR/WebCryptoAPI/
     */
    function setRandomFallback(random) {
      randomFallback = random;
    }

    /**
     * Synchronously generates a salt.
     * @param {number=} rounds Number of rounds to use, defaults to 10 if omitted
     * @param {number=} seed_length Not supported.
     * @returns {string} Resulting salt
     * @throws {Error} If a random fallback is required but not set
     */
    function genSaltSync(rounds, seed_length) {
      rounds = rounds || GENSALT_DEFAULT_LOG2_ROUNDS;
      if (typeof rounds !== "number")
        throw Error(
          "Illegal arguments: " + typeof rounds + ", " + typeof seed_length,
        );
      if (rounds < 4) rounds = 4;
      else if (rounds > 31) rounds = 31;
      var salt = [];
      salt.push("$2b$");
      if (rounds < 10) salt.push("0");
      salt.push(rounds.toString());
      salt.push("$");
      salt.push(base64_encode(randomBytes(BCRYPT_SALT_LEN), BCRYPT_SALT_LEN)); // May throw
      return salt.join("");
    }

    /**
     * Asynchronously generates a salt.
     * @param {(number|function(Error, string=))=} rounds Number of rounds to use, defaults to 10 if omitted
     * @param {(number|function(Error, string=))=} seed_length Not supported.
     * @param {function(Error, string=)=} callback Callback receiving the error, if any, and the resulting salt
     * @returns {!Promise} If `callback` has been omitted
     * @throws {Error} If `callback` is present but not a function
     */
    function genSalt(rounds, seed_length, callback) {
      if (typeof seed_length === "function")
        (callback = seed_length), (seed_length = undefined); // Not supported.
      if (typeof rounds === "function")
        (callback = rounds), (rounds = undefined);
      if (typeof rounds === "undefined") rounds = GENSALT_DEFAULT_LOG2_ROUNDS;
      else if (typeof rounds !== "number")
        throw Error("illegal arguments: " + typeof rounds);
      function _async(callback) {
        nextTick(function () {
          // Pretty thin, but salting is fast enough
          try {
            callback(null, genSaltSync(rounds));
          } catch (err) {
            callback(err);
          }
        });
      }
      if (callback) {
        if (typeof callback !== "function")
          throw Error("Illegal callback: " + typeof callback);
        _async(callback);
      } else
        return new Promise(function (resolve, reject) {
          _async(function (err, res) {
            if (err) {
              reject(err);
              return;
            }
            resolve(res);
          });
        });
    }

    /**
     * Synchronously generates a hash for the given password.
     * @param {string} password Password to hash
     * @param {(number|string)=} salt Salt length to generate or salt to use, default to 10
     * @returns {string} Resulting hash
     */
    function hashSync(password, salt) {
      if (typeof salt === "undefined") salt = GENSALT_DEFAULT_LOG2_ROUNDS;
      if (typeof salt === "number") salt = genSaltSync(salt);
      if (typeof password !== "string" || typeof salt !== "string")
        throw Error(
          "Illegal arguments: " + typeof password + ", " + typeof salt,
        );
      return _hash(password, salt);
    }

    /**
     * Asynchronously generates a hash for the given password.
     * @param {string} password Password to hash
     * @param {number|string} salt Salt length to generate or salt to use
     * @param {function(Error, string=)=} callback Callback receiving the error, if any, and the resulting hash
     * @param {function(number)=} progressCallback Callback successively called with the percentage of rounds completed
     *  (0.0 - 1.0), maximally once per `MAX_EXECUTION_TIME = 100` ms.
     * @returns {!Promise} If `callback` has been omitted
     * @throws {Error} If `callback` is present but not a function
     */
    function hash(password, salt, callback, progressCallback) {
      function _async(callback) {
        if (typeof password === "string" && typeof salt === "number")
          genSalt(salt, function (err, salt) {
            _hash(password, salt, callback, progressCallback);
          });
        else if (typeof password === "string" && typeof salt === "string")
          _hash(password, salt, callback, progressCallback);
        else
          nextTick(
            callback.bind(
              this,
              Error(
                "Illegal arguments: " + typeof password + ", " + typeof salt,
              ),
            ),
          );
      }
      if (callback) {
        if (typeof callback !== "function")
          throw Error("Illegal callback: " + typeof callback);
        _async(callback);
      } else
        return new Promise(function (resolve, reject) {
          _async(function (err, res) {
            if (err) {
              reject(err);
              return;
            }
            resolve(res);
          });
        });
    }

    /**
     * Compares two strings of the same length in constant time.
     * @param {string} known Must be of the correct length
     * @param {string} unknown Must be the same length as `known`
     * @returns {boolean}
     * @inner
     */
    function safeStringCompare(known, unknown) {
      var diff = known.length ^ unknown.length;
      for (var i = 0; i < known.length; ++i) {
        diff |= known.charCodeAt(i) ^ unknown.charCodeAt(i);
      }
      return diff === 0;
    }

    /**
     * Synchronously tests a password against a hash.
     * @param {string} password Password to compare
     * @param {string} hash Hash to test against
     * @returns {boolean} true if matching, otherwise false
     * @throws {Error} If an argument is illegal
     */
    function compareSync(password, hash) {
      if (typeof password !== "string" || typeof hash !== "string")
        throw Error(
          "Illegal arguments: " + typeof password + ", " + typeof hash,
        );
      if (hash.length !== 60) return false;
      return safeStringCompare(
        hashSync(password, hash.substring(0, hash.length - 31)),
        hash,
      );
    }

    /**
     * Asynchronously tests a password against a hash.
     * @param {string} password Password to compare
     * @param {string} hashValue Hash to test against
     * @param {function(Error, boolean)=} callback Callback receiving the error, if any, otherwise the result
     * @param {function(number)=} progressCallback Callback successively called with the percentage of rounds completed
     *  (0.0 - 1.0), maximally once per `MAX_EXECUTION_TIME = 100` ms.
     * @returns {!Promise} If `callback` has been omitted
     * @throws {Error} If `callback` is present but not a function
     */
    function compare(password, hashValue, callback, progressCallback) {
      function _async(callback) {
        if (typeof password !== "string" || typeof hashValue !== "string") {
          nextTick(
            callback.bind(
              this,
              Error(
                "Illegal arguments: " +
                  typeof password +
                  ", " +
                  typeof hashValue,
              ),
            ),
          );
          return;
        }
        if (hashValue.length !== 60) {
          nextTick(callback.bind(this, null, false));
          return;
        }
        hash(
          password,
          hashValue.substring(0, 29),
          function (err, comp) {
            if (err) callback(err);
            else callback(null, safeStringCompare(comp, hashValue));
          },
          progressCallback,
        );
      }
      if (callback) {
        if (typeof callback !== "function")
          throw Error("Illegal callback: " + typeof callback);
        _async(callback);
      } else
        return new Promise(function (resolve, reject) {
          _async(function (err, res) {
            if (err) {
              reject(err);
              return;
            }
            resolve(res);
          });
        });
    }

    /**
     * Gets the number of rounds used to encrypt the specified hash.
     * @param {string} hash Hash to extract the used number of rounds from
     * @returns {number} Number of rounds used
     * @throws {Error} If `hash` is not a string
     */
    function getRounds(hash) {
      if (typeof hash !== "string")
        throw Error("Illegal arguments: " + typeof hash);
      return parseInt(hash.split("$")[2], 10);
    }

    /**
     * Gets the salt portion from a hash. Does not validate the hash.
     * @param {string} hash Hash to extract the salt from
     * @returns {string} Extracted salt part
     * @throws {Error} If `hash` is not a string or otherwise invalid
     */
    function getSalt(hash) {
      if (typeof hash !== "string")
        throw Error("Illegal arguments: " + typeof hash);
      if (hash.length !== 60)
        throw Error("Illegal hash length: " + hash.length + " != 60");
      return hash.substring(0, 29);
    }

    /**
     * Tests if a password will be truncated when hashed, that is its length is
     * greater than 72 bytes when converted to UTF-8.
     * @param {string} password The password to test
     * @returns {boolean} `true` if truncated, otherwise `false`
     */
    function truncates(password) {
      if (typeof password !== "string")
        throw Error("Illegal arguments: " + typeof password);
      return utf8Length(password) > 72;
    }

    /**
     * Continues with the callback after yielding to the event loop.
     * @function
     * @param {function(...[*])} callback Callback to execute
     * @inner
     */
    var nextTick =
      typeof setImmediate === "function"
        ? setImmediate
        : typeof scheduler === "object" &&
            typeof scheduler.postTask === "function"
          ? scheduler.postTask.bind(scheduler)
          : typeof setTimeout === "function"
            ? setTimeout
            : function () {
                throw Error("Apps Script utiliza la interfaz síncrona de bcrypt.");
              };

    /** Calculates the byte length of a string encoded as UTF8. */
    function utf8Length(string) {
      var len = 0,
        c = 0;
      for (var i = 0; i < string.length; ++i) {
        c = string.charCodeAt(i);
        if (c < 128) len += 1;
        else if (c < 2048) len += 2;
        else if (
          (c & 0xfc00) === 0xd800 &&
          (string.charCodeAt(i + 1) & 0xfc00) === 0xdc00
        ) {
          ++i;
          len += 4;
        } else len += 3;
      }
      return len;
    }

    /** Converts a string to an array of UTF8 bytes. */
    function utf8Array(string) {
      var offset = 0,
        c1,
        c2;
      var buffer = new Array(utf8Length(string));
      for (var i = 0, k = string.length; i < k; ++i) {
        c1 = string.charCodeAt(i);
        if (c1 < 128) {
          buffer[offset++] = c1;
        } else if (c1 < 2048) {
          buffer[offset++] = (c1 >> 6) | 192;
          buffer[offset++] = (c1 & 63) | 128;
        } else if (
          (c1 & 0xfc00) === 0xd800 &&
          ((c2 = string.charCodeAt(i + 1)) & 0xfc00) === 0xdc00
        ) {
          c1 = 0x10000 + ((c1 & 0x03ff) << 10) + (c2 & 0x03ff);
          ++i;
          buffer[offset++] = (c1 >> 18) | 240;
          buffer[offset++] = ((c1 >> 12) & 63) | 128;
          buffer[offset++] = ((c1 >> 6) & 63) | 128;
          buffer[offset++] = (c1 & 63) | 128;
        } else {
          buffer[offset++] = (c1 >> 12) | 224;
          buffer[offset++] = ((c1 >> 6) & 63) | 128;
          buffer[offset++] = (c1 & 63) | 128;
        }
      }
      return buffer;
    }

    // A base64 implementation for the bcrypt algorithm. This is partly non-standard.

    /**
     * bcrypt's own non-standard base64 dictionary.
     * @type {!Array.<string>}
     * @const
     * @inner
     **/
    var BASE64_CODE =
      "./ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789".split(
        "",
      );

    /**
     * @type {!Array.<number>}
     * @const
     * @inner
     **/
    var BASE64_INDEX = [
      -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
      -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1,
      -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 0, 1, 54, 55, 56, 57, 58, 59, 60,
      61, 62, 63, -1, -1, -1, -1, -1, -1, -1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
      12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, -1, -1,
      -1, -1, -1, -1, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41,
      42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, -1, -1, -1, -1, -1,
    ];

    /**
     * Encodes a byte array to base64 with up to len bytes of input.
     * @param {!Array.<number>} b Byte array
     * @param {number} len Maximum input length
     * @returns {string}
     * @inner
     */
    function base64_encode(b, len) {
      var off = 0,
        rs = [],
        c1,
        c2;
      if (len <= 0 || len > b.length) throw Error("Illegal len: " + len);
      while (off < len) {
        c1 = b[off++] & 0xff;
        rs.push(BASE64_CODE[(c1 >> 2) & 0x3f]);
        c1 = (c1 & 0x03) << 4;
        if (off >= len) {
          rs.push(BASE64_CODE[c1 & 0x3f]);
          break;
        }
        c2 = b[off++] & 0xff;
        c1 |= (c2 >> 4) & 0x0f;
        rs.push(BASE64_CODE[c1 & 0x3f]);
        c1 = (c2 & 0x0f) << 2;
        if (off >= len) {
          rs.push(BASE64_CODE[c1 & 0x3f]);
          break;
        }
        c2 = b[off++] & 0xff;
        c1 |= (c2 >> 6) & 0x03;
        rs.push(BASE64_CODE[c1 & 0x3f]);
        rs.push(BASE64_CODE[c2 & 0x3f]);
      }
      return rs.join("");
    }

    /**
     * Decodes a base64 encoded string to up to len bytes of output.
     * @param {string} s String to decode
     * @param {number} len Maximum output length
     * @returns {!Array.<number>}
     * @inner
     */
    function base64_decode(s, len) {
      var off = 0,
        slen = s.length,
        olen = 0,
        rs = [],
        c1,
        c2,
        c3,
        c4,
        o,
        code;
      if (len <= 0) throw Error("Illegal len: " + len);
      while (off < slen - 1 && olen < len) {
        code = s.charCodeAt(off++);
        c1 = code < BASE64_INDEX.length ? BASE64_INDEX[code] : -1;
        code = s.charCodeAt(off++);
        c2 = code < BASE64_INDEX.length ? BASE64_INDEX[code] : -1;
        if (c1 == -1 || c2 == -1) break;
        o = (c1 << 2) >>> 0;
        o |= (c2 & 0x30) >> 4;
        rs.push(String.fromCharCode(o));
        if (++olen >= len || off >= slen) break;
        code = s.charCodeAt(off++);
        c3 = code < BASE64_INDEX.length ? BASE64_INDEX[code] : -1;
        if (c3 == -1) break;
        o = ((c2 & 0x0f) << 4) >>> 0;
        o |= (c3 & 0x3c) >> 2;
        rs.push(String.fromCharCode(o));
        if (++olen >= len || off >= slen) break;
        code = s.charCodeAt(off++);
        c4 = code < BASE64_INDEX.length ? BASE64_INDEX[code] : -1;
        o = ((c3 & 0x03) << 6) >>> 0;
        o |= c4;
        rs.push(String.fromCharCode(o));
        ++olen;
      }
      var res = [];
      for (off = 0; off < olen; off++) res.push(rs[off].charCodeAt(0));
      return res;
    }

    /**
     * @type {number}
     * @const
     * @inner
     */
    var BCRYPT_SALT_LEN = 16;

    /**
     * @type {number}
     * @const
     * @inner
     */
    var GENSALT_DEFAULT_LOG2_ROUNDS = 10;

    /**
     * @type {number}
     * @const
     * @inner
     */
    var BLOWFISH_NUM_ROUNDS = 16;

    /**
     * @type {number}
     * @const
     * @inner
     */
    var MAX_EXECUTION_TIME = 100;

    /**
     * @type {Array.<number>}
     * @const
     * @inner
     */
    var P_ORIG = [
      0x243f6a88, 0x85a308d3, 0x13198a2e, 0x03707344, 0xa4093822, 0x299f31d0,
      0x082efa98, 0xec4e6c89, 0x452821e6, 0x38d01377, 0xbe5466cf, 0x34e90c6c,
      0xc0ac29b7, 0xc97c50dd, 0x3f84d5b5, 0xb5470917, 0x9216d5d9, 0x8979fb1b,
    ];

    /**
     * @type {Array.<number>}
     * @const
     * @inner
     */
    var S_ORIG = [
      0xd1310ba6, 0x98dfb5ac, 0x2ffd72db, 0xd01adfb7, 0xb8e1afed, 0x6a267e96,
      0xba7c9045, 0xf12c7f99, 0x24a19947, 0xb3916cf7, 0x0801f2e2, 0x858efc16,
      0x636920d8, 0x71574e69, 0xa458fea3, 0xf4933d7e, 0x0d95748f, 0x728eb658,
      0x718bcd58, 0x82154aee, 0x7b54a41d, 0xc25a59b5, 0x9c30d539, 0x2af26013,
      0xc5d1b023, 0x286085f0, 0xca417918, 0xb8db38ef, 0x8e79dcb0, 0x603a180e,
      0x6c9e0e8b, 0xb01e8a3e, 0xd71577c1, 0xbd314b27, 0x78af2fda, 0x55605c60,
      0xe65525f3, 0xaa55ab94, 0x57489862, 0x63e81440, 0x55ca396a, 0x2aab10b6,
      0xb4cc5c34, 0x1141e8ce, 0xa15486af, 0x7c72e993, 0xb3ee1411, 0x636fbc2a,
      0x2ba9c55d, 0x741831f6, 0xce5c3e16, 0x9b87931e, 0xafd6ba33, 0x6c24cf5c,
      0x7a325381, 0x28958677, 0x3b8f4898, 0x6b4bb9af, 0xc4bfe81b, 0x66282193,
      0x61d809cc, 0xfb21a991, 0x487cac60, 0x5dec8032, 0xef845d5d, 0xe98575b1,
      0xdc262302, 0xeb651b88, 0x23893e81, 0xd396acc5, 0x0f6d6ff3, 0x83f44239,
      0x2e0b4482, 0xa4842004, 0x69c8f04a, 0x9e1f9b5e, 0x21c66842, 0xf6e96c9a,
      0x670c9c61, 0xabd388f0, 0x6a51a0d2, 0xd8542f68, 0x960fa728, 0xab5133a3,
      0x6eef0b6c, 0x137a3be4, 0xba3bf050, 0x7efb2a98, 0xa1f1651d, 0x39af0176,
      0x66ca593e, 0x82430e88, 0x8cee8619, 0x456f9fb4, 0x7d84a5c3, 0x3b8b5ebe,
      0xe06f75d8, 0x85c12073, 0x401a449f, 0x56c16aa6, 0x4ed3aa62, 0x363f7706,
      0x1bfedf72, 0x429b023d, 0x37d0d724, 0xd00a1248, 0xdb0fead3, 0x49f1c09b,
      0x075372c9, 0x80991b7b, 0x25d479d8, 0xf6e8def7, 0xe3fe501a, 0xb6794c3b,
      0x976ce0bd, 0x04c006ba, 0xc1a94fb6, 0x409f60c4, 0x5e5c9ec2, 0x196a2463,
      0x68fb6faf, 0x3e6c53b5, 0x1339b2eb, 0x3b52ec6f, 0x6dfc511f, 0x9b30952c,
      0xcc814544, 0xaf5ebd09, 0xbee3d004, 0xde334afd, 0x660f2807, 0x192e4bb3,
      0xc0cba857, 0x45c8740f, 0xd20b5f39, 0xb9d3fbdb, 0x5579c0bd, 0x1a60320a,
      0xd6a100c6, 0x402c7279, 0x679f25fe, 0xfb1fa3cc, 0x8ea5e9f8, 0xdb3222f8,
      0x3c7516df, 0xfd616b15, 0x2f501ec8, 0xad0552ab, 0x323db5fa, 0xfd238760,
      0x53317b48, 0x3e00df82, 0x9e5c57bb, 0xca6f8ca0, 0x1a87562e, 0xdf1769db,
      0xd542a8f6, 0x287effc3, 0xac6732c6, 0x8c4f5573, 0x695b27b0, 0xbbca58c8,
      0xe1ffa35d, 0xb8f011a0, 0x10fa3d98, 0xfd2183b8, 0x4afcb56c, 0x2dd1d35b,
      0x9a53e479, 0xb6f84565, 0xd28e49bc, 0x4bfb9790, 0xe1ddf2da, 0xa4cb7e33,
      0x62fb1341, 0xcee4c6e8, 0xef20cada, 0x36774c01, 0xd07e9efe, 0x2bf11fb4,
      0x95dbda4d, 0xae909198, 0xeaad8e71, 0x6b93d5a0, 0xd08ed1d0, 0xafc725e0,
      0x8e3c5b2f, 0x8e7594b7, 0x8ff6e2fb, 0xf2122b64, 0x8888b812, 0x900df01c,
      0x4fad5ea0, 0x688fc31c, 0xd1cff191, 0xb3a8c1ad, 0x2f2f2218, 0xbe0e1777,
      0xea752dfe, 0x8b021fa1, 0xe5a0cc0f, 0xb56f74e8, 0x18acf3d6, 0xce89e299,
      0xb4a84fe0, 0xfd13e0b7, 0x7cc43b81, 0xd2ada8d9, 0x165fa266, 0x80957705,
      0x93cc7314, 0x211a1477, 0xe6ad2065, 0x77b5fa86, 0xc75442f5, 0xfb9d35cf,
      0xebcdaf0c, 0x7b3e89a0, 0xd6411bd3, 0xae1e7e49, 0x00250e2d, 0x2071b35e,
      0x226800bb, 0x57b8e0af, 0x2464369b, 0xf009b91e, 0x5563911d, 0x59dfa6aa,
      0x78c14389, 0xd95a537f, 0x207d5ba2, 0x02e5b9c5, 0x83260376, 0x6295cfa9,
      0x11c81968, 0x4e734a41, 0xb3472dca, 0x7b14a94a, 0x1b510052, 0x9a532915,
      0xd60f573f, 0xbc9bc6e4, 0x2b60a476, 0x81e67400, 0x08ba6fb5, 0x571be91f,
      0xf296ec6b, 0x2a0dd915, 0xb6636521, 0xe7b9f9b6, 0xff34052e, 0xc5855664,
      0x53b02d5d, 0xa99f8fa1, 0x08ba4799, 0x6e85076a, 0x4b7a70e9, 0xb5b32944,
      0xdb75092e, 0xc4192623, 0xad6ea6b0, 0x49a7df7d, 0x9cee60b8, 0x8fedb266,
      0xecaa8c71, 0x699a17ff, 0x5664526c, 0xc2b19ee1, 0x193602a5, 0x75094c29,
      0xa0591340, 0xe4183a3e, 0x3f54989a, 0x5b429d65, 0x6b8fe4d6, 0x99f73fd6,
      0xa1d29c07, 0xefe830f5, 0x4d2d38e6, 0xf0255dc1, 0x4cdd2086, 0x8470eb26,
      0x6382e9c6, 0x021ecc5e, 0x09686b3f, 0x3ebaefc9, 0x3c971814, 0x6b6a70a1,
      0x687f3584, 0x52a0e286, 0xb79c5305, 0xaa500737, 0x3e07841c, 0x7fdeae5c,
      0x8e7d44ec, 0x5716f2b8, 0xb03ada37, 0xf0500c0d, 0xf01c1f04, 0x0200b3ff,
      0xae0cf51a, 0x3cb574b2, 0x25837a58, 0xdc0921bd, 0xd19113f9, 0x7ca92ff6,
      0x94324773, 0x22f54701, 0x3ae5e581, 0x37c2dadc, 0xc8b57634, 0x9af3dda7,
      0xa9446146, 0x0fd0030e, 0xecc8c73e, 0xa4751e41, 0xe238cd99, 0x3bea0e2f,
      0x3280bba1, 0x183eb331, 0x4e548b38, 0x4f6db908, 0x6f420d03, 0xf60a04bf,
      0x2cb81290, 0x24977c79, 0x5679b072, 0xbcaf89af, 0xde9a771f, 0xd9930810,
      0xb38bae12, 0xdccf3f2e, 0x5512721f, 0x2e6b7124, 0x501adde6, 0x9f84cd87,
      0x7a584718, 0x7408da17, 0xbc9f9abc, 0xe94b7d8c, 0xec7aec3a, 0xdb851dfa,
      0x63094366, 0xc464c3d2, 0xef1c1847, 0x3215d908, 0xdd433b37, 0x24c2ba16,
      0x12a14d43, 0x2a65c451, 0x50940002, 0x133ae4dd, 0x71dff89e, 0x10314e55,
      0x81ac77d6, 0x5f11199b, 0x043556f1, 0xd7a3c76b, 0x3c11183b, 0x5924a509,
      0xf28fe6ed, 0x97f1fbfa, 0x9ebabf2c, 0x1e153c6e, 0x86e34570, 0xeae96fb1,
      0x860e5e0a, 0x5a3e2ab3, 0x771fe71c, 0x4e3d06fa, 0x2965dcb9, 0x99e71d0f,
      0x803e89d6, 0x5266c825, 0x2e4cc978, 0x9c10b36a, 0xc6150eba, 0x94e2ea78,
      0xa5fc3c53, 0x1e0a2df4, 0xf2f74ea7, 0x361d2b3d, 0x1939260f, 0x19c27960,
      0x5223a708, 0xf71312b6, 0xebadfe6e, 0xeac31f66, 0xe3bc4595, 0xa67bc883,
      0xb17f37d1, 0x018cff28, 0xc332ddef, 0xbe6c5aa5, 0x65582185, 0x68ab9802,
      0xeecea50f, 0xdb2f953b, 0x2aef7dad, 0x5b6e2f84, 0x1521b628, 0x29076170,
      0xecdd4775, 0x619f1510, 0x13cca830, 0xeb61bd96, 0x0334fe1e, 0xaa0363cf,
      0xb5735c90, 0x4c70a239, 0xd59e9e0b, 0xcbaade14, 0xeecc86bc, 0x60622ca7,
      0x9cab5cab, 0xb2f3846e, 0x648b1eaf, 0x19bdf0ca, 0xa02369b9, 0x655abb50,
      0x40685a32, 0x3c2ab4b3, 0x319ee9d5, 0xc021b8f7, 0x9b540b19, 0x875fa099,
      0x95f7997e, 0x623d7da8, 0xf837889a, 0x97e32d77, 0x11ed935f, 0x16681281,
      0x0e358829, 0xc7e61fd6, 0x96dedfa1, 0x7858ba99, 0x57f584a5, 0x1b227263,
      0x9b83c3ff, 0x1ac24696, 0xcdb30aeb, 0x532e3054, 0x8fd948e4, 0x6dbc3128,
      0x58ebf2ef, 0x34c6ffea, 0xfe28ed61, 0xee7c3c73, 0x5d4a14d9, 0xe864b7e3,
      0x42105d14, 0x203e13e0, 0x45eee2b6, 0xa3aaabea, 0xdb6c4f15, 0xfacb4fd0,
      0xc742f442, 0xef6abbb5, 0x654f3b1d, 0x41cd2105, 0xd81e799e, 0x86854dc7,
      0xe44b476a, 0x3d816250, 0xcf62a1f2, 0x5b8d2646, 0xfc8883a0, 0xc1c7b6a3,
      0x7f1524c3, 0x69cb7492, 0x47848a0b, 0x5692b285, 0x095bbf00, 0xad19489d,
      0x1462b174, 0x23820e00, 0x58428d2a, 0x0c55f5ea, 0x1dadf43e, 0x233f7061,
      0x3372f092, 0x8d937e41, 0xd65fecf1, 0x6c223bdb, 0x7cde3759, 0xcbee7460,
      0x4085f2a7, 0xce77326e, 0xa6078084, 0x19f8509e, 0xe8efd855, 0x61d99735,
      0xa969a7aa, 0xc50c06c2, 0x5a04abfc, 0x800bcadc, 0x9e447a2e, 0xc3453484,
      0xfdd56705, 0x0e1e9ec9, 0xdb73dbd3, 0x105588cd, 0x675fda79, 0xe3674340,
      0xc5c43465, 0x713e38d8, 0x3d28f89e, 0xf16dff20, 0x153e21e7, 0x8fb03d4a,
      0xe6e39f2b, 0xdb83adf7, 0xe93d5a68, 0x948140f7, 0xf64c261c, 0x94692934,
      0x411520f7, 0x7602d4f7, 0xbcf46b2e, 0xd4a20068, 0xd4082471, 0x3320f46a,
      0x43b7d4b7, 0x500061af, 0x1e39f62e, 0x97244546, 0x14214f74, 0xbf8b8840,
      0x4d95fc1d, 0x96b591af, 0x70f4ddd3, 0x66a02f45, 0xbfbc09ec, 0x03bd9785,
      0x7fac6dd0, 0x31cb8504, 0x96eb27b3, 0x55fd3941, 0xda2547e6, 0xabca0a9a,
      0x28507825, 0x530429f4, 0x0a2c86da, 0xe9b66dfb, 0x68dc1462, 0xd7486900,
      0x680ec0a4, 0x27a18dee, 0x4f3ffea2, 0xe887ad8c, 0xb58ce006, 0x7af4d6b6,
      0xaace1e7c, 0xd3375fec, 0xce78a399, 0x406b2a42, 0x20fe9e35, 0xd9f385b9,
      0xee39d7ab, 0x3b124e8b, 0x1dc9faf7, 0x4b6d1856, 0x26a36631, 0xeae397b2,
      0x3a6efa74, 0xdd5b4332, 0x6841e7f7, 0xca7820fb, 0xfb0af54e, 0xd8feb397,
      0x454056ac, 0xba489527, 0x55533a3a, 0x20838d87, 0xfe6ba9b7, 0xd096954b,
      0x55a867bc, 0xa1159a58, 0xcca92963, 0x99e1db33, 0xa62a4a56, 0x3f3125f9,
      0x5ef47e1c, 0x9029317c, 0xfdf8e802, 0x04272f70, 0x80bb155c, 0x05282ce3,
      0x95c11548, 0xe4c66d22, 0x48c1133f, 0xc70f86dc, 0x07f9c9ee, 0x41041f0f,
      0x404779a4, 0x5d886e17, 0x325f51eb, 0xd59bc0d1, 0xf2bcc18f, 0x41113564,
      0x257b7834, 0x602a9c60, 0xdff8e8a3, 0x1f636c1b, 0x0e12b4c2, 0x02e1329e,
      0xaf664fd1, 0xcad18115, 0x6b2395e0, 0x333e92e1, 0x3b240b62, 0xeebeb922,
      0x85b2a20e, 0xe6ba0d99, 0xde720c8c, 0x2da2f728, 0xd0127845, 0x95b794fd,
      0x647d0862, 0xe7ccf5f0, 0x5449a36f, 0x877d48fa, 0xc39dfd27, 0xf33e8d1e,
      0x0a476341, 0x992eff74, 0x3a6f6eab, 0xf4f8fd37, 0xa812dc60, 0xa1ebddf8,
      0x991be14c, 0xdb6e6b0d, 0xc67b5510, 0x6d672c37, 0x2765d43b, 0xdcd0e804,
      0xf1290dc7, 0xcc00ffa3, 0xb5390f92, 0x690fed0b, 0x667b9ffb, 0xcedb7d9c,
      0xa091cf0b, 0xd9155ea3, 0xbb132f88, 0x515bad24, 0x7b9479bf, 0x763bd6eb,
      0x37392eb3, 0xcc115979, 0x8026e297, 0xf42e312d, 0x6842ada7, 0xc66a2b3b,
      0x12754ccc, 0x782ef11c, 0x6a124237, 0xb79251e7, 0x06a1bbe6, 0x4bfb6350,
      0x1a6b1018, 0x11caedfa, 0x3d25bdd8, 0xe2e1c3c9, 0x44421659, 0x0a121386,
      0xd90cec6e, 0xd5abea2a, 0x64af674e, 0xda86a85f, 0xbebfe988, 0x64e4c3fe,
      0x9dbc8057, 0xf0f7c086, 0x60787bf8, 0x6003604d, 0xd1fd8346, 0xf6381fb0,
      0x7745ae04, 0xd736fccc, 0x83426b33, 0xf01eab71, 0xb0804187, 0x3c005e5f,
      0x77a057be, 0xbde8ae24, 0x55464299, 0xbf582e61, 0x4e58f48f, 0xf2ddfda2,
      0xf474ef38, 0x8789bdc2, 0x5366f9c3, 0xc8b38e74, 0xb475f255, 0x46fcd9b9,
      0x7aeb2661, 0x8b1ddf84, 0x846a0e79, 0x915f95e2, 0x466e598e, 0x20b45770,
      0x8cd55591, 0xc902de4c, 0xb90bace1, 0xbb8205d0, 0x11a86248, 0x7574a99e,
      0xb77f19b6, 0xe0a9dc09, 0x662d09a1, 0xc4324633, 0xe85a1f02, 0x09f0be8c,
      0x4a99a025, 0x1d6efe10, 0x1ab93d1d, 0x0ba5a4df, 0xa186f20f, 0x2868f169,
      0xdcb7da83, 0x573906fe, 0xa1e2ce9b, 0x4fcd7f52, 0x50115e01, 0xa70683fa,
      0xa002b5c4, 0x0de6d027, 0x9af88c27, 0x773f8641, 0xc3604c06, 0x61a806b5,
      0xf0177a28, 0xc0f586e0, 0x006058aa, 0x30dc7d62, 0x11e69ed7, 0x2338ea63,
      0x53c2dd94, 0xc2c21634, 0xbbcbee56, 0x90bcb6de, 0xebfc7da1, 0xce591d76,
      0x6f05e409, 0x4b7c0188, 0x39720a3d, 0x7c927c24, 0x86e3725f, 0x724d9db9,
      0x1ac15bb4, 0xd39eb8fc, 0xed545578, 0x08fca5b5, 0xd83d7cd3, 0x4dad0fc4,
      0x1e50ef5e, 0xb161e6f8, 0xa28514d9, 0x6c51133c, 0x6fd5c7e7, 0x56e14ec4,
      0x362abfce, 0xddc6c837, 0xd79a3234, 0x92638212, 0x670efa8e, 0x406000e0,
      0x3a39ce37, 0xd3faf5cf, 0xabc27737, 0x5ac52d1b, 0x5cb0679e, 0x4fa33742,
      0xd3822740, 0x99bc9bbe, 0xd5118e9d, 0xbf0f7315, 0xd62d1c7e, 0xc700c47b,
      0xb78c1b6b, 0x21a19045, 0xb26eb1be, 0x6a366eb4, 0x5748ab2f, 0xbc946e79,
      0xc6a376d2, 0x6549c2c8, 0x530ff8ee, 0x468dde7d, 0xd5730a1d, 0x4cd04dc6,
      0x2939bbdb, 0xa9ba4650, 0xac9526e8, 0xbe5ee304, 0xa1fad5f0, 0x6a2d519a,
      0x63ef8ce2, 0x9a86ee22, 0xc089c2b8, 0x43242ef6, 0xa51e03aa, 0x9cf2d0a4,
      0x83c061ba, 0x9be96a4d, 0x8fe51550, 0xba645bd6, 0x2826a2f9, 0xa73a3ae1,
      0x4ba99586, 0xef5562e9, 0xc72fefd3, 0xf752f7da, 0x3f046f69, 0x77fa0a59,
      0x80e4a915, 0x87b08601, 0x9b09e6ad, 0x3b3ee593, 0xe990fd5a, 0x9e34d797,
      0x2cf0b7d9, 0x022b8b51, 0x96d5ac3a, 0x017da67d, 0xd1cf3ed6, 0x7c7d2d28,
      0x1f9f25cf, 0xadf2b89b, 0x5ad6b472, 0x5a88f54c, 0xe029ac71, 0xe019a5e6,
      0x47b0acfd, 0xed93fa9b, 0xe8d3c48d, 0x283b57cc, 0xf8d56629, 0x79132e28,
      0x785f0191, 0xed756055, 0xf7960e44, 0xe3d35e8c, 0x15056dd4, 0x88f46dba,
      0x03a16125, 0x0564f0bd, 0xc3eb9e15, 0x3c9057a2, 0x97271aec, 0xa93a072a,
      0x1b3f6d9b, 0x1e6321f5, 0xf59c66fb, 0x26dcf319, 0x7533d928, 0xb155fdf5,
      0x03563482, 0x8aba3cbb, 0x28517711, 0xc20ad9f8, 0xabcc5167, 0xccad925f,
      0x4de81751, 0x3830dc8e, 0x379d5862, 0x9320f991, 0xea7a90c2, 0xfb3e7bce,
      0x5121ce64, 0x774fbe32, 0xa8b6e37e, 0xc3293d46, 0x48de5369, 0x6413e680,
      0xa2ae0810, 0xdd6db224, 0x69852dfd, 0x09072166, 0xb39a460a, 0x6445c0dd,
      0x586cdecf, 0x1c20c8ae, 0x5bbef7dd, 0x1b588d40, 0xccd2017f, 0x6bb4e3bb,
      0xdda26a7e, 0x3a59ff45, 0x3e350a44, 0xbcb4cdd5, 0x72eacea8, 0xfa6484bb,
      0x8d6612ae, 0xbf3c6f47, 0xd29be463, 0x542f5d9e, 0xaec2771b, 0xf64e6370,
      0x740e0d8d, 0xe75b1357, 0xf8721671, 0xaf537d5d, 0x4040cb08, 0x4eb4e2cc,
      0x34d2466a, 0x0115af84, 0xe1b00428, 0x95983a1d, 0x06b89fb4, 0xce6ea048,
      0x6f3f3b82, 0x3520ab82, 0x011a1d4b, 0x277227f8, 0x611560b1, 0xe7933fdc,
      0xbb3a792b, 0x344525bd, 0xa08839e1, 0x51ce794b, 0x2f32c9b7, 0xa01fbac9,
      0xe01cc87e, 0xbcc7d1f6, 0xcf0111c3, 0xa1e8aac7, 0x1a908749, 0xd44fbd9a,
      0xd0dadecb, 0xd50ada38, 0x0339c32a, 0xc6913667, 0x8df9317c, 0xe0b12b4f,
      0xf79e59b7, 0x43f5bb3a, 0xf2d519ff, 0x27d9459c, 0xbf97222c, 0x15e6fc2a,
      0x0f91fc71, 0x9b941525, 0xfae59361, 0xceb69ceb, 0xc2a86459, 0x12baa8d1,
      0xb6c1075e, 0xe3056a0c, 0x10d25065, 0xcb03a442, 0xe0ec6e0e, 0x1698db3b,
      0x4c98a0be, 0x3278e964, 0x9f1f9532, 0xe0d392df, 0xd3a0342b, 0x8971f21e,
      0x1b0a7441, 0x4ba3348c, 0xc5be7120, 0xc37632d8, 0xdf359f8d, 0x9b992f2e,
      0xe60b6f47, 0x0fe3f11d, 0xe54cda54, 0x1edad891, 0xce6279cf, 0xcd3e7e6f,
      0x1618b166, 0xfd2c1d05, 0x848fd2c5, 0xf6fb2299, 0xf523f357, 0xa6327623,
      0x93a83531, 0x56cccd02, 0xacf08162, 0x5a75ebb5, 0x6e163697, 0x88d273cc,
      0xde966292, 0x81b949d0, 0x4c50901b, 0x71c65614, 0xe6c6c7bd, 0x327a140a,
      0x45e1d006, 0xc3f27b9a, 0xc9aa53fd, 0x62a80f00, 0xbb25bfe2, 0x35bdd2f6,
      0x71126905, 0xb2040222, 0xb6cbcf7c, 0xcd769c2b, 0x53113ec0, 0x1640e3d3,
      0x38abbd60, 0x2547adf0, 0xba38209c, 0xf746ce76, 0x77afa1c5, 0x20756060,
      0x85cbfe4e, 0x8ae88dd8, 0x7aaaf9b0, 0x4cf9aa7e, 0x1948c25c, 0x02fb8a8c,
      0x01c36ae4, 0xd6ebe1f9, 0x90d4f869, 0xa65cdea0, 0x3f09252d, 0xc208e69f,
      0xb74e6132, 0xce77e25b, 0x578fdfe3, 0x3ac372e6,
    ];

    /**
     * @type {Array.<number>}
     * @const
     * @inner
     */
    var C_ORIG = [
      0x4f727068, 0x65616e42, 0x65686f6c, 0x64657253, 0x63727944, 0x6f756274,
    ];

    /**
     * @param {Array.<number>} lr
     * @param {number} off
     * @param {Array.<number>} P
     * @param {Array.<number>} S
     * @returns {Array.<number>}
     * @inner
     */
    function _encipher(lr, off, P, S) {
      // This is our bottleneck: 1714/1905 ticks / 90% - see profile.txt
      var n,
        l = lr[off],
        r = lr[off + 1];
      l ^= P[0];

      /*
      for (var i=0, k=BLOWFISH_NUM_ROUNDS-2; i<=k;)
          // Feistel substitution on left word
          n  = S[l >>> 24],
          n += S[0x100 | ((l >> 16) & 0xff)],
          n ^= S[0x200 | ((l >> 8) & 0xff)],
          n += S[0x300 | (l & 0xff)],
          r ^= n ^ P[++i],
          // Feistel substitution on right word
          n  = S[r >>> 24],
          n += S[0x100 | ((r >> 16) & 0xff)],
          n ^= S[0x200 | ((r >> 8) & 0xff)],
          n += S[0x300 | (r & 0xff)],
          l ^= n ^ P[++i];
      */

      //The following is an unrolled version of the above loop.
      //Iteration 0
      n = S[l >>> 24];
      n += S[0x100 | ((l >> 16) & 0xff)];
      n ^= S[0x200 | ((l >> 8) & 0xff)];
      n += S[0x300 | (l & 0xff)];
      r ^= n ^ P[1];
      n = S[r >>> 24];
      n += S[0x100 | ((r >> 16) & 0xff)];
      n ^= S[0x200 | ((r >> 8) & 0xff)];
      n += S[0x300 | (r & 0xff)];
      l ^= n ^ P[2];
      //Iteration 1
      n = S[l >>> 24];
      n += S[0x100 | ((l >> 16) & 0xff)];
      n ^= S[0x200 | ((l >> 8) & 0xff)];
      n += S[0x300 | (l & 0xff)];
      r ^= n ^ P[3];
      n = S[r >>> 24];
      n += S[0x100 | ((r >> 16) & 0xff)];
      n ^= S[0x200 | ((r >> 8) & 0xff)];
      n += S[0x300 | (r & 0xff)];
      l ^= n ^ P[4];
      //Iteration 2
      n = S[l >>> 24];
      n += S[0x100 | ((l >> 16) & 0xff)];
      n ^= S[0x200 | ((l >> 8) & 0xff)];
      n += S[0x300 | (l & 0xff)];
      r ^= n ^ P[5];
      n = S[r >>> 24];
      n += S[0x100 | ((r >> 16) & 0xff)];
      n ^= S[0x200 | ((r >> 8) & 0xff)];
      n += S[0x300 | (r & 0xff)];
      l ^= n ^ P[6];
      //Iteration 3
      n = S[l >>> 24];
      n += S[0x100 | ((l >> 16) & 0xff)];
      n ^= S[0x200 | ((l >> 8) & 0xff)];
      n += S[0x300 | (l & 0xff)];
      r ^= n ^ P[7];
      n = S[r >>> 24];
      n += S[0x100 | ((r >> 16) & 0xff)];
      n ^= S[0x200 | ((r >> 8) & 0xff)];
      n += S[0x300 | (r & 0xff)];
      l ^= n ^ P[8];
      //Iteration 4
      n = S[l >>> 24];
      n += S[0x100 | ((l >> 16) & 0xff)];
      n ^= S[0x200 | ((l >> 8) & 0xff)];
      n += S[0x300 | (l & 0xff)];
      r ^= n ^ P[9];
      n = S[r >>> 24];
      n += S[0x100 | ((r >> 16) & 0xff)];
      n ^= S[0x200 | ((r >> 8) & 0xff)];
      n += S[0x300 | (r & 0xff)];
      l ^= n ^ P[10];
      //Iteration 5
      n = S[l >>> 24];
      n += S[0x100 | ((l >> 16) & 0xff)];
      n ^= S[0x200 | ((l >> 8) & 0xff)];
      n += S[0x300 | (l & 0xff)];
      r ^= n ^ P[11];
      n = S[r >>> 24];
      n += S[0x100 | ((r >> 16) & 0xff)];
      n ^= S[0x200 | ((r >> 8) & 0xff)];
      n += S[0x300 | (r & 0xff)];
      l ^= n ^ P[12];
      //Iteration 6
      n = S[l >>> 24];
      n += S[0x100 | ((l >> 16) & 0xff)];
      n ^= S[0x200 | ((l >> 8) & 0xff)];
      n += S[0x300 | (l & 0xff)];
      r ^= n ^ P[13];
      n = S[r >>> 24];
      n += S[0x100 | ((r >> 16) & 0xff)];
      n ^= S[0x200 | ((r >> 8) & 0xff)];
      n += S[0x300 | (r & 0xff)];
      l ^= n ^ P[14];
      //Iteration 7
      n = S[l >>> 24];
      n += S[0x100 | ((l >> 16) & 0xff)];
      n ^= S[0x200 | ((l >> 8) & 0xff)];
      n += S[0x300 | (l & 0xff)];
      r ^= n ^ P[15];
      n = S[r >>> 24];
      n += S[0x100 | ((r >> 16) & 0xff)];
      n ^= S[0x200 | ((r >> 8) & 0xff)];
      n += S[0x300 | (r & 0xff)];
      l ^= n ^ P[16];
      lr[off] = r ^ P[BLOWFISH_NUM_ROUNDS + 1];
      lr[off + 1] = l;
      return lr;
    }

    /**
     * @param {Array.<number>} data
     * @param {number} offp
     * @returns {{key: number, offp: number}}
     * @inner
     */
    function _streamtoword(data, offp) {
      for (var i = 0, word = 0; i < 4; ++i)
        (word = (word << 8) | (data[offp] & 0xff)),
          (offp = (offp + 1) % data.length);
      return {
        key: word,
        offp: offp,
      };
    }

    /**
     * @param {Array.<number>} key
     * @param {Array.<number>} P
     * @param {Array.<number>} S
     * @inner
     */
    function _key(key, P, S) {
      var offset = 0,
        lr = [0, 0],
        plen = P.length,
        slen = S.length,
        sw;
      for (var i = 0; i < plen; i++)
        (sw = _streamtoword(key, offset)),
          (offset = sw.offp),
          (P[i] = P[i] ^ sw.key);
      for (i = 0; i < plen; i += 2)
        (lr = _encipher(lr, 0, P, S)), (P[i] = lr[0]), (P[i + 1] = lr[1]);
      for (i = 0; i < slen; i += 2)
        (lr = _encipher(lr, 0, P, S)), (S[i] = lr[0]), (S[i + 1] = lr[1]);
    }

    /**
     * Expensive key schedule Blowfish.
     * @param {Array.<number>} data
     * @param {Array.<number>} key
     * @param {Array.<number>} P
     * @param {Array.<number>} S
     * @inner
     */
    function _ekskey(data, key, P, S) {
      var offp = 0,
        lr = [0, 0],
        plen = P.length,
        slen = S.length,
        sw;
      for (var i = 0; i < plen; i++)
        (sw = _streamtoword(key, offp)),
          (offp = sw.offp),
          (P[i] = P[i] ^ sw.key);
      offp = 0;
      for (i = 0; i < plen; i += 2)
        (sw = _streamtoword(data, offp)),
          (offp = sw.offp),
          (lr[0] ^= sw.key),
          (sw = _streamtoword(data, offp)),
          (offp = sw.offp),
          (lr[1] ^= sw.key),
          (lr = _encipher(lr, 0, P, S)),
          (P[i] = lr[0]),
          (P[i + 1] = lr[1]);
      for (i = 0; i < slen; i += 2)
        (sw = _streamtoword(data, offp)),
          (offp = sw.offp),
          (lr[0] ^= sw.key),
          (sw = _streamtoword(data, offp)),
          (offp = sw.offp),
          (lr[1] ^= sw.key),
          (lr = _encipher(lr, 0, P, S)),
          (S[i] = lr[0]),
          (S[i + 1] = lr[1]);
    }

    /**
     * Internaly crypts a string.
     * @param {Array.<number>} b Bytes to crypt
     * @param {Array.<number>} salt Salt bytes to use
     * @param {number} rounds Number of rounds
     * @param {function(Error, Array.<number>=)=} callback Callback receiving the error, if any, and the resulting bytes. If
     *  omitted, the operation will be performed synchronously.
     *  @param {function(number)=} progressCallback Callback called with the current progress
     * @returns {!Array.<number>|undefined} Resulting bytes if callback has been omitted, otherwise `undefined`
     * @inner
     */
    function _crypt(b, salt, rounds, callback, progressCallback) {
      var cdata = C_ORIG.slice(),
        clen = cdata.length,
        err;

      // Validate
      if (rounds < 4 || rounds > 31) {
        err = Error("Illegal number of rounds (4-31): " + rounds);
        if (callback) {
          nextTick(callback.bind(this, err));
          return;
        } else throw err;
      }
      if (salt.length !== BCRYPT_SALT_LEN) {
        err = Error(
          "Illegal salt length: " + salt.length + " != " + BCRYPT_SALT_LEN,
        );
        if (callback) {
          nextTick(callback.bind(this, err));
          return;
        } else throw err;
      }
      rounds = (1 << rounds) >>> 0;
      var P,
        S,
        i = 0,
        j;

      //Use typed arrays when available - huge speedup!
      if (typeof Int32Array === "function") {
        P = new Int32Array(P_ORIG);
        S = new Int32Array(S_ORIG);
      } else {
        P = P_ORIG.slice();
        S = S_ORIG.slice();
      }
      _ekskey(salt, b, P, S);

      /**
       * Calcualtes the next round.
       * @returns {Array.<number>|undefined} Resulting array if callback has been omitted, otherwise `undefined`
       * @inner
       */
      function next() {
        if (progressCallback) progressCallback(i / rounds);
        if (i < rounds) {
          var start = Date.now();
          for (; i < rounds; ) {
            i = i + 1;
            _key(b, P, S);
            _key(salt, P, S);
            if (Date.now() - start > MAX_EXECUTION_TIME) break;
          }
        } else {
          for (i = 0; i < 64; i++)
            for (j = 0; j < clen >> 1; j++) _encipher(cdata, j << 1, P, S);
          var ret = [];
          for (i = 0; i < clen; i++)
            ret.push(((cdata[i] >> 24) & 0xff) >>> 0),
              ret.push(((cdata[i] >> 16) & 0xff) >>> 0),
              ret.push(((cdata[i] >> 8) & 0xff) >>> 0),
              ret.push((cdata[i] & 0xff) >>> 0);
          if (callback) {
            callback(null, ret);
            return;
          } else return ret;
        }
        if (callback) nextTick(next);
      }

      // Async
      if (typeof callback !== "undefined") {
        next();

        // Sync
      } else {
        var res;
        while (true)
          if (typeof (res = next()) !== "undefined") return res || [];
      }
    }

    /**
     * Internally hashes a password.
     * @param {string} password Password to hash
     * @param {?string} salt Salt to use, actually never null
     * @param {function(Error, string=)=} callback Callback receiving the error, if any, and the resulting hash. If omitted,
     *  hashing is performed synchronously.
     *  @param {function(number)=} progressCallback Callback called with the current progress
     * @returns {string|undefined} Resulting hash if callback has been omitted, otherwise `undefined`
     * @inner
     */
    function _hash(password, salt, callback, progressCallback) {
      var err;
      if (typeof password !== "string" || typeof salt !== "string") {
        err = Error("Invalid string / salt: Not a string");
        if (callback) {
          nextTick(callback.bind(this, err));
          return;
        } else throw err;
      }

      // Validate the salt
      var minor, offset;
      if (salt.charAt(0) !== "$" || salt.charAt(1) !== "2") {
        err = Error("Invalid salt version: " + salt.substring(0, 2));
        if (callback) {
          nextTick(callback.bind(this, err));
          return;
        } else throw err;
      }
      if (salt.charAt(2) === "$")
        (minor = String.fromCharCode(0)), (offset = 3);
      else {
        minor = salt.charAt(2);
        if (
          (minor !== "a" && minor !== "b" && minor !== "y") ||
          salt.charAt(3) !== "$"
        ) {
          err = Error("Invalid salt revision: " + salt.substring(2, 4));
          if (callback) {
            nextTick(callback.bind(this, err));
            return;
          } else throw err;
        }
        offset = 4;
      }

      // Extract number of rounds
      if (salt.charAt(offset + 2) > "$") {
        err = Error("Missing salt rounds");
        if (callback) {
          nextTick(callback.bind(this, err));
          return;
        } else throw err;
      }
      var r1 = parseInt(salt.substring(offset, offset + 1), 10) * 10,
        r2 = parseInt(salt.substring(offset + 1, offset + 2), 10),
        rounds = r1 + r2,
        real_salt = salt.substring(offset + 3, offset + 25);
      password += minor >= "a" ? "\x00" : "";
      var passwordb = utf8Array(password),
        saltb = base64_decode(real_salt, BCRYPT_SALT_LEN);

      /**
       * Finishes hashing.
       * @param {Array.<number>} bytes Byte array
       * @returns {string}
       * @inner
       */
      function finish(bytes) {
        var res = [];
        res.push("$2");
        if (minor >= "a") res.push(minor);
        res.push("$");
        if (rounds < 10) res.push("0");
        res.push(rounds.toString());
        res.push("$");
        res.push(base64_encode(saltb, saltb.length));
        res.push(base64_encode(bytes, C_ORIG.length * 4 - 1));
        return res.join("");
      }

      // Sync
      if (typeof callback == "undefined")
        return finish(_crypt(passwordb, saltb, rounds));
      // Async
      else {
        _crypt(
          passwordb,
          saltb,
          rounds,
          function (err, bytes) {
            if (err) callback(err, null);
            else callback(null, finish(bytes));
          },
          progressCallback,
        );
      }
    }

    /**
     * Encodes a byte array to base64 with up to len bytes of input, using the custom bcrypt alphabet.
     * @function
     * @param {!Array.<number>} bytes Byte array
     * @param {number} length Maximum input length
     * @returns {string}
     */
    function encodeBase64(bytes, length) {
      return base64_encode(bytes, length);
    }

    /**
     * Decodes a base64 encoded string to up to len bytes of output, using the custom bcrypt alphabet.
     * @function
     * @param {string} string String to decode
     * @param {number} length Maximum output length
     * @returns {!Array.<number>}
     */
    function decodeBase64(string, length) {
      return base64_decode(string, length);
    }
    var _default = (_exports.default = {
      setRandomFallback,
      genSaltSync,
      genSalt,
      hashSync,
      hash,
      compareSync,
      compare,
      getRounds,
      getSalt,
      truncates,
      encodeBase64,
      decodeBase64,
    });
  },
);


/* ===================== 00_Config.gs ===================== */
/**
 * Módulo: Configuración general y catálogos base
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes (Pago, Compra y Servicio)
 * Versión: 1.1.3-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

/**
 * Ejecútela desde el editor de Apps Script si el sistema muestra "No cuentas con el permiso…".
 * Pide de una sola vez TODOS los permisos del sistema: en la pantalla de Google marque "Seleccionar todo".
 * Al terminar envía un correo de confirmación a la cuenta dueña.
 */
function autorizarPermisos() {
  if (typeof ScriptApp.requireAllScopes === 'function') ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  try { CacheService.getScriptCache().remove('aviso_permisos_v1'); PropertiesService.getScriptProperties().deleteProperty('ALERTA_PERMISOS'); } catch (e) {}
  UrlFetchApp.fetch('https://www.googleapis.com/oauth2/v3/certs', { muteHttpExceptions: true });
  const destino = String(Session.getEffectiveUser().getEmail() || '');
  MailApp.sendEmail(destino, '[ERP Guanipa] Permisos completos', 'El sistema tiene todos sus permisos. Las solicitudes de acceso llegarán a este correo. © Soluciones AFFINITY');
  console.log('Permisos completos. Correo de confirmación enviado a ' + destino);
}

/** Nombre anterior (v1.0.8): se mantiene para quien siga las instrucciones viejas. */
function autorizarCorreo() {
  autorizarPermisos();
}


const APP = {
  nombre: 'ERP Guanipa · Órdenes',
  version: '1.1.10-beta',
  zona: 'America/Caracas',
  nombreLibro: 'ERP Guanipa - Base de Datos',
  nombreCarpetaRaiz: 'ERP Guanipa - Documentos'
};

// ID de cliente OAuth (público). La propiedad del script GOOGLE_CLIENT_ID, si existe, tiene prioridad.
const GOOGLE_CLIENT_ID_PREDETERMINADO = '3906052684-d0ed8n08oecuqdcfoaj25s46523fa1d6.apps.googleusercontent.com';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio',
  'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const CATEGORIA_NOMINA = 'Pagos de Nómina';

const CATEGORIAS_BASE = [
  { nombre: 'Ayudas Económicas', color: '#ffcdd2' },
  { nombre: 'Servicios Públicos, Infraestructura y Obras', color: '#fff9c4' },
  { nombre: 'Servicios Profesionales', color: '#fff9c4' },
  { nombre: 'Suministros', color: '#bbdefb' },
  { nombre: 'Tecnología', color: '#bbdefb' },
  { nombre: 'Dozavos', color: '#ffe0b2' },
  { nombre: 'Créditos Adicionales', color: '#ffe0b2' },
  { nombre: 'Subvenciones', color: '#ffe0b2' },
  { nombre: CATEGORIA_NOMINA, color: '#ffe0b2' },
  { nombre: 'Honorarios Profesionales', color: '#ffe0b2' },
  { nombre: 'Comunicación, Publicidad y Logística', color: '#c8e6c9' },
  { nombre: 'Viáticos, Transporte y Representación', color: '#b2ebf2' },
  { nombre: 'Correcciones Puntuales', color: '#e1bee7' }
];

const BANCOS = {
  '0102': 'BANCO DE VENEZUELA',
  '0104': 'BANCO VENEZOLANO DE CREDITO',
  '0105': 'BANCO MERCANTIL',
  '0108': 'BANCO PROVINCIAL',
  '0114': 'BANCARIBE',
  '0115': 'BANCO EXTERIOR',
  '0128': 'BANCO CARONI',
  '0134': 'BANESCO',
  '0137': 'BANCO SOFITASA',
  '0138': 'BANCO PLAZA',
  '0146': 'BANGENTE',
  '0151': 'BFC BANCO FONDO COMUN',
  '0156': '100% BANCO',
  '0157': 'DELSUR BANCO UNIVERSAL',
  '0163': 'BANCO DEL TESORO',
  '0166': 'BANCO AGRICOLA DE VENEZUELA',
  '0168': 'BANCRECER',
  '0169': 'BANCO MIBANCO',
  '0171': 'BANCO ACTIVO',
  '0172': 'BANCAMIGA',
  '0173': 'BANCO INTERNACIONAL DE DESARROLLO',
  '0174': 'BANPLUS',
  '0175': 'BANCO BICENTENARIO',
  '0177': 'BANFANB',
  '0178': 'N58 BANCO DIGITAL',
  '0191': 'BANCO NACIONAL DE CREDITO (BNC)'
};

const PERMISOS_OPERATIVOS = ['ver', 'pagos.editar', 'pagos.importar', 'op.generar', 'op.anular', 'oc.editar', 'oc.anular',
  'beneficiarios.editar', 'tasas.editar'];
const CONSULTA_COMPLETA = ['ver', 'panel.ver', 'detalle.ver', 'tasas.ver', 'oc.imprimir', 'op.imprimir'];

const ROLES = {
  SUPERADMIN: { nombre: 'Superadmin', permisos: ['*'] },
  DIRECTOR: { nombre: 'Director', permisos: [...CONSULTA_COMPLETA, 'configuracion.ver', 'auditoria.ver', 'ordenes.exportar'] },
  COORDINADOR: {
    nombre: 'Coordinador',
    permisos: [...CONSULTA_COMPLETA, 'pagos.crear', 'pagos.editar', 'pagos.corregir', 'pagos.importar', 'op.generar', 'op.anular',
      'oc.crear', 'oc.editar', 'oc.anular', 'beneficiarios.crear', 'beneficiarios.editar', 'unidades.agregar']
  },
  APOYO: {
    nombre: 'Apoyo',
    permisos: ['ver', 'resumen.reducido', 'pagos.crear', 'oc.crear', 'oc.imprimir', 'beneficiarios.crear']
  },
  AUDITOR: { nombre: 'Auditor', permisos: ['ver', 'panel.ver', 'resumen.reducido'] }
};

// Los permisos anteriores se conservan en fichas pendientes de asignación por TI.
const ROLES_ANTERIORES = {
  ADMINISTRACION: {
    nombre: 'Administración',
    permisos: [...CONSULTA_COMPLETA, ...PERMISOS_OPERATIVOS, 'pagos.crear', 'pagos.numero', 'oc.crear', 'beneficiarios.crear']
  },
  TESORERIA: {
    nombre: 'Tesorería',
    permisos: [...CONSULTA_COMPLETA, ...PERMISOS_OPERATIVOS, 'pagos.crear', 'pagos.numero', 'oc.crear', 'beneficiarios.crear']
  },
  COMPRAS: {
    nombre: 'Compras',
    permisos: [...CONSULTA_COMPLETA, 'oc.crear', 'oc.editar', 'beneficiarios.crear', 'beneficiarios.editar']
  },
  CONSULTA: { nombre: 'Consulta', permisos: CONSULTA_COMPLETA }
};

// Porcentajes y bases tomados de la plantilla vigente. Validar con Administración y Hacienda.
const RETENCIONES_BASE = [
  { codigo: 'ANTICIPO', nombre: 'ANTICIPO', porcentaje: null, base: 'NINGUNA', fila_titulo: true },
  { codigo: 'FIEL_CUMPLIMIENTO', nombre: '10% RETENCIÓN FIEL CUMPLIMIENTO', porcentaje: 10, base: 'BASE' },
  { codigo: 'LABORAL', nombre: '5% RETENCIÓN LABORAL', porcentaje: 5, base: 'BASE' },
  { codigo: 'IVA', nombre: 'I.V.A', porcentaje: 75, base: 'IVA' },
  { codigo: 'ISLR', nombre: 'I.S.L.R.', porcentaje: 2, base: 'BASE' },
  { codigo: 'MUNICIPAL', nombre: 'RETENCIÓN IMPUESTO MUNICIPAL', porcentaje: 2, base: 'BASE' },
  { codigo: 'TIMBRE', nombre: 'TIMBRE FISCAL', porcentaje: 0.1, base: 'BASE' },
  { codigo: 'FONDO_NEGRO', nombre: 'FONDO NEGRO PRIMERO', porcentaje: 3, base: 'TOTAL' },
  { codigo: 'SUBSIDIO_ALIMENTICIO', nombre: 'FONDO  SUBSIDIO ALIMENTICIO', porcentaje: 0.5, base: 'BASE' },
  { codigo: 'FONDO_UNICO', nombre: 'FONDO ÚNICO MUNICIPAL', porcentaje: 1, base: 'BASE' }
];

const UNIDADES_BASE = [
  'DESPACHO DEL ALCALDE', 'DIRECCIÓN GENERAL', 'TALENTO HUMANO', 'COMPRAS', 'CONTABILIDAD',
  'ADMINISTRACIÓN', 'TESORERÍA', 'PRESUPUESTO', 'HACIENDA', 'TECNOLOGÍAS DE LA INFORMACIÓN'
];

// Los datos sensibles (cuenta bancaria, firmantes) no van aquí: viven en 99_DatosLocales.gs, fuera de git.
const CONFIG_BASE = {
  institucion: {
    descripcion: 'Datos del membrete',
    valor: {
      pais: 'REPÚBLICA BOLIVARIANA DE VENEZUELA',
      estado: 'ESTADO ANZOÁTEGUI',
      nombre: 'ALCALDÍA DEL MUNICIPIO GUANIPA',
      rif: 'G-200003740',
      ciudad: 'SAN JOSÉ DE GUANIPA',
      lugar_compra: 'ALCALDÍA DEL MUNICIPIO BOLIVARIANO GUANIPA',
      pie: 'Dirección: Alcaldía del Municipio Guanipa, Av. Fernández Padilla. Edificio Municipal.',
      telefono: 'Telf. (0283)2551202'
    }
  },
  cuenta_debito: {
    descripcion: 'Cuenta de la Alcaldía desde la que se realizan los pagos',
    valor: { tipo_pago: 'TRANSFERENCIA BANCARIA', banco: '', numero: '' }
  },
  firmas_op: {
    descripcion: 'Firmantes de la Orden de Pago (en el orden de la plantilla)',
    valor: [
      { cargo: 'JEFA DEL AREA DE TESORERÍA', nombre: '' },
      { cargo: 'DIRECTORA DE PRESUPUESTO', nombre: '' },
      { cargo: 'DIRECTORA DE GESTIÓN ADMINISTRATIVA Y FINANCIERA', nombre: '' },
      { cargo: 'ALCALDE', nombre: '' }
    ]
  },
  firmas_oc: {
    descripcion: 'Casillas de firma de la Orden de Compra/Servicio',
    valor: ['CONTROL INTERNO', 'JEFE DE COMPRAS', 'PRESUPUESTO', 'ADMINISTRACIÓN', 'ALCALDE', 'PROVEEDOR']
  },
  iva_pct: { descripcion: 'Alícuota general de IVA (%)', valor: 16 },
  retenciones: { descripcion: 'Retenciones de la Orden de Pago', valor: RETENCIONES_BASE },
  categorias: { descripcion: 'Categorías de pago', valor: CATEGORIAS_BASE },
  unidades: { descripcion: 'Unidades solicitantes', valor: UNIDADES_BASE },
  correlativos: {
    descripcion: 'Próximo número a asignar por tipo de documento',
    valor: { op: 1, oc: 1, os: 1 }
  },
  beneficiario_nomina: {
    descripcion: 'Nombre que se asigna a los movimientos de nómina de la conciliación',
    valor: 'PAGO DE NÓMINA'
  },
  tolerancia_diferencia: {
    descripcion: 'Diferencia máxima (Bs.) aceptada entre lo pagado y el neto calculado de la OP',
    valor: 0.01
  },
  correo_solicitudes: {
    descripcion: 'Correo que recibe las solicitudes de acceso (vacío: la cuenta dueña del sistema)',
    valor: ''
  },
  umbral_fondo_negro: {
    descripcion: 'Total de factura (Bs.) a partir del cual se aplica automáticamente el Fondo Negro Primero',
    valor: 100000
  }
};

/** Categorías que por defecto no llevan factura (pagos a particulares, transferencias entre entes). */
const CATEGORIAS_SIN_FACTURA = ['Ayudas Económicas', 'Dozavos', 'Créditos Adicionales', 'Subvenciones', CATEGORIA_NOMINA, 'Correcciones Puntuales'];

/** Orden de las retenciones en el formulario: las más usadas primero. La impresión respeta la plantilla. */
const ORDEN_RETENCIONES_FORMULARIO = ['IVA', 'ISLR', 'TIMBRE', 'MUNICIPAL'];
const CODIGO_FONDO_NEGRO = 'FONDO_NEGRO';

/** Valor inicial de un parámetro: base del código, sustituido por 99_DatosLocales.gs si existe. */
function valorConfigInicial(clave) {
  const locales = typeof DATOS_LOCALES !== 'undefined' ? DATOS_LOCALES : {};
  if (locales[clave] !== undefined) return JSON.parse(JSON.stringify(locales[clave]));
  return CONFIG_BASE[clave] ? JSON.parse(JSON.stringify(CONFIG_BASE[clave].valor)) : null;
}


/* ===================== 01_Utilidades.gs ===================== */
/**
 * Módulo: Utilidades (formatos venezolanos, fechas, documentos, cuentas)
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.1.0-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

class ErrorApp extends Error {
  constructor(mensaje, codigo, detalle) {
    super(mensaje);
    this.name = 'ErrorApp';
    this.codigo = codigo || 'ERROR';
    this.detalle = detalle || null;
  }
}

function redondear2(n) {
  const v = Number(n);
  if (!isFinite(v)) return 0;
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

/** Convierte textos con formato venezolano o estadounidense a número. */
function aNumero(valor) {
  if (valor === null || valor === undefined || valor === '') return null;
  if (typeof valor === 'number') return isFinite(valor) ? valor : null;
  let s = String(valor).replace(/bs\.?|us\$|\$|\s/gi, '').trim();
  if (!s) return null;
  const negativo = /^\(.*\)$/.test(s) || s.startsWith('-');
  s = s.replace(/[()\-+]/g, '');
  const ultComa = s.lastIndexOf(',');
  const ultPunto = s.lastIndexOf('.');
  if (ultComa > -1 && ultPunto > -1) {
    const decimal = ultComa > ultPunto ? ',' : '.';
    const miles = decimal === ',' ? '.' : ',';
    s = s.split(miles).join('').replace(decimal, '.');
  } else if (ultComa > -1) {
    // Una sola coma se toma como decimal (formato venezolano); varias comas son separadores de miles.
    const grupos = s.split(',');
    s = grupos.length > 2 ? grupos.join('') : s.replace(',', '.');
  } else if (ultPunto > -1) {
    const grupos = s.split('.');
    const esMiles = grupos.length > 2 || (grupos[grupos.length - 1].length === 3);
    if (esMiles) s = grupos.join('');
  }
  const n = Number(s);
  if (!isFinite(n)) return null;
  return negativo ? -n : n;
}

function formatearFecha(fecha, patron) {
  return Utilities.formatDate(fecha, APP.zona, patron);
}

function hoyISO() {
  return formatearFecha(new Date(), 'yyyy-MM-dd');
}

function ahoraISO() {
  return formatearFecha(new Date(), "yyyy-MM-dd'T'HH:mm:ss");
}

function esFechaISO(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
}

/** Acepta Date, serial de Excel, dd/mm/aaaa, d/m/aa, aaaa-mm-dd. Devuelve 'aaaa-mm-dd' o ''. */
function aFechaISO(valor) {
  if (valor === null || valor === undefined || valor === '') return '';
  if (Object.prototype.toString.call(valor) === '[object Date]') {
    return isNaN(valor.getTime()) ? '' : formatearFecha(valor, 'yyyy-MM-dd');
  }
  if (typeof valor === 'number') {
    if (valor > 20000 && valor < 80000) {
      const ms = Math.round((valor - 25569) * 86400 * 1000);
      const d = new Date(ms);
      const p = (n) => String(n).padStart(2, '0');
      return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
    }
    return '';
  }
  const s = String(valor).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return componerFecha(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
  if (m) {
    let anio = +m[3];
    if (anio < 100) anio += 2000;
    return componerFecha(anio, +m[2], +m[1]);
  }
  return '';
}

function componerFecha(anio, mes, dia) {
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return '';
  const d = new Date(Date.UTC(anio, mes - 1, dia));
  if (d.getUTCMonth() !== mes - 1) return '';
  return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

function sumarDias(fechaISO, dias) {
  const [a, m, d] = fechaISO.split('-').map(Number);
  const f = new Date(Date.UTC(a, m - 1, d + dias));
  return `${f.getUTCFullYear()}-${String(f.getUTCMonth() + 1).padStart(2, '0')}-${String(f.getUTCDate()).padStart(2, '0')}`;
}

/** 'aaaa-mm-dd' → 'dd/mm/aaaa' (o 'd/m/aaaa' si sinCeros). */
function fechaVE(fechaISO, sinCeros) {
  if (!esFechaISO(fechaISO)) return '';
  const [a, m, d] = fechaISO.split('-');
  return sinCeros ? `${+d}/${+m}/${a}` : `${d}/${m}/${a}`;
}

function formatoNumeroVE(n, decimales) {
  const dec = decimales === undefined ? 2 : decimales;
  const v = Number(n);
  if (!isFinite(v)) return '';
  const negativo = v < 0;
  const fijo = Math.abs(v).toFixed(dec);
  const [entero, fraccion] = fijo.split('.');
  const conMiles = entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (negativo ? '-' : '') + conMiles + (fraccion ? ',' + fraccion : '');
}

/** Formato para mensajes: 1.250,50 Bs. */
function formatoBs(n) {
  return formatoNumeroVE(n, 2) + ' Bs.';
}

/** Formato de las plantillas impresas: Bs10.263.128,30 */
function formatoBsPlantilla(n) {
  if (n === null || n === undefined || n === '') return '';
  return 'Bs' + formatoNumeroVE(n, 2);
}

function formatoUsdPlantilla(n) {
  if (n === null || n === undefined || n === '') return '';
  return '$' + formatoNumeroVE(n, 2);
}

/** Nombre o razón social en mayúsculas con comas uniformes ("EMPRESA ,C.A" → "EMPRESA, C.A"). */
function normalizarNombre(s) {
  return mayusculas(s).replace(/\s*,\s*/g, ', ').replace(/\s+\./g, '.').replace(/,\s*$/, '').trim();
}

function normalizarTexto(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toUpperCase().replace(/\s+/g, ' ').trim();
}

/** Orden de columna sobre el resultado completo, con valores vacíos al final. */
function comparadorListadoOrdenes(datos, desempate) {
  const campo = { fecha: 'fecha', proveedor: 'beneficiario', numero: 'numero' }[datos.ordenar_por];
  if (!['fecha', 'beneficiario', 'numero'].includes(campo)) return desempate;
  const sentido = datos.direccion === 'asc' ? 1 : -1;
  const colacion = campo === 'beneficiario' ? new Intl.Collator('es', { sensitivity: 'base', numeric: true }) : null;
  return (a, b) => {
    const izquierda = a[campo] || '';
    const derecha = b[campo] || '';
    if (!izquierda || !derecha) {
      return izquierda ? -1 : derecha ? 1 : desempate(a, b);
    }
    let orden;
    if (colacion) orden = colacion.compare(izquierda, derecha);
    else if (campo === 'numero') orden = Number(izquierda) - Number(derecha);
    else orden = izquierda < derecha ? -1 : izquierda > derecha ? 1 : 0;
    return orden ? sentido * orden : desempate(a, b);
  };
}

function mayusculas(s) {
  return String(s || '').replace(/\s+/g, ' ').trim().toUpperCase();
}

/** Deja solo dígitos y quita ceros a la izquierda (para buscar y comparar). */
function limpiarDocumento(doc) {
  const d = String(doc === null || doc === undefined ? '' : doc).replace(/\D/g, '').replace(/^0+/, '');
  return d;
}

function normalizarTipoDoc(tipo) {
  const nombre = String(tipo || '').trim().toUpperCase();
  if (nombre === 'FP' || nombre === 'FIRMA PERSONAL') return 'FP';
  const t = nombre.charAt(0);
  return ['V', 'E', 'J', 'G', 'P', 'C'].indexOf(t) > -1 ? t : '';
}

function esRif(tipo) {
  return ['J', 'G', 'C', 'FP'].indexOf(normalizarTipoDoc(tipo)) > -1;
}

/** Valor de la letra para el dígito verificador del RIF (SENIAT). C no tiene valor conocido: no se calcula. */
const VALOR_LETRA_RIF = { V: 1, E: 2, J: 3, P: 4, G: 5 };
const PESOS_RIF = [3, 2, 7, 6, 5, 4, 3, 2];

/** Dígito verificador del RIF a partir de la letra y los 8 dígitos (módulo 11). Null si no aplica. */
function digitoVerificadorRif(tipo, cuerpo) {
  const t = normalizarTipoDoc(tipo);
  const d = soloDigitos(cuerpo);
  if (!VALOR_LETRA_RIF[t] || !d || d.length > 8) return null;
  const ocho = ('00000000' + d).slice(-8);
  const suma = VALOR_LETRA_RIF[t] * 4 + PESOS_RIF.reduce((s, peso, i) => s + Number(ocho.charAt(i)) * peso, 0);
  const resto = 11 - (suma % 11);
  return resto >= 10 ? 0 : resto;
}

/** Cuerpo (8 dígitos, con ceros a la izquierda) y dígito verificador de un RIF. */
function partesRif(doc) {
  let d = soloDigitos(doc);
  while (d.length > 9 && d.charAt(0) === '0') d = d.substring(1);
  if (d.length === 9) return { cuerpo: d.substring(0, 8), dv: d.charAt(8) };
  if (!d || d.length > 9) return { cuerpo: d, dv: null };
  return { cuerpo: ('00000000' + d).slice(-8), dv: null };
}

/**
 * Agrega el dígito verificador a un RIF que llega sin él (el BDV y muchos listados lo omiten,
 * y al escribirlo como número se pierden los ceros de la izquierda). Si ya tiene 9 dígitos no se toca.
 */
function completarRif(tipo, doc) {
  const d = normalizarDocumento(tipo, doc);
  if (!esRif(tipo) || !d || d.length >= 9 || d.length < 6) return d;
  const dv = digitoVerificadorRif(tipo, d);
  return dv === null ? d : ('00000000' + d).slice(-8) + dv;
}

/** Forma de guardar: la cédula sin ceros a la izquierda; el RIF conserva sus 9 dígitos (con dígito verificador). */
function normalizarDocumento(tipo, doc) {
  let d = soloDigitos(doc);
  if (normalizarTipoDoc(tipo) === 'FP') return d;
  if (esRif(tipo)) {
    while (d.length > 9 && d.charAt(0) === '0') d = d.substring(1);
    return d;
  }
  return d.replace(/^0+/, '');
}

/** Reglas: cédula V/E de 6 a 8 dígitos; RIF J/G/C de 9 dígitos con dígito verificador correcto; pasaporte de 5 a 12. */
function estadoDocumento(tipo, doc) {
  const t = normalizarTipoDoc(tipo);
  const d = normalizarDocumento(t, doc);
  if (!d || !Number(d)) return 'INCOMPLETO (SIN DOCUMENTO)';
  if (!t) return 'ERROR (FALTA EL TIPO V/E/J/G)';
  if (t === 'V' || t === 'E') return d.length >= 6 && d.length <= 8 ? 'VÁLIDO' : `ERROR (CÉDULA DE ${d.length} DÍG.: DEBE TENER 6 A 8)`;
  if (esRif(t)) {
    if (d.length === 9) {
      const dv = digitoVerificadorRif(t, d.substring(0, 8));
      return dv === null || String(dv) === d.charAt(8) ? 'VÁLIDO' : `ERROR (DÍGITO VERIFICADOR ${d.charAt(8)}: DEBERÍA SER ${dv})`;
    }
    if (d.length >= 6 && d.length <= 8) {
      const dv = digitoVerificadorRif(t, d);
      return `ERROR (RIF DE ${d.length} DÍG.: FALTA EL DÍGITO VERIFICADOR${dv === null ? '' : ', SERÍA ' + dv})`;
    }
    return `ERROR (RIF DE ${d.length} DÍG.: DEBE TENER 9)`;
  }
  return d.length >= 5 && d.length <= 12 ? 'VÁLIDO' : `ERROR (PASAPORTE DE ${d.length} DÍG.)`;
}

function validarRifFirmaPersonal(tipo, documento) {
  if (normalizarTipoDoc(tipo) === 'FP' && estadoDocumento(tipo, documento) !== 'VÁLIDO') {
    throw new ErrorApp('El RIF de una firma personal debe tener 9 dígitos.', 'VALIDACION');
  }
}

/** Número comparable: el RIF por su cuerpo de 8 dígitos (sin verificador); la cédula sin ceros. */
function nucleoDocumento(tipo, doc) {
  if (normalizarTipoDoc(tipo) === 'FP') return soloDigitos(doc);
  return esRif(tipo) ? partesRif(doc).cuerpo.replace(/^0+/, '') : limpiarDocumento(doc);
}

/**
 * Compara documentos tolerando que el banco envíe el RIF sin dígito verificador (8 dígitos),
 * sin ceros a la izquierda, o con un verificador distinto (el registro puede tenerlo mal).
 */
function mismoDocumento(tipoA, docA, tipoB, docB) {
  const fpA = normalizarTipoDoc(tipoA) === 'FP';
  const fpB = normalizarTipoDoc(tipoB) === 'FP';
  if (fpA || fpB) return fpA && fpB && soloDigitos(docA).length === 9 && soloDigitos(docA) === soloDigitos(docB);
  const a = limpiarDocumento(docA);
  const b = limpiarDocumento(docB);
  if (!a || !b) return false;
  if (a === b) return true;
  if (!esRif(tipoA) && !esRif(tipoB)) return false;
  return partesRif(docA).cuerpo.replace(/^0+/, '') === partesRif(docB).cuerpo.replace(/^0+/, '');
}

/** Clave para comparar documentos en mapas: el RIF se compara sin dígito verificador. */
function claveDocumento(tipo, doc) {
  const t = normalizarTipoDoc(tipo);
  return t + nucleoDocumento(t, doc);
}

/** Distancia de edición con transposición de vecinos (Damerau restringida). */
function distanciaEdicion(a, b) {
  const m = a.length;
  const n = b.length;
  const d = [];
  for (let i = 0; i <= m; i++) { d[i] = [i]; }
  for (let j = 0; j <= n; j++) { d[0][j] = j; }
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const costo = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + costo);
      if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[m][n];
}

function subcadenaComunMayor(a, b) {
  let mayor = 0;
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      let k = 0;
      while (i + k < a.length && j + k < b.length && a.charAt(i + k) === b.charAt(j + k)) k++;
      if (k > mayor) mayor = k;
    }
  }
  return mayor;
}

/**
 * ¿Parece el mismo documento con un error de tipeo? Devuelve el motivo o null.
 * Ej.: V-3186420 y V-31864205 (falta el último dígito) → sugerencia.
 */
function parecidoDocumento(tipoA, docA, tipoB, docB) {
  const a = nucleoDocumento(tipoA, docA);
  const b = nucleoDocumento(tipoB, docB);
  if (!a || !b || a === b || Math.min(a.length, b.length) < 6) return null;
  const distancia = distanciaEdicion(a, b);
  if (distancia === 1) {
    if (a.length !== b.length) return 'le falta o sobra un dígito';
    const iguales = a.split('').sort().join('') === b.split('').sort().join('');
    return iguales ? 'tiene dos dígitos invertidos' : 'tiene un dígito distinto';
  }
  const comun = subcadenaComunMayor(a, b);
  if (comun >= 7 && Math.abs(a.length - b.length) <= 1) return `coinciden ${comun} dígitos seguidos`;
  return null;
}

function documentoConPuntos(doc, tipo) {
  const d = tipo && esRif(tipo) ? normalizarDocumento(tipo, doc) : limpiarDocumento(doc);
  if (!d) return '';
  if (tipo && esRif(tipo) && d.length === 9) return `${d.substring(0, 8)}-${d.substring(8)}`;
  return d.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function soloDigitos(s) {
  return String(s === null || s === undefined ? '' : s).replace(/\D/g, '');
}

function formatearCuenta(cuenta) {
  const d = soloDigitos(cuenta);
  if (d.length === 20) return d.replace(/(\d{4})(?=\d)/g, '$1-');
  return String(cuenta || '').trim();
}

function estadoCuenta(cuenta) {
  const d = soloDigitos(cuenta);
  if (!d) return 'INCOMPLETO (SIN CUENTA)';
  if (d.length !== 20) return `ERROR (LONGITUD ${d.length} DÍG.)`;
  if (!BANCOS[d.substring(0, 4)]) return `ERROR (BANCO ${d.substring(0, 4)} NO EXISTE)`;
  return 'VÁLIDO';
}

function cuentaValida(cuenta) {
  const d = soloDigitos(cuenta);
  return d.length === 20 && !!BANCOS[d.substring(0, 4)];
}

function codigoBanco(cuenta) {
  const d = soloDigitos(cuenta);
  return d.length >= 4 ? d.substring(0, 4) : '';
}

function nombreBanco(codigoOCuenta) {
  const cod = String(codigoOCuenta || '').length > 4 ? codigoBanco(codigoOCuenta) : String(codigoOCuenta || '');
  if (!cod) return '';
  return BANCOS[cod] || 'BANCO NO REGISTRADO';
}

function uuid() {
  return Utilities.getUuid();
}

function hashTexto(texto) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(texto), Utilities.Charset.UTF_8);
  return bytes.map((b) => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}

function escaparHtml(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function textoSeguro(valor, max) {
  const s = String(valor === null || valor === undefined ? '' : valor).trim();
  return max ? s.substring(0, max) : s;
}

function copiar(obj) {
  return JSON.parse(JSON.stringify(obj));
}


/* ===================== 02_Db.gs ===================== */
/**
 * Módulo: Capa de datos (db.*). Toda la lógica pasa por aquí; nadie llama a SpreadsheetApp directo.
 * Al migrar a PostgreSQL solo se reescribe este archivo manteniendo la misma interfaz.
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.1.3-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

// Tipos: t texto, n número, f fecha (aaaa-mm-dd), b booleano, j JSON. Tercer valor: formato numérico.
const ESQUEMA = {
  Config: [['clave', 't'], ['valor', 'j'], ['descripcion', 't']],
  Usuarios: [
    ['email', 't'], ['nombre', 't'], ['rol', 't'], ['direccion', 't'], ['activo', 'b'], ['ultimo_acceso', 't'],
    ['login_usuario', 't'], ['apellido', 't'], ['google_retirado', 'b']
  ],
  Tasas: [['fecha', 'f'], ['tasa', 'n', '#,##0.0000'], ['fuente', 't']],
  Beneficiarios: [
    ['tipo_doc', 't'], ['documento', 't'], ['nombre', 't'], ['cuenta', 't'], ['banco_codigo', 't'],
    ['banco', 't'], ['estado_cuenta', 't'], ['alias', 't'], ['telefono', 't'], ['correo', 't'],
    ['activo', 'b'], ['notas', 't']
  ],
  Pagos: [
    ['numero', 'n', '0'], ['fecha', 'f'], ['beneficiario_id', 't'], ['beneficiario', 't'], ['tipo_doc', 't'],
    ['documento', 't'], ['monto', 'n'], ['categoria', 't'], ['descripcion', 't'], ['cuenta', 't'],
    ['banco_codigo', 't'], ['banco', 't'], ['tasa_bcv', 'n', '#,##0.0000'], ['monto_usd', 'n'],
    ['estado', 't'], ['estado_datos', 't'], ['origen', 't'], ['clave_conciliacion', 't'],
    ['referencia_banco', 't'], ['lote', 't'], ['importacion_id', 't'],
    ['op_factura', 't'], ['op_base_imponible', 'n'], ['op_iva_pct', 'n'], ['op_retenciones', 'j'],
    ['op_calculo', 'j'], ['op_contrato', 't'], ['orden_compra_id', 't'], ['op_imputacion', 'j'],
    ['op_generada', 'b'], ['op_pdf_id', 't'], ['op_pdf_url', 't'], ['op_generada_en', 't'],
    ['op_generada_por', 't'], ['op_version', 'n', '0'],
    ['op_con_factura', 'b'], ['op_borrador_en', 't'], ['op_estimada', 'b'],
    ['motivo_anulacion', 't'], ['anulado_por', 't'], ['anulado_en', 't'], ['op_pdf_huella', 't']
  ],
  OrdenesCompra: [
    ['tipo', 't'], ['numero', 'n', '0'], ['fecha', 'f'], ['requisicion', 't'], ['beneficiario_id', 't'],
    ['beneficiario', 't'], ['tipo_doc', 't'], ['documento', 't'], ['numero_proceso', 't'],
    ['unidad_solicitante', 't'], ['tipo_pago', 't'], ['condicion', 't'], ['fecha_emision', 'f'],
    ['concepto', 't'], ['items', 'j'], ['iva_pct', 'n'], ['subtotal', 'n'], ['total_iva', 'n'],
    ['total_exento', 'n'], ['total_general', 'n'], ['descuento_pct', 'n'], ['total_final', 'n'],
    ['observaciones', 't'], ['presupuesto_tipo', 't'], ['imputacion', 'j'], ['lugar_compra', 't'],
    ['moneda', 't'], ['tasa_bcv', 'n', '#,##0.0000'], ['monto_divisa', 'n'], ['elaborado_por', 't'],
    ['estado', 't'], ['pdf_id', 't'], ['pdf_url', 't'], ['pdf_version', 'n', '0'],
    ['motivo_anulacion', 't'], ['anulado_por', 't'], ['anulado_en', 't'],
    // 1.0.13: planilla para llenar a mano y órdenes repartidas (más de 25 ítems → varias órdenes del mismo grupo).
    ['llenar_a_mano', 'b'], ['grupo', 't'], ['parte', 'n', '0'], ['partes', 'n', '0'], ['item_desde', 'n', '0'],
    ['excepcion_manual', 'j'], ['pdf_huella', 't']
  ],
  Importaciones: [
    ['archivo_nombre', 't'], ['archivo_id', 't'], ['archivo_url', 't'], ['filas_total', 'n', '0'],
    ['filas_importadas', 'n', '0'], ['duplicadas', 'n', '0'], ['monto_total', 'n'],
    ['rango_desde', 'f'], ['rango_hasta', 'f'], ['filas_revertidas', 'n', '0'], ['reversiones', 'j']
  ],
  ReversionesConciliacion: [
    ['periodo', 't'], ['estado', 't'], ['revision', 't'], ['motivo', 't'],
    ['respaldo', 'j'], ['resumen', 'j'], ['resultado', 'j']
  ],
  Auditoria: [
    ['fecha_hora', 't'], ['usuario', 't'], ['modulo', 't'], ['accion', 't'], ['registro_id', 't'], ['detalle', 'j']
  ],
  SolicitudesAcceso: [
    ['email', 't'], ['nombre', 't'], ['estado', 't'], ['solicitado_en', 't'], ['ultimo_intento', 't'], ['intentos', 'n', '0'],
    ['notificado_en', 't'], ['error_notificacion', 't'], ['resuelto_por', 't'], ['resuelto_en', 't'], ['rol_asignado', 't'], ['motivo', 't']
  ]
};

const COLUMNAS_AUDITORIA = [['creado_en', 't'], ['creado_por', 't'], ['actualizado_en', 't'], ['actualizado_por', 't']];

/** Tablas que viven siempre en la base de producción, aunque el entorno de pruebas esté activo. */
const TABLAS_COMUNES = ['Usuarios', 'Tasas', 'SolicitudesAcceso'];
/** Tablas cuyos cambios no alteran lo que se muestra en pantallas cacheadas (no invalidan la caché). */
const TABLAS_SIN_VERSION = ['Usuarios', 'Auditoria', 'SolicitudesAcceso'];
const ENTORNO_PRODUCCION = 'PRODUCCION';
const ENTORNO_PRUEBAS = 'PRUEBAS';

const db = (() => {
  let entorno = null;
  const libros = {};
  const memo = {};
  const cabeceras = {};
  let profundidadBloqueo = 0;

  function entornoActivo() {
    if (entorno) return entorno;
    const props = PropertiesService.getScriptProperties();
    entorno = props.getProperty('ENTORNO') === ENTORNO_PRUEBAS && props.getProperty('DB_ID_PRUEBAS') ? ENTORNO_PRUEBAS : ENTORNO_PRODUCCION;
    return entorno;
  }

  function abrir(nombreEntorno) {
    if (libros[nombreEntorno]) return libros[nombreEntorno];
    const clave = nombreEntorno === ENTORNO_PRUEBAS ? 'DB_ID_PRUEBAS' : 'DB_ID';
    const id = PropertiesService.getScriptProperties().getProperty(clave);
    if (!id) {
      if (nombreEntorno === ENTORNO_PRUEBAS) throw new ErrorApp('El entorno de pruebas no existe. Créelo desde Administración › Entorno.', 'SIN_ENTORNO');
      throw new ErrorApp('El sistema no está instalado. Ejecute la función instalar() en el editor de Apps Script.', 'NO_INSTALADO');
    }
    libros[nombreEntorno] = SpreadsheetApp.openById(id);
    return libros[nombreEntorno];
  }

  function entornoDeTabla(tabla) {
    return TABLAS_COMUNES.indexOf(tabla) > -1 ? ENTORNO_PRODUCCION : entornoActivo();
  }

  function libro(tabla) {
    return abrir(tabla ? entornoDeTabla(tabla) : entornoActivo());
  }

  function olvidarPropias() {
    Object.keys(memo).concat(Object.keys(cabeceras)).forEach((k) => {
      if (TABLAS_COMUNES.indexOf(k) === -1) { delete memo[k]; delete cabeceras[k]; }
    });
  }

  /** Olvida entorno y libros abiertos (equivale a empezar una ejecución nueva). */
  function olvidarEntorno() {
    entorno = null;
    Object.keys(libros).forEach((k) => delete libros[k]);
    Object.keys(memo).forEach((k) => delete memo[k]);
    Object.keys(cabeceras).forEach((k) => delete cabeceras[k]);
  }

  /** Cambia el entorno solo para esta ejecución (no toca la propiedad ENTORNO). */
  function usarEntorno(nombre) {
    entorno = nombre === ENTORNO_PRUEBAS ? ENTORNO_PRUEBAS : ENTORNO_PRODUCCION;
    olvidarPropias();
  }

  function usarLibro(ss, nombreEntorno) {
    const e = nombreEntorno || ENTORNO_PRODUCCION;
    libros[e] = ss;
    if (e === ENTORNO_PRODUCCION) { Object.keys(memo).forEach((k) => delete memo[k]); Object.keys(cabeceras).forEach((k) => delete cabeceras[k]); }
    else olvidarPropias();
  }

  function definicion(tabla) {
    const campos = ESQUEMA[tabla];
    if (!campos) throw new ErrorApp(`Tabla desconocida: ${tabla}`, 'TABLA');
    return [['id', 't']].concat(campos, COLUMNAS_AUDITORIA);
  }

  function tipos(tabla) {
    const mapa = {};
    definicion(tabla).forEach(([n, t, f]) => { mapa[n] = { tipo: t, formato: f }; });
    return mapa;
  }

  function formatoColumna(def) {
    if (!def) return '@';
    if (def.tipo === 'n') return def.formato || '#,##0.00';
    if (def.tipo === 'b') return 'General';
    return '@';
  }

  function hoja(tabla) {
    const ss = libro(tabla);
    let h = ss.getSheetByName(tabla);
    if (!h) h = crearHoja(ss, tabla);
    if (!cabeceras[tabla]) cabeceras[tabla] = asegurarColumnas(h, tabla);
    return h;
  }

  function crearHoja(ss, tabla) {
    const h = ss.insertSheet(tabla);
    const cols = definicion(tabla).map((c) => c[0]);
    if (h.getMaxColumns() < cols.length) h.insertColumnsAfter(h.getMaxColumns(), cols.length - h.getMaxColumns());
    h.getRange(1, 1, 1, cols.length).setValues([cols])
      .setFontWeight('bold').setBackground('#2f5e4e').setFontColor('#ffffff');
    h.setFrozenRows(1);
    return h;
  }

  function asegurarColumnas(h, tabla) {
    const ultimaCol = Math.max(h.getLastColumn(), 1);
    let encabezado = h.getRange(1, 1, 1, ultimaCol).getValues()[0].map((v) => String(v).trim());
    const faltantes = definicion(tabla).map((c) => c[0]).filter((c) => encabezado.indexOf(c) === -1);
    if (faltantes.length) {
      const inicio = encabezado.filter(Boolean).length + 1;
      if (h.getMaxColumns() < inicio + faltantes.length - 1) {
        h.insertColumnsAfter(h.getMaxColumns(), inicio + faltantes.length - 1 - h.getMaxColumns());
      }
      h.getRange(1, inicio, 1, faltantes.length).setValues([faltantes])
        .setFontWeight('bold').setBackground('#2f5e4e').setFontColor('#ffffff');
      encabezado = encabezado.filter(Boolean).concat(faltantes);
    }
    return encabezado.filter(Boolean);
  }

  function leerCelda(valor, def) {
    if (!def) return valor;
    switch (def.tipo) {
      case 'n': return valor === '' || valor === null ? null : Number(valor);
      case 'b': return valor === true || String(valor).toUpperCase() === 'TRUE' || String(valor).toUpperCase() === 'SI';
      case 'f': return aFechaISO(valor);
      case 'j':
        if (valor === '' || valor === null) return null;
        try { return JSON.parse(valor); } catch (e) { return null; }
      default:
        if (Object.prototype.toString.call(valor) === '[object Date]') return formatearFecha(valor, "yyyy-MM-dd'T'HH:mm:ss");
        return valor === null || valor === undefined ? '' : String(valor);
    }
  }

  function escribirCelda(valor, def) {
    if (!def) return valor === undefined ? '' : valor;
    if (valor === null || valor === undefined) return '';
    switch (def.tipo) {
      case 'n': { const n = Number(valor); return isFinite(n) && valor !== '' ? n : ''; }
      case 'b': return valor === true;
      case 'j': return JSON.stringify(valor);
      default: return String(valor);
    }
  }

  function leer(tabla) {
    if (memo[tabla]) return memo[tabla];
    const h = hoja(tabla);
    const enc = cabeceras[tabla];
    const defs = tipos(tabla);
    const ultima = h.getLastRow();
    const filas = ultima > 1 ? h.getRange(2, 1, ultima - 1, enc.length).getValues() : [];
    memo[tabla] = filas
      .map((fila, i) => {
        const obj = { _fila: i + 2, _crudo: fila };
        enc.forEach((col, c) => { obj[col] = leerCelda(fila[c], defs[col]); });
        return obj;
      })
      .filter((o) => o.id);
    return memo[tabla];
  }

  function aFila(tabla, obj) {
    const enc = cabeceras[tabla];
    const defs = tipos(tabla);
    return enc.map((col, c) => {
      if (defs[col]) return escribirCelda(obj[col], defs[col]);
      return obj._crudo ? obj._crudo[c] : '';
    });
  }

  function formatosFila(tabla) {
    const defs = tipos(tabla);
    return cabeceras[tabla].map((col) => formatoColumna(defs[col]));
  }

  function asegurarFilas(h, hasta) {
    const max = h.getMaxRows();
    if (hasta > max) h.insertRowsAfter(max, hasta - max + 50);
  }

  function sello(usuario) {
    return { cuando: ahoraISO(), quien: usuario || 'sistema' };
  }

  /**
   * Versión de los datos de un entorno: cambia con cada escritura. Las pantallas cacheadas
   * (en el navegador y en CacheService) se reutilizan mientras la versión no cambie.
   */
  function claveVersion(nombreEntorno) {
    return 'verdatos_' + nombreEntorno;
  }

  function version() {
    const cache = CacheService.getScriptCache();
    const clave = claveVersion(entornoActivo());
    let v = cache.get(clave);
    if (!v) { v = APP.version + '.' + Date.now().toString(36); cache.put(clave, v, 21600); }
    return v;
  }

  function marcarCambio(tabla) {
    if (TABLAS_SIN_VERSION.indexOf(tabla) > -1) return;
    const entornos = TABLAS_COMUNES.indexOf(tabla) > -1 ? [ENTORNO_PRODUCCION, ENTORNO_PRUEBAS] : [entornoActivo()];
    const nueva = APP.version + '.' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    entornos.forEach((e) => CacheService.getScriptCache().put(claveVersion(e), nueva, 21600));
  }

  function insertarLote(tabla, objetos, usuario) {
    if (!objetos.length) return [];
    if (tabla === 'Pagos') exigirSinReversionPendiente();
    marcarCambio(tabla);
    const h = hoja(tabla);
    const datos = leer(tabla);
    const s = sello(usuario);
    const nuevos = objetos.map((o) => Object.assign({}, o, {
      id: o.id || uuid(),
      creado_en: s.cuando, creado_por: s.quien, actualizado_en: s.cuando, actualizado_por: s.quien
    }));
    const inicio = Math.max(h.getLastRow(), 1) + 1;
    asegurarFilas(h, inicio + nuevos.length - 1);
    const formatos = formatosFila(tabla);
    const rango = h.getRange(inicio, 1, nuevos.length, cabeceras[tabla].length);
    rango.setNumberFormats(nuevos.map(() => formatos));
    const filas = nuevos.map((o) => aFila(tabla, o));
    rango.setValues(filas);
    nuevos.forEach((o, i) => { o._fila = inicio + i; o._crudo = filas[i]; datos.push(o); });
    return nuevos;
  }

  function insertar(tabla, objeto, usuario) {
    return insertarLote(tabla, [objeto], usuario)[0];
  }

  function porId(tabla, id) {
    if (!id) return null;
    return leer(tabla).find((o) => o.id === id) || null;
  }

  function buscar(tabla, criterio) {
    return leer(tabla).filter(criterio);
  }

  function primero(tabla, criterio) {
    return leer(tabla).find(criterio) || null;
  }

  function actualizar(tabla, id, cambios, usuario) {
    return actualizarLote(tabla, [{ id, cambios }], usuario)[0];
  }

  function actualizarLote(tabla, lista, usuario) {
    if (!lista.length) return [];
    if (tabla === 'Pagos') exigirSinReversionPendiente();
    marcarCambio(tabla);
    const h = hoja(tabla);
    const s = sello(usuario);
    const formatos = formatosFila(tabla);
    const resultado = lista.map(({ id, cambios }) => {
      const actual = porId(tabla, id);
      if (!actual) throw new ErrorApp(`Registro no encontrado en ${tabla}.`, 'NO_ENCONTRADO', id);
      const antes = limpiar(actual);
      const limpios = Object.assign({}, cambios);
      ['id', 'creado_en', 'creado_por', '_fila', '_crudo'].forEach((k) => delete limpios[k]);
      Object.assign(actual, limpios, { actualizado_en: s.cuando, actualizado_por: s.quien });
      return { actual, antes };
    });
    resultado.sort((a, b) => a.actual._fila - b.actual._fila);
    let i = 0;
    while (i < resultado.length) {
      let j = i;
      while (j + 1 < resultado.length && resultado[j + 1].actual._fila === resultado[j].actual._fila + 1) j++;
      const bloque = resultado.slice(i, j + 1);
      const filas = bloque.map((r) => aFila(tabla, r.actual));
      const rango = h.getRange(bloque[0].actual._fila, 1, bloque.length, cabeceras[tabla].length);
      rango.setNumberFormats(bloque.map(() => formatos));
      rango.setValues(filas);
      bloque.forEach((r, k) => { r.actual._crudo = filas[k]; });
      i = j + 1;
    }
    return resultado.map((r) => ({ antes: r.antes, despues: limpiar(r.actual) }));
  }

  function limpiar(obj) {
    if (!obj) return obj;
    const copia = {};
    Object.keys(obj).forEach((k) => { if (k.charAt(0) !== '_') copia[k] = obj[k]; });
    return copia;
  }

  /** Consulta una tabla opcional sin crearla en la base activa. */
  function leerExistente(tabla) {
    if (memo[tabla]) return memo[tabla];
    if (libro(tabla).getSheetByName(tabla)) return leer(tabla);
    memo[tabla] = [];
    return memo[tabla];
  }

  /** Lee la copia archivada sin tocar su estructura ni el entorno activo. */
  function leerRespaldo(tabla, id) {
    const h = SpreadsheetApp.openById(id).getSheetByName(tabla);
    if (!h) throw new ErrorApp('No se encontró la tabla en el respaldo de la reversión.', 'ESTADO');
    const filas = h.getDataRange().getValues();
    const encabezado = filas.shift().map((v) => String(v).trim());
    const defs = tipos(tabla);
    if (!encabezado.includes('id')) throw new ErrorApp('El respaldo de la reversión no es válido.', 'ESTADO');
    return filas.map((fila) => {
      const obj = {};
      encabezado.forEach((col, c) => { if (col) obj[col] = leerCelda(fila[c], defs[col]); });
      return obj;
    }).filter((o) => o.id);
  }

  /** Elimina únicamente los registros indicados, en grupos de filas descendentes. */
  function eliminarPagosLote(ids) {
    if (!profundidadBloqueo) throw new ErrorApp('La reversión requiere bloqueo de escritura.', 'ESTADO');
    if (!ids.length) return;
    olvidar('Pagos');
    const buscados = new Set(ids);
    const filas = leer('Pagos').filter((p) => buscados.has(p.id)).map((p) => p._fila).sort((a, b) => b - a);
    const h = hoja('Pagos');
    marcarCambio('Pagos');
    try {
      for (let i = 0; i < filas.length;) {
        const ultima = filas[i];
        let primera = ultima;
        while (++i < filas.length && filas[i] === primera - 1) primera = filas[i];
        h.deleteRows(primera, ultima - primera + 1);
      }
    } finally {
      olvidar('Pagos');
      marcarCambio('Pagos');
    }
  }

  function conBloqueo(fn) {
    const bloqueo = LockService.getScriptLock();
    if (profundidadBloqueo === 0 && !bloqueo.tryLock(30000)) {
      throw new ErrorApp('El sistema está ocupado procesando otra operación. Intente de nuevo en unos segundos.', 'OCUPADO');
    }
    if (profundidadBloqueo === 0) olvidar('ReversionesConciliacion');
    profundidadBloqueo++;
    try {
      return fn();
    } finally {
      profundidadBloqueo--;
      if (profundidadBloqueo === 0) {
        SpreadsheetApp.flush();
        bloqueo.releaseLock();
      }
    }
  }

  function olvidar(tabla) {
    if (tabla) delete memo[tabla]; else Object.keys(memo).forEach((k) => delete memo[k]);
  }

  function prepararTablas() {
    Object.keys(ESQUEMA).forEach((t) => hoja(t));
  }

  function idLibro() {
    return libro().getId();
  }

  return {
    leer, porId, buscar, primero, insertar, insertarLote, actualizar, actualizarLote,
    limpiar, conBloqueo, olvidar, prepararTablas, idLibro, usarLibro, usarEntorno, olvidarEntorno,
    entorno: entornoActivo, libroDeTabla: libro, version, marcarCambio, leerExistente, leerRespaldo, eliminarPagosLote
  };
})();

/* ---------- Configuración clave/valor con caché ---------- */

const config = (() => {
  let local = null;
  let entornoLocal = null;
  const claveCache = () => 'cfg_v1_' + db.entorno();

  function todo() {
    if (local && entornoLocal === db.entorno()) return local;
    entornoLocal = db.entorno();
    const cache = CacheService.getScriptCache();
    const guardado = cache.get(claveCache());
    if (guardado) {
      local = JSON.parse(guardado);
      return local;
    }
    const resultado = {};
    Object.keys(CONFIG_BASE).forEach((k) => { resultado[k] = valorConfigInicial(k); });
    db.leer('Config').forEach((r) => { if (r.clave) resultado[r.clave] = r.valor; });
    local = resultado;
    const texto = JSON.stringify(resultado);
    if (texto.length < 90000) cache.put(claveCache(), texto, 600);
    return local;
  }

  function obtener(clave) {
    return todo()[clave];
  }

  function guardar(clave, valor, usuario) {
    const existente = db.primero('Config', (r) => r.clave === clave);
    const descripcion = CONFIG_BASE[clave] ? CONFIG_BASE[clave].descripcion : '';
    if (existente) db.actualizar('Config', existente.id, { valor }, usuario);
    else db.insertar('Config', { clave, valor, descripcion }, usuario);
    invalidar();
  }

  function invalidar() {
    local = null;
    CacheService.getScriptCache().remove(claveCache());
  }

  /** Reserva números consecutivos; debe llamarse dentro de db.conBloqueo. */
  function reservarCorrelativo(tipo, cantidad, usuario) {
    invalidar();
    db.olvidar('Config');
    const correlativos = Object.assign({ op: 1, oc: 1, os: 1 }, obtener('correlativos'));
    const inicio = Number(correlativos[tipo]) || 1;
    correlativos[tipo] = inicio + (cantidad || 1);
    guardar('correlativos', correlativos, usuario);
    return inicio;
  }

  return { todo, obtener, guardar, invalidar, reservarCorrelativo };
})();


/* ===================== 03_Auth.gs ===================== */
/**
 * Módulo: Autenticación (Google Identity Services) y permisos por rol.
 * El navegador envía el ID token de Google; aquí se verifica contra Google y contra la tabla Usuarios.
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.1.3-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

const EMISORES_GOOGLE = ['accounts.google.com', 'https://accounts.google.com'];

function propiedad(clave) {
  return PropertiesService.getScriptProperties().getProperty(clave) || '';
}

function verificarTokenGoogle(token) {
  if (!token || typeof token !== 'string' || token.length < 20) {
    throw new ErrorApp('Debe iniciar sesión con su cuenta de Google.', 'SIN_SESION');
  }
  const cache = CacheService.getScriptCache();
  const claveCache = 'tk_' + hashTexto(token).substring(0, 40);
  const enCache = cache.get(claveCache);
  if (enCache) return enCache;

  const clienteId = propiedad('GOOGLE_CLIENT_ID') || GOOGLE_CLIENT_ID_PREDETERMINADO;
  if (!clienteId) throw new ErrorApp('Falta configurar GOOGLE_CLIENT_ID en las propiedades del script.', 'CONFIGURACION');

  const respuesta = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token),
    { muteHttpExceptions: true });
  if (respuesta.getResponseCode() !== 200) {
    throw new ErrorApp('Su sesión venció. Inicie sesión de nuevo.', 'TOKEN_INVALIDO');
  }
  const info = JSON.parse(respuesta.getContentText());
  const restante = Number(info.exp) - Math.floor(Date.now() / 1000);
  if (info.aud !== clienteId) throw new ErrorApp('El token no corresponde a esta aplicación.', 'TOKEN_INVALIDO');
  if (EMISORES_GOOGLE.indexOf(info.iss) === -1) throw new ErrorApp('Emisor de token no válido.', 'TOKEN_INVALIDO');
  if (String(info.email_verified) !== 'true') throw new ErrorApp('El correo de la cuenta no está verificado.', 'TOKEN_INVALIDO');
  if (!(restante > 0)) throw new ErrorApp('Su sesión venció. Inicie sesión de nuevo.', 'TOKEN_INVALIDO');

  const email = String(info.email).toLowerCase();
  cache.put(claveCache, email, Math.min(restante, 21600));
  if (info.name) cache.put('tkn_' + email, textoSeguro(info.name, 100), 21600);
  return email;
}

function usuarioPorEmail(email) {
  const correo = String(email || '').toLowerCase().trim();
  return db.primero('Usuarios', (u) => String(u.email).toLowerCase() === correo) || null;
}

function autenticar(token) {
  if (typeof token === 'string' && token.startsWith('ol_')) return usuarioAutenticadoLocal(token);
  const email = verificarTokenGoogle(token);
  const usuario = usuarioPorEmail(email);
  if (!usuario) {
    // Primera vez: se registra la solicitud y se avisa por correo al administrador.
    const s = registrarSolicitudAcceso(email, CacheService.getScriptCache().get('tkn_' + email) || '');
    throw new ErrorApp(s.mensaje, s.codigo, { estado: s.estado, email });
  }
  if (!usuario.activo) {
    throw new ErrorApp(`La cuenta ${email} está desactivada. Comuníquese con la Dirección de Tecnologías de la Información.`, 'NO_AUTORIZADO', { email });
  }
  if (!sePermiteGoogleDeTransicion(usuario)) {
    throw new ErrorApp('La cuenta ya tiene acceso con nombre de usuario y contraseña.', 'USAR_ACCESO_LOCAL');
  }
  return { ...usuario, rol: normalizarRol(usuario.rol) };
}

function normalizarRol(rol) {
  return rol === 'ADMIN' ? 'SUPERADMIN' : String(rol || '');
}

function definicionRol(rol) {
  const codigo = normalizarRol(rol);
  if (Object.prototype.hasOwnProperty.call(ROLES, codigo)) return ROLES[codigo];
  if (Object.prototype.hasOwnProperty.call(ROLES_ANTERIORES, codigo)) return ROLES_ANTERIORES[codigo];
  return null;
}

function permisosDeRol(rol) {
  const definicion = definicionRol(rol);
  return definicion ? definicion.permisos : [];
}

function tienePermiso(usuario, permiso) {
  if (!permiso || permiso === 'publico') return true;
  const permisos = permisosDeRol(usuario.rol);
  return permisos.indexOf('*') > -1 || permisos.indexOf(permiso) > -1;
}

function exigirPermiso(usuario, permiso) {
  if (!tienePermiso(usuario, permiso)) {
    throw new ErrorApp('No tiene permiso para realizar esta acción.', 'SIN_PERMISO', permiso);
  }
}

/* ---------- Auditoría ---------- */

function auditar(usuario, modulo, accion, registroId, detalle) {
  try {
    db.insertar('Auditoria', {
      fecha_hora: ahoraISO(),
      usuario: usuario && usuario.email ? usuario.email : String(usuario || 'sistema'),
      modulo, accion,
      registro_id: registroId || '',
      detalle: recortarDetalle(detalle)
    }, usuario && usuario.email ? usuario.email : 'sistema');
  } catch (e) {
    console.error('No se pudo registrar la auditoría', e && e.stack);
  }
}

/** Guarda solo los campos que cambiaron para que el log sea legible. */
function diferencias(antes, despues) {
  const cambios = {};
  const ignorar = ['actualizado_en', 'actualizado_por'];
  Object.keys(despues || {}).forEach((k) => {
    if (ignorar.indexOf(k) > -1) return;
    const a = JSON.stringify(antes ? antes[k] : undefined);
    const d = JSON.stringify(despues[k]);
    if (a !== d) cambios[k] = { antes: antes ? antes[k] : null, despues: despues[k] };
  });
  return cambios;
}

function recortarDetalle(detalle) {
  if (detalle === undefined || detalle === null) return null;
  const texto = JSON.stringify(detalle);
  return texto.length > 40000 ? { resumen: texto.substring(0, 40000) + '…' } : detalle;
}


/* ===================== 04_AccesoLocal.gs ===================== */
/**
 * Módulo: Credenciales locales, activación y sesiones revocables de Órdenes.
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.1.6-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

const ACCESO_LOCAL = {
  secreto: 'AUTH_SECRET',
  recuperacion: 'AUTH_GOOGLE_OWNER_HASTA',
  limite: 'AUTH_LIMITE_GLOBAL',
  costo: 10,
  vigenciaTemporal: 24 * 60 * 60 * 1000,
  vigenciaCambio: 15 * 60 * 1000,
  vigenciaSesion: 8 * 60 * 60 * 1000,
  ventanaIntentos: 10 * 60 * 1000,
  intentosCuenta: 5,
  intentosTotales: 80
};

function claveAccesoLocal(id) {
  return 'AUTH_CUENTA_' + id;
}

function leerAccesoLocal(id) {
  const texto = propiedad(claveAccesoLocal(id));
  if (!texto) return null;
  try {
    const cuenta = JSON.parse(texto);
    if (cuenta && typeof cuenta.hash === 'string' && Array.isArray(cuenta.sesiones)) return cuenta;
  } catch (e) { /* El registro es privado y no debe formar parte del mensaje de error. */ }
  throw new ErrorApp('El registro de acceso no está disponible. Comuníquese con TI.', 'ACCESO_LOCAL_DATOS');
}

function guardarAccesoLocal(id, cuenta) {
  PropertiesService.getScriptProperties().setProperty(claveAccesoLocal(id), JSON.stringify(cuenta));
}

function estadoAccesoLocal(id) {
  const cuenta = leerAccesoLocal(id);
  if (!cuenta) return 'GOOGLE';
  if (cuenta.temporalHasta) return cuenta.localActivado ? 'RESTABLECER' : 'PENDIENTE';
  return 'ACTIVO';
}

function secretoAccesoLocal(semilla) {
  const propiedades = PropertiesService.getScriptProperties();
  const existente = propiedades.getProperty(ACCESO_LOCAL.secreto);
  if (existente && /^[a-f0-9]{64}$/i.test(existente)) return existente;
  if (!existente && typeof semilla === 'string' && /^[a-f0-9]{64}$/i.test(semilla)) {
    propiedades.setProperty(ACCESO_LOCAL.secreto, semilla);
    return semilla;
  }
  throw new ErrorApp('Super Admin aún debe preparar el acceso con usuario y contraseña.', 'ACCESO_LOCAL_NO_CONFIGURADO');
}

function bytesAccesoLocal(secreto, contexto) {
  return Utilities.computeHmacSha256Signature(contexto, secreto, Utilities.Charset.UTF_8);
}

function materialAccesoLocal(secreto, etiqueta) {
  return bytesAccesoLocal(secreto, 'nonce:' + etiqueta + ':' + uuid() + ':' + uuid() + ':' + Date.now());
}

function generarCodigoTemporal(secreto) {
  const cantidadCodigos = 100000000;
  const limiteUniforme = Math.floor(2 ** 32 / cantidadCodigos) * cantidadCodigos;
  let numero;
  do {
    const [a, b, c, d] = materialAccesoLocal(secreto, 'temporal');
    numero = (a & 255) * 0x1000000 + (b & 255) * 0x10000 + (c & 255) * 0x100 + (d & 255);
  } while (numero >= limiteUniforme);
  return String(numero % cantidadCodigos).padStart(8, '0');
}

function textoClaveAccesoLocal(clave, secreto) {
  return Utilities.base64Encode(bytesAccesoLocal(secreto, 'clave:' + clave.normalize('NFC')));
}

function hashClaveAccesoLocal(clave, secreto) {
  const sal = bcrypt.encodeBase64(materialAccesoLocal(secreto, 'sal').slice(0, 16).map((byte) => byte & 255), 16);
  return bcrypt.hashSync(textoClaveAccesoLocal(clave, secreto), '$2b$' + ACCESO_LOCAL.costo + '$' + sal);
}

function comprobarClaveAccesoLocal(clave, secreto, hash) {
  return bcrypt.compareSync(textoClaveAccesoLocal(clave, secreto), hash);
}

function credencialesInvalidas() {
  return new ErrorApp('El usuario o la clave no son válidos. Si usó una clave temporal, puede solicitar otra a Super Admin.', 'CREDENCIALES_INVALIDAS');
}

function nuevoTokenAccesoLocal(usuario, cuenta, secreto, temporal) {
  const cuando = Date.now();
  const nonce = materialAccesoLocal(secreto, 'sesion').map((byte) => (byte & 255).toString(16).padStart(2, '0')).join('');
  const token = 'ol_' + usuario.id + '.' + nonce;
  const sesiones = (cuenta.sesiones || []).filter((s) => cuando < s.hasta).slice(-4);
  const limite = temporal ? Math.min(cuando + ACCESO_LOCAL.vigenciaCambio, cuenta.temporalHasta) : cuando + ACCESO_LOCAL.vigenciaSesion;
  sesiones.push({ hash: hashTexto(token), hasta: limite, temporal });
  cuenta.sesiones = sesiones;
  guardarAccesoLocal(usuario.id, cuenta);
  return token;
}

function sesionAccesoLocal(token) {
  if (!token) throw new ErrorApp('Debe iniciar sesión.', 'SIN_SESION');
  const id = typeof token === 'string' && /^ol_([\w-]{1,128})\.[a-f0-9]{64}$/.exec(token);
  if (id) {
    const cuenta = leerAccesoLocal(id[1]);
    const firma = hashTexto(token);
    const sesion = cuenta && (cuenta.sesiones || []).find((s) => s.hash === firma && s.hasta > Date.now());
    if (sesion) {
      const usuario = db.porId('Usuarios', id[1]);
      if (usuario && usuario.activo && usuario.login_usuario && permisosDeRol(usuario.rol).length) {
        return { usuario, cuenta, sesion };
      }
    }
  }
  throw new ErrorApp('La sesión venció o fue cerrada. Inicie sesión de nuevo.', 'TOKEN_INVALIDO');
}

function usuarioAutenticadoLocal(token) {
  const { usuario, sesion } = sesionAccesoLocal(token);
  if (sesion.temporal) throw new ErrorApp('Debe definir su contraseña antes de continuar.', 'CAMBIO_CLAVE_REQUERIDO');
  return usuario;
}

function contadorAccesoLocal(texto, ahora) {
  const anterior = typeof texto === 'string' ? JSON.parse(texto) : texto;
  return anterior && anterior.hasta > ahora ? anterior : { cantidad: 0, hasta: ahora + ACCESO_LOCAL.ventanaIntentos };
}

function iniciarAccesoLocal(datos) {
  const login = typeof datos.usuario === 'string' && datos.usuario.length <= 80 ? datos.usuario.trim().toLowerCase() : '';
  const clave = datos.clave;
  if (!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(login) || typeof clave !== 'string' || !clave || clave.length > 256) {
    throw credencialesInvalidas();
  }
  const secreto = secretoAccesoLocal();
  const intento = db.conBloqueo(() => {
    const ahora = Date.now();
    const propiedades = PropertiesService.getScriptProperties();
    const usuario = db.primero('Usuarios', (u) => u.login_usuario === login);
    const cuenta = usuario && usuario.activo && leerAccesoLocal(usuario.id);
    if (!cuenta) {
      const intentos = contadorAccesoLocal(propiedades.getProperty(ACCESO_LOCAL.limite), ahora);
      if (intentos.cantidad >= ACCESO_LOCAL.intentosTotales) throw credencialesInvalidas();
      intentos.cantidad++;
      propiedades.setProperty(ACCESO_LOCAL.limite, JSON.stringify(intentos));
      // También recorre bcrypt para nombres que carecen de una credencial activa.
      return { id: null, hash: '$2b$10$' + '.'.repeat(53) };
    }
    const individual = contadorAccesoLocal(cuenta.intentos, ahora);
    if (individual.cantidad >= ACCESO_LOCAL.intentosCuenta) throw credencialesInvalidas();
    individual.cantidad++;
    cuenta.intentos = individual;
    guardarAccesoLocal(usuario.id, cuenta);
    return { id: usuario.id, hash: cuenta.hash };
  });
  if (!comprobarClaveAccesoLocal(clave, secreto, intento.hash) || !intento.id) throw credencialesInvalidas();

  return db.conBloqueo(() => {
    db.olvidar('Usuarios');
    const usuario = db.primero('Usuarios', (u) => u.id === intento.id && u.login_usuario === login);
    const cuenta = usuario && usuario.activo && leerAccesoLocal(usuario.id);
    if (!cuenta || cuenta.hash !== intento.hash || !permisosDeRol(usuario.rol).length) throw credencialesInvalidas();
    const temporal = Boolean(cuenta.temporalHasta);
    if (temporal && (Date.now() >= cuenta.temporalHasta || cuenta.temporalUsada)) {
      throw credencialesInvalidas();
    }
    cuenta.intentos = null;
    if (temporal) cuenta.temporalUsada = true;
    const token = nuevoTokenAccesoLocal(usuario, cuenta, secreto, temporal);
    return { token, cambiar_clave: temporal };
  });
}

function cambiarClaveTemporal(datos, token) {
  if (datos.confirmacion === undefined) {
    throw new ErrorApp('Recargue Órdenes y vuelva a confirmar la contraseña.', 'VALIDACION');
  }
  const clave = typeof datos.clave === 'string' && datos.clave.length <= 256 ? datos.clave.normalize('NFC') : '';
  const longitud = Array.from(clave).length;
  if (longitud < 8 || longitud > 128 || !/\p{Lu}/u.test(clave) || !/[\p{P}\p{S}]/u.test(clave)) {
    throw new ErrorApp('Use entre 8 y 128 caracteres, con al menos una mayúscula y un símbolo.', 'VALIDACION');
  }
  if (typeof datos.confirmacion !== 'string' || datos.confirmacion.length > 256 || clave !== datos.confirmacion.normalize('NFC')) {
    throw new ErrorApp('Las contraseñas deben coincidir.', 'VALIDACION');
  }
  return db.conBloqueo(() => {
    const { usuario, cuenta, sesion } = sesionAccesoLocal(token);
    if (!sesion.temporal || !cuenta.temporalUsada || Date.now() >= cuenta.temporalHasta) {
      throw new ErrorApp('Solicite una clave temporal vigente a Super Admin.', 'TOKEN_INVALIDO');
    }
    const secreto = secretoAccesoLocal();
    if (clave.trim().toLowerCase() === usuario.login_usuario || comprobarClaveAccesoLocal(clave, secreto, cuenta.hash)) {
      throw new ErrorApp('Elija una contraseña distinta de su usuario y de la clave temporal.', 'VALIDACION');
    }
    const actualizada = { hash: hashClaveAccesoLocal(clave, secreto), localActivado: true, sesiones: [] };
    const nuevoToken = nuevoTokenAccesoLocal(usuario, actualizada, secreto, false);
    const propietario = String(Session.getEffectiveUser().getEmail() || '').toLowerCase();
    if (propietario === String(usuario.email).toLowerCase()) {
      PropertiesService.getScriptProperties().deleteProperty(ACCESO_LOCAL.recuperacion);
    }
    auditar(usuario, 'ACCESO', 'ACTIVAR_CLAVE', usuario.id, {});
    return { token: nuevoToken };
  });
}

function cerrarAccesoLocal(datos, token) {
  return db.conBloqueo(() => {
    const { usuario, cuenta, sesion } = sesionAccesoLocal(token);
    cuenta.sesiones = cuenta.sesiones.filter((s) => s.hash !== sesion.hash);
    guardarAccesoLocal(usuario.id, cuenta);
    return { cerrada: true };
  });
}

function revocarSesionesAccesoLocal(id) {
  const cuenta = leerAccesoLocal(id);
  if (!cuenta) return 0;
  const cerradas = (cuenta.sesiones || []).filter((s) => s.hasta > Date.now()).length;
  cuenta.sesiones = [];
  guardarAccesoLocal(id, cuenta);
  return cerradas;
}

function adminEmitirClaveTemporal(datos, administrador) {
  return db.conBloqueo(() => {
    db.olvidar('Usuarios');
    const usuario = db.porId('Usuarios', datos.id);
    if (!usuario || !usuario.activo || !usuario.login_usuario || !permisosDeRol(usuario.rol).length) {
      throw new ErrorApp('Asigne un nombre de usuario y un rol activo antes de emitir la clave.', 'VALIDACION');
    }
    const secreto = secretoAccesoLocal(datos.semilla);
    const anterior = leerAccesoLocal(usuario.id);
    let temporal = generarCodigoTemporal(secreto);
    while (anterior && anterior.temporalHasta && comprobarClaveAccesoLocal(temporal, secreto, anterior.hash)) {
      temporal = generarCodigoTemporal(secreto);
    }
    const temporalHasta = Date.now() + ACCESO_LOCAL.vigenciaTemporal;
    guardarAccesoLocal(usuario.id, {
      hash: hashClaveAccesoLocal(temporal, secreto),
      localActivado: Boolean(anterior && anterior.localActivado), temporalHasta, sesiones: []
    });
    auditar(administrador, 'ACCESO', anterior ? 'RESTABLECER_CLAVE' : 'EMITIR_CLAVE_TEMPORAL', usuario.id, {});
    return { usuario: usuario.login_usuario, clave_temporal: temporal, vencimiento: new Date(temporalHasta).toISOString() };
  });
}

function adminCerrarSesionesLocales(datos, administrador) {
  return db.conBloqueo(() => {
    const usuario = db.porId('Usuarios', datos.id);
    if (!usuario) throw new ErrorApp('Usuario no encontrado.', 'NO_ENCONTRADO');
    const cerradas = revocarSesionesAccesoLocal(usuario.id);
    auditar(administrador, 'ACCESO', 'REVOCAR_SESIONES', usuario.id, { cerradas });
    return { cerradas };
  });
}

function sePermiteGoogleDeTransicion(usuario) {
  if (usuario.google_retirado) return false;
  const cuenta = leerAccesoLocal(usuario.id);
  if (!(cuenta && cuenta.localActivado)) return true;
  if (normalizarRol(usuario.rol) !== 'SUPERADMIN' || Number(propiedad(ACCESO_LOCAL.recuperacion)) <= Date.now()) return false;
  const propietario = String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
  return Boolean(propietario && String(usuario.email).toLowerCase() === propietario);
}

/** Recuperación desde el editor de Apps Script, limitada a la cuenta Google dueña y Super Admin activo. */
function habilitarRecuperacionGoogleSuperAdmin() {
  const email = String(Session.getEffectiveUser().getEmail() || '').toLowerCase();
  return db.conBloqueo(() => {
    const propietario = email && usuarioPorEmail(email);
    if (!propietario || !propietario.activo || propietario.google_retirado || normalizarRol(propietario.rol) !== 'SUPERADMIN') {
      throw new ErrorApp('La cuenta ejecutora debe ser dueña de la implementación y Super Admin activo.', 'SIN_PERMISO');
    }
    const hasta = Date.now() + 60 * 60 * 1000;
    PropertiesService.getScriptProperties().setProperty(ACCESO_LOCAL.recuperacion, String(hasta));
    auditar(propietario, 'ACCESO', 'RECUPERACION_GOOGLE', propietario.id, { hasta: new Date(hasta).toISOString() });
    return 'Acceso de recuperación habilitado por una hora.';
  });
}


/* ===================== 05_Api.gs ===================== */
/**
 * Módulo: API (punto de entrada web). Recibe {accion, datos, token} por POST y responde JSON.
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.1.3-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

function rutasApi() {
  return {
    'auth.iniciar': { fn: iniciarAccesoLocal, publica: true },
    'auth.cambiarTemporal': { fn: cambiarClaveTemporal, publica: true },
    'auth.cerrar': { fn: cerrarAccesoLocal, publica: true },
    'sesion.iniciar': { fn: sesionIniciar, permiso: 'ver' },
    'panel.resumen': { fn: panelResumen, permiso: 'panel.ver', cache: true },

    'pagos.listar': { fn: pagosListar, permiso: 'ver', cache: true },
    'pagos.obtener': { fn: pagosObtener, permiso: 'detalle.ver', cache: true },
    'pagos.guardar': { fn: pagosGuardar, permiso: 'pagos.editar', escritura: true },
    'pagos.crear': { fn: pagosCrear, permiso: 'pagos.crear', escritura: true },
    'pagos.anular': { fn: pagosAnular, permiso: 'op.anular', escritura: true },
    'pagos.reactivar': { fn: pagosReactivar, permiso: 'admin', escritura: true },
    'pagos.recalcularTasa': { fn: pagosRecalcularTasa, permiso: 'pagos.editar', escritura: true },

    'conciliacion.analizar': { fn: conciliacionAnalizar, permiso: 'pagos.importar' },
    'conciliacion.confirmar': { fn: conciliacionConfirmar, permiso: 'pagos.importar', escritura: true },
    'conciliacion.historial': { fn: conciliacionHistorial, permiso: 'detalle.ver', cache: true },
    'conciliacion.previsualizarReversion': { fn: conciliacionPrevisualizarReversion, permiso: 'admin' },
    'conciliacion.revertirMes': { fn: conciliacionRevertirMes, permiso: 'admin', escritura: true, reintentoPropio: true },
    'conciliacion.ejemplo': { fn: conciliacionEjemplo, permiso: 'pagos.importar' },

    'op.calcular': { fn: opCalcular, permiso: 'detalle.ver' },
    'op.sugerir': { fn: opSugerir, permiso: 'detalle.ver' },
    'op.anticipos': { fn: opAnticipos, permiso: 'op.generar' },
    'op.guardar': { fn: opGuardar, permiso: 'op.generar', escritura: true },
    'op.vista': { fn: opVista, permiso: 'op.imprimir', cache: true },
    'op.pdf': { fn: opPdf, permiso: 'op.generar', escritura: true },
    'op.emitirLote': { fn: (datos, usuario) => emitirLoteOrdenes(datos, usuario, true), permiso: 'op.generar', escritura: true, reintentoPropio: true },

    'oc.listar': { fn: ocListar, permiso: 'ver', cache: true },
    'oc.unidades': { fn: ocUnidades, permiso: 'ver' },
    'oc.agregarUnidad': { fn: ocAgregarUnidad, permiso: 'unidades.agregar', escritura: true },
    'oc.obtener': { fn: ocObtener, permiso: 'detalle.ver', cache: true },
    'oc.prellenarDesdePago': { fn: ocPrellenarDesdePago, permiso: 'detalle.ver' },
    'oc.guardar': { fn: ocGuardar, permiso: (datos) => datos.id ? 'oc.editar' : 'oc.crear', escritura: true },
    'oc.anular': { fn: ocAnular, permiso: 'oc.anular', escritura: true },
    'oc.vista': { fn: ocVista, permiso: 'oc.imprimir', cache: true },
    'oc.vistaPrevia': { fn: (datos, usuario) => {
      exigirPermiso(usuario, datos.id || tienePermiso(usuario, 'detalle.ver') ? 'detalle.ver' : 'oc.crear');
      return ocVistaPrevia(datos, usuario);
    }, permiso: 'ver' },
    'oc.pdf': { fn: ocPdf, permiso: 'oc.editar', escritura: true },
    'oc.emitirLote': { fn: (datos, usuario) => emitirLoteOrdenes(datos, usuario, false), permiso: 'oc.editar', escritura: true, reintentoPropio: true },

    'beneficiarios.listar': { fn: beneficiariosListar, permiso: 'ver', cache: true },
    'beneficiarios.buscar': { fn: beneficiariosBuscar, permiso: 'ver' },
    'beneficiarios.guardar': { fn: beneficiariosGuardar, permiso: (datos) => datos.id ? 'beneficiarios.editar' : 'beneficiarios.crear', escritura: true },
    'beneficiarios.detalle': { fn: beneficiariosDetalle, permiso: 'detalle.ver', cache: true },
    'beneficiarios.importar': { fn: beneficiariosImportar, permiso: 'beneficiarios.editar', escritura: true },

    'tasas.listar': { fn: tasasListar, permiso: 'tasas.ver', cache: true },
    'tasas.consultar': { fn: tasasConsultar, permiso: 'ver' },
    'tasas.sincronizar': { fn: tasasSincronizar, permiso: 'tasas.editar', escritura: true },
    'tasas.guardarManual': { fn: tasasGuardarManual, permiso: 'tasas.editar', escritura: true },
    'tasas.importarTexto': { fn: tasasImportarTexto, permiso: 'tasas.editar', escritura: true },
    'tasas.importarHistoricoApi': { fn: tasasImportarHistoricoApi, permiso: 'tasas.editar', escritura: true },

    'admin.config': { fn: configuracionSegunPerfil, permiso: 'configuracion.ver' },
    'admin.guardarConfig': { fn: adminGuardarConfig, permiso: 'admin', escritura: true },
    'admin.usuarios': { fn: adminUsuarios, permiso: 'admin' },
    'admin.guardarUsuario': { fn: adminGuardarUsuario, permiso: 'admin', escritura: true },
    'admin.emitirClaveTemporal': { fn: adminEmitirClaveTemporal, permiso: 'admin', escritura: true, reintentoPropio: true },
    'admin.cerrarSesiones': { fn: adminCerrarSesionesLocales, permiso: 'admin', escritura: true, reintentoPropio: true },
    'admin.retirarGoogle': { fn: adminRetirarGoogle, permiso: 'admin', escritura: true },
    'admin.solicitudes': { fn: adminSolicitudes, permiso: 'admin' },
    'admin.resolverSolicitud': { fn: adminResolverSolicitud, permiso: 'admin', escritura: true },
    'admin.auditoria': { fn: adminAuditoria, permiso: 'auditoria.ver' },
    'admin.estado': { fn: adminEstado, permiso: 'admin' },
    'admin.migrar': { fn: adminMigrar, permiso: 'admin', escritura: true },
    'admin.respaldar': { fn: adminRespaldar, permiso: 'admin', escritura: true },
    'ordenes.exportar': { fn: ordenesExportar, permiso: 'ordenes.exportar' },

    'entorno.estado': { fn: entornoEstadoApi, permiso: 'admin' },
    'entorno.crear': { fn: entornoCrearApi, permiso: 'admin', escritura: true },
    'entorno.cambiar': { fn: entornoCambiarApi, permiso: 'admin', escritura: true },
    'entorno.eliminar': { fn: entornoEliminarApi, permiso: 'admin', escritura: true }
  };
}

function doGet() {
  return respuestaJson({ ok: true, sistema: APP.nombre, version: APP.version, hora: ahoraISO() });
}

function doPost(e) {
  const inicio = Date.now();
  let accion = '';
  try {
    const cuerpo = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    accion = String(cuerpo.accion || '');
    const r = ejecutarAccion(accion, cuerpo.datos || {}, cuerpo.token, cuerpo.id_solicitud);
    if (r && r.__sinCambios) return respuestaJson({ ok: true, sin_cambios: true, v: r.v, ms: Date.now() - inicio });
    return respuestaJson({ ok: true, datos: r.datos, v: r.v, ms: Date.now() - inicio });
  } catch (error) {
    return respuestaJson(respuestaError(error, accion));
  }
}

/**
 * Las consultas marcadas con cache: true devuelven "sin cambios" si el navegador ya tiene la versión
 * vigente de los datos, y se guardan en CacheService para no releer las hojas.
 */
function ejecutarAccion(accion, datos, token, idSolicitud) {
  const rutas = rutasApi();
  if (!Object.prototype.hasOwnProperty.call(rutas, accion)) throw new ErrorApp(`Acción no reconocida: ${accion}`, 'ACCION');
  const ruta = rutas[accion];
  if (ruta.publica) {
    if (!propiedad('DB_ID')) throw new ErrorApp('El sistema aún no está instalado.', 'NO_INSTALADO');
    return { datos: ruta.fn(datos, token) };
  }
  instalarSiFalta(token);
  const usuario = autenticar(token);
  exigirPermiso(usuario, typeof ruta.permiso === 'function' ? ruta.permiso(datos) : ruta.permiso);
  const perfil = `${APP.version}:${normalizarRol(usuario.rol)}`;
  const versionCliente = datos._version;
  delete datos._version;

  if (ruta.cache) {
    // Una respuesta con datos protegidos solo puede reutilizarse dentro del mismo perfil.
    const v = `${db.version()}:${perfil}`;
    if (versionCliente && versionCliente === v) return { __sinCambios: true, v };
    const clave = 'resp_' + hashTexto(db.entorno() + '|' + v + '|' + accion + '|' + JSON.stringify(datos)).substring(0, 48);
    const guardada = leerCacheGrande(clave);
    if (guardada !== null) return { datos: guardada, v };
    const resultado = ruta.fn(datos, usuario);
    guardarCacheGrande(clave, resultado === undefined ? null : resultado);
    return { datos: resultado === undefined ? null : resultado, v };
  }

  const claveReintento = ruta.escritura && idSolicitud && !ruta.reintentoPropio
    ? 'req_' + hashTexto(JSON.stringify([accion.startsWith('entorno.') ? 'entorno' : db.entorno(), usuario.email, accion, idSolicitud])) : '';
  if (claveReintento) {
    const previa = CacheService.getScriptCache().get(claveReintento);
    if (previa) {
      const guardada = JSON.parse(previa);
      if (!guardada || guardada.perfil !== perfil) {
        throw new ErrorApp('Esta solicitud corresponde a otra versión o perfil. Revise el registro antes de volver a guardar.', 'ESTADO');
      }
      return { datos: guardada.resultado };
    }
  }
  const resultado = ruta.fn(datos, usuario, token);
  if (claveReintento) {
    const texto = JSON.stringify({ perfil, resultado: resultado === undefined ? null : resultado });
    if (texto.length < 90000) CacheService.getScriptCache().put(claveReintento, texto, 21600);
  }
  return { datos: resultado === undefined ? null : resultado, v: ruta.escritura ? `${db.version()}:${perfil}` : undefined };
}

/** CacheService admite 100 KB por clave: las respuestas grandes se parten en trozos. */
function guardarCacheGrande(clave, valor) {
  try {
    const texto = JSON.stringify(valor);
    const trozo = 90000;
    const partes = Math.ceil(texto.length / trozo) || 1;
    if (partes > 20) return;
    const mapa = { [clave]: String(partes) };
    for (let i = 0; i < partes; i++) mapa[clave + '_' + i] = texto.substring(i * trozo, (i + 1) * trozo);
    CacheService.getScriptCache().putAll(mapa, 1800);
  } catch (e) {
    console.warn('No se pudo guardar en caché: ' + e.message);
  }
}

function leerCacheGrande(clave) {
  try {
    const cache = CacheService.getScriptCache();
    const partes = Number(cache.get(clave));
    if (!partes) return null;
    const claves = [];
    for (let i = 0; i < partes; i++) claves.push(clave + '_' + i);
    const valores = cache.getAll(claves);
    let texto = '';
    for (let i = 0; i < partes; i++) {
      if (valores[claves[i]] === undefined || valores[claves[i]] === null) return null;
      texto += valores[claves[i]];
    }
    return JSON.parse(texto);
  } catch (e) {
    return null;
  }
}

/** Primera entrada: si la base de datos no existe y quien entra es el dueño del script, se instala sola. */
function instalarSiFalta(token) {
  if (PropertiesService.getScriptProperties().getProperty('DB_ID')) return;
  const email = verificarTokenGoogle(token);
  const dueno = String(Session.getEffectiveUser().getEmail() || '').toLowerCase();
  if (!dueno || email !== dueno) {
    throw new ErrorApp('El sistema aún no está instalado. La cuenta dueña debe entrar primero.', 'NO_INSTALADO');
  }
  const bloqueo = LockService.getScriptLock();
  if (!bloqueo.tryLock(60000)) throw new ErrorApp('La instalación está en curso. Espere un minuto y recargue.', 'OCUPADO');
  try {
    if (!PropertiesService.getScriptProperties().getProperty('DB_ID')) instalar();
  } finally {
    bloqueo.releaseLock();
  }
}

/** Error de Google por permisos no concedidos al dueño del sistema (no es culpa del usuario). */
function esErrorDePermisos(error) {
  return /No cuentas con el permiso|You do not have permission|Permisos necesarios|Required permissions|Authorization is required|Se necesita autorizaci/i.test(String(error && error.message));
}

/** Avisa por correo solo al Director de TI (máximo una vez cada 6 h) cuando falta un permiso de Google en el script. */
function notificarFaltaPermiso(accion, error) {
  const detalle = String((error && error.message) || error || '');
  try {
    PropertiesService.getScriptProperties().setProperty('ALERTA_PERMISOS', JSON.stringify({ cuando: ahoraISO(), accion: accion || '', detalle: textoSeguro(detalle, 300) }));
  } catch (e) {}
  try {
    const cache = CacheService.getScriptCache();
    if (cache.get('aviso_permisos_v1')) return;
    const destino = typeof correoAdministrador === 'function' ? correoAdministrador() : String(Session.getEffectiveUser().getEmail() || '');
    if (!destino) return;
    cache.put('aviso_permisos_v1', ahoraISO(), 21600);
    MailApp.sendEmail({
      to: destino,
      subject: '[ERP Guanipa] Alerta de TI: falta autorizar un permiso de Google',
      name: 'ERP Alcaldía de Guanipa',
      htmlBody: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#1f2937">
        <p>Un usuario intentó ejecutar <strong>${escaparHtml(accion || 'una acción')}</strong> y Google detuvo la operación porque falta autorizar un permiso en la cuenta dueña del sistema.</p>
        <p><strong>Detalle técnico:</strong> ${escaparHtml(detalle)}</p>
        <p><strong>Cómo resolverlo (1 minuto):</strong></p>
        <ol>
          <li>Abra el editor de Google Apps Script del proyecto <em>ERP Guanipa - Órdenes</em>.</li>
          <li>Elija la función <code>autorizarPermisos</code> arriba y pulse <strong>Ejecutar</strong>.</li>
          <li>En la ventana de Google marque <strong>Seleccionar todo</strong> y confirme.</li>
        </ol>
        <p style="color:#6b7280;font-size:12px">Este aviso se envía solo al Director de TI (máximo uno cada 6 horas).<br>ERP Alcaldía de Guanipa · © Soluciones AFFINITY</p></div>`,
      body: `Alerta de TI: falta un permiso de Google al ejecutar "${accion}". Abra el editor de Apps Script, ejecute autorizarPermisos y marque "Seleccionar todo". Detalle: ${detalle}`
    });
  } catch (e) {
    console.error('No se pudo enviar el correo de alerta de permisos: ' + e.message);
  }
}

function respuestaError(error, accion) {
  const esApp = error && error.name === 'ErrorApp';
  if (accion.startsWith('auth.') || accion === 'admin.emitirClaveTemporal' || accion === 'admin.cerrarSesiones' || accion === 'admin.retirarGoogle') {
    // Los errores nativos de credenciales pueden incluir detalles de argumentos.
    return {
      ok: false,
      codigo: esApp ? error.codigo : 'ERROR_INTERNO',
      error: esApp ? error.message : 'No se pudo completar el acceso. Informe a TI con la hora del error.'
    };
  }
  console.error(`[API] ${accion}: ${error && error.message}`, error && error.stack);
  if (!esApp && esErrorDePermisos(error)) {
    notificarFaltaPermiso(accion, error);
    return {
      ok: false,
      codigo: 'PERMISOS_SISTEMA',
      error: 'El sistema está en mantenimiento: falta un permiso de Google en la cuenta administradora. ' +
        'El Director de TI debe ejecutar "autorizarPermisos" en el editor de Apps Script y marcar todos los permisos.',
      detalle: String(error.message)
    };
  }
  return {
    ok: false,
    codigo: esApp ? error.codigo : 'ERROR_INTERNO',
    error: esApp ? error.message : 'Ocurrió un error inesperado. Si persiste, informe a TI con la hora del error.',
    detalle: esApp ? error.detalle : String(error && error.message)
  };
}

function respuestaJson(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function sesionIniciar(datos, usuario, token) {
  usuario = db.conBloqueo(() => {
    db.olvidar('Usuarios');
    const actual = db.porId('Usuarios', usuario.id);
    if (!actual || !actual.activo) throw new ErrorApp('La cuenta está desactivada.', 'NO_AUTORIZADO');
    if (token.startsWith('ol_')) usuarioAutenticadoLocal(token);
    else if (!sePermiteGoogleDeTransicion(actual)) {
      throw new ErrorApp('Ingrese con su nombre de usuario y contraseña.', 'USAR_ACCESO_LOCAL');
    }
    exigirPermiso(actual, 'ver');
    db.actualizar('Usuarios', actual.id, { ultimo_acceso: ahoraISO() }, actual.email);
    return { ...actual, rol: normalizarRol(actual.rol) };
  });
  const cfg = config.todo();
  const detalle = tienePermiso(usuario, 'detalle.ver');
  return {
    usuario: {
      id: usuario.id, email: usuario.email, nombre: [usuario.nombre, usuario.apellido].filter(Boolean).join(' '), rol: usuario.rol,
      rol_nombre: definicionRol(usuario.rol)?.nombre || usuario.rol,
      direccion: usuario.direccion, permisos: permisosDeRol(usuario.rol)
    },
    sistema: { nombre: APP.nombre, version: APP.version, entorno: db.entorno() },
    solicitudes_pendientes: tienePermiso(usuario, 'admin') ? solicitudesPendientes().length : 0,
    catalogos: {
      categorias: cfg.categorias,
      unidades: cfg.unidades,
      iva_pct: cfg.iva_pct,
      bancos: BANCOS,
      firmas_oc: cfg.firmas_oc,
      institucion: cfg.institucion,
      ...(detalle ? {
        retenciones: cfg.retenciones,
        tolerancia_diferencia: toleranciaCuadreOP(),
        umbral_fondo_negro: umbralFondoNegro(),
        categorias_sin_factura: CATEGORIAS_SIN_FACTURA,
        orden_retenciones: ORDEN_RETENCIONES_FORMULARIO
      } : {})
    },
    tasa_hoy: tasaParaFecha(hoyISO())
  };
}


/* ===================== 10_Tasas.gs ===================== */
/**
 * Módulo: Tasa oficial BCV (Bs. por USD). Sincronización diaria con respaldo manual.
 * Regla: todos los días del calendario tienen tasa; fines de semana y feriados heredan la última publicada.
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.0.2-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

const FUENTE_RELLENO = 'RELLENO';
const FUENTE_HISTORICO_API = 'HISTORICO_API';
// bcv.today publica en GitHub Pages; jsDelivr es su espejo oficial por si GitHub Pages no responde.
const BCV_TODAY_RAICES = ['https://bcv.today/api/v1', 'https://cdn.jsdelivr.net/gh/grupoclip/bcv-api/api/v1'];
const CLAVE_CACHE_TASAS = 'tasas_mapa_v1';

function leerEntradaBcvToday(e) {
  if (!e || typeof e !== 'object') return { tasa: NaN, fecha: '' };
  return { tasa: Number(e.USD !== undefined ? e.USD : e.usd), fecha: aFechaISO(e.effective_date || e.date), fecha_calendario: aFechaISO(e.date) };
}

const PROVEEDORES_TASA = [
  {
    nombre: 'BCV_TODAY',
    url: BCV_TODAY_RAICES[0] + '/rate.json',
    leer: (texto) => leerEntradaBcvToday(JSON.parse(texto))
  },
  {
    nombre: 'BCV_TODAY_CDN',
    url: BCV_TODAY_RAICES[1] + '/rate.json',
    leer: (texto) => leerEntradaBcvToday(JSON.parse(texto))
  },
  {
    nombre: 'DOLARAPI',
    url: 'https://ve.dolarapi.com/v1/dolares/oficial',
    leer: (texto) => {
      const j = JSON.parse(texto);
      const fecha = j.fechaActualizacion ? formatearFecha(new Date(j.fechaActualizacion), 'yyyy-MM-dd') : '';
      return { tasa: Number(j.promedio), fecha };
    }
  },
  {
    nombre: 'BCV_WEB',
    url: 'https://www.bcv.org.ve/',
    opciones: { validateHttpsCertificates: false },
    leer: (texto) => {
      const bloque = texto.match(/id="dolar"[\s\S]*?<strong>\s*([\d.,]+)\s*<\/strong>/i);
      const fecha = texto.match(/Fecha Valor:[\s\S]*?content="(\d{4}-\d{2}-\d{2})/i);
      return { tasa: bloque ? aNumero(bloque[1]) : NaN, fecha: fecha ? fecha[1] : '' };
    }
  }
];

/* ---------- Lectura ---------- */

let memoTasas = null;

function mapaTasas() {
  if (memoTasas) return memoTasas.mapa;
  const cache = CacheService.getScriptCache();
  const guardado = cache.get(CLAVE_CACHE_TASAS);
  let mapa;
  if (guardado) {
    mapa = JSON.parse(guardado);
  } else {
    mapa = {};
    db.leer('Tasas').forEach((t) => { if (t.fecha && t.tasa > 0) mapa[t.fecha] = t.tasa; });
    const texto = JSON.stringify(mapa);
    if (texto.length < 95000) cache.put(CLAVE_CACHE_TASAS, texto, 1800);
  }
  memoTasas = { mapa, fechas: Object.keys(mapa).sort() };
  return mapa;
}

function invalidarCacheTasas() {
  memoTasas = null;
  CacheService.getScriptCache().remove(CLAVE_CACHE_TASAS);
}

/** Tasa exacta del día o, si falta, la última anterior. Devuelve {fecha, tasa, exacta} o null. */
function tasaParaFecha(fechaISO) {
  if (!esFechaISO(fechaISO)) return null;
  const mapa = mapaTasas();
  if (mapa[fechaISO]) return { fecha: fechaISO, tasa: mapa[fechaISO], exacta: true };
  const fechas = memoTasas.fechas;
  let bajo = 0;
  let alto = fechas.length - 1;
  let encontrada = -1;
  while (bajo <= alto) {
    const medio = (bajo + alto) >> 1;
    if (fechas[medio] < fechaISO) { encontrada = medio; bajo = medio + 1; } else { alto = medio - 1; }
  }
  if (encontrada < 0) return null;
  const f = fechas[encontrada];
  return { fecha: f, tasa: mapa[f], exacta: false };
}

/* ---------- Escritura ---------- */

function guardarTasa(fecha, tasa, fuente, usuario) {
  if (!esFechaISO(fecha)) throw new ErrorApp('Fecha de tasa inválida.', 'VALIDACION');
  const valor = Number(tasa);
  if (!(valor > 0)) throw new ErrorApp('El monto de la tasa debe ser mayor que cero.', 'VALIDACION');
  const existente = db.primero('Tasas', (t) => t.fecha === fecha);
  if (existente) {
    const mismaTasa = Math.abs(existente.tasa - valor) < 0.00005;
    const puedeReemplazar = existente.fuente === FUENTE_RELLENO || fuente === 'MANUAL' || !mismaTasa;
    if (mismaTasa && existente.fuente === fuente) return { accion: 'sin_cambios', fecha, tasa: valor };
    if (!puedeReemplazar) return { accion: 'sin_cambios', fecha, tasa: valor };
    db.actualizar('Tasas', existente.id, { tasa: valor, fuente }, usuario);
    return { accion: 'actualizada', fecha, tasa: valor, anterior: existente.tasa };
  }
  db.insertar('Tasas', { fecha, tasa: valor, fuente }, usuario);
  return { accion: 'creada', fecha, tasa: valor };
}

/** Crea los días faltantes (fines de semana, feriados) con la última tasa publicada. */
function rellenarHuecosTasas(hasta, usuario) {
  const todas = db.leer('Tasas').filter((t) => esFechaISO(t.fecha) && t.tasa > 0);
  if (!todas.length) return { creadas: 0, corregidas: 0 };
  const porFecha = {};
  todas.forEach((t) => { porFecha[t.fecha] = t; });
  const fechas = Object.keys(porFecha).sort();
  const limite = [hasta || hoyISO(), fechas[fechas.length - 1]].sort()[1];
  const nuevas = [];
  const correcciones = [];
  let ultima = null;
  for (let f = fechas[0]; f <= limite; f = sumarDias(f, 1)) {
    const registro = porFecha[f];
    if (registro && registro.fuente !== FUENTE_RELLENO) {
      ultima = registro.tasa;
    } else if (registro && ultima !== null && Math.abs(registro.tasa - ultima) > 0.00005) {
      correcciones.push({ id: registro.id, cambios: { tasa: ultima } });
    } else if (!registro && ultima !== null) {
      nuevas.push({ fecha: f, tasa: ultima, fuente: FUENTE_RELLENO });
    }
  }
  db.insertarLote('Tasas', nuevas, usuario);
  db.actualizarLote('Tasas', correcciones, usuario);
  return { creadas: nuevas.length, corregidas: correcciones.length };
}

function consultarProveedoresTasa() {
  const errores = [];
  for (let i = 0; i < PROVEEDORES_TASA.length; i++) {
    const p = PROVEEDORES_TASA[i];
    try {
      const opciones = Object.assign({
        muteHttpExceptions: true,
        headers: { 'User-Agent': 'ERP-Guanipa/1.0', Accept: 'application/json,text/html', 'Cache-Control': 'no-cache' }
      }, p.opciones || {});
      const r = UrlFetchApp.fetch(p.url, opciones);
      if (r.getResponseCode() !== 200) throw new Error('HTTP ' + r.getResponseCode());
      const dato = p.leer(r.getContentText());
      if (!(dato.tasa > 0) || !esFechaISO(dato.fecha)) throw new Error('Respuesta sin tasa o fecha válida');
      return Object.assign(dato, { fuente: p.nombre, errores });
    } catch (e) {
      errores.push(`${p.nombre}: ${e.message}`);
      console.warn(`Proveedor de tasa ${p.nombre} falló: ${e.message}`);
    }
  }
  throw new ErrorApp('No se pudo obtener la tasa BCV de ninguna fuente. Cárguela manualmente.', 'TASA_SIN_FUENTE', errores);
}

/** GET JSON sin caché. Devuelve {codigo, datos} y nunca lanza por códigos HTTP. */
function obtenerJsonSinCache(url) {
  const sep = url.indexOf('?') > -1 ? '&' : '?';
  const r = UrlFetchApp.fetch(url + sep + '_=' + Date.now(), {
    muteHttpExceptions: true,
    headers: { 'User-Agent': 'ERP-Guanipa/1.0', Accept: 'application/json', 'Cache-Control': 'no-cache' }
  });
  const codigo = r.getResponseCode();
  if (codigo !== 200) return { codigo, datos: null };
  try { return { codigo, datos: JSON.parse(r.getContentText()) }; } catch (e) { return { codigo: 500, datos: null }; }
}

/** Busca en bcv.today; si la fuente principal falla prueba el espejo de jsDelivr. */
function obtenerBcvToday(ruta) {
  for (let i = 0; i < BCV_TODAY_RAICES.length; i++) {
    try {
      const r = obtenerJsonSinCache(BCV_TODAY_RAICES[i] + ruta);
      if (r.codigo === 200 && r.datos) return r;
      if (r.codigo === 404) return r;
    } catch (e) {
      console.warn(`bcv.today ${ruta} (${BCV_TODAY_RAICES[i]}): ${e.message}`);
    }
  }
  return { codigo: 0, datos: null };
}

function entradasHistoricoBcvToday(datos) {
  let lista = Array.isArray(datos) ? datos : null;
  if (!lista && datos && typeof datos === 'object') {
    const clave = Object.keys(datos).find((k) => Array.isArray(datos[k]));
    lista = clave ? datos[clave] : null;
  }
  const porFecha = {};
  (lista || []).forEach((e) => {
    const x = leerEntradaBcvToday(e);
    if (esFechaISO(x.fecha) && x.tasa > 0) porFecha[x.fecha] = x.tasa;
  });
  return porFecha;
}

/** Inserta fechas faltantes y reemplaza días rellenados. Nunca toca cargas manuales ni importadas. Usar dentro de un bloqueo. */
function aplicarTasasExternas(porFecha, fuente, quien) {
  const existentes = {};
  db.leer('Tasas').forEach((t) => { existentes[t.fecha] = t; });
  const nuevas = [];
  const cambios = [];
  Object.keys(porFecha).sort().forEach((f) => {
    const e = existentes[f];
    if (!e) nuevas.push({ fecha: f, tasa: porFecha[f], fuente });
    else if (e.fuente === FUENTE_RELLENO) cambios.push({ id: e.id, cambios: { tasa: porFecha[f], fuente } });
  });
  db.insertarLote('Tasas', nuevas, quien);
  db.actualizarLote('Tasas', cambios, quien);
  return { creadas: nuevas.length, reemplazadas: cambios.length };
}

/** Descarga history.json de bcv.today (hasta 1830 días) y completa la tabla de tasas. */
function importarHistoricoBcvToday(usuario) {
  const quien = usuario && usuario.email ? usuario.email : String(usuario || 'sistema');
  const r = obtenerBcvToday('/history.json');
  if (!r.datos) throw new ErrorApp(`No se pudo descargar el histórico de bcv.today (${r.codigo ? 'código ' + r.codigo : 'sin conexión'}).`, 'TASA_SIN_FUENTE');
  const porFecha = entradasHistoricoBcvToday(r.datos);
  const total = Object.keys(porFecha).length;
  if (!total) throw new ErrorApp('El histórico de bcv.today llegó vacío o con un formato desconocido.', 'TASA_FORMATO');
  return db.conBloqueo(() => {
    const aplicado = aplicarTasasExternas(porFecha, FUENTE_HISTORICO_API, quien);
    const relleno = rellenarHuecosTasas(hoyISO(), quien);
    invalidarCacheTasas();
    const pagos = completarTasasPendientes(quien);
    const fechas = Object.keys(porFecha).sort();
    const resumen = Object.assign({ recibidas: total, desde: fechas[0], hasta: fechas[fechas.length - 1], relleno, pagos_actualizados: pagos }, aplicado);
    auditar(usuario || 'sistema', 'TASAS', 'IMPORTAR_HISTORICO_API', '', resumen);
    return resumen;
  });
}

/**
 * Revisa los últimos días hábiles que quedaron rellenados (la tasa no se publicó a tiempo o falló la red)
 * y pide a bcv.today el valor de esa fecha. Solo acepta el dato si su fecha valor es exactamente ese día,
 * así un feriado conserva la tasa anterior. Usar dentro de un bloqueo.
 */
function recuperarDiasHabilesDesdeApi(dias, quien) {
  const hoy = hoyISO();
  const porFecha = {};
  db.leer('Tasas').forEach((t) => { porFecha[t.fecha] = t; });
  const encontrados = {};
  let consultas = 0;
  for (let i = 1; i <= dias && consultas < 10; i++) {
    const f = sumarDias(hoy, -i);
    const dia = new Date(f + 'T12:00:00Z').getUTCDay();
    if (dia === 0 || dia === 6) continue;
    const t = porFecha[f];
    if (t && t.fuente !== FUENTE_RELLENO) continue;
    consultas++;
    const r = obtenerBcvToday(`/history/${f}.json`);
    const x = leerEntradaBcvToday(r.datos);
    if (r.datos && x.tasa > 0 && x.fecha === f) encontrados[f] = x.tasa;
  }
  if (!Object.keys(encontrados).length) return { consultadas: consultas, recuperadas: 0 };
  const aplicado = aplicarTasasExternas(encontrados, FUENTE_HISTORICO_API, quien);
  rellenarHuecosTasas(hoy, quien);
  return { consultadas: consultas, recuperadas: aplicado.creadas + aplicado.reemplazadas };
}

/** Disparador diario (y acción manual). Guarda la tasa, rellena huecos y completa pagos sin tasa. */
function sincronizarTasaBCV(usuario) {
  const quien = usuario && usuario.email ? usuario.email : 'sistema';
  const props = PropertiesService.getScriptProperties();
  try {
    const dato = consultarProveedoresTasa();
    const resultado = db.conBloqueo(() => {
      const guardado = guardarTasa(dato.fecha, dato.tasa, dato.fuente, quien);
      let recuperacion = { consultadas: 0, recuperadas: 0 };
      try { recuperacion = recuperarDiasHabilesDesdeApi(10, quien); } catch (e) { console.warn('Recuperación de días hábiles: ' + e.message); }
      const relleno = rellenarHuecosTasas(hoyISO(), quien);
      invalidarCacheTasas();
      const pagos = completarTasasPendientes(quien);
      return { guardado, relleno, recuperacion, pagos_actualizados: pagos };
    });
    props.setProperty('TASA_ULTIMA_SYNC', JSON.stringify({ ok: true, cuando: ahoraISO(), fuente: dato.fuente, fecha: dato.fecha, tasa: dato.tasa }));
    auditar(usuario || 'sistema', 'TASAS', 'SINCRONIZAR', dato.fecha, Object.assign({ fuente: dato.fuente }, resultado));
    return Object.assign({ fuente: dato.fuente, fecha: dato.fecha, tasa: dato.tasa, avisos: dato.errores }, resultado);
  } catch (e) {
    props.setProperty('TASA_ULTIMA_SYNC', JSON.stringify({ ok: false, cuando: ahoraISO(), error: e.message }));
    auditar(usuario || 'sistema', 'TASAS', 'ERROR_SINCRONIZAR', '', { error: e.message, detalle: e.detalle || null });
    throw e;
  }
}

/** Para el disparador de tiempo (no recibe usuario). */
function disparadorTasaBCV() {
  try {
    sincronizarTasaBCV(null);
  } catch (e) {
    console.error('Disparador de tasa BCV falló: ' + e.message);
  }
  // Las tasas son comunes; los pagos sin tasa del otro entorno también se completan.
  const otro = db.entorno() === ENTORNO_PRUEBAS ? ENTORNO_PRODUCCION : ENTORNO_PRUEBAS;
  if (otro === ENTORNO_PRUEBAS && !PropertiesService.getScriptProperties().getProperty('DB_ID_PRUEBAS')) return;
  try {
    db.usarEntorno(otro);
    db.conBloqueo(() => completarTasasPendientes('sistema'));
  } catch (e) {
    console.error(`Completar tasas en ${otro} falló: ${e.message}`);
  }
}

/** Asigna tasa y monto en USD a pagos y órdenes que se registraron antes de tener la tasa del día. */
function completarTasasPendientes(quien) {
  invalidarCacheTasas();
  const cambiosPagos = [];
  db.leer('Pagos').forEach((p) => {
    if (p.tasa_bcv > 0 || !p.fecha) return;
    const t = tasaParaFecha(p.fecha);
    if (t) cambiosPagos.push({ id: p.id, cambios: { tasa_bcv: t.tasa, monto_usd: redondear2(p.monto / t.tasa) } });
  });
  db.actualizarLote('Pagos', cambiosPagos, quien);
  const cambiosOrdenes = [];
  db.leer('OrdenesCompra').forEach((o) => {
    if (o.tasa_bcv > 0 || !o.fecha) return;
    const t = tasaParaFecha(o.fecha);
    if (t) cambiosOrdenes.push({ id: o.id, cambios: { tasa_bcv: t.tasa, monto_divisa: redondear2((o.total_final || 0) / t.tasa) } });
  });
  db.actualizarLote('OrdenesCompra', cambiosOrdenes, quien);
  return cambiosPagos.length + cambiosOrdenes.length;
}

/* ---------- Importación de histórico ---------- */

/** Acepta líneas como "9/11/2026 Bs897,54", "09/11/2026;897,54", "2026-11-09,897.54". */
function interpretarTextoTasas(texto) {
  const filas = [];
  const errores = [];
  String(texto || '').split(/\r?\n/).forEach((linea, i) => {
    const l = linea.trim();
    if (!l) return;
    const fechaTxt = (l.match(/\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}/) || [])[0];
    if (!fechaTxt) {
      if (i > 0) errores.push(`Línea ${i + 1}: sin fecha`);
      return;
    }
    const resto = l.replace(fechaTxt, ' ').replace(/[;\t|]/g, ' ');
    const numTxt = (resto.match(/-?[\d][\d.,]*/) || [])[0];
    const fecha = aFechaISO(fechaTxt);
    const tasa = aNumero(numTxt);
    if (!fecha || !(tasa > 0)) {
      errores.push(`Línea ${i + 1}: "${l.substring(0, 40)}" no se pudo leer`);
      return;
    }
    const fuente = /RELLENO/i.test(l) ? FUENTE_RELLENO : 'IMPORTACION';
    filas.push({ fecha, tasa, fuente });
  });
  return { filas, errores };
}

/* ---------- Acciones de la API ---------- */

function tasasListar(datos) {
  const dias = Math.min(Number(datos.dias) || 100, 1000);
  const todas = db.leer('Tasas').filter((t) => esFechaISO(t.fecha)).map(db.limpiar)
    .sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
  const ultimaSync = propiedad('TASA_ULTIMA_SYNC');
  return {
    tasas: todas.slice(0, dias),
    total: todas.length,
    desde: todas.length ? todas[todas.length - 1].fecha : null,
    hasta: todas.length ? todas[0].fecha : null,
    hoy: tasaParaFecha(hoyISO()),
    ultima_sincronizacion: ultimaSync ? JSON.parse(ultimaSync) : null
  };
}

function tasasConsultar(datos) {
  return tasaParaFecha(aFechaISO(datos.fecha));
}

function tasasSincronizar(datos, usuario) {
  return sincronizarTasaBCV(usuario);
}

function tasasGuardarManual(datos, usuario) {
  const fecha = aFechaISO(datos.fecha);
  const tasa = aNumero(datos.tasa);
  return db.conBloqueo(() => {
    const r = guardarTasa(fecha, tasa, 'MANUAL', usuario.email);
    const relleno = rellenarHuecosTasas(hoyISO(), usuario.email);
    invalidarCacheTasas();
    const pagos = completarTasasPendientes(usuario.email);
    auditar(usuario, 'TASAS', 'CARGA_MANUAL', fecha, Object.assign({}, r, { relleno }));
    return Object.assign(r, { relleno, pagos_actualizados: pagos });
  });
}

function tasasImportarTexto(datos, usuario) {
  const { filas, errores } = interpretarTextoTasas(datos.texto);
  if (!filas.length) throw new ErrorApp('No se encontró ninguna línea con fecha y tasa.', 'VALIDACION', errores.slice(0, 20));
  return db.conBloqueo(() => {
    const existentes = {};
    db.leer('Tasas').forEach((t) => { existentes[t.fecha] = t; });
    const nuevas = [];
    const cambios = [];
    filas.forEach((f) => {
      const e = existentes[f.fecha];
      if (!e) { nuevas.push(f); existentes[f.fecha] = f; return; }
      const reemplazable = e.fuente === FUENTE_RELLENO || datos.sobrescribir === true;
      if (reemplazable && e.id && Math.abs(e.tasa - f.tasa) > 0.00005) cambios.push({ id: e.id, cambios: { tasa: f.tasa, fuente: f.fuente } });
    });
    db.insertarLote('Tasas', nuevas, usuario.email);
    db.actualizarLote('Tasas', cambios, usuario.email);
    const relleno = rellenarHuecosTasas(hoyISO(), usuario.email);
    invalidarCacheTasas();
    const pagos = completarTasasPendientes(usuario.email);
    const resumen = { leidas: filas.length, creadas: nuevas.length, actualizadas: cambios.length, relleno, pagos_actualizados: pagos, errores: errores.slice(0, 30) };
    auditar(usuario, 'TASAS', 'IMPORTAR_HISTORICO', '', resumen);
    return resumen;
  });
}

function tasasImportarHistoricoApi(datos, usuario) {
  return importarHistoricoBcvToday(usuario);
}


/* ===================== 11_Beneficiarios.gs ===================== */
/**
 * Módulo: Beneficiarios y proveedores. Un registro por tipo + número de documento.
 * Reglas: cédula V/E de 6 a 8 dígitos, RIF J/G/C de 9 dígitos, cuenta de 20 dígitos de un banco existente.
 * Los datos con errores se guardan marcados (vienen de migraciones y conciliaciones) y salen primero en la lista.
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.1.1-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

function claveBeneficiario(tipo, documento) {
  return normalizarTipoDoc(tipo) + limpiarDocumento(documento);
}

/** Lista de problemas de datos del beneficiario (vacía si todo está bien). */
function problemasBeneficiario(b) {
  const lista = [];
  const doc = estadoDocumento(b.tipo_doc, b.documento);
  const cta = estadoCuenta(b.cuenta);
  if (doc !== 'VÁLIDO') lista.push('Documento: ' + doc.replace(/^ERROR \(|^INCOMPLETO \(|\)$/g, '').toLowerCase());
  if (cta !== 'VÁLIDO') lista.push('Cuenta: ' + cta.replace(/^ERROR \(|^INCOMPLETO \(|\)$/g, '').toLowerCase());
  return lista;
}

/**
 * Busca por tipo + documento. Tolera RIF con o sin dígito verificador y, si el tipo no viene
 * (o viene una letra no estándar), busca solo por número cuando hay un único candidato.
 */
function buscarBeneficiario(tipo, documento) {
  if (!limpiarDocumento(documento)) return null;
  const t = normalizarTipoDoc(tipo);
  const lista = db.leer('Beneficiarios');
  const mismoTipo = lista.filter((b) => b.tipo_doc === t && mismoDocumento(t, documento, b.tipo_doc, b.documento));
  if (mismoTipo.length) {
    const exacto = mismoTipo.find((b) => limpiarDocumento(b.documento) === limpiarDocumento(documento));
    return exacto || mismoTipo[0];
  }
  const porNumero = lista.filter((b) => b.tipo_doc !== 'FP' && mismoDocumento(t || b.tipo_doc, documento, b.tipo_doc, b.documento));
  return porNumero.length === 1 ? porNumero[0] : null;
}

function validarBeneficiario(datos) {
  const tipo = normalizarTipoDoc(datos.tipo_doc);
  const documento = normalizarDocumento(tipo, datos.documento);
  const nombre = normalizarNombre(datos.nombre);
  if (!tipo) throw new ErrorApp('Seleccione el tipo de documento.', 'VALIDACION');
  if (!documento) throw new ErrorApp('Indique el número de cédula o RIF.', 'VALIDACION');
  validarRifFirmaPersonal(tipo, documento);
  if (nombre.length < 3) throw new ErrorApp('Indique el nombre o razón social.', 'VALIDACION');
  const cuentaDigitos = soloDigitos(datos.cuenta);
  return {
    tipo_doc: tipo,
    documento,
    nombre,
    cuenta: cuentaDigitos.length === 20 ? formatearCuenta(cuentaDigitos) : cuentaDigitos,
    banco_codigo: codigoBanco(cuentaDigitos),
    banco: cuentaDigitos ? nombreBanco(cuentaDigitos) : '',
    estado_cuenta: estadoCuenta(cuentaDigitos),
    telefono: textoSeguro(datos.telefono, 40),
    correo: textoSeguro(datos.correo, 120).toLowerCase(),
    notas: textoSeguro(datos.notas, 500)
  };
}

/** Crea o actualiza el beneficiario a partir de un pago. No pisa datos válidos con datos peores. */
function sincronizarBeneficiarioDesdePago(pago, usuario, soloAlta) {
  const tipo = normalizarTipoDoc(pago.tipo_doc);
  const doc = normalizarDocumento(tipo, pago.documento);
  const nombre = normalizarNombre(pago.beneficiario);
  if (!tipo || !doc || nombre.length < 3) return null;
  validarRifFirmaPersonal(tipo, doc);
  const cuenta = soloDigitos(pago.cuenta);
  const porId = pago.beneficiario_id ? db.porId('Beneficiarios', pago.beneficiario_id) : null;
  const vinculado = porId && ((tipo !== 'FP' && porId.tipo_doc !== 'FP') || mismoDocumento(tipo, doc, porId.tipo_doc, porId.documento));
  const existente = vinculado ? porId : buscarBeneficiario(tipo, doc);
  if (!existente) {
    return db.insertar('Beneficiarios', {
      tipo_doc: tipo, documento: doc, nombre,
      cuenta: cuenta.length === 20 ? formatearCuenta(cuenta) : cuenta,
      banco_codigo: codigoBanco(cuenta), banco: cuenta ? nombreBanco(cuenta) : '',
      estado_cuenta: estadoCuenta(cuenta), alias: '', activo: true
    }, usuario);
  }
  if (soloAlta) return existente;
  const cambios = {};
  if (cuentaValida(cuenta) && soloDigitos(existente.cuenta) !== cuenta) {
    Object.assign(cambios, { cuenta: formatearCuenta(cuenta), banco_codigo: codigoBanco(cuenta), banco: nombreBanco(cuenta), estado_cuenta: 'VÁLIDO' });
  }
  if (estadoDocumento(tipo, doc) === 'VÁLIDO' && estadoDocumento(existente.tipo_doc, existente.documento) !== 'VÁLIDO') {
    cambios.documento = doc;
  }
  if (nombre && normalizarTexto(existente.nombre) !== normalizarTexto(nombre)) {
    const alias = String(existente.alias || '').split('|').filter(Boolean);
    if (alias.indexOf(nombre) === -1 && alias.length < 10) cambios.alias = alias.concat(nombre).join('|');
  }
  if (Object.keys(cambios).length) db.actualizar('Beneficiarios', existente.id, cambios, usuario);
  return existente;
}

let memoCategorias = null;

/** Última categoría usada para ese documento: evita reclasificar a mano al mismo proveedor. */
function categoriaSugerida(tipo, documento) {
  const doc = limpiarDocumento(documento);
  if (!doc) return '';
  if (!memoCategorias) {
    memoCategorias = {};
    const fechas = {};
    db.leer('Pagos').forEach((p) => {
      if (!p.categoria || p.estado === 'ANULADA') return;
      const d = soloDigitos(p.documento);
      const claves = p.tipo_doc === 'FP' ? ['FP:' + d] : [limpiarDocumento(d)];
      if (p.tipo_doc !== 'FP' && esRif(p.tipo_doc) && d.length === 9) claves.push(limpiarDocumento(d.substring(0, 8)));
      claves.forEach((k) => {
        if (!k) return;
        if (!fechas[k] || p.fecha >= fechas[k]) { fechas[k] = p.fecha; memoCategorias[k] = p.categoria; }
      });
    });
  }
  const d = soloDigitos(documento);
  if (normalizarTipoDoc(tipo) === 'FP') return memoCategorias['FP:' + d] || '';
  return memoCategorias[doc] || (esRif(tipo) && d.length === 9 ? memoCategorias[limpiarDocumento(d.substring(0, 8))] || '' : '');
}

function pagosDeBeneficiario(b) {
  return db.leer('Pagos').filter((p) => p.beneficiario_id === b.id || mismoDocumento(p.tipo_doc, p.documento, b.tipo_doc, b.documento));
}

function conProblemas(b) {
  return Object.assign(db.limpiar(b), {
    estado_documento: estadoDocumento(b.tipo_doc, b.documento),
    estado_cuenta: estadoCuenta(b.cuenta),
    banco: soloDigitos(b.cuenta).length >= 4 ? nombreBanco(b.cuenta) : '',
    problemas: problemasBeneficiario(b)
  });
}

/* ---------- API ---------- */

function beneficiariosListar(datos, usuario) {
  const texto = normalizarTexto(datos.texto);
  const estado = datos.estado_cuenta || datos.estado || '';
  const pagina = Math.max(1, Number(datos.pagina) || 1);
  const porPagina = Math.min(Math.max(10, Number(datos.por_pagina) || 100), 500);
  if (!tienePermiso(usuario, 'detalle.ver')) {
    const lista = beneficiariosPorNombre(texto);
    return { total: lista.length, pagina, por_pagina: porPagina, registros: lista.slice((pagina - 1) * porPagina, pagina * porPagina) };
  }
  const activos = db.leer('Beneficiarios').filter((b) => b.activo !== false).map(conProblemas);
  let lista = activos;
  if (texto) {
    const digitos = texto.replace(/\D/g, '').replace(/^0+/, '');
    lista = lista.filter((b) => normalizarTexto(b.nombre + ' ' + b.alias).indexOf(texto) > -1 ||
      (digitos && limpiarDocumento(b.documento).indexOf(digitos) > -1));
  }
  if (estado === 'VALIDO') lista = lista.filter((b) => !b.problemas.length);
  if (estado === 'PROBLEMA') lista = lista.filter((b) => b.problemas.length);
  // Los registros con errores van primero para que se corrijan antes de usarlos.
  lista.sort((a, b) => (b.problemas.length > 0) - (a.problemas.length > 0) || String(a.nombre).localeCompare(String(b.nombre), 'es'));
  return {
    total: lista.length, pagina, por_pagina: porPagina,
    registros: lista.slice((pagina - 1) * porPagina, pagina * porPagina),
    con_problemas: activos.filter((b) => b.problemas.length).length
  };
}

function beneficiariosBuscar(datos, usuario) {
  const texto = normalizarTexto(datos.texto);
  if (!tienePermiso(usuario, 'detalle.ver')) {
    return texto.length < 2 ? [] : beneficiariosPorNombre(texto).slice(0, 12);
  }
  const activos = db.leer('Beneficiarios').filter((b) => b.activo !== false);
  const sugerir = (b) => Object.assign(conProblemas(b), { categoria_sugerida: categoriaSugerida(b.tipo_doc, b.documento) });
  if (!texto) {
    // Sin texto: los más pagados, para elegir rápido en el pago manual.
    const usos = {};
    db.leer('Pagos').forEach((p) => { if (p.beneficiario_id && p.estado !== ESTADO_ANULADA) usos[p.beneficiario_id] = (usos[p.beneficiario_id] || 0) + 1; });
    return activos.slice().sort((a, b) => (usos[b.id] || 0) - (usos[a.id] || 0) || String(a.nombre).localeCompare(String(b.nombre), 'es'))
      .slice(0, 12).map(sugerir);
  }
  if (texto.length < 2) return [];
  const digitos = texto.replace(/\D/g, '').replace(/^0+/, '');
  return activos
    .filter((b) => normalizarTexto(b.nombre + ' ' + b.alias).indexOf(texto) > -1 ||
      (digitos.length >= 3 && limpiarDocumento(b.documento).indexOf(digitos) === 0))
    .slice(0, 12)
    .map(sugerir);
}

function beneficiariosGuardar(datos, usuario) {
  const soloAlta = !tienePermiso(usuario, 'beneficiarios.editar');
  const { tipo_doc, documento, nombre } = datos;
  const limpio = validarBeneficiario(soloAlta ? { tipo_doc, documento, nombre } : datos);
  return db.conBloqueo(() => {
    const duplicado = db.primero('Beneficiarios', (b) => b.tipo_doc === limpio.tipo_doc &&
      mismoDocumento(b.tipo_doc, b.documento, limpio.tipo_doc, limpio.documento) && b.id !== datos.id);
    if (duplicado) {
      if (soloAlta) throw new ErrorApp('No se pudo registrar un beneficiario nuevo con los datos ingresados.', 'DUPLICADO');
      if (!datos.id && datos.reutilizar_existente === true && duplicado.activo !== false) {
        return Object.assign(conProblemas(duplicado), { existente: true });
      }
      throw new ErrorApp(`Ya existe un beneficiario con el documento ${limpio.tipo_doc}-${documentoConPuntos(limpio.documento, limpio.tipo_doc)}: ${duplicado.nombre}.`, 'DUPLICADO');
    }
    let guardado;
    if (datos.id) {
      if (normalizarRol(usuario.rol) === 'COORDINADOR') {
        if (datos.activo !== undefined) throw new ErrorApp('Solo Superadmin puede cambiar el estado de un beneficiario.', 'SIN_PERMISO');
      } else {
        limpio.activo = datos.activo !== false;
      }
      const r = db.actualizar('Beneficiarios', datos.id, limpio, usuario.email);
      auditar(usuario, 'BENEFICIARIOS', 'EDITAR', datos.id, diferencias(r.antes, r.despues));
      guardado = db.porId('Beneficiarios', datos.id);
    } else {
      guardado = db.insertar('Beneficiarios', Object.assign(limpio, { alias: '', activo: true }), usuario.email);
      auditar(usuario, 'BENEFICIARIOS', 'CREAR', guardado.id, db.limpiar(guardado));
    }
    if (soloAlta) return beneficiarioReducido(guardado);
    const resultado = conProblemas(guardado);
    resultado.avisos = resultado.problemas;
    return resultado;
  });
}

/** Ficha del beneficiario: cuánto se le ha pagado, por qué conceptos y con qué frecuencia. */
function beneficiariosDetalle(datos) {
  const b = db.porId('Beneficiarios', datos.id);
  if (!b) throw new ErrorApp('No se encontró el beneficiario.', 'NO_ENCONTRADO');
  const pagos = pagosDeBeneficiario(b).filter((p) => p.estado !== ESTADO_ANULADA)
    .sort((x, y) => (x.fecha < y.fecha ? -1 : x.fecha > y.fecha ? 1 : (x.numero || 0) - (y.numero || 0)));
  const total = redondear2(pagos.reduce((s, p) => s + (p.monto || 0), 0));
  const totalUsd = redondear2(pagos.reduce((s, p) => s + (p.monto_usd || 0), 0));
  const porCategoria = {};
  const porMes = {};
  pagos.forEach((p) => {
    const c = p.categoria || 'Sin categoría';
    const rc = porCategoria[c] = porCategoria[c] || { categoria: c, cantidad: 0, monto: 0, monto_usd: 0 };
    rc.cantidad++; rc.monto += p.monto || 0; rc.monto_usd += p.monto_usd || 0;
    const m = String(p.fecha).substring(0, 7);
    const rm = porMes[m] = porMes[m] || { mes: m, cantidad: 0, monto: 0, monto_usd: 0 };
    rm.cantidad++; rm.monto += p.monto || 0; rm.monto_usd += p.monto_usd || 0;
  });
  let diasEntrePagos = null;
  if (pagos.length > 1) {
    const ms = (f) => new Date(f + 'T12:00:00Z').getTime();
    diasEntrePagos = Math.round((ms(pagos[pagos.length - 1].fecha) - ms(pagos[0].fecha)) / 864e5 / (pagos.length - 1));
  }
  const ordenes = db.leer('OrdenesCompra').filter((o) => o.estado !== ESTADO_ANULADA &&
    (o.beneficiario_id === b.id || mismoDocumento(o.tipo_doc, o.documento, b.tipo_doc, b.documento)));
  const redondear = (o) => Object.assign(o, { monto: redondear2(o.monto), monto_usd: redondear2(o.monto_usd) });
  return {
    beneficiario: conProblemas(b),
    resumen: {
      total_bs: total, total_usd: totalUsd, cantidad: pagos.length,
      promedio_bs: pagos.length ? redondear2(total / pagos.length) : 0,
      promedio_usd: pagos.length ? redondear2(totalUsd / pagos.length) : 0,
      primer_pago: pagos.length ? pagos[0].fecha : null,
      ultimo_pago: pagos.length ? pagos[pagos.length - 1].fecha : null,
      dias_entre_pagos: diasEntrePagos,
      op_generadas: pagos.filter((p) => p.op_generada === true).length,
      ordenes_compra_servicio: ordenes.length,
      monto_ordenes: redondear2(ordenes.reduce((s, o) => s + (o.total_final || 0), 0))
    },
    por_categoria: Object.keys(porCategoria).map((k) => redondear(porCategoria[k])).sort((x, y) => y.monto - x.monto),
    por_mes: Object.keys(porMes).sort().map((k) => redondear(porMes[k])),
    ultimos_pagos: pagos.slice(-20).reverse().map(resumenPago)
  };
}

/* ---------- Importar un listado de beneficiarios (Excel, CSV o texto pegado) ---------- */

function columnasListadoBeneficiarios(filas) {
  for (let i = 0; i < Math.min(filas.length, 15); i++) {
    const enc = filas[i].map((c) => normalizarTexto(c));
    const col = {
      tipo: indiceColumna(enc, [/^TIPO( DE)?( DOC| DOCUMENTO)?$/, /^TIPO/, /^V ?\/ ?[EJG]/]),
      documento: indiceColumna(enc, [/DOCUMENTO/, /CEDULA|RIF|C\.I/]),
      nombre: indiceColumna(enc, [/NOMBRE|RAZON SOCIAL|BENEFICIARIO/]),
      cuenta: indiceColumna(enc, [/CUENTA/])
    };
    if (col.documento > -1 && col.nombre > -1) return Object.assign(col, { fila: i });
  }
  return null;
}

function leerListadoBeneficiarios(datos) {
  let filas;
  if (datos.archivo && datos.archivo.base64) filas = leerArchivoConciliacion(datos.archivo).filas;
  else if (datos.texto) filas = textoAFilas(datos.texto);
  else throw new ErrorApp('Adjunte el archivo del listado o pegue sus filas.', 'VALIDACION');
  const col = columnasListadoBeneficiarios(filas);
  if (!col) throw new ErrorApp('No se encontraron las columnas del listado. Se necesitan al menos "Documento" (cédula/RIF) y "Nombre o Razón Social".', 'VALIDACION');
  const validos = [];
  const omitidos = [];
  let rifCompletados = 0;
  filas.slice(col.fila + 1).forEach((f, i) => {
    const fila = col.fila + i + 2;
    const crudo = String(f[col.documento] === undefined ? '' : f[col.documento]).trim();
    const nombre = normalizarNombre(f[col.nombre]);
    if (!crudo && !nombre) return;
    const conLetra = crudo.match(/^\s*([VEJGPC])\s*-?\s*\d/i);
    const letra = conLetra ? conLetra[1] : '';
    const tipo = normalizarTipoDoc(col.tipo > -1 && f[col.tipo] ? f[col.tipo] : letra);
    const normal = normalizarDocumento(tipo, crudo);
    const documento = completarRif(tipo, crudo);
    if (!tipo || !documento || !Number(documento) || nombre.length < 3) {
      omitidos.push({ fila, nombre: nombre || '(sin nombre)', documento: crudo, motivo: !tipo ? 'Sin tipo de documento' : (!Number(documento) ? 'Sin cédula/RIF' : 'Sin nombre') });
      return;
    }
    if (tipo === 'FP' && estadoDocumento(tipo, documento) !== 'VÁLIDO') {
      omitidos.push({ fila, nombre, documento: crudo, motivo: 'El RIF de una firma personal debe tener 9 dígitos' });
      return;
    }
    if (documento !== normal) rifCompletados++;
    validos.push({ tipo_doc: tipo, documento, nombre, cuenta: col.cuenta > -1 ? soloDigitos(f[col.cuenta]) : '' });
  });
  return { validos, omitidos, rifCompletados, filasLeidas: validos.length + omitidos.length };
}

function beneficiariosImportar(datos, usuario) {
  const leido = leerListadoBeneficiarios(datos);
  const consolidados = consolidarBeneficiarios(leido.validos);
  return db.conBloqueo(() => {
    const existentes = {};
    db.leer('Beneficiarios').forEach((b) => { existentes[claveDocumento(b.tipo_doc, b.documento)] = b; });
    const nuevos = [];
    const actualizaciones = [];
    consolidados.forEach((b) => {
      const previo = existentes[claveDocumento(b.tipo_doc, b.documento)];
      if (!previo) { nuevos.push(Object.assign(b, { notas: 'Importado del listado de beneficiarios' })); return; }
      const cambios = {};
      if (cuentaValida(b.cuenta) && !cuentaValida(previo.cuenta)) {
        Object.assign(cambios, { cuenta: b.cuenta, banco_codigo: b.banco_codigo, banco: b.banco, estado_cuenta: 'VÁLIDO' });
      }
      if (estadoDocumento(b.tipo_doc, b.documento) === 'VÁLIDO' && estadoDocumento(previo.tipo_doc, previo.documento) !== 'VÁLIDO') {
        cambios.documento = b.documento;
      }
      const alias = String(previo.alias || '').split('|').filter(Boolean);
      [b.nombre].concat(String(b.alias || '').split('|')).filter(Boolean).forEach((n) => {
        if (normalizarTexto(n) !== normalizarTexto(previo.nombre) && alias.indexOf(n) === -1 && alias.length < 10) alias.push(n);
      });
      if (alias.join('|') !== String(previo.alias || '')) cambios.alias = alias.join('|');
      if (Object.keys(cambios).length) actualizaciones.push({ id: previo.id, cambios });
    });
    const resumen = {
      simulacion: datos.simular === true,
      filas_leidas: leido.filasLeidas,
      documentos_unicos: consolidados.length,
      nuevos: nuevos.length,
      actualizados: actualizaciones.length,
      sin_cambios: consolidados.length - nuevos.length - actualizaciones.length,
      rif_completados: leido.rifCompletados,
      nuevos_con_errores: nuevos.filter((b) => problemasBeneficiario(b).length).length,
      omitidos: leido.omitidos.slice(0, 100),
      total_omitidos: leido.omitidos.length
    };
    if (datos.simular === true) return resumen;
    db.insertarLote('Beneficiarios', nuevos, usuario.email);
    if (actualizaciones.length) db.actualizarLote('Beneficiarios', actualizaciones, usuario.email);
    auditar(usuario, 'BENEFICIARIOS', 'IMPORTAR', '', Object.assign({ archivo: (datos.archivo && datos.archivo.nombre) || 'texto' }, resumen, { omitidos: resumen.total_omitidos }));
    return resumen;
  });
}


/* ===================== 12_Pagos.gs ===================== */
/**
 * Módulo: Pagos realizados (base de cada Orden de Pago; el número del pago es el número de la OP).
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.1.0-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

const ESTADO_ACTIVA = 'ACTIVA';
const ESTADO_ANULADA = 'ANULADA';

function faltantesPago(p) {
  const faltan = [];
  if (!esFechaISO(p.fecha)) faltan.push('fecha');
  if (!(Number(p.monto) > 0)) faltan.push('monto');
  if (!String(p.beneficiario || '').trim()) faltan.push('beneficiario');
  if (!p.categoria) faltan.push('categoría');
  if (!String(p.descripcion || '').trim()) faltan.push('descripción');
  if (p.categoria !== CATEGORIA_NOMINA) {
    if (!normalizarTipoDoc(p.tipo_doc) || !limpiarDocumento(p.documento)) faltan.push('documento');
    if (!cuentaValida(p.cuenta)) faltan.push('cuenta de 20 dígitos');
  }
  return faltan;
}

function estadoDatosPago(p) {
  return faltantesPago(p).length ? 'POR_COMPLETAR' : 'COMPLETO';
}

function camposCalculadosPago(p) {
  const cuenta = soloDigitos(p.cuenta);
  const t = tasaParaFecha(p.fecha);
  const tasa = p.tasa_bcv > 0 ? p.tasa_bcv : (t ? t.tasa : null);
  return {
    cuenta: cuenta ? formatearCuenta(cuenta) : '',
    banco_codigo: cuenta ? codigoBanco(cuenta) : (p.banco_codigo || ''),
    banco: cuenta ? nombreBanco(cuenta) : (p.banco_codigo ? nombreBanco(p.banco_codigo) : ''),
    tasa_bcv: tasa,
    monto_usd: tasa ? redondear2(p.monto / tasa) : null,
    estado_datos: estadoDatosPago(p)
  };
}

function resumenPago(p) {
  return {
    id: p.id, numero: p.numero, fecha: p.fecha, beneficiario: p.beneficiario, tipo_doc: p.tipo_doc,
    documento: p.documento, monto: p.monto, monto_usd: p.monto_usd, tasa_bcv: p.tasa_bcv,
    categoria: p.categoria, descripcion: p.descripcion, cuenta: p.cuenta, banco: p.banco,
    estado: p.estado, estado_datos: p.estado_datos, origen: p.origen, op_generada: p.op_generada === true,
    op_pdf_url: p.op_pdf_url, orden_compra_id: p.orden_compra_id,
    op_borrador: esBorradorOP(p), op_descuadre: descuadreOP(p),
    excepcion_manual: Boolean(p.op_calculo && p.op_calculo.excepcion_manual),
    anticipo: p.op_calculo?.monto_anticipo > 0
  };
}

/** La orden tiene datos guardados (factura, retenciones…) pero todavía no se generó. */
function esBorradorOP(p) {
  return p.op_generada !== true && p.estado !== ESTADO_ANULADA && !!p.op_borrador_en;
}

/** Diferencia entre el neto calculado y lo pagado (0 si no hay factura o no hay cálculo). */
function descuadreOP(p) {
  const c = p.op_calculo;
  if (!c || (!c.tiene_factura && !c.excepcion_manual) || c.monto_empresa == null) return 0;
  const diferencia = redondear2(p.monto - c.monto_empresa);
  return Math.abs(diferencia) > toleranciaCuadreOP() ? diferencia : 0;
}

function filtrarPagos(datos, reducido) {
  const anio = Number(datos.anio) || 0;
  const mes = Number(datos.mes) || 0;
  const texto = normalizarTexto(datos.texto);
  const digitos = texto.replace(/\D/g, '').replace(/^0+/, '');
  return db.leer('Pagos').filter((p) => {
    if (anio && String(p.fecha).substring(0, 4) !== String(anio)) return false;
    if (mes && Number(String(p.fecha).substring(5, 7)) !== mes) return false;
    if (datos.categoria && p.categoria !== datos.categoria) return false;
    if (datos.estado && p.estado !== datos.estado) return false;
    if (datos.estado_datos && p.estado_datos !== datos.estado_datos) return false;
    if (datos.op === 'GENERADA' && p.op_generada !== true) return false;
    if (datos.op === 'PENDIENTE' && (p.op_generada === true || p.estado === ESTADO_ANULADA)) return false;
    if (datos.op === 'BORRADOR' && !esBorradorOP(p)) return false;
    if (datos.desde && p.fecha < datos.desde) return false;
    if (datos.hasta && p.fecha > datos.hasta) return false;
    if (texto) {
      const enTexto = normalizarTexto(reducido ? p.beneficiario : `${p.beneficiario} ${p.descripcion} ${p.referencia_banco}`).includes(texto);
      const enNumero = digitos && (String(p.numero) === digitos || (!reducido && limpiarDocumento(p.documento).includes(digitos)));
      if (!enTexto && !enNumero) return false;
    }
    return true;
  });
}

/* ---------- API ---------- */

function pagosListar(datos, usuario) {
  const pagina = Math.max(1, Number(datos.pagina) || 1);
  const porPagina = Math.min(Math.max(10, Number(datos.por_pagina) || 100), 500);
  const reducido = !tienePermiso(usuario, 'detalle.ver');
  const lista = filtrarPagos(datos, reducido).sort(comparadorListadoOrdenes(datos, (a, b) => (b.numero || 0) - (a.numero || 0)));
  const registros = lista.slice((pagina - 1) * porPagina, pagina * porPagina);
  if (!tienePermiso(usuario, 'panel.ver')) {
    return { total: lista.length, pagina, por_pagina: porPagina, registros: registros.map((p) => pagoReducido(p, false)) };
  }
  const activos = lista.filter((p) => p.estado !== ESTADO_ANULADA);
  return {
    total: lista.length,
    pagina, por_pagina: porPagina,
    totales: {
      monto: redondear2(activos.reduce((s, p) => s + (p.monto || 0), 0)),
      monto_usd: redondear2(activos.reduce((s, p) => s + (p.monto_usd || 0), 0)),
      por_completar: lista.filter((p) => p.estado_datos === 'POR_COMPLETAR' && p.estado !== ESTADO_ANULADA).length,
      op_pendientes: activos.filter((p) => p.op_generada !== true).length,
      op_borradores: activos.filter(esBorradorOP).length,
      anuladas: lista.length - activos.length
    },
    registros: reducido ? registros.map((p) => pagoReducido(p, true)) : registros.map(resumenPago)
  };
}

function pagosObtener(datos) {
  const p = db.porId('Pagos', datos.id);
  if (!p) throw new ErrorApp('No se encontró el pago.', 'NO_ENCONTRADO');
  const oc = p.orden_compra_id ? db.porId('OrdenesCompra', p.orden_compra_id) : null;
  return {
    pago: db.limpiar(p),
    faltan: faltantesPago(p),
    orden_vinculada: oc ? { id: oc.id, tipo: oc.tipo, numero: oc.numero, total_final: oc.total_final, estado: oc.estado } : null,
    beneficiario_registrado: buscarBeneficiario(p.tipo_doc, p.documento) ? true : false,
    tasa: tasaParaFecha(p.fecha)
  };
}

function normalizarEntradaPago(datos, esAdmin) {
  const normalizadores = {
    beneficiario: (v) => normalizarNombre(v).substring(0, 200),
    tipo_doc: normalizarTipoDoc,
    documento: (v) => normalizarDocumento(datos.tipo_doc, v),
    categoria: (v) => textoSeguro(v, 120),
    descripcion: (v) => mayusculas(v).substring(0, 1000),
    cuenta: soloDigitos
  };
  const limpio = {};
  Object.keys(normalizadores).forEach((k) => {
    if (datos[k] !== undefined) limpio[k] = normalizadores[k](datos[k]);
  });
  const categorias = (config.obtener('categorias') || []).map((c) => c.nombre);
  if (limpio.categoria && categorias.indexOf(limpio.categoria) === -1) {
    throw new ErrorApp(`La categoría "${limpio.categoria}" no existe en el catálogo.`, 'VALIDACION');
  }
  if (limpio.cuenta && limpio.cuenta.length !== 20) {
    throw new ErrorApp(`El número de cuenta debe tener 20 dígitos (tiene ${limpio.cuenta.length}).`, 'VALIDACION');
  }
  if (esAdmin) {
    if (datos.fecha !== undefined) limpio.fecha = aFechaISO(datos.fecha);
    if (datos.monto !== undefined && datos.monto !== null && datos.monto !== '') limpio.monto = redondear2(aNumero(datos.monto));
    if (limpio.fecha === '') throw new ErrorApp('La fecha no es válida.', 'VALIDACION');
    if (limpio.monto !== undefined && !(limpio.monto > 0)) throw new ErrorApp('El monto debe ser mayor que cero.', 'VALIDACION');
  }
  return limpio;
}

function pagosGuardar(datos, usuario) {
  const puedeCorregir = tienePermiso(usuario, 'pagos.corregir');
  return db.conBloqueo(() => {
    exigirSinReversionPendiente();
    db.olvidar('Pagos');
    const actual = db.porId('Pagos', datos.id);
    if (!actual) throw new ErrorApp('No se encontró el pago.', 'NO_ENCONTRADO');
    if (actual.estado === ESTADO_ANULADA) throw new ErrorApp('El pago está anulado. Reactívelo antes de editarlo.', 'ESTADO');
    const cambios = normalizarEntradaPago(datos, puedeCorregir);
    // El monto de un pago importado viene del banco: no se edita (si está mal, se anula el pago).
    if (cambios.monto !== undefined && actual.origen !== 'MANUAL' && cambios.monto !== redondear2(actual.monto)) {
      throw new ErrorApp('El monto viene de la conciliación bancaria y no se puede modificar. Si el pago está mal, anúlelo.', 'VALIDACION');
    }
    if (actual.origen !== 'MANUAL') delete cambios.monto;
    const fusion = Object.assign({}, actual, cambios);
    validarRifFirmaPersonal(fusion.tipo_doc, fusion.documento);
    const cambioIdentidad = fusion.beneficiario !== actual.beneficiario || fusion.tipo_doc !== actual.tipo_doc ||
      fusion.documento !== actual.documento;
    if (cambioIdentidad && (anticiposGuardadosOP(actual).length ||
        buscarFinalDeAnticipoOP(actual.id, db.leer('Pagos'), false))) {
      throw new ErrorApp('Desvincule los anticipos antes de cambiar el beneficiario de la OP.', 'ESTADO');
    }
    if (cambios.fecha && cambios.fecha !== actual.fecha) fusion.tasa_bcv = null;
    Object.assign(cambios, camposCalculadosPago(fusion));
    const ben = sincronizarBeneficiarioDesdePago(fusion, usuario.email);
    if (ben) cambios.beneficiario_id = ben.id;
    const r = db.actualizar('Pagos', actual.id, cambios, usuario.email);
    auditar(usuario, 'PAGOS', 'EDITAR', actual.id, Object.assign({ numero: actual.numero }, diferencias(r.antes, r.despues)));
    return { pago: r.despues, faltan: faltantesPago(r.despues), op_desactualizada: actual.op_generada === true };
  });
}

function pagosCrear(datos, usuario) {
  if (datos.id) throw new ErrorApp('El alta de un pago no admite un registro existente.', 'VALIDACION');
  const soloAlta = !tienePermiso(usuario, 'pagos.editar');
  const entrada = normalizarEntradaPago(soloAlta ? { ...datos, cuenta: undefined } : datos, true);
  validarRifFirmaPersonal(entrada.tipo_doc, entrada.documento);
  if (!entrada.fecha) throw new ErrorApp('Indique la fecha del pago.', 'VALIDACION');
  if (!(entrada.monto > 0)) throw new ErrorApp('Indique el monto pagado.', 'VALIDACION');
  return db.conBloqueo(() => {
    exigirSinReversionPendiente();
    let numero = tienePermiso(usuario, 'pagos.numero') ? Number(datos.numero) || 0 : 0;
    if (numero) {
      if (db.primero('Pagos', (p) => Number(p.numero) === numero)) throw new ErrorApp(`El número ${numero} ya está asignado a otro pago.`, 'DUPLICADO');
      const cor = config.obtener('correlativos') || {};
      if (numero >= (Number(cor.op) || 1)) config.guardar('correlativos', Object.assign({}, cor, { op: numero + 1 }), usuario.email);
    } else {
      numero = config.reservarCorrelativo('op', 1, usuario.email);
    }
    const base = Object.assign({ numero, estado: ESTADO_ACTIVA, origen: 'MANUAL', op_generada: false, op_version: 0 }, entrada);
    Object.assign(base, camposCalculadosPago(base));
    const ben = sincronizarBeneficiarioDesdePago(base, usuario.email, soloAlta);
    if (ben) base.beneficiario_id = ben.id;
    const nuevo = db.insertar('Pagos', base, usuario.email);
    auditar(usuario, 'PAGOS', 'CREAR_MANUAL', nuevo.id, resumenPago(nuevo));
    return { pago: soloAlta ? pagoReducido(nuevo, false) : db.limpiar(nuevo), faltan: faltantesPago(nuevo) };
  });
}

function pagosAnular(datos, usuario) {
  const motivo = textoSeguro(datos.motivo, 500);
  if (motivo.length < 5) throw new ErrorApp('Indique el motivo de la anulación (mínimo 5 caracteres).', 'VALIDACION');
  return db.conBloqueo(() => {
    db.olvidar('Pagos');
    const p = db.porId('Pagos', datos.id);
    if (!p) throw new ErrorApp('No se encontró el pago.', 'NO_ENCONTRADO');
    if (p.estado === ESTADO_ANULADA) throw new ErrorApp('La orden ya estaba anulada.', 'ESTADO');
    if (p.op_calculo?.monto_anticipo != null && buscarFinalDeAnticipoOP(p.id, db.leer('Pagos'), true)) {
      throw new ErrorApp('El anticipo se usó en una OP final emitida.', 'ESTADO');
    }
    const r = db.actualizar('Pagos', p.id, {
      estado: ESTADO_ANULADA, motivo_anulacion: motivo, anulado_por: usuario.email, anulado_en: ahoraISO()
    }, usuario.email);
    auditar(usuario, 'PAGOS', 'ANULAR', p.id, { numero: p.numero, motivo });
    return r.despues;
  });
}

function pagosReactivar(datos, usuario) {
  const motivo = textoSeguro(datos.motivo, 500);
  if (motivo.length < 5) throw new ErrorApp('Indique el motivo de la reactivación.', 'VALIDACION');
  return db.conBloqueo(() => {
    db.olvidar('Pagos');
    const p = db.porId('Pagos', datos.id);
    if (!p) throw new ErrorApp('No se encontró el pago.', 'NO_ENCONTRADO');
    if (p.estado !== ESTADO_ANULADA) throw new ErrorApp('La orden no está anulada.', 'ESTADO');
    verificarAnticiposGuardadosOP(p);
    const anterior = { motivo: p.motivo_anulacion, por: p.anulado_por, en: p.anulado_en };
    const r = db.actualizar('Pagos', p.id, { estado: ESTADO_ACTIVA, motivo_anulacion: '', anulado_por: '', anulado_en: '' }, usuario.email);
    auditar(usuario, 'PAGOS', 'REACTIVAR', p.id, { numero: p.numero, motivo, anulacion_previa: anterior });
    return r.despues;
  });
}

function pagosRecalcularTasa(datos, usuario) {
  return db.conBloqueo(() => {
    const p = db.porId('Pagos', datos.id);
    if (!p) throw new ErrorApp('No se encontró el pago.', 'NO_ENCONTRADO');
    const t = tasaParaFecha(p.fecha);
    if (!t) throw new ErrorApp('No hay tasa BCV registrada para esa fecha ni para días anteriores.', 'SIN_TASA');
    const r = db.actualizar('Pagos', p.id, { tasa_bcv: t.tasa, monto_usd: redondear2(p.monto / t.tasa) }, usuario.email);
    auditar(usuario, 'PAGOS', 'RECALCULAR_TASA', p.id, diferencias(r.antes, r.despues));
    return r.despues;
  });
}


/* ===================== 13_Conciliacion.gs ===================== */
/**
 * Módulo: Importación de conciliaciones bancarias (Excel, CSV o texto pegado).
 * Cada débito se convierte en un pago con número de Orden de Pago correlativo.
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.0.12-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

const MAX_MOVIMIENTOS_IMPORTACION = 600;

/* ---------- Lectura de archivos ---------- */

function mimePorExtension(ext) {
  return {
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    xls: 'application/vnd.ms-excel',
    ods: 'application/vnd.oasis.opendocument.spreadsheet',
    csv: 'text/csv',
    txt: 'text/plain'
  }[ext] || 'application/octet-stream';
}

function textoAFilas(texto) {
  const lineas = String(texto || '').replace(/^\uFEFF/, '').replace(/\r/g, '').split('\n').filter((l) => l.trim());
  if (!lineas.length) return [];
  const muestra = lineas.slice(0, 5).join('\n');
  const separador = muestra.indexOf('\t') > -1 ? '\t' : (muestra.split(';').length > muestra.split(',').length ? ';' : null);
  if (separador) return lineas.map((l) => l.split(separador).map((c) => c.trim()));
  return Utilities.parseCsv(lineas.join('\n'));
}

/** El archivo convertido se lee aquí directamente: es un insumo temporal, no una tabla del sistema. */
function leerArchivoConciliacion(archivo) {
  const nombre = textoSeguro(archivo.nombre, 150) || 'conciliacion.xlsx';
  const ext = (nombre.split('.').pop() || '').toLowerCase();
  if (['xlsx', 'xls', 'ods', 'csv', 'txt'].indexOf(ext) === -1) {
    throw new ErrorApp('Formato no soportado. Use Excel (.xlsx, .xls), .ods o .csv.', 'VALIDACION');
  }
  const blob = Utilities.newBlob(Utilities.base64Decode(archivo.base64), mimePorExtension(ext), nombre);
  const carpeta = carpetaDocumentos('IMPORTACIONES', hoyISO());
  const marca = formatearFecha(new Date(), 'yyyyMMdd_HHmmss');
  const original = carpeta.createFile(blob.copyBlob().setName(`${marca}_${nombre}`));
  let filas;
  if (ext === 'csv' || ext === 'txt') {
    filas = textoAFilas(blob.getDataAsString('UTF-8'));
  } else {
    const temporal = Drive.Files.create(
      { name: `tmp_${marca}_${nombre}`, mimeType: 'application/vnd.google-apps.spreadsheet', parents: [carpeta.getId()] },
      blob
    );
    try {
      const hojas = SpreadsheetApp.openById(temporal.id).getSheets();
      filas = [];
      for (let i = 0; i < hojas.length; i++) {
        const valores = hojas[i].getDataRange().getValues();
        if (detectarColumnasConciliacion(valores)) { filas = valores; break; }
        if (!filas.length) filas = valores;
      }
    } finally {
      DriveApp.getFileById(temporal.id).setTrashed(true);
    }
  }
  return { filas, archivo: { id: original.getId(), url: original.getUrl(), nombre } };
}

/* ---------- Interpretación ---------- */

function detectarColumnasConciliacion(filas) {
  const limite = Math.min(filas.length, 25);
  for (let i = 0; i < limite; i++) {
    const norm = (filas[i] || []).map((c) => normalizarTexto(c));
    const fecha = norm.findIndex((c) => /^FECHA/.test(c));
    const desc = norm.findIndex((c) => /DESCRIP|CONCEPTO|DETALLE/.test(c));
    let monto = norm.findIndex((c) => /DEBITO|CARGO|EGRESO|RETIRO/.test(c));
    if (monto === -1) monto = norm.findIndex((c) => /^MONTO|^IMPORTE/.test(c));
    const ref = norm.findIndex((c) => /REFERENCIA|^REF\.?$/.test(c));
    // Columna con el N° de Orden de Pago ya asignado por Tesorería ("Nº", "N°", "Nro", "N° OP", "Orden").
    const numero = norm.findIndex((c) => /^(N|NO|NRO|NUM|NUMERO)\W*$|^N\W*\s*(DE\s*)?(OP|ORDEN)\b|^(NRO|NUMERO)\W*\s*(DE\s*)?(OP|ORDEN)|^ORDEN/.test(c));
    if (fecha > -1 && desc > -1 && monto > -1) return { inicio: i + 1, fecha, desc, monto, ref, numero };
  }
  for (let i = 0; i < limite; i++) {
    const fila = filas[i] || [];
    const fecha = fila.findIndex((c) => aFechaISO(c) !== '' && !(typeof c === 'number' && c < 20000));
    const desc = fila.findIndex((c, k) => k > fecha && typeof c === 'string' && /[A-Za-z]{3}/.test(c) && c.length > 8);
    let monto = -1;
    for (let k = fila.length - 1; k > desc; k--) { if (aNumero(fila[k]) > 0) { monto = k; break; } }
    if (fecha > -1 && desc > -1 && monto > -1) return { inicio: i, fecha, desc, monto, ref: -1, numero: -1 };
  }
  return null;
}

/**
 * Formatos vistos en el Banco de Venezuela:
 *   PAGO A PROVEEDORES BDV J030000001 LOTE 00500001   (letra + 9 dígitos con ceros)
 *   PAGO A PROVEEDORES BDV M020000009 LOTE 00500002   (letra no estándar: se busca solo por número)
 *   PAGO A PROVEEDORES BDV 012345678 LOTE 00500003    (sin letra: se busca solo por número)
 *   PAGO A PROVEEDORES OTROS BANCOS 0174 J400000029   (código del banco destino + RIF con dígito verificador)
 *   PAGO DE NOMINA
 */
/** El BDV rellena a 9 dígitos con ceros a la izquierda y no incluye el dígito verificador del RIF. */
function documentoBdv(tipo, digitos) {
  const d = soloDigitos(digitos);
  const sinRelleno = d.length === 9 && d.charAt(0) === '0' ? d.substring(1) : d;
  // El BDV rellena con un cero y omite el dígito verificador del RIF: se calcula.
  return esRif(tipo) ? completarRif(tipo, sinRelleno) : limpiarDocumento(sinRelleno);
}

function interpretarDescripcionBancaria(descripcion) {
  const d = normalizarTexto(descripcion);
  const vacio = { tipo_mov: 'OTRO', banco_codigo: '', tipo_doc: '', documento: '', lote: '' };
  let m = d.match(/OTROS BANCOS\s+(\d{4})\s+([A-Z])?[- ]?(\d{5,10})\b/);
  if (m) return { tipo_mov: 'PROVEEDOR', banco_codigo: m[1], tipo_doc: normalizarTipoDoc(m[2]), documento: completarRif(m[2], m[3]), lote: '' };
  m = d.match(/\bBDV\s+([A-Z])?[- ]?(\d{5,10})\b(?:.*?\bLOTE\s*(\d+))?/);
  // Lo que va entre "BDV" y "LOTE" es siempre el documento. Sin letra, el BDV envía una cédula venezolana.
  if (m) return { tipo_mov: 'PROVEEDOR', banco_codigo: '0102', tipo_doc: normalizarTipoDoc(m[1]) || 'V', documento: documentoBdv(m[1] || 'V', m[2]), lote: m[3] || '' };
  if (/NOMINA/.test(d)) return Object.assign({}, vacio, { tipo_mov: 'NOMINA' });
  m = d.match(/\b([VEJGP])[- ]?(\d{6,10})\b/);
  if (m) return { tipo_mov: 'PROVEEDOR', banco_codigo: '', tipo_doc: m[1], documento: completarRif(m[1], m[2]), lote: '' };
  return vacio;
}

function numeroOpValido(v) {
  const n = Number(String(v === undefined || v === null ? '' : v).replace(/[^\d]/g, ''));
  return Number.isInteger(n) && n > 0 && n < 1e7 ? n : null;
}

function claveMovimiento(fecha, descripcion, monto, ocurrencia) {
  return hashTexto(`${fecha}|${normalizarTexto(descripcion)}|${Number(monto).toFixed(2)}|${ocurrencia}`).substring(0, 32);
}

function extraerMovimientos(filas) {
  const cols = detectarColumnasConciliacion(filas);
  if (!cols) throw new ErrorApp('No se reconocieron las columnas. El archivo debe tener Fecha, Descripción y Débito (o Monto).', 'FORMATO');
  const vistos = {};
  const movimientos = [];
  let ignoradas = 0;
  for (let i = cols.inicio; i < filas.length; i++) {
    const fila = filas[i] || [];
    const fecha = aFechaISO(fila[cols.fecha]);
    const descripcion = String(fila[cols.desc] === undefined ? '' : fila[cols.desc]).replace(/\s+/g, ' ').trim();
    const monto = redondear2(aNumero(fila[cols.monto]));
    if (!fecha || !descripcion || !(monto > 0)) { if (fila.some((c) => c !== '' && c !== null)) ignoradas++; continue; }
    const base = `${fecha}|${normalizarTexto(descripcion)}|${monto.toFixed(2)}`;
    vistos[base] = (vistos[base] || 0) + 1;
    movimientos.push({
      fila: i + 1, fecha, descripcion, monto,
      referencia: cols.ref > -1 ? String(fila[cols.ref] || '') : '',
      numero_op: cols.numero > -1 ? numeroOpValido(fila[cols.numero]) : null,
      ocurrencia: vistos[base]
    });
  }
  return { movimientos, ignoradas };
}

function enriquecerMovimiento(mov, contexto) {
  const info = interpretarDescripcionBancaria(mov.descripcion);
  const clave = claveMovimiento(mov.fecha, mov.descripcion, mov.monto, mov.ocurrencia);
  const r = Object.assign({}, mov, info, {
    clave, estado: 'NUEVO', observaciones: [], beneficiario: '', beneficiario_id: '', cuenta: '',
    categoria: '', descripcion_pago: '', sugerencias: []
  });
  if (mov.numero_op && contexto.numeros[mov.numero_op] && !contexto.claves[clave]) {
    r.observaciones.push(`El N° de OP ${mov.numero_op} ya está usado por otro pago: se asignará uno nuevo`);
    r.numero_op = null;
  }
  if (contexto.claves[clave]) {
    r.estado = 'DUPLICADO';
    r.observaciones.push(`Ya importado como pago N° ${contexto.claves[clave]}`);
  }
  if (info.tipo_mov === 'NOMINA') {
    r.beneficiario = contexto.nombreNomina;
    r.categoria = CATEGORIA_NOMINA;
    r.descripcion_pago = 'PAGO DE NÓMINA';
  } else if (info.documento) {
    const ben = buscarBeneficiario(info.tipo_doc, info.documento);
    if (ben) {
      r.beneficiario = ben.nombre;
      r.beneficiario_id = ben.id;
      r.tipo_doc = ben.tipo_doc;
      r.documento = ben.documento;
      const bancoCuenta = codigoBanco(ben.cuenta);
      if (cuentaValida(ben.cuenta) && (!info.banco_codigo || info.banco_codigo === bancoCuenta)) {
        r.cuenta = ben.cuenta;
      } else if (cuentaValida(ben.cuenta)) {
        r.observaciones.push(`La cuenta registrada es de ${nombreBanco(bancoCuenta)}; el pago fue a ${nombreBanco(info.banco_codigo)}`);
      } else {
        r.observaciones.push('Beneficiario sin cuenta válida registrada');
      }
      r.categoria = categoriaSugerida(ben.tipo_doc, ben.documento);
    } else {
      r.sugerencias = sugerirBeneficiarios(info.tipo_doc, info.documento, contexto.beneficiarios);
      r.observaciones.push(r.sugerencias.length
        ? `Documento no registrado. ¿Es ${r.sugerencias[0].nombre}? (${r.sugerencias[0].motivo})`
        : 'Beneficiario nuevo: complete nombre y cuenta');
    }
  } else {
    r.observaciones.push('No se identificó el documento del beneficiario');
  }
  if (r.estado === 'NUEVO' && info.documento) {
    const parecido = contexto.porFechaMonto[`${mov.fecha}|${mov.monto.toFixed(2)}`];
    if (parecido && parecido.some((p) => mismoDocumento(p.tipo_doc, p.documento, info.tipo_doc, info.documento) || !p.documento)) {
      r.estado = 'POSIBLE_DUPLICADO';
      r.observaciones.push(`Ya existe un pago del ${fechaVE(mov.fecha)} por el mismo monto (N° ${parecido.map((p) => p.numero).join(', ')})`);
    }
  }
  const t = tasaParaFecha(mov.fecha);
  r.tasa_bcv = t ? t.tasa : null;
  r.monto_usd = t ? redondear2(mov.monto / t.tasa) : null;
  if (!t) r.observaciones.push('Sin tasa BCV para esa fecha: se completará al sincronizar');
  return r;
}

function contextoImportacion() {
  const claves = {};
  const numeros = {};
  const porFechaMonto = {};
  db.leer('Pagos').forEach((p) => {
    if (p.clave_conciliacion) claves[p.clave_conciliacion] = p.numero;
    numeros[p.numero] = true;
    if (p.estado === ESTADO_ANULADA) return;
    const k = `${p.fecha}|${Number(p.monto).toFixed(2)}`;
    (porFechaMonto[k] = porFechaMonto[k] || []).push({ numero: p.numero, tipo_doc: p.tipo_doc, documento: p.documento });
  });
  return {
    claves, numeros, porFechaMonto, nombreNomina: config.obtener('beneficiario_nomina') || 'PAGO DE NÓMINA',
    beneficiarios: db.leer('Beneficiarios').filter((b) => b.activo !== false)
  };
}

/** Registrados cuyo documento se parece al del banco (error de tipeo en uno de los dos). Máximo 3. */
function sugerirBeneficiarios(tipo, documento, lista) {
  const grupo = (t) => (esRif(t) ? 'RIF' : 'CEDULA');
  return (lista || [])
    .filter((b) => !tipo || grupo(b.tipo_doc) === grupo(tipo))
    .map((b) => ({
      b, motivo: parecidoDocumento(tipo || b.tipo_doc, documento, b.tipo_doc, b.documento),
      comun: subcadenaComunMayor(nucleoDocumento(tipo || b.tipo_doc, documento), nucleoDocumento(b.tipo_doc, b.documento))
    }))
    .filter((x) => x.motivo)
    // Primero los que comparten la secuencia más larga de dígitos.
    .sort((x, y) => (y.comun - x.comun) || ((x.b.tipo_doc === tipo ? 0 : 1) - (y.b.tipo_doc === tipo ? 0 : 1)))
    .slice(0, 3)
    .map((x) => ({
      id: x.b.id, nombre: x.b.nombre, tipo_doc: x.b.tipo_doc, documento: x.b.documento,
      cuenta: cuentaValida(x.b.cuenta) ? x.b.cuenta : '', motivo: x.motivo,
      categoria: categoriaSugerida(x.b.tipo_doc, x.b.documento)
    }));
}

/* ---------- API ---------- */

function conciliacionAnalizar(datos) {
  let filas;
  let archivo = null;
  if (datos.archivo && datos.archivo.base64) {
    const leido = leerArchivoConciliacion(datos.archivo);
    filas = leido.filas;
    archivo = leido.archivo;
  } else if (datos.texto) {
    filas = textoAFilas(datos.texto);
  } else {
    throw new ErrorApp('Adjunte un archivo o pegue las filas de la conciliación.', 'VALIDACION');
  }
  const { movimientos, ignoradas } = extraerMovimientos(filas);
  if (movimientos.length > MAX_MOVIMIENTOS_IMPORTACION) {
    throw new ErrorApp(`El archivo tiene ${movimientos.length} débitos. Divídalo en partes de máximo ${MAX_MOVIMIENTOS_IMPORTACION}.`, 'VALIDACION');
  }
  const contexto = contextoImportacion();
  const resultado = movimientos.map((m) => enriquecerMovimiento(m, contexto));
  const nuevos = resultado.filter((m) => m.estado === 'NUEVO');
  const fechas = resultado.map((m) => m.fecha).sort();
  return {
    archivo,
    movimientos: resultado,
    resumen: {
      total: resultado.length,
      nuevos: nuevos.length,
      duplicados: resultado.filter((m) => m.estado === 'DUPLICADO').length,
      posibles_duplicados: resultado.filter((m) => m.estado === 'POSIBLE_DUPLICADO').length,
      sin_beneficiario: resultado.filter((m) => !m.beneficiario).length,
      ignoradas,
      monto_nuevos: redondear2(nuevos.reduce((s, m) => s + m.monto, 0)),
      desde: fechas[0] || null,
      hasta: fechas[fechas.length - 1] || null,
      proximo_numero: (config.obtener('correlativos') || {}).op || 1,
      con_numero_archivo: nuevos.filter((m) => m.numero_op).length,
      numero_desde: nuevos.some((m) => m.numero_op) ? Math.min.apply(null, nuevos.filter((m) => m.numero_op).map((m) => m.numero_op)) : null,
      numero_hasta: nuevos.some((m) => m.numero_op) ? Math.max.apply(null, nuevos.filter((m) => m.numero_op).map((m) => m.numero_op)) : null
    }
  };
}

function conciliacionConfirmar(datos, usuario) {
  const entrada = Array.isArray(datos.movimientos) ? datos.movimientos : [];
  if (!entrada.length) throw new ErrorApp('No hay movimientos seleccionados para importar.', 'VALIDACION');
  if (entrada.length > MAX_MOVIMIENTOS_IMPORTACION) throw new ErrorApp('Demasiados movimientos en una sola importación.', 'VALIDACION');
  const categorias = (config.obtener('categorias') || []).map((c) => c.nombre);

  return db.conBloqueo(() => {
    exigirSinReversionPendiente();
    db.olvidar('Pagos');
    const contexto = contextoImportacion();
    const validos = [];
    const omitidos = [];
    entrada.forEach((m) => {
      const fecha = aFechaISO(m.fecha);
      const monto = redondear2(aNumero(m.monto));
      const descripcion = textoSeguro(m.descripcion, 300);
      const ocurrencia = Math.max(1, Number(m.ocurrencia) || 1);
      if (!fecha || !(monto > 0) || !descripcion) { omitidos.push({ fila: m.fila, motivo: 'Datos incompletos' }); return; }
      const mov = enriquecerMovimiento({ fila: m.fila, fecha, descripcion, monto, referencia: textoSeguro(m.referencia, 60), ocurrencia, numero_op: numeroOpValido(m.numero_op) }, contexto);
      if (mov.numero_op) {
        if (contexto.numeros[mov.numero_op]) mov.numero_op = null;
        else contexto.numeros[mov.numero_op] = true;
      }
      if (mov.estado === 'DUPLICADO') { omitidos.push({ fila: m.fila, motivo: 'Ya importado' }); return; }
      contexto.claves[mov.clave] = 'en proceso';
      if (m.categoria && categorias.indexOf(m.categoria) > -1) mov.categoria = m.categoria;
      if (m.descripcion_pago) mov.descripcion_pago = mayusculas(m.descripcion_pago).substring(0, 1000);
      if (m.beneficiario_elegido && !mov.beneficiario_id && mov.tipo_mov !== 'NOMINA') {
        // El usuario confirmó una sugerencia: se usa el registrado y se guarda el documento del banco como referencia.
        const ben = db.porId('Beneficiarios', m.beneficiario_elegido);
        if (ben) {
          mov.observacion_documento = `Documento en el banco: ${mov.tipo_doc}-${mov.documento}`;
          Object.assign(mov, { beneficiario_id: ben.id, beneficiario: ben.nombre, tipo_doc: ben.tipo_doc, documento: ben.documento });
          if (cuentaValida(ben.cuenta)) mov.cuenta = ben.cuenta;
          if (!mov.categoria) mov.categoria = categoriaSugerida(ben.tipo_doc, ben.documento);
        }
      }
      if (m.beneficiario && !mov.beneficiario_id && mov.tipo_mov !== 'NOMINA') mov.beneficiario = normalizarNombre(m.beneficiario).substring(0, 200);
      if (m.cuenta && !mov.cuenta && cuentaValida(m.cuenta)) mov.cuenta = formatearCuenta(m.cuenta);
      validos.push(mov);
    });
    if (!validos.length) return { importados: 0, omitidos, pagos: [] };

    validos.sort((a, b) => (a.fecha === b.fecha ? a.fila - b.fila : (a.fecha < b.fecha ? -1 : 1)));
    // Los que traen N° de OP del archivo lo conservan; el resto toma el correlativo, saltando números ya usados.
    const sinNumero = validos.filter((m) => !m.numero_op).length;
    const maximoArchivo = Math.max.apply(null, validos.map((m) => m.numero_op || 0).concat([0]));
    const actual = Number((config.obtener('correlativos') || {}).op) || 1;
    if (maximoArchivo + 1 > actual) config.guardar('correlativos', Object.assign({ op: 1, oc: 1, os: 1 }, config.obtener('correlativos'), { op: maximoArchivo + 1 }), usuario.email);
    let siguiente = sinNumero ? config.reservarCorrelativo('op', sinNumero, usuario.email) : null;
    const inicio = siguiente;
    const importacionId = uuid();
    const pagos = validos.map((m) => {
      let numero = m.numero_op;
      if (!numero) { while (contexto.numeros[siguiente]) siguiente++; numero = siguiente++; contexto.numeros[numero] = true; }
      const p = {
        numero, fecha: m.fecha, beneficiario_id: m.beneficiario_id, beneficiario: m.beneficiario,
        tipo_doc: m.tipo_doc, documento: m.documento, monto: m.monto, categoria: m.categoria,
        descripcion: m.descripcion_pago, cuenta: m.cuenta, banco_codigo: m.cuenta ? codigoBanco(m.cuenta) : m.banco_codigo,
        tasa_bcv: m.tasa_bcv, monto_usd: m.monto_usd, estado: ESTADO_ACTIVA, origen: 'CONCILIACION',
        clave_conciliacion: m.clave, referencia_banco: m.observacion_documento ? `${m.descripcion} · ${m.observacion_documento}` : m.descripcion,
        lote: m.lote, importacion_id: importacionId,
        op_generada: false, op_version: 0
      };
      p.banco = p.banco_codigo ? nombreBanco(p.banco_codigo) : '';
      p.estado_datos = estadoDatosPago(p);
      return p;
    });
    const insertados = db.insertarLote('Pagos', pagos, usuario.email);
    insertados.forEach((p) => {
      if (!p.beneficiario_id && p.cuenta) {
        const ben = sincronizarBeneficiarioDesdePago(p, usuario.email);
        if (ben) db.actualizar('Pagos', p.id, { beneficiario_id: ben.id }, usuario.email);
      }
    });
    const fechas = pagos.map((p) => p.fecha).sort();
    const archivo = datos.archivo || {};
    db.insertar('Importaciones', {
      id: importacionId, archivo_nombre: archivo.nombre || 'Texto pegado', archivo_id: archivo.id || '',
      archivo_url: archivo.url || '', filas_total: entrada.length, filas_importadas: insertados.length,
      duplicadas: omitidos.length, monto_total: redondear2(pagos.reduce((s, p) => s + p.monto, 0)),
      rango_desde: fechas[0], rango_hasta: fechas[fechas.length - 1]
    }, usuario.email);
    const resumen = {
      importados: insertados.length, omitidos,
      desde_numero: Math.min.apply(null, pagos.map((p) => p.numero)), hasta_numero: Math.max.apply(null, pagos.map((p) => p.numero)),
      correlativo_asignado_desde: inicio,
      por_completar: insertados.filter((p) => p.estado_datos === 'POR_COMPLETAR').length,
      monto_total: redondear2(pagos.reduce((s, p) => s + p.monto, 0))
    };
    auditar(usuario, 'CONCILIACION', 'IMPORTAR', importacionId, Object.assign({ archivo: archivo.nombre || 'texto' }, resumen));
    return resumen;
  });
}

function conciliacionHistorial() {
  return db.leer('Importaciones').map(db.limpiar)
    .sort((a, b) => (a.creado_en < b.creado_en ? 1 : -1)).slice(0, 50);
}


/* ===================== 14_OrdenesPago.gs ===================== */
/**
 * Módulo: Orden de Pago (factura, retenciones, imputación, PDF).
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.1.0-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

function toleranciaCuadreOP() {
  const valor = config.obtener('tolerancia_diferencia');
  const tolerancia = Number(valor);
  return valor !== undefined && valor !== null && valor !== '' && Number.isFinite(tolerancia) && tolerancia >= 0
    ? tolerancia : CONFIG_BASE.tolerancia_diferencia.valor;
}

function umbralFondoNegro() {
  return Number(config.obtener('umbral_fondo_negro')) || CONFIG_BASE.umbral_fondo_negro.valor;
}

/**
 * Una excepción conserva solo los importes declarados por el usuario.
 * El servidor calcula la referencia automática, el autor, la fecha y el cuadre.
 */
function importeManual(valor) {
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0 || !Number.isSafeInteger(Math.round(valor * 100))) {
    throw new ErrorApp('Indique un importe manual válido y no negativo.', 'VALIDACION');
  }
  return redondear2(valor);
}

function excepcionDeMontos(entrada, campos, permitirSoloMotivo) {
  if (entrada == null) {
    if (permitirSoloMotivo) throw new ErrorApp('Indique el motivo de la excepción manual.', 'VALIDACION');
    return null;
  }
  if (typeof entrada !== 'object' || Array.isArray(entrada)) throw new ErrorApp('La excepción manual no es válida.', 'VALIDACION');
  const motivo = textoSeguro(entrada.motivo, 500);
  if (!motivo) throw new ErrorApp('Indique el motivo de la excepción manual.', 'VALIDACION');
  const salida = { motivo };
  campos.forEach((campo) => {
    if (entrada[campo] != null && entrada[campo] !== '') salida[campo] = importeManual(entrada[campo]);
  });
  if (!permitirSoloMotivo && Object.keys(salida).length === 1) {
    throw new ErrorApp('Indique por lo menos un importe manual.', 'VALIDACION');
  }
  return salida;
}

function etiquetarExcepcion(excepcion, anterior, usuario) {
  if (!excepcion) return null;
  const { automatico, ...importes } = excepcion;
  const { automatico: automaticoAnterior, usuario: autorAnterior, fecha, ...importesAnteriores } = anterior || {};
  const conservada = JSON.stringify(importes) === JSON.stringify(importesAnteriores) &&
    JSON.stringify(automatico) === JSON.stringify(automaticoAnterior);
  return Object.assign({}, excepcion, {
    usuario: conservada ? (autorAnterior || usuario.email) : usuario.email,
    fecha: conservada && fecha ? fecha : ahoraISO()
  });
}

/** Cálculo puro para el modo habitual y las excepciones de importe. */
function calcularOrdenPago(entrada, retencionesConfig, ivaPctBase, montoPagado, umbralFN) {
  if (entrada.monto_anticipo != null) {
    const monto = importeManual(entrada.monto_anticipo);
    if (!(monto > 0)) throw new ErrorApp('Indique un monto de anticipo mayor que cero.', 'VALIDACION');
    const calculo = calcularImportesOP({ con_factura: false }, retencionesConfig, 0, montoPagado, umbralFN, null);
    return Object.assign(calculo, {
      monto_anticipo: monto, monto_empresa: monto, iva: 0, total_retenciones: 0,
      diferencia: redondear2(calculo.monto_pagado - monto)
    });
  }
  const fondoManual = entrada.fondo_negro_manual;
  if (fondoManual != null && typeof fondoManual !== 'boolean') {
    throw new ErrorApp('La selección de Fondo Negro Primero no es válida.', 'VALIDACION');
  }
  const original = entrada.excepcion_manual;
  const retencionesManuales = original && original.retenciones;
  const campos = entrada.con_factura === false ? ['monto_empresa'] : ['base_imponible', 'iva', 'total_factura', 'monto_empresa'];
  const excepcion = excepcionDeMontos(original, campos, fondoManual != null || retencionesManuales != null);
  if (excepcion && retencionesManuales != null) {
    if (!retencionesManuales || typeof retencionesManuales !== 'object' || Array.isArray(retencionesManuales) || entrada.con_factura === false) {
      throw new ErrorApp('Indique retenciones manuales válidas para una orden con factura.', 'VALIDACION');
    }
    const codigos = Object.keys(retencionesManuales);
    const retenciones = {};
    codigos.sort().forEach((codigo) => {
      if (!retencionesConfig.some((r) => r.codigo === codigo && !r.fila_titulo)) {
        throw new ErrorApp('Una retención de la excepción no existe.', 'VALIDACION');
      }
      retenciones[codigo] = importeManual(retencionesManuales[codigo]);
    });
    if (codigos.length) excepcion.retenciones = retenciones;
  }
  if (excepcion && fondoManual == null && Object.keys(excepcion).length === 1) {
    throw new ErrorApp('Indique por lo menos un importe manual.', 'VALIDACION');
  }
  if (fondoManual != null && entrada.con_factura === false) {
    throw new ErrorApp('Fondo Negro Primero solo se selecciona en órdenes con factura.', 'VALIDACION');
  }
  const calculo = calcularImportesOP(entrada, retencionesConfig, ivaPctBase, montoPagado, umbralFN, excepcion);
  if (excepcion) {
    const auto = calcularImportesOP(entrada, retencionesConfig, ivaPctBase, montoPagado, umbralFN, null);
    const { base_imponible, iva, total_factura, total_retenciones, monto_empresa, fondo_negro_automatico, retenciones } = auto;
    calculo.excepcion_manual = Object.assign({}, excepcion, { fondo_negro_manual: fondoManual ?? null, automatico: {
      base_imponible, iva, total_factura, total_retenciones, monto_empresa, fondo_negro_automatico,
      retenciones: Object.fromEntries(retenciones.map((r) => [r.codigo, r.valor_retencion]))
    } });
  }
  return calculo;
}

function calcularImportesOP(entrada, retencionesConfig, ivaPctBase, montoPagado, umbralFN, excepcion) {
  const conFactura = entrada.con_factura !== false;
  const manual = excepcion || {};
  const base = conFactura ? (manual.base_imponible ?? redondear2(aNumero(entrada.base_imponible) || 0)) : 0;
  const ivaPct = entrada.iva_pct !== undefined && entrada.iva_pct !== null && entrada.iva_pct !== ''
    ? Number(entrada.iva_pct) : Number(ivaPctBase);
  const iva = manual.iva ?? redondear2(base * ivaPct / 100);
  const baseMasIva = redondear2(base + iva);
  const total = manual.total_factura ?? baseMasIva;
  const umbral = Number(umbralFN) || CONFIG_BASE.umbral_fondo_negro.valor;
  const fondoNegroAutomatico = baseMasIva >= umbral;
  const fondoManual = excepcion ? entrada.fondo_negro_manual ?? null : null;
  const fondoNegro = fondoManual ?? fondoNegroAutomatico;
  const seleccion = (Array.isArray(entrada.retenciones) ? entrada.retenciones : []).filter((c) => c !== CODIGO_FONDO_NEGRO);
  if (fondoNegro) seleccion.push(CODIGO_FONDO_NEGRO);
  const bases = { BASE: base, IVA: iva, TOTAL: total, NINGUNA: 0 };
  const filas = retencionesConfig.map((r) => {
    const valorManual = r.codigo === CODIGO_FONDO_NEGRO && !fondoNegro ? undefined : (manual.retenciones || {})[r.codigo];
    const seleccionada = base > 0 && (valorManual !== undefined || (seleccion.indexOf(r.codigo) > -1 && Number(r.porcentaje) > 0));
    const valorProcesar = seleccionada ? (r.codigo === CODIGO_FONDO_NEGRO ? baseMasIva : bases[r.base] || 0) : null;
    return {
      codigo: r.codigo, nombre: r.nombre, porcentaje: r.porcentaje, base: r.base,
      fila_titulo: r.fila_titulo === true, seleccionada,
      valor_procesar: valorProcesar,
      valor_retencion: seleccionada ? valorManual ?? redondear2(valorProcesar * Number(r.porcentaje) / 100) : null
    };
  });
  const totalRetenciones = redondear2(filas.reduce((s, f) => s + (f.valor_retencion || 0), 0));
  const filaIva = filas.find((f) => f.codigo === 'IVA');
  const tieneFactura = base > 0;
  const montoEmpresa = manual.monto_empresa ?? (tieneFactura ? redondear2(total - totalRetenciones) : null);
  const pagado = redondear2(montoPagado || 0);
  return {
    con_factura: conFactura,
    tiene_factura: tieneFactura,
    base_imponible: tieneFactura ? base : null,
    iva_pct: ivaPct,
    iva: tieneFactura ? iva : null,
    total_factura: tieneFactura ? total : null,
    fondo_negro_automatico: tieneFactura && fondoNegroAutomatico,
    fondo_negro_aplicado: tieneFactura && fondoNegro,
    fondo_negro_manual: fondoManual,
    umbral_fondo_negro: umbral,
    retenciones: filas,
    total_retenciones: tieneFactura ? totalRetenciones : null,
    monto_empresa: montoEmpresa,
    restante_iva: tieneFactura ? (filaIva && filaIva.seleccionada ? redondear2(iva - filaIva.valor_retencion) : 0) : null,
    monto_pagado: pagado,
    diferencia: montoEmpresa !== null ? redondear2(pagado - montoEmpresa) : null
  };
}

/* ---------- Sugerencia cuando no se tiene el expediente físico ---------- */

/** Retenciones que casi siempre se aplican a una factura: I.V.A (75%), Impuesto Municipal y Timbre Fiscal. */
const RETENCIONES_FIJAS_OP = ['IVA', 'MUNICIPAL', 'TIMBRE'];

/** Coeficiente neto/base: 1 + IVA − cada retención (expresada sobre la base). Ej.: 1,16 − 0,141 − 0,02 − 0,0348 = 0,9642. */
function coeficienteNetoOP(codigos, retencionesConfig, ivaPct) {
  const i = Number(ivaPct) / 100;
  const porBase = { BASE: 1, IVA: i, TOTAL: 1 + i, NINGUNA: 0 };
  return retencionesConfig.filter((r) => codigos.indexOf(r.codigo) > -1 && Number(r.porcentaje) > 0)
    .reduce((c, r) => c - porBase[r.base] * Number(r.porcentaje) / 100, 1 + i);
}

/**
 * Propone combinaciones de factura y retenciones que dan exactamente lo pagado.
 * Basado en la tabla de casos de Tesorería: fijas (0,141) ± I.S.L.R. (0,02) ± Fondo Negro (0,0348, automático
 * si el total pasa del umbral). Si ninguna cuadra, prueba agregando una retención menos frecuente.
 */
function sugerirFacturaOP(pagado, retencionesConfig, ivaPct, umbral, tolerancia) {
  const existe = (c) => retencionesConfig.some((r) => r.codigo === c && Number(r.porcentaje) > 0);
  const nombre = (c) => String((retencionesConfig.find((r) => r.codigo === c) || {}).nombre || c).replace(/\s+/g, ' ');
  const fijas = RETENCIONES_FIJAS_OP.filter(existe);
  const islr = existe('ISLR') ? ['ISLR'] : [];
  const extras = retencionesConfig.filter((r) => !r.fila_titulo && Number(r.porcentaje) > 0 &&
    fijas.concat(islr, [CODIGO_FONDO_NEGRO]).indexOf(r.codigo) === -1).map((r) => r.codigo);
  const combinaciones = [{ codigos: fijas.concat(islr), prioridad: 1 }, { codigos: fijas, prioridad: 2 }]
    .concat(extras.map((c) => ({ codigos: fijas.concat(islr, [c]), prioridad: 3 })))
    .concat(extras.map((c) => ({ codigos: fijas.concat([c]), prioridad: 4 })));
  const vistas = {};
  const candidatas = [];
  combinaciones.forEach((comb) => {
    [false, true].forEach((conFN) => {
      const codigos = comb.codigos.concat(conFN ? [CODIGO_FONDO_NEGRO] : []);
      const coef = coeficienteNetoOP(codigos, retencionesConfig, ivaPct);
      if (!(coef > 0)) return;
      const estimada = redondear2(pagado / coef);
      let mejor = null;
      for (let paso = 0; paso <= 300; paso++) {
        const desplazamientos = paso === 0 ? [0] : [paso, -paso];
        for (let j = 0; j < desplazamientos.length; j++) {
          const base = redondear2(estimada + desplazamientos[j] / 100);
          if (!(base > 0)) continue;
          const k = calcularOrdenPago({ base_imponible: base, retenciones: comb.codigos }, retencionesConfig, ivaPct, pagado, umbral);
          if (k.fondo_negro_automatico !== conFN) continue;
          if (!mejor || Math.abs(k.diferencia) < Math.abs(mejor.diferencia)) mejor = k;
          if (k.diferencia === 0) break;
        }
        if (mejor && mejor.diferencia === 0) break;
      }
      if (!mejor || Math.abs(mejor.diferencia) > tolerancia) return;
      const clave = mejor.base_imponible + '|' + codigos.slice().sort().join(',');
      if (vistas[clave]) return;
      vistas[clave] = true;
      const partes = ['Fijas'].concat(comb.codigos.filter((c) => fijas.indexOf(c) === -1).map(nombre), conFN ? ['Fondo Negro (Resp. Social)'] : []);
      candidatas.push({
        nombre: partes.join(' + '),
        coeficiente: Math.round(coef * 10000) / 10000,
        retenciones: comb.codigos,
        fondo_negro: conFN,
        base_imponible: mejor.base_imponible,
        iva: mejor.iva,
        total_factura: mejor.total_factura,
        total_retenciones: mejor.total_retenciones,
        detalle: mejor.retenciones.filter((f) => f.seleccionada).map((f) => ({ nombre: f.nombre, valor: f.valor_retencion })),
        monto_empresa: mejor.monto_empresa,
        diferencia: mejor.diferencia,
        exacta: mejor.diferencia === 0,
        prioridad: comb.prioridad
      });
    });
  });
  const orden = (a, b) => (b.exacta - a.exacta) || (a.prioridad - b.prioridad);
  // Siempre se muestran los casos comunes de la tabla que cuadran; las combinaciones raras completan hasta 4.
  const comunes = candidatas.filter((c) => c.prioridad <= 2).sort(orden);
  const raras = candidatas.filter((c) => c.prioridad > 2).sort(orden).slice(0, Math.max(0, 4 - comunes.length));
  candidatas.length = 0;
  Array.prototype.push.apply(candidatas, comunes.concat(raras).sort(orden));
  return {
    monto_pagado: redondear2(pagado),
    fijas: fijas.map(nombre),
    umbral_fondo_negro: umbral,
    sugerencias: candidatas.slice(0, 4)
  };
}

function opSugerir(datos) {
  const cfg = config.todo();
  const pago = db.porId('Pagos', datos.id);
  if (!pago) throw new ErrorApp('No se encontró el pago.', 'NO_ENCONTRADO');
  return sugerirFacturaOP(pago.monto, cfg.retenciones, cfg.iva_pct, umbralFondoNegro(), toleranciaCuadreOP());
}

/** Motivo por el que la orden no puede emitirse con estos datos, o '' si está bien. */
function problemaCuadreOP(calculo, montoActual) {
  if (!calculo || calculo.monto_anticipo != null) return '';
  const pagado = montoActual == null ? calculo.monto_pagado : redondear2(montoActual);
  const diferencia = calculo.monto_empresa == null ? calculo.diferencia : redondear2(pagado - calculo.monto_empresa);
  if ((calculo.tiene_factura || calculo.excepcion_manual || calculo.total_anticipos > 0) && Math.abs(diferencia) > toleranciaCuadreOP()) {
    return `El neto calculado (${formatoBs(calculo.monto_empresa)}) no coincide con lo pagado (${formatoBs(pagado)}): ` +
      `diferencia de ${formatoBs(diferencia)} Revise los importes de la orden.`;
  }
  return '';
}

function normalizarImputacionOP(imp, fechaPago) {
  const entrada = imp || {};
  const lineas = (Array.isArray(entrada.lineas) ? entrada.lineas : []).slice(0, 3).map((l) => ({
    sector: textoSeguro(l.sector, 10), programa: textoSeguro(l.programa, 10), actividad: textoSeguro(l.actividad, 10),
    partida: textoSeguro(l.partida, 10), generica: textoSeguro(l.generica, 10), especifica: textoSeguro(l.especifica, 10),
    subespecifica: textoSeguro(l.subespecifica, 10), total: aNumero(l.total), periodo: textoSeguro(l.periodo, 20)
  }));
  return {
    orden: textoSeguro(entrada.orden, 60),
    anio: textoSeguro(entrada.anio, 4) || String(fechaPago || hoyISO()).substring(0, 4),
    fecha: aFechaISO(entrada.fecha),
    lineas
  };
}

function textoOrdenVinculada(oc) {
  if (!oc) return '';
  return `${oc.tipo === 'COMPRA' ? 'ORDEN DE COMPRA' : 'ORDEN DE SERVICIO'}${oc.numero ? ' N° ' + oc.numero : ''}`;
}

function datosPlantillaOP(pago) {
  const cfg = config.todo();
  const oc = pago.orden_compra_id ? db.porId('OrdenesCompra', pago.orden_compra_id) : null;
  const calculo = pago.op_calculo
    ? Object.assign({}, pago.op_calculo, { monto_pagado: pago.monto })
    : calcularOrdenPago({ con_factura: false }, cfg.retenciones, cfg.iva_pct, pago.monto, umbralFondoNegro());
  const imputacion = pago.op_imputacion || normalizarImputacionOP({}, pago.fecha);
  if (!imputacion.orden && oc) imputacion.orden = textoOrdenVinculada(oc);
  return {
    institucion: cfg.institucion,
    numero: pago.numero,
    fecha: pago.fecha,
    monto: pago.monto,
    beneficiario: pago.beneficiario,
    tipo_doc: pago.tipo_doc,
    documento: normalizarDocumento(pago.tipo_doc, pago.documento),
    contrato: pago.op_contrato || '',
    orden_compra: oc ? textoOrdenVinculada(oc) : '',
    orden_compra_monto: oc ? oc.total_final : null,
    debito: cfg.cuenta_debito,
    credito: { tipo_pago: 'TRANSFERENCIA BANCARIA', banco: pago.banco || nombreBanco(pago.cuenta), cuenta: formatearCuenta(pago.cuenta) },
    calculo,
    categoria: pago.categoria,
    imputacion,
    motivo: pago.descripcion,
    firmas: cfg.firmas_op,
    anulada: pago.estado === ESTADO_ANULADA
  };
}

function nombreArchivoSeguro(texto) {
  return normalizarTexto(texto).replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '').substring(0, 60);
}

function generarPdfOP(pago, usuario) {
  exigirSinReversionPendiente();
  verificarAnticiposGuardadosOP(pago);
  const faltan = faltantesPago(pago);
  if (faltan.length) throw new ErrorApp(`Complete los datos del pago antes de generar la orden: ${faltan.join(', ')}.`, 'INCOMPLETO', faltan);
  if (pago.estado === ESTADO_ANULADA) throw new ErrorApp('La orden está anulada; no se puede generar el PDF.', 'ESTADO');
  if (pago.op_con_factura === true && (!pago.op_calculo || !pago.op_calculo.tiene_factura)) {
    throw new ErrorApp('Indique la base imponible de la factura antes de emitir la orden.', 'VALIDACION');
  }
  const problema = problemaCuadreOP(pago.op_calculo, pago.monto);
  if (problema) throw new ErrorApp(problema, 'DESCUADRE');
  const html = plantillaOrdenPago(datosPlantillaOP(pago));
  const version = (Number(pago.op_version) || 0) + 1;
  const nombre = `OP_${pago.numero}_${pago.fecha}_${nombreArchivoSeguro(pago.beneficiario)}${version > 1 ? '_v' + version : ''}`;
  const archivo = guardarPdf(html, nombre, carpetaDocumentos('OP', pago.fecha));
  const r = db.actualizar('Pagos', pago.id, {
    op_generada: true, op_pdf_id: archivo.id, op_pdf_url: archivo.url, op_pdf_huella: hashTexto(html),
    op_generada_en: ahoraISO(), op_generada_por: usuario.email, op_version: version, op_borrador_en: ''
  }, usuario.email);
  auditar(usuario, 'ORDEN_PAGO', version > 1 ? 'REGENERAR_PDF' : 'GENERAR_PDF', pago.id, { numero: pago.numero, version, archivo: archivo.id });
  return { pago: r.despues, pdf_url: archivo.url, html };
}

/* ---------- API ---------- */

function opCalcular(datos) {
  const cfg = config.todo();
  const pago = datos.id ? db.porId('Pagos', datos.id) : null;
  const calculo = calcularOrdenPago(datos, cfg.retenciones, cfg.iva_pct, pago ? pago.monto : aNumero(datos.monto_pagado), umbralFondoNegro());
  if (datos.anticipo_ids === undefined) return calculo;
  if (!pago) throw new ErrorApp('Seleccione primero el pago final.', 'VALIDACION');
  return descontarAnticiposOP(calculo, resolverAnticiposOP(pago, datos), pago.monto);
}

function opGuardar(datos, usuario) {
  const cfg = config.todo();
  return db.conBloqueo(() => {
    db.olvidar('Pagos');
    const pago = db.porId('Pagos', datos.id);
    if (!pago) throw new ErrorApp('No se encontró el pago.', 'NO_ENCONTRADO');
    if (pago.estado === ESTADO_ANULADA) throw new ErrorApp('La orden está anulada.', 'ESTADO');
    let ordenId = textoSeguro(datos.orden_compra_id, 60);
    if (ordenId) {
      const oc = db.porId('OrdenesCompra', ordenId);
      if (!oc) throw new ErrorApp('La orden de compra/servicio indicada no existe.', 'VALIDACION');
      if (oc.estado === ESTADO_ANULADA) throw new ErrorApp('La orden de compra/servicio está anulada.', 'VALIDACION');
    } else {
      ordenId = '';
    }
    if (datos.generar_pdf) {
      const faltan = faltantesPago(pago);
      if (faltan.length) throw new ErrorApp(`Complete los datos del pago antes de generar la orden: ${faltan.join(', ')}.`, 'INCOMPLETO', faltan);
    }
    const previo = pago.op_calculo || {};
    const montoAnticipo = datos.monto_anticipo === undefined ? previo.monto_anticipo : datos.monto_anticipo;
    const anticipos = resolverAnticiposOP(pago, datos);
    if (montoAnticipo !== previo.monto_anticipo && previo.monto_anticipo != null &&
        buscarFinalDeAnticipoOP(pago.id, db.leer('Pagos'), true)) {
      throw new ErrorApp('El importe del anticipo está aplicado en una OP final emitida.', 'ESTADO');
    }
    const conFactura = montoAnticipo == null && datos.con_factura !== false;
    const retenciones = conFactura ? (Array.isArray(datos.retenciones) ? datos.retenciones : [])
      .filter((c) => cfg.retenciones.some((r) => r.codigo === c) && c !== CODIGO_FONDO_NEGRO) : [];
    const excepcionAnterior = previo.excepcion_manual;
    const eraSoloVinculo = anticiposGuardadosOP(pago).length && excepcionAnterior &&
      !['base_imponible', 'iva', 'total_factura', 'monto_empresa', 'fondo_negro_manual'].some((campo) => excepcionAnterior[campo] != null) &&
      !Object.keys(excepcionAnterior.retenciones || {}).length;
    const excepcionManual = datos.excepcion_manual === undefined
      ? (eraSoloVinculo ? null : excepcionAnterior) : datos.excepcion_manual;
    const fondoManual = datos.fondo_negro_manual === undefined ? previo.fondo_negro_manual : datos.fondo_negro_manual;
    const calculo = calcularOrdenPago(Object.assign({}, datos, {
      retenciones, con_factura: conFactura, monto_anticipo: montoAnticipo, excepcion_manual: excepcionManual,
      fondo_negro_manual: excepcionManual === null ? null : fondoManual
    }), cfg.retenciones, cfg.iva_pct, pago.monto, umbralFondoNegro());
    descontarAnticiposOP(calculo, anticipos, pago.monto);
    if (calculo.excepcion_manual) calculo.excepcion_manual = etiquetarExcepcion(calculo.excepcion_manual, previo.excepcion_manual, usuario);
    if (conFactura && !calculo.tiene_factura && (datos.generar_pdf || pago.op_generada === true)) {
      throw new ErrorApp('Indique la base imponible de la factura, o desmarque "Tiene factura" si el pago no lleva factura.', 'VALIDACION');
    }
    // Una orden que no cuadra con lo pagado solo puede quedar como borrador.
    const problema = problemaCuadreOP(calculo);
    if (problema && (datos.generar_pdf || pago.op_generada === true)) throw new ErrorApp(problema, 'DESCUADRE');
    const cambios = {
      op_con_factura: conFactura,
      op_factura: conFactura ? textoSeguro(datos.factura, 40) : '',
      op_base_imponible: calculo.base_imponible,
      op_iva_pct: calculo.iva_pct,
      op_retenciones: calculo.retenciones.filter((f) => f.seleccionada).map((f) => f.codigo),
      op_calculo: calculo,
      op_contrato: textoSeguro(datos.contrato, 60),
      orden_compra_id: ordenId,
      op_imputacion: normalizarImputacionOP(datos.imputacion, pago.fecha),
      op_borrador_en: pago.op_generada === true ? '' : ahoraISO(),
      op_estimada: conFactura && datos.estimada === true
    };
    const r = db.actualizar('Pagos', pago.id, cambios, usuario.email);
    auditar(usuario, 'ORDEN_PAGO', 'GUARDAR', pago.id, Object.assign({ numero: pago.numero }, diferencias(r.antes, r.despues)));
    const actualizado = db.porId('Pagos', pago.id);
    if (datos.generar_pdf) return Object.assign(generarPdfOP(actualizado, usuario), { calculo });
    return { pago: r.despues, calculo, borrador: pago.op_generada !== true, aviso: problema, html: plantillaOrdenPago(datosPlantillaOP(actualizado)) };
  });
}

function opVista(datos) {
  const pago = db.porId('Pagos', datos.id);
  if (!pago) throw new ErrorApp('No se encontró el pago.', 'NO_ENCONTRADO');
  let avisoAnticipos = '';
  try { verificarAnticiposGuardadosOP(pago); } catch (error) {
    if (!(error instanceof ErrorApp)) throw error;
    avisoAnticipos = error.message;
  }
  return {
    html: plantillaOrdenPago(datosPlantillaOP(pago)),
    titulo: `Orden de Pago N° ${pago.numero}`,
    faltan: faltantesPago(pago),
    descuadre: avisoAnticipos || problemaCuadreOP(pago.op_calculo, pago.monto),
    pdf_url: pago.op_pdf_url || ''
  };
}

function opPdf(datos, usuario) {
  return db.conBloqueo(() => {
    const pago = db.porId('Pagos', datos.id);
    if (!pago) throw new ErrorApp('No se encontró el pago.', 'NO_ENCONTRADO');
    const r = generarPdfOP(pago, usuario);
    return { pdf_url: r.pdf_url, version: r.pago.op_version };
  });
}


/* ===================== 15_OrdenesCompra.gs ===================== */
/**
 * Módulo: Órdenes de Compra y Órdenes de Servicio (misma plantilla, correlativos separados).
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.1.2-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

const TIPOS_ORDEN = { COMPRA: { correlativo: 'oc', prefijo: 'OC', titulo: 'ORDEN DE COMPRA' }, SERVICIO: { correlativo: 'os', prefijo: 'OS', titulo: 'ORDEN DE SERVICIO' } };
// Cada orden imprime una tabla de 15 filas; si pasa de 15 ítems, una de 25. Un registro con más de 25 ítems
// se reparte en varias órdenes (de 25 en 25) que siguen la misma regla, hasta 50 ítems por registro.
const FILAS_TABLA_OC = [15, 25];
const MAX_ITEMS_ORDEN = 25;
const MAX_ITEMS_REGISTRO = 50;
const TOTALES_MANUALES_OC = ['subtotal', 'total_iva', 'total_exento', 'total_general', 'total_final'];

/** Filas de la tabla de ítems de la plantilla: 15 si caben, si no 25. */
function filasTablaOC(cantidadItems) {
  return FILAS_TABLA_OC.find((n) => cantidadItems <= n) || MAX_ITEMS_ORDEN;
}

/** Ítems con contenido (descripción o precio), en el orden en que se escribieron. */
function itemsConContenido(items) {
  return (Array.isArray(items) ? items : []).filter((it) => String(it.descripcion || '').trim() || aNumero(it.precio_unitario) > 0);
}

/** Reparte los ítems en grupos de hasta 25: una orden por grupo. */
function repartirItemsOC(items) {
  const lista = itemsConContenido(items);
  if (lista.length > MAX_ITEMS_REGISTRO) {
    throw new ErrorApp(`Un registro admite máximo ${MAX_ITEMS_REGISTRO} ítems (se reparten en órdenes de hasta ${MAX_ITEMS_ORDEN}).`, 'VALIDACION');
  }
  const grupos = [];
  for (let i = 0; i < lista.length; i += MAX_ITEMS_ORDEN) grupos.push(lista.slice(i, i + MAX_ITEMS_ORDEN));
  return grupos.length ? grupos : [[]];
}

/** Cálculo puro de la orden. Los ítems exentos no llevan IVA y suman en "Total exento". */
function calcularOrdenCompra(itemsEntrada, ivaPct, descuentoPct) {
  const items = (Array.isArray(itemsEntrada) ? itemsEntrada : [])
    .map((it) => {
      const cantidad = aNumero(it.cantidad) || 0;
      const precio = aNumero(it.precio_unitario) || 0;
      const exento = it.exento === true;
      const subtotal = redondear2(cantidad * precio);
      const iva = exento ? 0 : redondear2(subtotal * Number(ivaPct) / 100);
      return {
        descripcion: mayusculas(it.descripcion).substring(0, 300), cantidad, precio_unitario: precio,
        exento, subtotal, iva, total: redondear2(subtotal + iva)
      };
    })
    .filter((it) => it.descripcion || it.subtotal > 0);
  const subtotal = redondear2(items.filter((i) => !i.exento).reduce((s, i) => s + i.subtotal, 0));
  const totalExento = redondear2(items.filter((i) => i.exento).reduce((s, i) => s + i.subtotal, 0));
  const totalIva = redondear2(items.reduce((s, i) => s + i.iva, 0));
  const totalGeneral = redondear2(subtotal + totalIva + totalExento);
  const desc = Math.min(Math.max(aNumero(descuentoPct) || 0, 0), 100);
  const totalFinal = redondear2(totalGeneral - totalGeneral * desc / 100);
  return { items, iva_pct: Number(ivaPct), subtotal, total_iva: totalIva, total_exento: totalExento, total_general: totalGeneral, descuento_pct: desc, total_final: totalFinal };
}

function normalizarImputacionOC(lineas) {
  return (Array.isArray(lineas) ? lineas : []).slice(0, 3).map((l) => ({
    programa: textoSeguro(l.programa, 10), programa2: textoSeguro(l.programa2, 10), subprograma: textoSeguro(l.subprograma, 10),
    proyecto: textoSeguro(l.proyecto, 10), obra: textoSeguro(l.obra, 10), partida: textoSeguro(l.partida, 12),
    generica: textoSeguro(l.generica, 10), especifica: textoSeguro(l.especifica, 10), monto: aNumero(l.monto)
  }));
}

function aplicarExcepcionOC(orden, excepcion, anterior, usuario) {
  if (excepcion) {
    const automatico = Object.fromEntries(TOTALES_MANUALES_OC.map((campo) => [campo, orden[campo]]));
    TOTALES_MANUALES_OC.forEach((campo) => {
      if (excepcion[campo] !== undefined) orden[campo] = excepcion[campo];
    });
    orden.total_general = excepcion.total_general ?? redondear2(orden.subtotal + orden.total_iva + orden.total_exento);
    orden.total_final = excepcion.total_final ?? redondear2(orden.total_general - orden.total_general * orden.descuento_pct / 100);
    orden.monto_divisa = orden.tasa_bcv ? redondear2(orden.total_final / orden.tasa_bcv) : null;
    orden.excepcion_manual = etiquetarExcepcion(Object.assign({}, excepcion, { automatico }), anterior, usuario);
  } else {
    orden.excepcion_manual = null;
  }
  if (!(orden.total_final > 0)) throw new ErrorApp('El total de la orden debe ser mayor que cero.', 'VALIDACION');
  return orden;
}

/** Prorratea cada importe global en céntimos, sin perder el residuo de redondeo ni duplicar el total. */
function repartirExcepcionOC(excepcion, ordenes) {
  const partes = ordenes.map(() => ({ motivo: excepcion.motivo }));
  TOTALES_MANUALES_OC.filter((campo) => excepcion[campo] !== undefined).forEach((campo) => {
    const centimos = Math.round(excepcion[campo] * 100);
    const montos = ordenes.map((o) => Math.max(0, o[campo]));
    const pesos = montos.some(Boolean) ? montos : ordenes.map((o) => o.items.length);
    const pesoTotal = pesos.reduce((suma, peso) => suma + peso, 0);
    let pesoAcumulado = 0;
    let asignado = 0;
    partes.forEach((parte, i) => {
      pesoAcumulado += pesos[i];
      const acumulado = i === partes.length - 1 ? centimos : Math.round(centimos * (pesoAcumulado / pesoTotal));
      parte[campo] = (acumulado - asignado) / 100;
      asignado = acumulado;
    });
  });
  return partes;
}

function normalizarUnidadSolicitante(valor) {
  const unidad = mayusculas(valor).substring(0, 120);
  if (unidad.startsWith('=')) throw new ErrorApp('Una unidad solicitante no puede comenzar por el signo igual.', 'VALIDACION');
  return unidad;
}

function construirOrden(datos, usuario, actual) {
  const cfg = config.todo();
  const tipo = actual ? actual.tipo : String(datos.tipo || '').toUpperCase();
  if (!TIPOS_ORDEN[tipo]) throw new ErrorApp('Indique si es Orden de Compra u Orden de Servicio.', 'VALIDACION');
  // Los datos que se escriben a mano pueden quedar en blanco. La unidad se guarda en ambos modos.
  const aMano = datos.llenar_a_mano === true;
  const enBlanco = (v) => (aMano ? '' : v);
  // Fecha y número se escriben a mano en la orden impresa: pueden quedar en blanco.
  const fecha = enBlanco(aFechaISO(datos.fecha) || '');
  const numeroManual = aMano ? 0 : Number(String(datos.numero === undefined || datos.numero === null ? '' : datos.numero).replace(/[^\d]/g, '')) || 0;
  const tipoDoc = normalizarTipoDoc(datos.tipo_doc);
  const documento = normalizarDocumento(tipoDoc, datos.documento);
  const beneficiario = normalizarNombre(datos.beneficiario).substring(0, 200);
  if (!beneficiario) throw new ErrorApp('Indique el proveedor o beneficiario.', 'VALIDACION');
  if (!tipoDoc || !documento) throw new ErrorApp('Indique el RIF o cédula del proveedor.', 'VALIDACION');
  validarRifFirmaPersonal(tipoDoc, documento);
  const itemsEntrada = Array.isArray(datos.items) ? datos.items : [];
  if (itemsConContenido(itemsEntrada).length > MAX_ITEMS_ORDEN) {
    throw new ErrorApp(`Una orden admite máximo ${MAX_ITEMS_ORDEN} ítems. Para más, registre otra orden.`, 'VALIDACION');
  }
  const calculo = calcularOrdenCompra(itemsEntrada, cfg.iva_pct, datos.descuento_pct);
  if (!calculo.items.length) throw new ErrorApp('Agregue al menos un ítem con descripción, cantidad y precio.', 'VALIDACION');
  if (calculo.items.some((i) => !i.descripcion)) throw new ErrorApp('Todos los ítems deben tener descripción.', 'VALIDACION');
  const presupuesto = String(datos.presupuesto_tipo || '').toUpperCase();
  // Sin fecha no hay tasa aplicable: la planilla muestra "N/A" (antes tomaba la del día de registro).
  const t = fecha ? tasaParaFecha(fecha) : null;
  return {
    tipo, fecha, numero: numeroManual, llenar_a_mano: aMano,
    requisicion: enBlanco(textoSeguro(datos.requisicion, 40)),
    beneficiario, tipo_doc: tipoDoc, documento,
    numero_proceso: enBlanco(mayusculas(datos.numero_proceso).substring(0, 60)),
    unidad_solicitante: normalizarUnidadSolicitante(datos.unidad_solicitante),
    tipo_pago: mayusculas(datos.tipo_pago || 'TRANSFERENCIA').substring(0, 40),
    condicion: mayusculas(datos.condicion || 'DE CONTADO').substring(0, 40),
    fecha_emision: enBlanco(aFechaISO(datos.fecha_emision) || ''),
    concepto: mayusculas(datos.concepto).substring(0, 1500),
    items: calculo.items,
    iva_pct: calculo.iva_pct, subtotal: calculo.subtotal, total_iva: calculo.total_iva,
    total_exento: calculo.total_exento, total_general: calculo.total_general,
    descuento_pct: calculo.descuento_pct, total_final: calculo.total_final,
    observaciones: mayusculas(datos.observaciones).substring(0, 600),
    presupuesto_tipo: ['ORDINARIO', 'EXTRAORDINARIO', 'OTROS'].indexOf(presupuesto) > -1 ? presupuesto : '',
    imputacion: normalizarImputacionOC(datos.imputacion),
    lugar_compra: mayusculas(datos.lugar_compra || cfg.institucion.lugar_compra).substring(0, 120),
    moneda: mayusculas(datos.moneda || 'BOLÍVARES (Bs)').substring(0, 40),
    tasa_bcv: t ? t.tasa : null,
    monto_divisa: t ? redondear2(calculo.total_final / t.tasa) : null,
    elaborado_por: actual && actual.elaborado_por ? actual.elaborado_por : mayusculas(usuario.nombre || usuario.email)
  };
}

/**
 * Construye las órdenes de un registro. Si hay más de 25 ítems salen varias órdenes del mismo grupo:
 * cada una con su parte de los ítems, su total y (si se escribió) N° consecutivo.
 */
function construirOrdenesDeRegistro(datos, usuario, actual) {
  const anterior = actual && actual.excepcion_manual;
  const entrada = datos.excepcion_manual === undefined ? anterior : datos.excepcion_manual;
  const excepcion = excepcionDeMontos(entrada, TOTALES_MANUALES_OC, false);
  if (actual) return [aplicarExcepcionOC(construirOrden(datos, usuario, actual), excepcion, anterior, usuario)];
  const grupos = repartirItemsOC(datos.items);
  const numeroBase = datos.llenar_a_mano === true ? 0 : Number(String(datos.numero || '').replace(/[^\d]/g, '')) || 0;
  const ordenes = grupos.map((items, i) => construirOrden(Object.assign({}, datos, { items, numero: numeroBase ? numeroBase + i : '' }), usuario, null));
  const excepciones = excepcion && ordenes.length > 1 ? repartirExcepcionOC(excepcion, ordenes) : null;
  ordenes.forEach((o, i) => aplicarExcepcionOC(o, excepciones ? excepciones[i] : excepcion, null, usuario));
  if (ordenes.length > 1) {
    const grupo = Utilities.getUuid();
    // Una sola línea de imputación con monto: cada orden imputa su propio total. Con varias líneas el reparto
    // no se puede deducir y los montos quedan en blanco para escribirlos a mano.
    const unaLinea = ordenes[0].imputacion.length === 1;
    ordenes.forEach((o, i) => {
      Object.assign(o, { grupo, parte: i + 1, partes: ordenes.length, item_desde: i * MAX_ITEMS_ORDEN + 1 });
      o.imputacion = o.imputacion.map((l) => Object.assign({}, l, { monto: unaLinea && l.monto ? o.total_final : null }));
    });
  }
  return ordenes;
}

function datosPlantillaOC(orden) {
  const cfg = config.todo();
  return Object.assign({}, orden, {
    numero: orden.numero ? orden.numero : '',
    institucion: cfg.institucion,
    titulo: TIPOS_ORDEN[orden.tipo] ? TIPOS_ORDEN[orden.tipo].titulo : 'ORDEN DE SERVICIO',
    firmas: cfg.firmas_oc,
    filas_items: filasTablaOC((orden.items || []).length),
    anulada: orden.estado === ESTADO_ANULADA
  });
}

function vincularPagoAOrden(pagoId, orden, usuario) {
  if (!pagoId) return;
  const pago = db.porId('Pagos', pagoId);
  if (!pago) throw new ErrorApp('El pago a vincular no existe.', 'VALIDACION');
  if (pago.orden_compra_id === orden.id) return;
  db.actualizar('Pagos', pago.id, { orden_compra_id: orden.id }, usuario.email);
  auditar(usuario, 'ORDEN_COMPRA', 'VINCULAR_PAGO', orden.id, { pago: pago.numero, orden: orden.numero });
}

/** Registra al proveedor en Beneficiarios si no existía (los expedientes manuales traen muchos nuevos). */
function registrarBeneficiarioDeOrden(orden, usuario) {
  const existia = buscarBeneficiario(orden.tipo_doc, orden.documento);
  const ben = sincronizarBeneficiarioDesdePago({ tipo_doc: orden.tipo_doc, documento: orden.documento, beneficiario: orden.beneficiario, cuenta: '' }, usuario.email,
    !tienePermiso(usuario, 'beneficiarios.editar'));
  const nuevo = Boolean(ben && !existia);
  if (nuevo) auditar(usuario, 'BENEFICIARIOS', 'CREAR_DESDE_ORDEN', ben.id, { nombre: ben.nombre, tipo_doc: ben.tipo_doc, documento: ben.documento });
  return { ben, nuevo };
}

/* ---------- API ---------- */

function ocUnidades() {
  const registro = db.primero('Config', (r) => r.clave === 'unidades');
  const unidades = registro && Array.isArray(registro.valor) ? registro.valor : valorConfigInicial('unidades');
  return { unidades, revision_unidades: hashTexto(JSON.stringify(unidades)) };
}

function ocAgregarUnidad(datos, usuario) {
  if (typeof datos.unidad !== 'string') throw new ErrorApp('Indique una unidad solicitante.', 'VALIDACION');
  const unidad = normalizarUnidadSolicitante(datos.unidad);
  if (!unidad) throw new ErrorApp('Indique una unidad solicitante.', 'VALIDACION');
  return db.conBloqueo(() => {
    db.olvidar('Config');
    const catalogo = ocUnidades();
    const existente = catalogo.unidades.find((nombre) => mayusculas(nombre) === unidad);
    if (existente) return { ...catalogo, unidad: existente, agregada: false };
    const unidades = catalogo.unidades.concat(unidad);
    config.guardar('unidades', unidades, usuario.email);
    auditar(usuario, 'ADMIN', 'AGREGAR_UNIDAD', 'unidades', { unidad });
    return { unidades, revision_unidades: hashTexto(JSON.stringify(unidades)), unidad, agregada: true };
  });
}

function filtrarOrdenesCompra(datos, reducido) {
  const texto = normalizarTexto(datos.texto);
  // El período se filtra por la fecha en que se registró la orden (la fecha de la orden puede estar en blanco).
  const registro = (o) => String(o.creado_en || o.fecha || '').substring(0, 10);
  return db.leer('OrdenesCompra').filter((o) => {
    if (datos.tipo && o.tipo !== datos.tipo) return false;
    if (datos.estado && o.estado !== datos.estado) return false;
    if (datos.anio && registro(o).substring(0, 4) !== String(datos.anio)) return false;
    if (datos.mes && Number(registro(o).substring(5, 7)) !== Number(datos.mes)) return false;
    const buscable = reducido ? `${o.beneficiario} ${o.numero}` : `${o.beneficiario} ${o.concepto} ${o.numero_proceso} ${o.numero} ${o.documento}`;
    if (texto && !normalizarTexto(buscable).includes(texto)) return false;
    return true;
  }).sort(comparadorListadoOrdenes(datos, (a, b) => String(b.creado_en).localeCompare(String(a.creado_en))
    || (Number(a.parte) || 0) - (Number(b.parte) || 0) || (b._fila || 0) - (a._fila || 0)));
}

function ocListar(datos, usuario) {
  const pagina = Math.max(1, Number(datos.pagina) || 1);
  const porPagina = Math.min(Math.max(10, Number(datos.por_pagina) || 100), 500);
  const reducido = !tienePermiso(usuario, 'detalle.ver');
  const lista = filtrarOrdenesCompra(datos, reducido);
  const paginaOrdenes = lista.slice((pagina - 1) * porPagina, pagina * porPagina);
  if (reducido) {
    const agrupa = tienePermiso(usuario, 'panel.ver');
    const respuesta = { total: lista.length, pagina, por_pagina: porPagina, registros: paginaOrdenes.map((o) => ordenReducida(o, usuario)) };
    if (agrupa) respuesta.monto_total = totalOrdenesCompra(lista);
    return respuesta;
  }
  const idsPagina = new Set(paginaOrdenes.map((o) => o.id));
  const pagosPorOrden = {};
  if (idsPagina.size) db.leer('Pagos').forEach((p) => {
    if (idsPagina.has(p.orden_compra_id)) (pagosPorOrden[p.orden_compra_id] = pagosPorOrden[p.orden_compra_id] || []).push(p.numero);
  });
  return {
    total: lista.length, pagina, por_pagina: porPagina,
    monto_total: totalOrdenesCompra(lista),
    registros: paginaOrdenes.map((o) => ({
      id: o.id, tipo: o.tipo, numero: o.numero || null, fecha: o.fecha || '', registrada_en: o.creado_en, registrada_por: o.creado_por,
      beneficiario: o.beneficiario, tipo_doc: o.tipo_doc,
      documento: o.documento, concepto: o.concepto, total_final: o.total_final, monto_divisa: o.monto_divisa,
      unidad_solicitante: o.unidad_solicitante, estado: o.estado, pdf_url: o.pdf_url, pagos: pagosPorOrden[o.id] || [],
      llenar_a_mano: o.llenar_a_mano === true, parte: Number(o.parte) || 0, partes: Number(o.partes) || 0,
      excepcion_manual: Boolean(o.excepcion_manual)
    }))
  };
}

function totalOrdenesCompra(lista) {
  return redondear2(lista.filter((o) => o.estado !== ESTADO_ANULADA).reduce((s, o) => s + (o.total_final || 0), 0));
}

function ocObtener(datos) {
  const o = db.porId('OrdenesCompra', datos.id);
  if (!o) throw new ErrorApp('No se encontró la orden.', 'NO_ENCONTRADO');
  const pagos = db.leer('Pagos').filter((p) => p.orden_compra_id === o.id).map(resumenPago);
  return { orden: db.limpiar(o), pagos };
}

function ocPrellenarDesdePago(datos) {
  const p = db.porId('Pagos', datos.pago_id);
  if (!p) throw new ErrorApp('No se encontró el pago.', 'NO_ENCONTRADO');
  const cfg = config.todo();
  const base = p.op_base_imponible > 0 ? p.op_base_imponible : p.monto;
  return {
    tipo: datos.tipo === 'COMPRA' ? 'COMPRA' : 'SERVICIO',
    fecha: '', fecha_emision: '', llenar_a_mano: false,
    beneficiario: p.beneficiario, tipo_doc: p.tipo_doc, documento: p.documento,
    concepto: p.descripcion, tipo_pago: 'TRANSFERENCIA', condicion: 'DE CONTADO',
    items: [{ descripcion: p.descripcion, cantidad: 1, precio_unitario: base, exento: !(p.op_base_imponible > 0) }],
    descuento_pct: 0, lugar_compra: cfg.institucion.lugar_compra, moneda: 'BOLÍVARES (Bs)',
    pago_id: p.id, pago_numero: p.numero
  };
}

function ocGuardar(datos, usuario) {
  const soloAlta = !tienePermiso(usuario, 'oc.editar');
  if (soloAlta && datos.pago_id) throw new ErrorApp('Solo quien puede editar pagos puede vincular un pago existente.', 'SIN_PERMISO');
  return db.conBloqueo(() => {
    if (datos.pago_id) exigirSinReversionPendiente();
    const actual = datos.id ? db.porId('OrdenesCompra', datos.id) : null;
    if (datos.id && !actual) throw new ErrorApp('No se encontró la orden.', 'NO_ENCONTRADO');
    if (actual && actual.estado === ESTADO_ANULADA) throw new ErrorApp('La orden está anulada.', 'ESTADO');
    const ordenes = construirOrdenesDeRegistro(datos, usuario, actual);
    ordenes.forEach((orden) => {
      if (!orden.numero) return;
      const repetida = db.primero('OrdenesCompra', (o) => o.tipo === orden.tipo && Number(o.numero) === orden.numero && o.estado !== ESTADO_ANULADA && (!actual || o.id !== actual.id));
      if (repetida) throw new ErrorApp(`Ya existe una ${TIPOS_ORDEN[orden.tipo].titulo.toLowerCase()} con el N° ${orden.numero}.`, 'DUPLICADO');
    });
    const { ben, nuevo } = registrarBeneficiarioDeOrden(ordenes[0], usuario);
    const guardadas = ordenes.map((orden) => {
      if (ben) orden.beneficiario_id = ben.id;
      if (actual) {
        const r = db.actualizar('OrdenesCompra', actual.id, orden, usuario.email);
        auditar(usuario, 'ORDEN_COMPRA', 'EDITAR', actual.id, Object.assign({ numero: actual.numero, tipo: actual.tipo, version_anterior: r.antes }, diferencias(r.antes, r.despues)));
        return db.porId('OrdenesCompra', actual.id);
      }
      orden.estado = ESTADO_ACTIVA;
      orden.pdf_version = 0;
      const g = db.insertar('OrdenesCompra', orden, usuario.email);
      auditar(usuario, 'ORDEN_COMPRA', 'CREAR', g.id, {
        tipo: orden.tipo, numero: orden.numero || 'sin número', beneficiario: orden.beneficiario, total: orden.total_final,
        llenar_a_mano: orden.llenar_a_mano, parte: orden.partes ? `${orden.parte} de ${orden.partes}` : undefined,
        excepcion_manual: orden.excepcion_manual || undefined
      });
      return g;
    });
    // Con varias órdenes, el pago queda vinculado a la primera (un pago se vincula a una sola orden).
    vincularPagoAOrden(datos.pago_id, guardadas[0], usuario);
    const respuesta = { orden: db.limpiar(guardadas[0]), ordenes: guardadas.map((g) => db.limpiar(g)), beneficiario_nuevo: nuevo };
    if (datos.generar_pdf) {
      const pdfs = guardadas.map((g) => generarPdfOC(g, usuario));
      respuesta.pdf_url = pdfs[0].pdf_url;
      respuesta.pdf_urls = pdfs.map((p) => p.pdf_url);
      respuesta.orden = db.limpiar(pdfs[0].orden);
    }
    respuesta.html = plantillaOrdenesCompra(guardadas.map((g) => datosPlantillaOC(g)));
    return respuesta;
  });
}

function generarPdfOC(orden, usuario) {
  if (orden.estado === ESTADO_ANULADA) throw new ErrorApp('La orden está anulada; no se puede generar el PDF.', 'ESTADO');
  const html = plantillaOrdenCompra(datosPlantillaOC(orden));
  const version = (Number(orden.pdf_version) || 0) + 1;
  const prefijo = TIPOS_ORDEN[orden.tipo].prefijo;
  const parte = orden.partes > 1 ? `_parte${orden.parte}de${orden.partes}` : '';
  const nombre = `${prefijo}_${orden.numero || 'SN'}_${orden.fecha || String(orden.creado_en || hoyISO()).substring(0, 10)}_${nombreArchivoSeguro(orden.beneficiario)}${parte}${version > 1 ? '_v' + version : ''}`;
  const archivo = guardarPdf(html, nombre, carpetaDocumentos(prefijo, orden.fecha || String(orden.creado_en || hoyISO()).substring(0, 10)));
  const r = db.actualizar('OrdenesCompra', orden.id, {
    pdf_id: archivo.id, pdf_url: archivo.url, pdf_version: version, pdf_huella: hashTexto(html)
  }, usuario.email);
  auditar(usuario, 'ORDEN_COMPRA', version > 1 ? 'REGENERAR_PDF' : 'GENERAR_PDF', orden.id, { numero: orden.numero, tipo: orden.tipo, version, archivo: archivo.id });
  return { orden: r.despues, pdf_url: archivo.url, html };
}

function ocAnular(datos, usuario) {
  const motivo = textoSeguro(datos.motivo, 500);
  if (motivo.length < 5) throw new ErrorApp('Indique el motivo de la anulación (mínimo 5 caracteres).', 'VALIDACION');
  return db.conBloqueo(() => {
    const o = db.porId('OrdenesCompra', datos.id);
    if (!o) throw new ErrorApp('No se encontró la orden.', 'NO_ENCONTRADO');
    if (o.estado === ESTADO_ANULADA) throw new ErrorApp('La orden ya estaba anulada.', 'ESTADO');
    const r = db.actualizar('OrdenesCompra', o.id, { estado: ESTADO_ANULADA, motivo_anulacion: motivo, anulado_por: usuario.email, anulado_en: ahoraISO() }, usuario.email);
    auditar(usuario, 'ORDEN_COMPRA', 'ANULAR', o.id, { numero: o.numero, tipo: o.tipo, motivo });
    return r.despues;
  });
}

function ocVista(datos, usuario) {
  const o = db.porId('OrdenesCompra', datos.id);
  if (!o) throw new ErrorApp('No se encontró la orden.', 'NO_ENCONTRADO');
  const detalle = tienePermiso(usuario, 'detalle.ver');
  if (!detalle && !ordenEmitidaParaImpresion(o)) {
    throw new ErrorApp('Solo se pueden imprimir órdenes activas que ya fueron emitidas.', 'SIN_PERMISO');
  }
  const html = plantillaOrdenCompra(datosPlantillaOC(o));
  if (!detalle && hashTexto(html) !== o.pdf_huella) {
    throw new ErrorApp('La orden cambió después de su emisión. Solicite al Coordinador que la emita de nuevo.', 'SIN_PERMISO');
  }
  return {
    html,
    titulo: `${TIPOS_ORDEN[o.tipo].titulo}${o.numero ? ' N° ' + o.numero : ' (sin número)'}${o.partes > 1 ? ` · parte ${o.parte} de ${o.partes}` : ''}`,
    pdf_url: detalle ? o.pdf_url || '' : ''
  };
}

function ocVistaPrevia(datos, usuario) {
  const actual = datos.id ? db.porId('OrdenesCompra', datos.id) : null;
  const ordenes = construirOrdenesDeRegistro(datos, usuario, actual);
  ordenes.forEach((orden) => {
    if (actual) Object.assign(orden, { numero: actual.numero, grupo: actual.grupo, parte: actual.parte, partes: actual.partes, item_desde: actual.item_desde });
    orden.estado = actual ? actual.estado : ESTADO_ACTIVA;
  });
  const suma = (k) => redondear2(ordenes.reduce((s, o) => s + (o[k] || 0), 0));
  return {
    html: plantillaOrdenesCompra(ordenes.map((o) => datosPlantillaOC(o))),
    partes: ordenes.length,
    calculo: {
      subtotal: suma('subtotal'), total_iva: suma('total_iva'), total_exento: suma('total_exento'), total_general: suma('total_general'),
      total_final: suma('total_final'),
      monto_divisa: ordenes.every((o) => o.monto_divisa !== null) ? suma('monto_divisa') : null, tasa_bcv: ordenes[0].tasa_bcv
    }
  };
}

function ocPdf(datos, usuario) {
  return db.conBloqueo(() => {
    const o = db.porId('OrdenesCompra', datos.id);
    if (!o) throw new ErrorApp('No se encontró la orden.', 'NO_ENCONTRADO');
    const r = generarPdfOC(o, usuario);
    return { pdf_url: r.pdf_url, version: r.orden.pdf_version };
  });
}


/* ===================== 16_Plantillas.gs ===================== */
/**
 * Módulo: Plantillas imprimibles (Orden de Pago y Orden de Compra/Servicio).
 * Replican la grilla de las hojas originales: OP en 10 columnas iguales, OC/OS en 13 columnas.
 * El mismo HTML sirve para imprimir desde el navegador y para generar el PDF en Drive.
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.1.0-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

function celda(contenido, opciones) {
  const o = opciones || {};
  const attrs = [];
  if (o.cs > 1) attrs.push(`colspan="${o.cs}"`);
  if (o.rs > 1) attrs.push(`rowspan="${o.rs}"`);
  if (o.c) attrs.push(`class="${o.c}"`);
  if (o.s) attrs.push(`style="${o.s}"`);
  return `<td ${attrs.join(' ')}>${contenido === null || contenido === undefined ? '' : contenido}</td>`;
}

function fila(celdas, altoPt, clase) {
  return `<tr${clase ? ` class="${clase}"` : ''} style="height:${altoPt}pt">${celdas.join('')}</tr>`;
}

function e(s) {
  return escaparHtml(s);
}

function documentoHtml(titulo, estilos, cuerpo) {
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${e(titulo)}</title>
<style>${estilos}</style></head><body>${cuerpo}</body></html>`;
}

function selloAnulada(datos) {
  return datos.anulada ? '<div class="anulada">ANULADA</div>' : '';
}

/* ======================= ORDEN DE PAGO ======================= */

const ESTILOS_OP = `
@page { size: letter portrait; margin: 0.3in 0.18in 0.2in 0.18in; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: #fff; }
body { font-family: Arial, Helvetica, sans-serif; color: #000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.hoja { width: 100%; max-width: 8.13in; margin: 0 auto; position: relative; }
table.op { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 6.4pt; }
.op td { padding: 0 2pt; vertical-align: middle; overflow: hidden; line-height: 1.12; }
.b { border: 0.75pt solid #000; }
.sec { background: #e5effe; font-weight: bold; font-size: 9.6pt; text-align: center; border: 0.75pt solid #000; }
.lbl { font-weight: bold; font-size: 6.4pt; text-align: center; border: 0.75pt solid #000; }
.lbl-izq { font-size: 6.4pt; text-align: left; border: 0.75pt solid #000; }
.val-grande { font-weight: bold; font-size: 11pt; text-align: center; border: 0.75pt solid #000; }
.val { font-size: 7.2pt; text-align: center; border: 0.75pt solid #000; }
.ret td { font-size: 5.4pt; }
.c { text-align: center; }
.n { font-weight: bold; }
td.inst { font-weight: bold; font-size: 8.4pt; text-align: center; line-height: 1.55; white-space: nowrap; overflow: visible !important; }
.titulo { font-family: 'Arial Black', Arial, Helvetica, sans-serif; font-weight: 900; font-size: 15pt; text-align: center; }
.cab { font-size: 10.4pt; border: 0.75pt solid #000; text-align: center; }
.cab-izq { font-size: 10.4pt; border: 0.75pt solid #000; font-weight: bold; text-align: left; padding-left: 3pt; }
img.escudo { height: 56pt; display: block; margin: 0 auto; }
img.logo { height: 48pt; display: block; margin: 0 auto; }
.anulada { position: absolute; top: 3.6in; left: 1.1in; font-size: 72pt; font-weight: bold; color: rgba(200,0,0,0.22);
  border: 6pt solid rgba(200,0,0,0.22); padding: 4pt 24pt; transform: rotate(-24deg); letter-spacing: 6pt; }
`;

function plantillaOrdenPago(d) {
  const [anio, mes, dia] = String(d.fecha || '').split('-');
  const k = d.calculo || {};
  const inst = d.institucion;
  const filas = [];
  const vacio = (n) => celda('', { cs: n });

  filas.push(fila([
    celda(`<img class="escudo" src="${LOGOS.escudo}" alt="Escudo">`, { cs: 3, s: 'vertical-align:middle' }),
    celda(`${e(inst.pais)}<br>${e(inst.estado)}<br>${e(inst.nombre)}<br>RIF: ${e(inst.rif)}`, { cs: 3, c: 'inst', s: 'vertical-align:top;padding-top:3pt' }),
    vacio(1),
    celda(`<img class="logo" src="${LOGOS.guanipa}" alt="Guanipa">`, { cs: 3, s: 'vertical-align:bottom' })
  ], 57));
  filas.push(fila([vacio(7), celda(e(inst.ciudad), { cs: 3, s: 'font-weight:bold;font-size:9.4pt;text-align:center' })], 13));
  filas.push(fila([
    vacio(2),
    celda('ORDEN DE PAGO', { cs: 3, c: 'titulo' }),
    vacio(2),
    celda('N° ORDEN DE PAGO', { cs: 2, c: 'cab' }),
    celda(e(d.numero), { c: 'cab', s: 'font-weight:bold;font-size:11pt' })
  ], 16.5));
  filas.push(fila([
    vacio(6),
    celda('FECHA', { c: 'cab-izq' }),
    celda(dia ? +dia : '', { c: 'cab', s: 'font-size:9.4pt' }),
    celda(mes ? +mes : '', { c: 'cab', s: 'font-size:9.4pt' }),
    celda(anio || '', { c: 'cab', s: 'font-size:9.4pt' })
  ], 14));
  filas.push(fila([
    vacio(6),
    celda('Por Bs.', { c: 'cab-izq' }),
    celda(e(formatoBsPlantilla(k.monto_anticipo ?? d.monto)), { cs: 3, c: 'cab', s: 'font-weight:bold;font-size:10.6pt' })
  ], 14));

  const seccion = (t, alto) => fila([celda(t, { cs: 10, c: 'sec' })], alto || 14);
  filas.push(seccion('INFORMACIÓN GENERAL'));
  filas.push(fila([celda('NOMBRE DE LA EMPRESA, BENEFICIARIO O<br>PROVEEDOR', { cs: 3, c: 'lbl' }), celda(e(d.beneficiario), { cs: 7, c: 'val-grande' })], 20));
  filas.push(fila([celda('NÚMERO DE DOCUMENTO DE LA EMPRESA,<br>BENEFICIARIO O PROVEEDOR', { cs: 3, c: 'lbl' }), celda(e(`${d.tipo_doc === 'FP' ? 'V' : d.tipo_doc || ''} ${d.tipo_doc === 'FP' ? documentoConPuntos(d.documento, 'FP') : d.documento || ''}`.trim()), { cs: 7, c: 'val-grande' })], 20.5));
  filas.push(fila([celda('CONTRATO N°', { cs: 3, c: 'lbl' }), celda(e(d.contrato), { cs: 7, c: 'val' })], 13));
  filas.push(fila([celda('Nº ORDEN DE COMPRA / SERVICIO', { cs: 3, c: 'lbl' }), celda(e(d.orden_compra), { cs: 7, c: 'val' })], 14));
  filas.push(fila([celda('MONTO DE ORDEN DE COMPRA / SERVICIO', { cs: 3, c: 'lbl' }), celda(e(formatoBsPlantilla(d.orden_compra_monto)), { cs: 7, c: 'val' })], 14));

  const cuenta = (c) => fila([
    celda(`<b>TIPO DE PAGO:</b> ${e(c.tipo_pago)}`, { cs: 3, c: 'lbl-izq', s: 'font-size:6.6pt' }),
    celda(`<b>BANCO:</b> ${e(c.banco)}`, { cs: 3, c: 'lbl-izq', s: 'font-size:6.6pt;text-align:center' }),
    celda(`<b>NÚMERO DE CUENTA:</b> ${e(c.numero || c.cuenta)}`, { cs: 4, c: 'lbl-izq', s: 'font-size:6.6pt;text-align:center' })
  ], 13);
  filas.push(seccion('CUENTA A REALIZAR EL DÉBITO'));
  filas.push(cuenta(d.debito));
  filas.push(seccion('CUENTA A REALIZAR EL CRÉDITO'));
  filas.push(cuenta(d.credito));

  const anticipo = k.monto_anticipo != null;
  filas.push(seccion(anticipo ? 'DESGLOSE DEL ANTICIPO' : 'DESGLOSE DE FACTURA'));
  filas.push(fila([celda(anticipo ? 'MONTO DEL ANTICIPO' : 'SUB-TOTAL', { cs: 4, c: 'lbl' }), celda(e(formatoBsPlantilla(anticipo ? k.monto_anticipo : k.base_imponible)), { cs: 6, c: 'val', s: 'font-size:6.6pt' })], 12));
  filas.push(fila([celda(anticipo ? 'SIN IVA' : `I.V.A ${formatoNumeroVE(k.iva_pct, 0)}%`, { cs: 4, c: 'lbl' }), celda(e(formatoBsPlantilla(anticipo ? null : k.iva)), { cs: 6, c: 'val', s: 'font-size:6.6pt' })], 12));
  filas.push(fila([celda('TOTAL BS.', { cs: 4, c: 'lbl' }), celda(e(formatoBsPlantilla(anticipo ? k.monto_anticipo : k.total_factura)), { cs: 6, c: 'val', s: 'font-size:6.6pt' })], 12));

  filas.push(seccion('RETENCIONES FISCALES'));
  filas.push.apply(filas, filasRetencionesOP(d, k));

  filas.push(seccion('IMPUTACIÓN PRESUPUESTARIA', 12.5));
  const imp = d.imputacion || {};
  const [ia, im, id] = String(imp.fecha || '').split('-');
  filas.push(fila([
    celda('ORDEN DE COMPRA/SERVICIO/CONTRATO', { cs: 3, c: 'lbl' }),
    celda('AÑO', { c: 'lbl' }),
    celda('FECHA DE IMPUTACIÓN PRESUPUESTARIA:', { cs: 3, c: 'lbl' }),
    celda(id ? +id : '', { c: 'val' }), celda(im ? +im : '', { c: 'val' }), celda(ia || '', { c: 'val' })
  ], 10.5));
  filas.push(fila([
    celda(e(imp.orden), { cs: 3, c: 'val', s: 'font-size:6.4pt' }),
    celda(e(imp.anio), { c: 'val', s: 'font-weight:bold;font-size:6.4pt' }),
    celda('', { cs: 6, c: 'b' })
  ], 10.5));
  filas.push(fila(['SECTOR', 'PROG', 'ACT.', 'PARTIDA', 'GEN.', 'ESP.', 'SUB-ESP.'].map((t) => celda(t, { c: 'lbl' }))
    .concat([celda('Total a Pagar', { cs: 2, c: 'lbl' }), celda('Período', { c: 'lbl' })]), 10.5));
  for (let i = 0; i < 3; i++) {
    const l = (imp.lineas || [])[i] || {};
    filas.push(fila([l.sector, l.programa, l.actividad, l.partida, l.generica, l.especifica, l.subespecifica]
      .map((v) => celda(e(v), { c: 'val', s: 'font-size:6.4pt' }))
      .concat([celda(e(l.total ? formatoBsPlantilla(l.total) : ''), { cs: 2, c: 'val', s: 'font-size:6.4pt' }), celda(e(l.periodo), { c: 'val', s: 'font-size:6.4pt' })]), 17.5));
  }

  filas.push(seccion('MOTIVO DEL PAGO', 13.5));
  filas.push(fila([celda(e(d.motivo), { cs: 10, c: 'val', s: 'font-size:6.6pt' })], 31));
  const f = d.firmas || [];
  filas.push(fila([0, 1, 2, 3].map((i) => celda(e((f[i] || {}).cargo), { cs: 2, c: 'lbl', s: 'font-size:6.6pt' }))
    .concat([celda('BENEFICIARIO', { cs: 2, rs: 2, c: 'lbl', s: 'font-size:6.6pt' })]), 30));
  filas.push(fila([0, 1, 2, 3].map((i) => celda(e((f[i] || {}).nombre), { cs: 2, c: 'val', s: 'font-size:6.6pt' })), 19.5));
  filas.push(fila([0, 1, 2, 3, 4].map(() => celda('', { cs: 2, c: 'b' })), 116));

  const columnas = '<colgroup>' + new Array(10).fill('<col style="width:10%">').join('') + '</colgroup>';
  const cuerpo = `<div class="hoja">${selloAnulada(d)}<table class="op">${columnas}<tbody>${filas.join('')}</tbody></table></div>`;
  return documentoHtml(`Orden de Pago N° ${d.numero}`, ESTILOS_OP, cuerpo);
}

function filasRetencionesOP(d, k) {
  const rets = (k.retenciones || []).slice();
  const titulo = rets.find((r) => r.fila_titulo) || { nombre: 'ANTICIPO' };
  const normales = rets.filter((r) => !r.fila_titulo);
  const pct = (r) => (r.porcentaje === null || r.porcentaje === undefined || r.porcentaje === '' ? '' : formatoNumeroVE(r.porcentaje, r.porcentaje % 1 ? 2 : 0) + '%');
  const bs = (v) => e(formatoBsPlantilla(v));
  const celdaRet = (r) => [
    celda(e(r.nombre), { cs: 3, c: 'lbl-izq' }),
    celda(pct(r), { c: 'b c' }),
    celda(r.seleccionada ? bs(r.valor_procesar) : '', { c: 'b c' }),
    celda(r.seleccionada ? bs(r.valor_retencion) : '', { c: 'b c' })
  ];
  const der = {
    0: [celda('DESGLOSE', { cs: 4, rs: 3, c: 'b', s: 'font-weight:bold;font-size:9.6pt;text-align:center' })],
    3: [celda('MONTO A PAGAR A LA EMPRESA', { cs: 2, rs: 2, c: 'lbl', s: 'font-size:6pt' }), celda(bs(k.monto_empresa), { cs: 2, rs: 2, c: 'val', s: 'font-size:7pt' })],
    5: [celda('MONTO RESTANTE DEL IVA (25%)', { cs: 2, rs: 2, c: 'lbl', s: 'font-size:6pt' }), celda(bs(k.restante_iva), { cs: 2, rs: 2, c: 'val', s: 'font-size:7pt' })],
    7: [celda('TOTAL GENERAL A PAGAR', { cs: 2, rs: 2, c: 'lbl', s: 'font-size:6pt' }), celda(bs(k.monto_anticipo ?? (k.monto_pagado || d.monto)), { cs: 2, rs: 2, c: 'val', s: 'font-weight:bold;font-size:7pt' })],
    9: [celda('CATEGORÍA DEL PAGO', { cs: 4, rs: 2, c: 'lbl', s: 'font-size:6.6pt' })]
  };
  const salida = [];
  salida.push(fila([celda(e(titulo.nombre), { cs: 3, c: 'lbl-izq' }), celda(bs(k.monto_anticipo ?? k.total_anticipos ?? null), { cs: 3, c: 'b c' })].concat(der[0]), 9, 'ret'));
  salida.push(fila([celda('', { cs: 3, c: 'b' }), celda('Porcentaje', { c: 'b c' }), celda('Valor a procesar', { c: 'b c' }), celda('Valor de retención', { c: 'b c' })], 9, 'ret'));
  normales.forEach((r, i) => {
    const indice = i + 2;
    salida.push(fila(celdaRet(r).concat(der[indice] || []), 9, 'ret'));
  });
  salida.push(fila([
    celda('TOTAL RETENCIONES FISCALES', { cs: 5, c: 'lbl-izq', s: 'font-weight:bold;font-size:6pt' }),
    celda(bs(k.total_deducciones ?? k.total_retenciones), { c: 'b c' }),
    celda(e(d.categoria), { cs: 4, c: 'b c' })
  ], 12.5, 'ret'));
  return salida;
}

/* ================= ORDEN DE COMPRA / SERVICIO ================= */

const COLUMNAS_OC_PX = [58, 58, 66, 59, 58, 58, 58, 59, 58, 58, 58, 59, 58];

// Márgenes reducidos como la OP para que quepan 25 ítems en una sola hoja carta.
const ESTILOS_OC = `
@page { size: letter portrait; margin: 0.3in 0.22in 0.22in 0.22in; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: #fff; }
body { font-family: Arial, Helvetica, sans-serif; color: #000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.hoja { width: 100%; max-width: 8.06in; margin: 0 auto; position: relative; }
.salto { page-break-before: always; break-before: page; }
table.oc { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 5.8pt; }
.oc td { padding: 0 2pt; vertical-align: middle; overflow: hidden; line-height: 1.12; }
.nw { white-space: nowrap; }
.b { border: 0.75pt solid #000; }
.sec { font-weight: bold; font-size: 7.6pt; text-align: center; border: 0.75pt solid #000; }
.lbl { font-weight: bold; font-size: 5.6pt; text-align: center; border: 0.75pt solid #000; }
.lbl-izq { font-weight: bold; font-size: 5.6pt; text-align: left; border: 0.75pt solid #000; }
.val { font-size: 8.6pt; text-align: center; border: 0.75pt solid #000; }
.chico { font-size: 5.8pt; text-align: center; border: 0.75pt solid #000; }
.gris { background: #ebeff1; }
.der { text-align: right; }
.izq { text-align: left; }
td.inst { font-weight: bold; font-size: 6.6pt; text-align: center; line-height: 1.3; white-space: nowrap; overflow: visible !important; }
.titulo { font-weight: bold; font-size: 14pt; text-align: center; white-space: nowrap; }
.rojo { color: #e00000; font-weight: bold; font-size: 13.5pt; }
.parte { display: block; font-size: 6.4pt; font-weight: bold; color: #000; margin-top: 1pt; }
.firma { font-family: Calibri, Carlito, Arial, sans-serif; font-weight: bold; font-size: 7.6pt; text-align: center; border: 0.75pt solid #000; }
img.escudo { height: 50pt; display: block; margin: 0 auto; }
img.logo { height: 42pt; display: block; margin: 0 auto; }
.pie { width: 100%; margin: 8pt 0 0 0; border-top: 1.5pt solid #e00000; text-align: center; font-size: 6.4pt; padding-top: 2pt; line-height: 1.3; }
.anulada { position: absolute; top: 3.6in; left: 1.1in; font-size: 66pt; font-weight: bold; color: rgba(200,0,0,0.22);
  border: 6pt solid rgba(200,0,0,0.22); padding: 4pt 24pt; transform: rotate(-24deg); letter-spacing: 6pt; }
`;

/** Una orden (hoja carta completa). */
function plantillaOrdenCompra(d) {
  return documentoHtml(`${d.titulo}${d.numero ? ' N° ' + d.numero : ''}`, ESTILOS_OC, hojaOrdenCompra(d));
}

/** Varias órdenes en un solo documento (una por hoja): se usa cuando un registro se reparte en partes. */
function plantillaOrdenesCompra(lista) {
  if (lista.length === 1) return plantillaOrdenCompra(lista[0]);
  const hojas = lista.map((d, i) => (i ? '<div class="salto"></div>' : '') + hojaOrdenCompra(d)).join('');
  return documentoHtml(`${lista[0].titulo} (${lista.length} órdenes)`, ESTILOS_OC, hojas);
}

function hojaOrdenCompra(d) {
  const inst = d.institucion;
  const filas = [];
  const vacio = (n) => celda('', { cs: n });
  const bs = (v) => e(formatoBsPlantilla(v));
  const items = Array.isArray(d.items) ? d.items : [];
  const filasItems = d.filas_items || filasTablaOC(items.length);
  // Sin fecha de la orden no hay tasa que aplicar: se imprime N/A en tasa y monto en divisa.
  const sinFecha = !d.fecha;

  filas.push(fila([
    celda(`<img class="escudo" src="${LOGOS.escudo}" alt="Escudo">`, { cs: 2 }),
    vacio(3),
    celda(`${e(inst.pais)}<br>${e(inst.estado)}<br>${e(inst.nombre)}<br>RIF: ${e(inst.rif)}`, { cs: 3, c: 'inst' }),
    vacio(2),
    celda(`<img class="logo" src="${LOGOS.guanipa}" alt="Guanipa">`, { cs: 3, s: 'vertical-align:middle' })
  ], 52));
  // Cabecera derecha: etiqueta en 2 columnas (cabe "Nº REQUISICIÓN" completo) y valor en 2, alineado a la izquierda.
  filas.push(fila([vacio(11), celda(e(inst.ciudad), { cs: 2, c: 'b nw', s: 'font-weight:bold;font-size:6pt;text-align:center' })], 9));
  const parte = d.partes > 1 ? `<span class="parte">PARTE ${d.parte} DE ${d.partes}</span>` : '';
  filas.push(fila([
    vacio(2),
    celda(e(d.titulo) + parte, { cs: 5, rs: 3, c: 'titulo', s: 'vertical-align:top;padding-top:1pt' }),
    celda(`<span class="rojo">Nº ${e(d.numero)}</span>`, { cs: 2, rs: 3, c: 'nw', s: 'text-align:left;padding-left:4pt;vertical-align:top;padding-top:1pt' }),
    celda('Nº REQUISICIÓN', { cs: 2, c: 'lbl-izq nw' }),
    celda(e(d.requisicion ? d.requisicion : 'Nº'), { cs: 2, c: 'b izq', s: 'font-size:6.4pt' })
  ], 9));
  filas.push(fila([vacio(2), celda('FECHA', { cs: 2, c: 'lbl-izq nw' }), celda(e(fechaVE(d.fecha, true)), { cs: 2, c: 'b izq', s: 'font-size:6.4pt' })], 9));
  filas.push(fila([vacio(2), celda('MONTO', { cs: 2, c: 'lbl-izq nw' }), celda(bs(d.total_final), { cs: 2, c: 'b der nw', s: 'font-weight:bold;font-size:9.4pt' })], 11));

  const seccion = (t, alto, extra) => fila([celda(t, { cs: 13, c: 'sec', s: extra || '' })], alto || 9);
  filas.push(seccion('INFORMACIÓN GENERAL', 9));
  const info = (lbl, val, alto, estilo) => fila([celda(lbl, { cs: 4, c: 'lbl' }), celda(val, { cs: 9, c: 'val', s: estilo || '' })], alto);
  filas.push(info('NOMBRE DE LA EMPRESA, BENEFICIARIO O PROVEEDOR', e(d.beneficiario), 13));
  filas.push(info('R.I.F. DE LA EMPRESA Y/O PROVEEDOR | C.I. DEL<br>BENEFICIARIO', e(`${d.tipo_doc === 'FP' ? 'RIF' : d.tipo_doc || ''} ${documentoConPuntos(d.documento, d.tipo_doc)}`.trim()), 14));
  filas.push(info('NÚMERO DE PROCESO', e(d.numero_proceso), 13));
  filas.push(info('UNIDAD SOLICITANTE', e(d.unidad_solicitante), 13));
  filas.push(info('MONTO BS.', bs(d.total_final), 13, 'font-weight:bold;font-size:9.4pt'));

  filas.push(seccion('CONDICIONES DE PAGO', 9));
  filas.push(fila([
    celda('TIPO DE PAGO', { cs: 2, c: 'lbl' }), celda(e(d.tipo_pago), { cs: 2, c: 'chico' }),
    celda('CONDICIÓN', { cs: 2, c: 'lbl' }), celda(e(d.condicion), { cs: 2, c: 'chico' }),
    celda('FECHA DE EMISIÓN', { cs: 2, c: 'lbl' }), celda(e(fechaVE(d.fecha_emision, true)), { cs: 3, c: 'chico' })
  ], 12));
  // El concepto casi nunca pasa de dos líneas; si es más largo, la celda crece sola.
  filas.push(seccion('CONCEPTO', 9));
  filas.push(fila([celda(e(d.concepto), { cs: 13, c: 'b', s: 'font-size:7.4pt;text-align:center;padding:1.5pt 10pt;line-height:1.2' })], 22));

  filas.push(seccion('DESGLOSE', 9));
  filas.push(fila([
    celda('DESCRIPCIÓN DEL ÍTEM', { cs: 4, c: 'lbl gris', s: 'font-size:6.2pt' }), celda('CANTIDAD', { c: 'lbl gris', s: 'font-size:6.2pt' }),
    celda('PRECIO UNITARIO', { cs: 2, c: 'lbl gris', s: 'font-size:6.2pt' }), celda('SUB-TOTAL', { cs: 2, c: 'lbl gris', s: 'font-size:6.2pt' }),
    celda('I.V.A.', { cs: 2, c: 'lbl gris', s: 'font-size:6.2pt' }), celda('TOTAL', { cs: 2, c: 'lbl gris', s: 'font-size:6.2pt' })
  ], 12));
  // Las planillas de 15 filas aprovechan el espacio para acercar las firmas al pie.
  const altoItem = filasItems > 15 ? 8.5 : 17;
  for (let i = 0; i < filasItems; i++) {
    const it = items[i];
    const sombra = i % 2 === 1 ? ' gris' : '';
    if (it) {
      filas.push(fila([
        celda(e(it.descripcion), { cs: 4, c: 'b' + sombra, s: 'font-size:5.8pt;text-align:center' }),
        celda(e(formatoNumeroVE(it.cantidad, it.cantidad % 1 ? 2 : 0)), { c: 'chico' + sombra }),
        celda(bs(it.precio_unitario), { cs: 2, c: 'chico' + sombra }),
        celda(bs(it.subtotal), { cs: 2, c: 'chico' + sombra }),
        celda(it.exento ? '' : bs(it.iva), { cs: 2, c: 'chico' + sombra }),
        celda(bs(it.total), { cs: 2, c: 'chico' + sombra })
      ], altoItem));
    } else {
      filas.push(fila([
        celda('', { cs: 4, c: 'b' + sombra }), celda('', { c: 'b' + sombra }), celda('', { cs: 2, c: 'b' + sombra }),
        celda('Bs0,00', { cs: 2, c: 'chico' + sombra }), celda('Bs0,00', { cs: 2, c: 'chico' + sombra }), celda('Bs0,00', { cs: 2, c: 'chico' + sombra })
      ], altoItem));
    }
  }
  const totalLbl = (t, estilo) => celda(t, { cs: 2, c: 'lbl-izq', s: estilo || '' });
  const totalVal = (v, estilo) => celda(v, { cs: 2, c: 'b der', s: 'font-weight:bold;font-size:5.8pt;' + (estilo || '') });
  const desde = Number(d.item_desde) || 1;
  const notaParte = d.partes > 1
    ? `<b>ORDEN ${d.parte} DE ${d.partes} · ÍTEMS ${desde} AL ${desde + items.length - 1}${d.parte < d.partes ? ' · CONTINÚA EN LA ORDEN SIGUIENTE' : ''}</b>${d.observaciones ? '<br>' : ''}` : '';
  filas.push(fila([celda('OBSERVACIONES', { cs: 9, rs: 2, c: 'b', s: 'font-weight:bold;font-size:7pt;text-align:center' }), totalLbl('SUB-TOTAL'), totalVal(bs(d.subtotal))], 8));
  filas.push(fila([totalLbl('TOTAL I.V.A.'), totalVal(bs(d.total_iva))], 8));
  filas.push(fila([celda(notaParte + e(d.observaciones), { cs: 9, rs: 4, c: 'b', s: 'font-size:6pt;text-align:center' }), totalLbl('TOTAL EXENTO'), totalVal(d.total_exento > 0 ? bs(d.total_exento) : '')], 8));
  filas.push(fila([totalLbl('TOTAL GENERAL'), totalVal(bs(d.total_general))], 8));
  filas.push(fila([totalLbl('DESCUENTO'), totalVal(formatoNumeroVE(d.descuento_pct || 0, (d.descuento_pct || 0) % 1 ? 2 : 0) + '%')], 8));
  filas.push(fila([totalLbl('TOTAL FINAL', 'font-size:7.6pt'), totalVal(bs(d.total_final), 'font-size:8.6pt')], 11));

  filas.push(seccion('IMPUTACIÓN PRESUPUESTARIA', 9, 'font-size:8pt'));
  const marca = (t) => (d.presupuesto_tipo === t ? `${t} (X)` : t);
  filas.push(fila([
    celda('PRESUPUESTO', { cs: 3, c: 'sec', s: 'font-size:7pt' }), celda(marca('ORDINARIO'), { cs: 2, c: 'sec', s: 'font-size:7pt' }),
    celda(marca('EXTRAORDINARIO'), { cs: 2, c: 'sec', s: 'font-size:7pt' }), celda(marca('OTROS'), { cs: 6, c: 'sec', s: 'font-size:7pt' })
  ], 9));
  filas.push(fila([
    celda('PROGRAMA', { cs: 2, c: 'chico' }), celda('SUB-PROGRAMA', { c: 'chico', s: 'font-size:5pt' }), celda('PROYECTO', { c: 'chico' }),
    celda('OBRA O A.C.', { c: 'chico' }), celda('PARTIDA', { cs: 2, c: 'chico' }), celda('GENÉRICA', { cs: 2, c: 'chico' }),
    celda('ESPECÍFICA', { cs: 2, c: 'chico' }), celda('MONTO', { cs: 2, c: 'chico' })
  ], 8));
  for (let i = 0; i < 3; i++) {
    const l = (d.imputacion || [])[i] || {};
    filas.push(fila([
      celda(e(l.programa), { c: 'chico' }), celda(e(l.programa2), { c: 'chico' }), celda(e(l.subprograma), { c: 'chico' }),
      celda(e(l.proyecto), { c: 'chico' }), celda(e(l.obra), { c: 'chico' }), celda(e(l.partida), { cs: 2, c: 'chico' }),
      celda(e(l.generica), { cs: 2, c: 'chico' }), celda(e(l.especifica), { cs: 2, c: 'chico' }),
      celda(l.monto ? bs(l.monto) : '', { cs: 2, c: 'chico' })
    ], 12));
  }
  filas.push(fila([
    celda('LUGAR DE COMPRA', { cs: 4, c: 'lbl' }), celda('TIPO DE MONEDA', { cs: 3, c: 'lbl' }),
    celda('TASA DE CAMBIO', { cs: 3, c: 'lbl' }), celda('MONTO DIVISA', { cs: 3, c: 'lbl' })
  ], 8));
  filas.push(fila([
    celda(e(d.lugar_compra), { cs: 4, c: 'chico' }), celda(e(d.moneda), { cs: 3, c: 'chico' }),
    celda(sinFecha ? 'N/A' : d.tasa_bcv ? bs(d.tasa_bcv) : '', { cs: 3, c: 'chico' }),
    celda(sinFecha ? 'N/A' : d.monto_divisa ? e(formatoUsdPlantilla(d.monto_divisa)) : '', { cs: 3, c: 'chico' })
  ], 8));
  const anchos = [2, 2, 2, 2, 2, 3];
  filas.push(fila(anchos.map((n) => celda('', { cs: n, c: 'b' })), 62));
  const firmas = d.firmas || [];
  filas.push(fila(anchos.map((n, i) => celda(e(firmas[i] || ''), { cs: n, c: 'firma' })), 10));
  filas.push(fila([celda(`ELABORADO POR: ${d.elaborado_por ? '<u>&nbsp;' + e(d.elaborado_por) + '&nbsp;</u>' : '______________________________________'}`, { cs: 13, c: 'b', s: 'font-size:5pt;text-align:center' })], 11));

  const totalPx = COLUMNAS_OC_PX.reduce((a, b) => a + b, 0);
  const columnas = '<colgroup>' + COLUMNAS_OC_PX.map((px) => `<col style="width:${(px * 100 / totalPx).toFixed(3)}%">`).join('') + '</colgroup>';
  const pie = `<div class="pie">${e(inst.pie)}<br>${e(inst.telefono)}</div>`;
  return `<div class="hoja">${selloAnulada(d)}<table class="oc">${columnas}<tbody>${filas.join('')}</tbody></table>${pie}</div>`;
}


/* ===================== 17_Logos.gs ===================== */
/**
 * Módulo: Logos institucionales (escudo del municipio y logo de la Alcaldía) en base64.
 * Extraídos de las plantillas oficiales. Para cambiarlos, reemplace el texto base64 (JPEG).
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.0.2-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

const LOGOS = {
  escudo: 'data:image/jpeg;base64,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',
  guanipa: 'data:image/jpeg;base64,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'
};


/* ===================== 18_Documentos.gs ===================== */
/**
 * Módulo: Archivo digital en Drive. Estructura: Raíz / Tipo / Año / "MM - Mes".
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.0.2-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

const CARPETA_PRUEBAS = 'ENTORNO DE PRUEBAS (datos ficticios)';

const CARPETAS_TIPO = {
  OP: { nombre: 'Órdenes de Pago', porMes: true },
  OC: { nombre: 'Órdenes de Compra', porMes: true },
  OS: { nombre: 'Órdenes de Servicio', porMes: true },
  IMPORTACIONES: { nombre: 'Conciliaciones importadas', porMes: false },
  RESPALDOS: { nombre: 'Respaldos', porMes: false }
};

function carpetaRaiz() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('CARPETA_RAIZ_ID');
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (e) { console.warn('CARPETA_RAIZ_ID no accesible, se crea una nueva: ' + e.message); }
  }
  const carpeta = DriveApp.createFolder(APP.nombreCarpetaRaiz);
  props.setProperty('CARPETA_RAIZ_ID', carpeta.getId());
  return carpeta;
}

function subcarpeta(padre, nombre) {
  const cache = CacheService.getScriptCache();
  const clave = 'dir_' + hashTexto(padre.getId() + '/' + nombre).substring(0, 30);
  const enCache = cache.get(clave);
  if (enCache) {
    try { return DriveApp.getFolderById(enCache); } catch (e) { cache.remove(clave); }
  }
  const existentes = padre.getFoldersByName(nombre);
  const carpeta = existentes.hasNext() ? existentes.next() : padre.createFolder(nombre);
  cache.put(clave, carpeta.getId(), 21600);
  return carpeta;
}

function carpetaDocumentos(tipo, fechaISO) {
  const def = CARPETAS_TIPO[tipo];
  if (!def) throw new ErrorApp(`Tipo de carpeta desconocido: ${tipo}`, 'CONFIGURACION');
  const fecha = esFechaISO(fechaISO) ? fechaISO : hoyISO();
  const anio = fecha.substring(0, 4);
  const mes = Number(fecha.substring(5, 7));
  // Los documentos del entorno de pruebas quedan aparte para no mezclarse con el archivo oficial.
  const base = tipo !== 'RESPALDOS' && db.entorno() === ENTORNO_PRUEBAS ? subcarpeta(carpetaRaiz(), CARPETA_PRUEBAS) : carpetaRaiz();
  let carpeta = subcarpeta(subcarpeta(base, def.nombre), anio);
  if (def.porMes) carpeta = subcarpeta(carpeta, `${String(mes).padStart(2, '0')} - ${MESES[mes - 1]}`);
  return carpeta;
}

/** Convierte el HTML de la plantilla a PDF con el conversor de Google y lo guarda en la carpeta. */
function guardarPdf(html, nombre, carpeta) {
  const blob = Utilities.newBlob(html, 'text/html', `${nombre}.html`).getAs('application/pdf').setName(`${nombre}.pdf`);
  const archivo = carpeta.createFile(blob);
  return { id: archivo.getId(), url: archivo.getUrl() };
}


/* ===================== 19_Panel.gs ===================== */
/**
 * Módulo: Panel de indicadores del mes.
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.0.2-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

function panelResumen(datos, usuario) {
  const hoy = hoyISO();
  const anio = Number(datos.anio) || Number(hoy.substring(0, 4));
  const mes = Number(datos.mes) || Number(hoy.substring(5, 7));
  const prefijo = `${anio}-${String(mes).padStart(2, '0')}`;
  const pagosMes = db.leer('Pagos').filter((p) => String(p.fecha).substring(0, 7) === prefijo);
  const activos = pagosMes.filter((p) => p.estado !== ESTADO_ANULADA);
  const categorias = config.obtener('categorias') || [];
  const colores = {};
  categorias.forEach((c) => { colores[c.nombre] = c.color; });

  const porCategoria = {};
  activos.forEach((p) => {
    const c = p.categoria || 'Sin categoría';
    const r = porCategoria[c] = porCategoria[c] || { categoria: c, monto: 0, monto_usd: 0, cantidad: 0, color: colores[c] || '#e2e8f0' };
    r.monto += p.monto || 0;
    r.monto_usd += p.monto_usd || 0;
    r.cantidad++;
  });
  const porDia = {};
  activos.forEach((p) => {
    const r = porDia[p.fecha] = porDia[p.fecha] || { fecha: p.fecha, monto: 0, monto_usd: 0, cantidad: 0 };
    r.monto += p.monto || 0;
    r.monto_usd += p.monto_usd || 0;
    r.cantidad++;
  });
  const ordenesMes = db.leer('OrdenesCompra').filter((o) => String(o.fecha).substring(0, 7) === prefijo && o.estado !== ESTADO_ANULADA);
  const tasas = db.leer('Tasas').filter((t) => t.fecha <= hoy).sort((a, b) => (a.fecha < b.fecha ? -1 : 1)).slice(-30)
    .map((t) => ({ fecha: t.fecha, tasa: t.tasa }));
  const tasaHoy = tasaParaFecha(hoy);
  const tasaSemana = tasaParaFecha(sumarDias(hoy, -7));

  return {
    periodo: { anio, mes, nombre: `${MESES[mes - 1]} ${anio}` },
    kpis: {
      total_bs: redondear2(activos.reduce((s, p) => s + (p.monto || 0), 0)),
      total_usd: redondear2(activos.reduce((s, p) => s + (p.monto_usd || 0), 0)),
      cantidad: activos.length,
      por_completar: activos.filter((p) => p.estado_datos === 'POR_COMPLETAR').length,
      op_pendientes: activos.filter((p) => p.op_generada !== true).length,
      op_generadas: activos.filter((p) => p.op_generada === true).length,
      op_borradores: activos.filter(esBorradorOP).length,
      anuladas: pagosMes.length - activos.length,
      sin_tasa: activos.filter((p) => !(p.tasa_bcv > 0)).length,
      ordenes_compra: ordenesMes.filter((o) => o.tipo === 'COMPRA').length,
      ordenes_servicio: ordenesMes.filter((o) => o.tipo === 'SERVICIO').length,
      ordenes_total: redondear2(ordenesMes.reduce((s, o) => s + (o.total_final || 0), 0))
    },
    por_categoria: Object.keys(porCategoria).map((k) => porCategoria[k])
      .map((r) => Object.assign(r, { monto: redondear2(r.monto), monto_usd: redondear2(r.monto_usd) }))
      .sort((a, b) => b.monto - a.monto),
    por_dia: Object.keys(porDia).sort().map((k) => porDia[k])
      .map((r) => Object.assign(r, { monto: redondear2(r.monto), monto_usd: redondear2(r.monto_usd) })),
    tasas,
    tasa_hoy: tasaHoy,
    variacion_semana: tasaHoy && tasaSemana ? redondear2((tasaHoy.tasa / tasaSemana.tasa - 1) * 100) : null,
    beneficiarios_con_problemas: db.leer('Beneficiarios').filter((b) => b.activo !== false && problemasBeneficiario(b).length).length,
    ultimos: tienePermiso(usuario, 'detalle.ver')
      ? activos.slice().sort((a, b) => (b.numero || 0) - (a.numero || 0)).slice(0, 8).map(resumenPago)
      : []
  };
}


/* ===================== 20_Admin.gs ===================== */
/**
 * Módulo: Administración (configuración, usuarios y roles, auditoría, estado del sistema).
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.1.3-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

const VALIDADORES_CONFIG = {
  institucion: (v) => {
    const campos = ['pais', 'estado', 'nombre', 'rif', 'ciudad', 'lugar_compra', 'pie', 'telefono'];
    const r = {};
    campos.forEach((c) => { r[c] = textoSeguro(v && v[c], 200); });
    if (!r.nombre || !r.rif) throw new ErrorApp('El nombre y el RIF de la institución son obligatorios.', 'VALIDACION');
    return r;
  },
  cuenta_debito: (v) => {
    const numero = soloDigitos(v && v.numero);
    if (numero.length !== 20) throw new ErrorApp('La cuenta de débito debe tener 20 dígitos.', 'VALIDACION');
    return { tipo_pago: mayusculas(v.tipo_pago || 'TRANSFERENCIA BANCARIA'), banco: mayusculas(v.banco || nombreBanco(numero)), numero: formatearCuenta(numero) };
  },
  firmas_op: (v) => {
    if (!Array.isArray(v) || v.length !== 4) throw new ErrorApp('La Orden de Pago tiene exactamente 4 firmantes.', 'VALIDACION');
    return v.map((f) => ({ cargo: mayusculas(f.cargo).substring(0, 80), nombre: mayusculas(f.nombre).substring(0, 80) }));
  },
  firmas_oc: (v) => {
    if (!Array.isArray(v) || v.length !== 6) throw new ErrorApp('La Orden de Compra/Servicio tiene exactamente 6 casillas de firma.', 'VALIDACION');
    return v.map((f) => mayusculas(f).substring(0, 40));
  },
  iva_pct: (v) => {
    const n = aNumero(v);
    if (!(n >= 0 && n <= 100)) throw new ErrorApp('La alícuota de IVA debe estar entre 0 y 100.', 'VALIDACION');
    return n;
  },
  retenciones: (v) => {
    if (!Array.isArray(v) || v.length !== RETENCIONES_BASE.length) throw new ErrorApp('La lista de retenciones debe conservar sus filas.', 'VALIDACION');
    return RETENCIONES_BASE.map((base, i) => {
      const r = v[i] || {};
      if (r.codigo !== base.codigo) throw new ErrorApp('No se puede cambiar el orden ni los códigos de las retenciones.', 'VALIDACION');
      const pct = base.fila_titulo ? null : aNumero(r.porcentaje);
      if (!base.fila_titulo && !(pct >= 0 && pct <= 100)) throw new ErrorApp(`Porcentaje inválido en ${base.nombre}.`, 'VALIDACION');
      const baseCalculo = ['BASE', 'IVA', 'TOTAL', 'NINGUNA'].indexOf(r.base) > -1 ? r.base : base.base;
      return Object.assign({}, base, { nombre: mayusculas(r.nombre || base.nombre).substring(0, 60), porcentaje: pct, base: baseCalculo });
    });
  },
  categorias: (v) => {
    if (!Array.isArray(v) || !v.length) throw new ErrorApp('Debe existir al menos una categoría.', 'VALIDACION');
    const nombres = {};
    const lista = v.map((c) => {
      const nombre = textoSeguro(c.nombre, 80);
      if (!nombre) throw new ErrorApp('Hay una categoría sin nombre.', 'VALIDACION');
      if (nombres[nombre]) throw new ErrorApp(`Categoría repetida: ${nombre}.`, 'VALIDACION');
      nombres[nombre] = true;
      return { nombre, color: /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : '#e2e8f0' };
    });
    const enUso = {};
    db.leer('Pagos').forEach((p) => { if (p.categoria) enUso[p.categoria] = true; });
    const eliminadas = Object.keys(enUso).filter((c) => !nombres[c]);
    if (eliminadas.length) throw new ErrorApp(`No puede eliminar categorías con pagos registrados: ${eliminadas.join(', ')}.`, 'VALIDACION');
    return lista;
  },
  unidades: (v) => {
    if (!Array.isArray(v) || v.some((unidad) => typeof unidad !== 'string')) {
      throw new ErrorApp('Lista de unidades inválida.', 'VALIDACION');
    }
    return Array.from(new Set(v.map(normalizarUnidadSolicitante).filter(Boolean)));
  },
  correlativos: (v) => {
    const r = { op: Number(v && v.op), oc: Number(v && v.oc), os: Number(v && v.os) };
    Object.keys(r).forEach((k) => { if (!(r[k] >= 1 && Math.floor(r[k]) === r[k])) throw new ErrorApp('Los correlativos deben ser enteros mayores que cero.', 'VALIDACION'); });
    const maxOp = db.leer('Pagos').reduce((m, p) => Math.max(m, Number(p.numero) || 0), 0);
    const maxOc = db.leer('OrdenesCompra').filter((o) => o.tipo === 'COMPRA').reduce((m, o) => Math.max(m, Number(o.numero) || 0), 0);
    const maxOs = db.leer('OrdenesCompra').filter((o) => o.tipo === 'SERVICIO').reduce((m, o) => Math.max(m, Number(o.numero) || 0), 0);
    if (r.op <= maxOp) throw new ErrorApp(`El próximo número de OP debe ser mayor que ${maxOp} (último usado).`, 'VALIDACION');
    if (r.oc <= maxOc) throw new ErrorApp(`El próximo número de OC debe ser mayor que ${maxOc}.`, 'VALIDACION');
    if (r.os <= maxOs) throw new ErrorApp(`El próximo número de OS debe ser mayor que ${maxOs}.`, 'VALIDACION');
    return r;
  },
  beneficiario_nomina: (v) => mayusculas(v).substring(0, 120) || 'PAGO DE NÓMINA',
  tolerancia_diferencia: (v) => {
    const n = aNumero(v);
    if (!(n >= 0)) throw new ErrorApp('La tolerancia debe ser un número positivo.', 'VALIDACION');
    return n;
  },
  correo_solicitudes: (v) => {
    const correo = String(v || '').trim().toLowerCase();
    if (correo && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) throw new ErrorApp('Correo inválido.', 'VALIDACION');
    return correo;
  },
  umbral_fondo_negro: (v) => {
    const n = aNumero(v);
    if (!(n > 0)) throw new ErrorApp('El umbral del Fondo Negro Primero debe ser mayor que cero.', 'VALIDACION');
    return n;
  }
};

function adminConfig() {
  const valores = config.todo();
  const unidades = ocUnidades();
  return Object.keys(CONFIG_BASE).map((clave) => {
    const entrada = { clave, descripcion: CONFIG_BASE[clave].descripcion, valor: valores[clave] };
    if (clave === 'unidades') {
      entrada.valor = unidades.unidades;
      entrada.revision_unidades = unidades.revision_unidades;
    }
    return entrada;
  });
}

function adminGuardarConfig(datos, usuario) {
  const validar = VALIDADORES_CONFIG[datos.clave];
  if (!validar) throw new ErrorApp('Parámetro de configuración no reconocido.', 'VALIDACION');
  return db.conBloqueo(() => {
    const esUnidades = datos.clave === 'unidades';
    let anterior;
    if (esUnidades) {
      db.olvidar('Config');
      const catalogo = ocUnidades();
      if (datos.revision_unidades !== catalogo.revision_unidades) {
        const mensaje = datos.revision_unidades === undefined
          ? 'Recargue el módulo y revise la lista actual antes de guardar.'
          : 'La lista cambió en otra sesión. Revise la lista actual antes de guardar.';
        throw new ErrorApp(mensaje, 'CONFLICTO', catalogo);
      }
      anterior = catalogo.unidades;
    } else {
      anterior = config.obtener(datos.clave);
    }
    const valor = validar(datos.valor);
    config.guardar(datos.clave, valor, usuario.email);
    auditar(usuario, 'ADMIN', 'CONFIGURAR', datos.clave, { antes: anterior, despues: valor });
    const resultado = { clave: datos.clave, valor };
    if (esUnidades) resultado.revision_unidades = hashTexto(JSON.stringify(valor));
    return resultado;
  });
}

const DOMINIO_USUARIOS_LOCALES = '@usuarios.erpguanipa.invalid';

function adminUsuarios() {
  return db.leer('Usuarios').map(db.limpiar).sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'))
    .map((u) => {
      const rol = normalizarRol(u.rol);
      const accesoLocal = estadoAccesoLocal(u.id);
      const perfil = definicionRol(rol);
      return Object.assign(u, {
        rol, rol_nombre: perfil ? perfil.nombre : rol, rol_pendiente: !esRolVigente(rol),
        acceso_local: accesoLocal, local_activado: accesoLocal === 'ACTIVO' || accesoLocal === 'RESTABLECER',
        google_retirado: Boolean(u.google_retirado)
      });
    });
}

function adminGuardarUsuario(datos, usuario) {
  return db.conBloqueo(() => {
    db.olvidar('Usuarios');
    const actual = datos.id ? db.porId('Usuarios', datos.id) : null;
    if (datos.id && !actual) throw new ErrorApp('Usuario no encontrado.', 'NO_ENCONTRADO');
    const campo = (clave) => datos[clave] === undefined && actual ? actual[clave] : datos[clave];
    const login = String(campo('login_usuario') || '').trim().toLowerCase();
    if (login && !/^[a-z0-9][a-z0-9._-]{2,39}$/.test(login)) {
      throw new ErrorApp('El usuario debe tener de 3 a 40 caracteres y comenzar por una letra o un número. Use letras sin acento, números, punto, guion o guion bajo.', 'VALIDACION');
    }
    if (!login && actual && actual.login_usuario) throw new ErrorApp('Para esta cuenta, indique un nombre de usuario.', 'VALIDACION');
    const correo = String(campo('email') || '').trim().toLowerCase();
    const anterior = actual ? String(actual.email || '').trim().toLowerCase() : '';
    if (actual && correo !== anterior) throw new ErrorApp('El correo anterior se conserva para mantener la trazabilidad de la cuenta.', 'VALIDACION');
    if (!actual && correo.endsWith(DOMINIO_USUARIOS_LOCALES)) throw new ErrorApp('El dominio de usuarios locales está reservado.', 'VALIDACION');
    if (correo && (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo) || correo.startsWith('='))) {
      throw new ErrorApp('Correo electrónico inválido.', 'VALIDACION');
    }
    if (!correo && !login) throw new ErrorApp('Indique un nombre de usuario o un correo de Google.', 'VALIDACION');
    const email = correo || (uuid() + DOMINIO_USUARIOS_LOCALES);
    const rol = datos.rol === undefined && actual ? normalizarRol(actual.rol) : String(datos.rol || '');
    const conservaRolAnterior = actual && rol === normalizarRol(actual.rol) && definicionRol(rol);
    if (!esRolVigente(rol) && !conservaRolAnterior) throw new ErrorApp('Seleccione un perfil vigente.', 'VALIDACION');
    const nombre = textoSeguro(campo('nombre'), 100);
    const apellido = textoSeguro(campo('apellido'), 100);
    if (!nombre || (login && !apellido)) throw new ErrorApp('Indique el nombre y apellido del usuario.', 'VALIDACION');
    const direccion = mayusculas(campo('direccion')).substring(0, 120);
    if ([nombre, apellido, direccion].some((valor) => valor.startsWith('='))) throw new ErrorApp('Los campos de usuario deben contener texto.', 'VALIDACION');
    const activo = campo('activo') !== false;
    if (actual && actual.google_retirado && activo && !login) {
      throw new ErrorApp('Asigne un nombre de usuario para volver a habilitar esta cuenta.', 'VALIDACION');
    }
    const registro = { email, nombre, apellido, login_usuario: login, rol, direccion, activo };
    const duplicado = db.primero('Usuarios', (u) => u.id !== datos.id &&
      (String(u.email).toLowerCase() === email || (login && String(u.login_usuario || '').trim().toLowerCase() === login)));
    if (duplicado) throw new ErrorApp('Ya existe una cuenta con ese nombre de usuario o correo.', 'DUPLICADO');
    if (actual) {
      if (actual.id === usuario.id && (rol !== 'SUPERADMIN' || !activo)) {
        throw new ErrorApp('No puede quitarse a sí mismo el rol de Super Admin ni desactivarse.', 'VALIDACION');
      }
      if (!activo || rol !== normalizarRol(actual.rol) || (actual.login_usuario && actual.login_usuario !== login)) revocarSesionesAccesoLocal(actual.id);
      const r = db.actualizar('Usuarios', datos.id, registro, usuario.email);
      auditar(usuario, 'ADMIN', 'EDITAR_USUARIO', datos.id, diferencias(r.antes, r.despues));
      return r.despues;
    }
    const nuevo = db.insertar('Usuarios', registro, usuario.email);
    auditar(usuario, 'ADMIN', 'CREAR_USUARIO', nuevo.id, registro);
    return db.limpiar(nuevo);
  });
}

function esRolVigente(rol) {
  return Object.prototype.hasOwnProperty.call(ROLES, rol);
}

function adminRetirarGoogle(datos, administrador) {
  return db.conBloqueo(() => {
    db.olvidar('Usuarios');
    const usuario = db.porId('Usuarios', datos.id);
    if (!usuario) throw new ErrorApp('Usuario no encontrado.', 'NO_ENCONTRADO');
    if (usuario.id === administrador.id) throw new ErrorApp('No puede retirar su propio acceso de recuperación.', 'VALIDACION');
    if (String(usuario.email).endsWith(DOMINIO_USUARIOS_LOCALES)) throw new ErrorApp('Esta cuenta usa acceso local.', 'VALIDACION');
    if (usuario.google_retirado) return { google_retirado: true, activo: usuario.activo };
    const cuenta = leerAccesoLocal(usuario.id);
    const activo = Boolean(usuario.activo && usuario.login_usuario && cuenta && cuenta.localActivado);
    db.actualizar('Usuarios', usuario.id, { google_retirado: true, activo }, administrador.email);
    if (!activo) revocarSesionesAccesoLocal(usuario.id);
    auditar(administrador, 'ACCESO', 'RETIRAR_GOOGLE', usuario.id, { activo });
    return { google_retirado: true, activo };
  });
}

function adminAuditoria(datos) {
  const texto = normalizarTexto(datos.texto);
  const pagina = Math.max(1, Number(datos.pagina) || 1);
  const porPagina = 100;
  const lista = db.leer('Auditoria').filter((a) => {
    if (datos.modulo && a.modulo !== datos.modulo) return false;
    if (texto && normalizarTexto(`${a.usuario} ${a.accion} ${a.registro_id} ${JSON.stringify(a.detalle)}`).indexOf(texto) === -1) return false;
    return true;
  }).sort((a, b) => (a.fecha_hora < b.fecha_hora ? 1 : -1));
  return { total: lista.length, pagina, por_pagina: porPagina, registros: lista.slice((pagina - 1) * porPagina, pagina * porPagina).map(db.limpiar) };
}

function adminEstado() {
  const props = PropertiesService.getScriptProperties();
  const triggers = ScriptApp.getProjectTriggers().map((t) => t.getHandlerFunction());
  const conteos = {};
  Object.keys(ESQUEMA).forEach((t) => { conteos[t] = db.leer(t).length; });
  const leer = (k) => { const v = props.getProperty(k); try { return v ? JSON.parse(v) : null; } catch (e) { return v; } };
  return {
    version: APP.version,
    entorno: db.entorno(),
    base_datos_url: `https://docs.google.com/spreadsheets/d/${db.idLibro()}/edit`,
    carpeta_url: `https://drive.google.com/drive/folders/${carpetaRaiz().getId()}`,
    client_id_configurado: !!(props.getProperty('GOOGLE_CLIENT_ID') || GOOGLE_CLIENT_ID_PREDETERMINADO),
    disparadores: triggers,
    ultima_sincronizacion_tasa: leer('TASA_ULTIMA_SYNC'),
    ultimo_respaldo: leer('ULTIMO_RESPALDO'),
    conteos,
    correlativos: config.obtener('correlativos')
  };
}

function adminRespaldar(datos, usuario) {
  return respaldarBaseDatos(usuario);
}


/* ===================== 21_Migracion.gs ===================== */
/**
 * Módulo: Migración desde la hoja de cálculo anterior (pestañas Pagos_*, beneficiarios y Tasa_BCV).
 * Solo lee la hoja anterior; nunca la modifica. Se puede ejecutar varias veces: no duplica.
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.0.2-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

function indiceColumna(encabezado, patrones) {
  for (let i = 0; i < patrones.length; i++) {
    const k = encabezado.findIndex((c) => patrones[i].test(c));
    if (k > -1) return k;
  }
  return -1;
}

function leerPagosAnteriores(hoja) {
  const valores = hoja.getDataRange().getValues();
  if (valores.length < 2) return [];
  const enc = valores[0].map((c) => normalizarTexto(c));
  const col = {
    numero: indiceColumna(enc, [/^NUMERO$/, /^N(RO|UMERO)?\.? ?(DE )?ORDEN/, /^N[°º]$/]),
    fecha: indiceColumna(enc, [/^FECHA/]),
    beneficiario: indiceColumna(enc, [/^BENEFICIARIO/]),
    tipo: indiceColumna(enc, [/^V ?\/ ?G/, /^TIPO/]),
    documento: indiceColumna(enc, [/^DOCUMENTO/, /CEDULA|RIF/]),
    monto: indiceColumna(enc, [/^MONTO/]),
    categoria: indiceColumna(enc, [/^CATEGORIA/]),
    descripcion: indiceColumna(enc, [/^DESCRIPCION/]),
    cuenta: indiceColumna(enc, [/CUENTA/]),
    anulacion: indiceColumna(enc, [/ANULACION|ESTATUS|ESTADO/]),
    tasa: indiceColumna(enc, [/^TASA/]),
    usd: indiceColumna(enc, [/CONVERSION|USD/])
  };
  if (col.numero < 0 || col.fecha < 0 || col.monto < 0) return [];
  const v = (fila, c) => (c > -1 ? fila[c] : '');
  return valores.slice(1).map((fila) => ({
    numero: Number(String(v(fila, col.numero)).replace(/\D/g, '')) || 0,
    fecha: aFechaISO(v(fila, col.fecha)),
    beneficiario: normalizarNombre(v(fila, col.beneficiario)),
    tipo_doc: normalizarTipoDoc(v(fila, col.tipo)),
    documento: normalizarDocumento(v(fila, col.tipo), v(fila, col.documento)),
    monto: redondear2(aNumero(v(fila, col.monto))),
    categoria: textoSeguro(v(fila, col.categoria), 120),
    descripcion: mayusculas(v(fila, col.descripcion)),
    cuenta: soloDigitos(v(fila, col.cuenta)),
    anulada: /ANULAD/i.test(String(v(fila, col.anulacion))),
    tasa: aNumero(v(fila, col.tasa)),
    usd: aNumero(v(fila, col.usd)),
    hoja: hoja.getName()
  })).filter((p) => p.numero > 0 && p.fecha && p.monto > 0);
}

function leerBeneficiariosAnteriores(hoja) {
  const valores = hoja.getDataRange().getValues();
  const enc = (valores[0] || []).map((c) => normalizarTexto(c));
  const col = {
    documento: indiceColumna(enc, [/DOCUMENTO/]),
    tipo: indiceColumna(enc, [/^TIPO/]),
    nombre: indiceColumna(enc, [/NOMBRE/]),
    cuenta: indiceColumna(enc, [/CUENTA/])
  };
  if (col.documento < 0 || col.nombre < 0) return [];
  return valores.slice(1).map((f) => ({
    tipo_doc: normalizarTipoDoc(f[col.tipo]), documento: normalizarDocumento(f[col.tipo], f[col.documento]),
    nombre: normalizarNombre(f[col.nombre]), cuenta: col.cuenta > -1 ? soloDigitos(f[col.cuenta]) : ''
  })).filter((b) => b.tipo_doc && b.documento && b.nombre);
}

function leerTasasAnteriores(hoja) {
  return hoja.getDataRange().getValues().slice(1)
    .map((f) => ({ fecha: aFechaISO(f[0]), tasa: aNumero(f[1]) }))
    .filter((t) => t.fecha && t.tasa > 0);
}

/** Agrupa variantes del mismo documento: gana la cuenta válida y el nombre más completo. */
function consolidarBeneficiarios(lista) {
  const grupos = {};
  lista.forEach((b) => {
    const k = claveDocumento(b.tipo_doc, b.documento);
    const g = grupos[k] = grupos[k] || { tipo_doc: b.tipo_doc, documento: b.documento, nombres: {}, cuentas: {} };
    if (estadoDocumento(b.tipo_doc, b.documento) === 'VÁLIDO') g.documento = b.documento;
    if (b.nombre) g.nombres[b.nombre] = (g.nombres[b.nombre] || 0) + 1;
    if (b.cuenta) g.cuentas[b.cuenta] = (g.cuentas[b.cuenta] || 0) + 1;
  });
  return Object.keys(grupos).map((k) => {
    const g = grupos[k];
    const nombres = Object.keys(g.nombres).sort((a, b) => (b.length - a.length) || (g.nombres[b] - g.nombres[a]));
    const validas = Object.keys(g.cuentas).filter((c) => c.length === 20).sort((a, b) => g.cuentas[b] - g.cuentas[a]);
    const cuenta = validas[0] || Object.keys(g.cuentas)[0] || '';
    return {
      tipo_doc: g.tipo_doc, documento: g.documento, nombre: nombres[0] || '',
      alias: nombres.slice(1, 10).join('|'),
      cuenta: cuenta.length === 20 ? formatearCuenta(cuenta) : cuenta,
      banco_codigo: codigoBanco(cuenta), banco: cuenta ? nombreBanco(cuenta) : '',
      estado_cuenta: estadoCuenta(cuenta), activo: true
    };
  });
}

function adminMigrar(datos, usuario) {
  const id = String(datos.spreadsheet_id || '').trim().replace(/^.*\/d\/([a-zA-Z0-9_-]+).*$/, '$1');
  if (!id || id.length < 20) throw new ErrorApp('Indique el ID o el enlace de la hoja de cálculo anterior.', 'VALIDACION');
  let origen;
  try {
    origen = SpreadsheetApp.openById(id);
  } catch (e) {
    throw new ErrorApp('No se pudo abrir la hoja anterior. Verifique el enlace y que la cuenta dueña del sistema tenga acceso.', 'VALIDACION', e.message);
  }
  const pagosOrigen = [];
  let benefOrigen = [];
  let tasasOrigen = [];
  const hojasLeidas = [];
  origen.getSheets().forEach((h) => {
    const nombre = h.getName();
    if (/^Pagos_/i.test(nombre)) { pagosOrigen.push.apply(pagosOrigen, leerPagosAnteriores(h)); hojasLeidas.push(nombre); return; }
    if (/^Tasa_?BCV/i.test(nombre)) { tasasOrigen = leerTasasAnteriores(h); hojasLeidas.push(nombre); return; }
    const enc = normalizarTexto((h.getRange(1, 1, 1, Math.max(h.getLastColumn(), 1)).getValues()[0] || []).join('|'));
    if (/RAZON SOCIAL/.test(enc)) { benefOrigen = benefOrigen.concat(leerBeneficiariosAnteriores(h)); hojasLeidas.push(nombre); }
  });

  return db.conBloqueo(() => {
    const tasasExistentes = {};
    db.leer('Tasas').forEach((t) => { tasasExistentes[t.fecha] = t.fuente; });
    const tasasNuevas = {};
    tasasOrigen.forEach((t) => { if (!tasasExistentes[t.fecha] || tasasExistentes[t.fecha] === FUENTE_RELLENO) tasasNuevas[t.fecha] = t.tasa; });

    const numerosExistentes = {};
    db.leer('Pagos').forEach((p) => { numerosExistentes[p.numero] = true; });
    const vistos = {};
    const pagosNuevos = pagosOrigen.filter((p) => {
      if (numerosExistentes[p.numero] || vistos[p.numero]) return false;
      vistos[p.numero] = true;
      return true;
    });

    const benefExistentes = {};
    db.leer('Beneficiarios').forEach((b) => { benefExistentes[claveDocumento(b.tipo_doc, b.documento)] = true; });
    const desdePagos = pagosOrigen.filter((p) => p.tipo_doc && p.documento && p.beneficiario)
      .map((p) => ({ tipo_doc: p.tipo_doc, documento: p.documento, nombre: p.beneficiario, cuenta: p.cuenta }));
    const beneficiariosNuevos = consolidarBeneficiarios(benefOrigen.concat(desdePagos))
      .filter((b) => !benefExistentes[claveDocumento(b.tipo_doc, b.documento)]);

    const resumen = {
      hojas_leidas: hojasLeidas,
      pagos_encontrados: pagosOrigen.length, pagos_nuevos: pagosNuevos.length,
      beneficiarios_nuevos: beneficiariosNuevos.length,
      tasas_encontradas: tasasOrigen.length, tasas_nuevas: Object.keys(tasasNuevas).length,
      simulacion: datos.simular === true
    };
    if (datos.simular === true) return resumen;
    exigirSinReversionPendiente();

    aplicarTasasExternas(tasasNuevas, 'MIGRACION', usuario.email);
    rellenarHuecosTasas(hoyISO(), usuario.email);
    invalidarCacheTasas();
    const insertadosBen = db.insertarLote('Beneficiarios', beneficiariosNuevos, usuario.email);
    const idPorDoc = {};
    db.leer('Beneficiarios').forEach((b) => { idPorDoc[claveDocumento(b.tipo_doc, b.documento)] = b.id; });
    const categorias = (config.obtener('categorias') || []).map((c) => c.nombre);
    const pagos = pagosNuevos.map((p) => {
      const t = p.tasa > 0 ? { tasa: p.tasa } : tasaParaFecha(p.fecha);
      const reg = {
        numero: p.numero, fecha: p.fecha, beneficiario_id: idPorDoc[claveDocumento(p.tipo_doc, p.documento)] || '',
        beneficiario: p.beneficiario, tipo_doc: p.tipo_doc, documento: p.documento, monto: p.monto,
        categoria: categorias.indexOf(p.categoria) > -1 ? p.categoria : '', descripcion: p.descripcion,
        cuenta: p.cuenta.length === 20 ? formatearCuenta(p.cuenta) : p.cuenta,
        banco_codigo: codigoBanco(p.cuenta), banco: p.cuenta ? nombreBanco(p.cuenta) : '',
        tasa_bcv: t ? t.tasa : null, monto_usd: t ? redondear2(p.monto / t.tasa) : null,
        estado: p.anulada ? ESTADO_ANULADA : ESTADO_ACTIVA, origen: 'MIGRACION', referencia_banco: `Hoja ${p.hoja}`,
        motivo_anulacion: p.anulada ? 'Anulada en el sistema anterior' : '',
        op_generada: false, op_version: 0
      };
      reg.estado_datos = estadoDatosPago(reg);
      return reg;
    });
    db.insertarLote('Pagos', pagos, usuario.email);
    const maxNumero = db.leer('Pagos').reduce((m, p) => Math.max(m, Number(p.numero) || 0), 0);
    const cor = Object.assign({ op: 1, oc: 1, os: 1 }, config.obtener('correlativos'));
    if (maxNumero >= cor.op) config.guardar('correlativos', Object.assign(cor, { op: maxNumero + 1 }), usuario.email);
    resumen.beneficiarios_insertados = insertadosBen.length;
    resumen.proximo_numero_op = Math.max(maxNumero + 1, cor.op);
    auditar(usuario, 'ADMIN', 'MIGRAR', id, resumen);
    return resumen;
  });
}


/* ===================== 22_Mantenimiento.gs ===================== */
/**
 * Módulo: Instalación, disparadores y respaldos.
 * Ejecute instalar() una sola vez desde el editor de Apps Script.
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.0.14-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

function instalar() {
  const props = PropertiesService.getScriptProperties();
  const raiz = carpetaRaiz();
  if (!props.getProperty('DB_ID')) {
    const libro = SpreadsheetApp.create(APP.nombreLibro);
    DriveApp.getFileById(libro.getId()).moveTo(raiz);
    props.setProperty('DB_ID', libro.getId());
    db.usarLibro(libro);
  }
  db.prepararTablas();
  const sobrante = SpreadsheetApp.openById(props.getProperty('DB_ID')).getSheetByName('Hoja 1') ||
    SpreadsheetApp.openById(props.getProperty('DB_ID')).getSheetByName('Sheet1');
  if (sobrante && db.leer('Config').length === 0) SpreadsheetApp.openById(props.getProperty('DB_ID')).deleteSheet(sobrante);

  const existentes = {};
  db.leer('Config').forEach((r) => { existentes[r.clave] = true; });
  const faltantes = Object.keys(CONFIG_BASE).filter((k) => !existentes[k])
    .map((k) => ({ clave: k, valor: valorConfigInicial(k), descripcion: CONFIG_BASE[k].descripcion }));
  db.insertarLote('Config', faltantes, 'instalador');
  config.invalidar();

  const email = Session.getEffectiveUser().getEmail();
  if (email && !usuarioPorEmail(email)) {
    db.insertar('Usuarios', { email: email.toLowerCase(), nombre: 'Director de TI', rol: 'SUPERADMIN', direccion: 'TECNOLOGÍAS DE LA INFORMACIÓN', activo: true }, 'instalador');
  }
  configurarDisparadores();
  let historico = 'Histórico BCV: ';
  try {
    const h = importarHistoricoBcvToday('instalador');
    historico += `${h.recibidas} días descargados de bcv.today (${h.creadas} nuevos).`;
  } catch (e) {
    historico += `no se pudo descargar (${e.message}). Impórtelo desde Tasa BCV.`;
  }
  auditar('instalador', 'SISTEMA', 'INSTALAR', '', { version: APP.version, administrador: email });

  const mensaje = [
    `✅ ${APP.nombre} ${APP.version} instalado.`,
    `Base de datos: https://docs.google.com/spreadsheets/d/${props.getProperty('DB_ID')}/edit`,
    `Carpeta de documentos: https://drive.google.com/drive/folders/${raiz.getId()}`,
    `Administrador: ${email}`,
    historico,
    'ID de cliente Google: ' + (props.getProperty('GOOGLE_CLIENT_ID') || GOOGLE_CLIENT_ID_PREDETERMINADO)
  ].join('\n');
  console.log(mensaje);
  return mensaje;
}

function configurarDisparadores() {
  const deseados = [
    { fn: 'disparadorTasaBCV', hora: 6 },
    { fn: 'disparadorTasaBCV', hora: 17 },
    { fn: 'respaldoDiario', hora: 23 }
  ];
  const actuales = ScriptApp.getProjectTriggers();
  actuales.forEach((t) => {
    if (['disparadorTasaBCV', 'respaldoDiario', 'actualizarTasaBCVDiaria'].indexOf(t.getHandlerFunction()) > -1) ScriptApp.deleteTrigger(t);
  });
  deseados.forEach((d) => {
    ScriptApp.newTrigger(d.fn).timeBased().everyDays(1).atHour(d.hora).inTimezone(APP.zona).create();
  });
  return deseados.map((d) => `${d.fn} ${d.hora}:00`);
}

/** Copia fechada de la base de datos en la carpeta de respaldos. No borra respaldos anteriores. */
function respaldarBaseDatos(usuario) {
  const id = PropertiesService.getScriptProperties().getProperty('DB_ID');
  if (!id) throw new ErrorApp('El sistema no está instalado.', 'NO_INSTALADO');
  const carpeta = carpetaDocumentos('RESPALDOS', hoyISO());
  const nombre = `Respaldo_${APP.nombreLibro}_${formatearFecha(new Date(), 'yyyy-MM-dd_HHmm')}`;
  const copia = DriveApp.getFileById(id).makeCopy(nombre, carpeta);
  const info = { cuando: ahoraISO(), archivo: copia.getId(), url: copia.getUrl() };
  PropertiesService.getScriptProperties().setProperty('ULTIMO_RESPALDO', JSON.stringify(info));
  auditar(usuario || 'sistema', 'SISTEMA', 'RESPALDO', copia.getId(), info);
  return info;
}

function respaldoDiario() {
  try {
    respaldarBaseDatos(null);
  } catch (e) {
    console.error('Respaldo diario falló: ' + e.message);
  }
}

/** Utilidad para el editor: da acceso de administrador a otra cuenta. */
function agregarAdministrador(email, nombre) {
  const correo = String(email || '').toLowerCase().trim();
  if (!correo) throw new Error('Indique el correo.');
  const existente = usuarioPorEmail(correo);
  if (existente) {
    db.actualizar('Usuarios', existente.id, { rol: 'SUPERADMIN', activo: true }, 'editor');
  } else {
    db.insertar('Usuarios', { email: correo, nombre: nombre || correo, rol: 'SUPERADMIN', direccion: '', activo: true }, 'editor');
  }
  return `Administrador: ${correo}`;
}


/* ===================== 23_Entorno.gs ===================== */
/**
 * Módulo: Entorno de pruebas. Una base de datos aparte con datos ficticios para practicar
 * todas las funciones sin tocar la información real. Usuarios y tasas BCV se comparten con producción.
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.0.7-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

const NOMBRE_LIBRO_PRUEBAS = 'ERP Guanipa - ENTORNO DE PRUEBAS (datos ficticios)';
const PRIMER_NUMERO_PRUEBAS = 2001;

/* ---------- Datos ficticios ---------- */

function cuentaFicticia(banco, oficina, control, numero) {
  return banco + oficina + control + numero;
}

/**
 * Beneficiarios ficticios. Varios tienen errores de tipeo a propósito (como los que llegan de
 * listados viejos) para practicar su corrección: los pagos del banco sí traen el dato correcto.
 */
function beneficiariosFicticios() {
  return [
    { k: 'pinos', tipo_doc: 'J', documento: '401234569', nombre: 'INVERSIONES LOS PINOS DEL SUR, C.A.', cuenta: cuentaFicticia('0102', '0123', '45', '0000123456') },
    { k: 'figuera', tipo_doc: 'V', documento: '14567890', nombre: 'MARÍA JOSÉ FIGUERA LEÓN', cuenta: '0134031230123456789', cuenta_real: cuentaFicticia('0134', '0312', '30', '1234567890') },
    { k: 'mendez', tipo_doc: 'V', documento: '123456789', documento_real: '12345678', nombre: 'CARLOS EDUARDO MÉNDEZ RIVAS', cuenta: cuentaFicticia('0105', '0045', '11', '0045123987') },
    { k: 'rondon', tipo_doc: 'V', documento: '9876543', nombre: 'LUIS ALBERTO RONDÓN', cuenta: cuentaFicticia('0191', '0077', '21', '2100456321') },
    { k: 'redes', tipo_doc: 'J', documento: '412345672', nombre: 'TECNOLOGÍA Y REDES GUANIPA, C.A.', cuenta: cuentaFicticia('0172', '0194', '81', '9400112233') },
    { k: 'tigre', tipo_doc: 'J', documento: '298765437', nombre: 'TRANSPORTE Y SERVICIOS EL TIGRE, C.A.', cuenta: cuentaFicticia('0108', '0360', '11', '0100654987') },
    { k: 'fundacion', tipo_doc: 'J', documento: '312345675', nombre: 'FUNDACIÓN DEPORTIVA GUANIPA', cuenta: cuentaFicticia('0999', '0102', '33', '0000987654'), cuenta_real: cuentaFicticia('0102', '0412', '33', '0000987654') },
    { k: 'oriente', tipo_doc: 'J', documento: '50123456', documento_real: '501234566', nombre: 'SUMINISTROS ORIENTE 2020, C.A.', cuenta: cuentaFicticia('0163', '0220', '14', '2200778899') },
    { k: 'salazar', tipo_doc: 'E', documento: '81234567', nombre: 'ANA KARINA SALAZAR', cuenta: cuentaFicticia('0175', '0301', '50', '0071234560') },
    { k: 'palma', tipo_doc: 'V', documento: '12345', nombre: 'JOSÉ GREGORIO PALMA', cuenta: cuentaFicticia('0102', '0456', '78', '0011223344') },
    { k: 'aguaclara', tipo_doc: 'J', documento: '297654321', nombre: 'COOPERATIVA AGUA CLARA, R.L.', cuenta: '011401230456789012345' },
    { k: 'cedeno', tipo_doc: 'V', documento: '18765432', nombre: 'ROSA ELENA CEDEÑO', cuenta: cuentaFicticia('0102', '0789', '01', '0055667788') }
  ];
}

/** Diez pagos repartidos en los dos meses anteriores al actual, de categorías distintas, sin OP generada. */
function pagosFicticios(hoy) {
  const mes = (desplazamiento, dia) => {
    const f = new Date(Date.UTC(Number(hoy.substring(0, 4)), Number(hoy.substring(5, 7)) - 1 + desplazamiento, dia, 12));
    const semana = f.getUTCDay();
    if (semana === 6) f.setUTCDate(f.getUTCDate() + 2);
    if (semana === 0) f.setUTCDate(f.getUTCDate() + 1);
    return f.toISOString().substring(0, 10);
  };
  return [
    { k: 'pinos', fecha: mes(-2, 2), monto: 245780, categoria: 'Suministros', descripcion: 'ADQUISICIÓN DE MATERIALES DE OFICINA PARA LA DIRECCIÓN DE ADMINISTRACIÓN' },
    { k: 'figuera', fecha: mes(-2, 7), monto: 32000, categoria: 'Ayudas Económicas', descripcion: 'AYUDA ECONÓMICA PARA TRATAMIENTO MÉDICO' },
    { k: 'nomina', fecha: mes(-2, 14), monto: 4123805.55, categoria: CATEGORIA_NOMINA, descripcion: 'PAGO DE NÓMINA PRIMERA QUINCENA' },
    { k: 'mendez', fecha: mes(-2, 17), monto: 98000, categoria: 'Servicios Profesionales', descripcion: 'ASESORÍA TÉCNICA EN LEVANTAMIENTO TOPOGRÁFICO DEL SECTOR LAS MERCEDES' },
    { k: 'rondon', fecha: mes(-2, 24), monto: 11500, categoria: 'Viáticos, Transporte y Representación', descripcion: 'VIÁTICOS POR TRASLADO A BARCELONA PARA GESTIONES ANTE LA GOBERNACIÓN' },
    { k: 'redes', fecha: mes(-1, 2), monto: 1269000, categoria: 'Tecnología', descripcion: 'ADQUISICIÓN DE DOS (2) EQUIPOS DE COMPUTACIÓN PARA HACIENDA MUNICIPAL' },
    { k: 'tigre', fecha: mes(-1, 8), monto: 2543000, categoria: 'Servicios Públicos, Infraestructura y Obras', descripcion: 'SERVICIO DE BACHEO EN LA CALLE BOLÍVAR' },
    { k: 'fundacion', fecha: mes(-1, 15), monto: 120000, categoria: 'Subvenciones', descripcion: 'SUBVENCIÓN PARA LOS JUEGOS DEPORTIVOS MUNICIPALES' },
    { k: 'oriente', fecha: mes(-1, 21), monto: 76400, categoria: 'Comunicación, Publicidad y Logística', descripcion: 'IMPRESIÓN DE MATERIAL INFORMATIVO DE LA JORNADA DE CEDULACIÓN' },
    { k: 'salazar', fecha: mes(-1, 27), monto: 155000, categoria: 'Honorarios Profesionales', descripcion: 'HONORARIOS POR ELABORACIÓN DEL PROYECTO DE ALUMBRADO PÚBLICO' }
  ];
}

/** Texto de conciliación de ejemplo (mes actual) para practicar la importación. */
function conciliacionFicticia(hoy) {
  const dia = (d) => {
    const f = new Date(Date.UTC(Number(hoy.substring(0, 4)), Number(hoy.substring(5, 7)) - 1, d, 12));
    return fechaVE(f.toISOString().substring(0, 10));
  };
  return [
    'Fecha;Referencia;Descripción;Débito;Crédito',
    `${dia(2)};PR-90001;PAGO A PROVEEDORES BDV J040123456 LOTE 00500101;198.250,00;`,
    `${dia(3)};PR-90002;PAGO A PROVEEDORES OTROS BANCOS 0172 J412345672;311.400,00;`,
    `${dia(5)};PR-90003;PAGO DE NOMINA;4.250.118,20;`,
    `${dia(6)};PR-90004;PAGO A PROVEEDORES BDV V001876543 LOTE 00500102;24.000,00;`,
    `${dia(6)};PR-90005;PAGO A PROVEEDORES OTROS BANCOS 0134 J305556660;67.800,00;`,
    `${dia(6)};;TRANSFERENCIA RECIBIDA;;150.000,00`
  ].join('\n');
}

function sembrarDatosFicticios(quien) {
  const hoy = hoyISO();
  const categorias = (config.obtener('categorias') || []).map((c) => c.nombre);
  const categoriaValida = (c) => (categorias.indexOf(c) > -1 ? c : '');
  const fichas = beneficiariosFicticios();
  const registros = db.insertarLote('Beneficiarios', fichas.map((b) => {
    const cuenta = soloDigitos(b.cuenta);
    return {
      tipo_doc: b.tipo_doc, documento: b.documento, nombre: b.nombre,
      cuenta: cuenta.length === 20 ? formatearCuenta(cuenta) : cuenta,
      banco_codigo: codigoBanco(cuenta), banco: nombreBanco(cuenta), estado_cuenta: estadoCuenta(cuenta),
      alias: '', activo: true, notas: 'DATO FICTICIO DEL ENTORNO DE PRUEBAS'
    };
  }), quien);
  const porClave = {};
  fichas.forEach((b, i) => { porClave[b.k] = { ficha: b, registro: registros[i] }; });
  const nombreNomina = config.obtener('beneficiario_nomina') || 'PAGO DE NÓMINA';

  const pagos = pagosFicticios(hoy).map((p, i) => {
    const ben = porClave[p.k];
    const cuenta = ben ? soloDigitos(ben.ficha.cuenta_real || ben.ficha.cuenta) : '';
    const base = {
      numero: PRIMER_NUMERO_PRUEBAS + i, fecha: p.fecha, monto: p.monto,
      beneficiario_id: ben ? ben.registro.id : '',
      beneficiario: ben ? ben.ficha.nombre : nombreNomina,
      tipo_doc: ben ? ben.ficha.tipo_doc : '',
      documento: ben ? (ben.ficha.documento_real || ben.ficha.documento) : '',
      categoria: categoriaValida(p.categoria), descripcion: p.descripcion, cuenta,
      estado: ESTADO_ACTIVA, origen: 'CONCILIACION', referencia_banco: `PRUEBA-${String(i + 1).padStart(3, '0')}`,
      op_generada: false, op_version: 0
    };
    return Object.assign(base, camposCalculadosPago(base));
  });
  db.insertarLote('Pagos', pagos, quien);
  return { beneficiarios: registros.length, pagos: pagos.length, con_errores: registros.filter((b) => problemasBeneficiario(b).length).length };
}

/* ---------- Gestión del entorno ---------- */

function propiedadesEntorno() {
  const props = PropertiesService.getScriptProperties();
  let info = null;
  try { info = JSON.parse(props.getProperty('PRUEBAS_INFO') || 'null'); } catch (e) { info = null; }
  return { props, idPruebas: props.getProperty('DB_ID_PRUEBAS') || '', info };
}

function conteosEntorno(nombre) {
  const anterior = db.entorno();
  db.usarEntorno(nombre);
  try {
    return {
      pagos: db.leer('Pagos').length,
      beneficiarios: db.leer('Beneficiarios').length,
      ordenes_pago: db.leer('Pagos').filter((p) => p.op_generada === true).length,
      ordenes_compra_servicio: db.leer('OrdenesCompra').length
    };
  } finally {
    db.usarEntorno(anterior);
  }
}

function estadoEntorno() {
  const { idPruebas, info } = propiedadesEntorno();
  const activo = db.entorno();
  return {
    activo,
    existe_pruebas: !!idPruebas,
    pruebas: idPruebas ? Object.assign({ url: `https://docs.google.com/spreadsheets/d/${idPruebas}/edit` }, info || {}, { conteos: conteosEntorno(ENTORNO_PRUEBAS) }) : null,
    produccion: { conteos: conteosEntorno(ENTORNO_PRODUCCION) }
  };
}

function auditarEnProduccion(usuario, accion, detalle) {
  const anterior = db.entorno();
  db.usarEntorno(ENTORNO_PRODUCCION);
  try { auditar(usuario, 'ENTORNO', accion, '', detalle); } finally { db.usarEntorno(anterior); }
}

function enviarAPapelera(id) {
  if (!id) return;
  try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { console.warn('No se pudo enviar a la papelera el libro de pruebas: ' + e.message); }
}

/** Crea (o reinicia) el entorno de pruebas con datos ficticios y lo deja activo. */
function crearEntornoPruebas(usuario, copiarReales) {
  return db.conBloqueo(() => {
    const { props, idPruebas } = propiedadesEntorno();
    db.usarEntorno(ENTORNO_PRODUCCION);
    const configProduccion = db.leer('Config').map((r) => ({ clave: r.clave, valor: r.valor, descripcion: r.descripcion }));
    // Copia de los beneficiarios reales: permite practicar con conciliaciones reales y ver las sugerencias.
    const campos = ESQUEMA.Beneficiarios.map((c) => c[0]);
    const copiaBeneficiarios = copiarReales ? db.leer('Beneficiarios').map((b) => {
      const r = {};
      campos.forEach((k) => { if (b[k] !== undefined) r[k] = b[k]; });
      return r;
    }) : [];

    const libro = SpreadsheetApp.create(NOMBRE_LIBRO_PRUEBAS);
    DriveApp.getFileById(libro.getId()).moveTo(subcarpeta(carpetaRaiz(), CARPETA_PRUEBAS));
    db.usarLibro(libro, ENTORNO_PRUEBAS);
    props.setProperty('DB_ID_PRUEBAS', libro.getId());
    db.usarEntorno(ENTORNO_PRUEBAS);
    db.prepararTablas();
    ['Hoja 1', 'Sheet1'].forEach((n) => { const h = libro.getSheetByName(n); if (h && libro.getSheets().length > 1) libro.deleteSheet(h); });

    const configPruebas = configProduccion.map((r) => {
      if (r.clave !== 'correlativos') return r;
      return Object.assign({}, r, { valor: Object.assign({ oc: 1, os: 1 }, r.valor, { op: PRIMER_NUMERO_PRUEBAS + pagosFicticios(hoyISO()).length }) });
    });
    if (!configPruebas.some((r) => r.clave === 'correlativos')) {
      configPruebas.push({ clave: 'correlativos', valor: { op: PRIMER_NUMERO_PRUEBAS + 10, oc: 1, os: 1 }, descripcion: CONFIG_BASE.correlativos.descripcion });
    }
    db.insertarLote('Config', configPruebas, usuario.email);
    config.invalidar();
    const sembrado = sembrarDatosFicticios(usuario.email);
    if (copiaBeneficiarios.length) db.insertarLote('Beneficiarios', copiaBeneficiarios, usuario.email);
    sembrado.beneficiarios_reales = copiaBeneficiarios.length;
    auditar(usuario, 'ENTORNO', 'CREAR_PRUEBAS', libro.getId(), sembrado);

    enviarAPapelera(idPruebas);
    const info = { creado_en: ahoraISO(), creado_por: usuario.email };
    props.setProperty('PRUEBAS_INFO', JSON.stringify(info));
    props.setProperty('ENTORNO', ENTORNO_PRUEBAS);
    auditarEnProduccion(usuario, idPruebas ? 'REINICIAR_PRUEBAS' : 'CREAR_PRUEBAS', Object.assign({ libro: libro.getId(), anterior: idPruebas || null }, sembrado));
    return Object.assign({ entorno: ENTORNO_PRUEBAS, url: `https://docs.google.com/spreadsheets/d/${libro.getId()}/edit` }, sembrado);
  });
}

function cambiarEntorno(destino, usuario) {
  const { props, idPruebas } = propiedadesEntorno();
  if (destino === ENTORNO_PRUEBAS && !idPruebas) throw new ErrorApp('Primero cree el entorno de pruebas.', 'SIN_ENTORNO');
  props.setProperty('ENTORNO', destino === ENTORNO_PRUEBAS ? ENTORNO_PRUEBAS : ENTORNO_PRODUCCION);
  db.usarEntorno(destino);
  config.invalidar();
  auditarEnProduccion(usuario, 'CAMBIAR', { destino });
  return { entorno: db.entorno() };
}

/**
 * Termina las pruebas: el libro de pruebas va a la papelera de Drive (recuperable 30 días)
 * y el sistema queda trabajando con la base real. La base de producción no se toca.
 */
function eliminarEntornoPruebas(usuario) {
  return db.conBloqueo(() => {
    const { props, idPruebas } = propiedadesEntorno();
    if (!idPruebas) throw new ErrorApp('No hay entorno de pruebas que eliminar.', 'SIN_ENTORNO');
    const conteos = conteosEntorno(ENTORNO_PRUEBAS);
    props.setProperty('ENTORNO', ENTORNO_PRODUCCION);
    props.deleteProperty('DB_ID_PRUEBAS');
    props.deleteProperty('PRUEBAS_INFO');
    db.usarEntorno(ENTORNO_PRODUCCION);
    config.invalidar();
    enviarAPapelera(idPruebas);
    auditarEnProduccion(usuario, 'ELIMINAR_PRUEBAS', { libro: idPruebas, conteos });
    return { entorno: ENTORNO_PRODUCCION, produccion: conteosEntorno(ENTORNO_PRODUCCION) };
  });
}

/* ---------- API ---------- */

function entornoEstadoApi() {
  return estadoEntorno();
}

function entornoCrearApi(datos, usuario) {
  if (datos.confirmacion !== 'PRUEBAS') throw new ErrorApp('Escriba PRUEBAS para confirmar.', 'VALIDACION');
  return crearEntornoPruebas(usuario, datos.copiar_beneficiarios !== false);
}

function entornoCambiarApi(datos, usuario) {
  return cambiarEntorno(datos.destino, usuario);
}

function entornoEliminarApi(datos, usuario) {
  if (datos.confirmacion !== 'REALES') throw new ErrorApp('Escriba REALES para confirmar.', 'VALIDACION');
  return eliminarEntornoPruebas(usuario);
}

function conciliacionEjemplo() {
  if (db.entorno() !== ENTORNO_PRUEBAS) throw new ErrorApp('El ejemplo solo está disponible en el entorno de pruebas.', 'ENTORNO');
  return { texto: conciliacionFicticia(hoyISO()) };
}


/* ===================== 24_Accesos.gs ===================== */
/**
 * Módulo: Solicitudes de acceso. Quien entra por primera vez con una cuenta de Google queda registrado
 * como solicitud pendiente y se avisa por correo al administrador, que la aprueba (con rol) o la rechaza.
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.0.8-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

const URL_WEB = 'https://ambgdtic.github.io/ordenes/';
const HORAS_ENTRE_AVISOS = 24;
const ESTADO_SOLICITUD = { PENDIENTE: 'PENDIENTE', APROBADA: 'APROBADA', RECHAZADA: 'RECHAZADA' };

/** Correo que recibe las solicitudes: el configurado o, si no hay, la cuenta dueña del sistema. */
function correoAdministrador() {
  const configurado = String(config.obtener('correo_solicitudes') || '').trim();
  return configurado || String(Session.getEffectiveUser().getEmail() || '');
}

function solicitudesPendientes() {
  return db.leer('SolicitudesAcceso').filter((s) => s.estado === ESTADO_SOLICITUD.PENDIENTE);
}

function horasDesde(iso) {
  return iso ? (Date.now() - new Date(iso).getTime()) / 36e5 : Infinity;
}

/** Registra (o actualiza) la solicitud y avisa por correo como máximo una vez cada 24 horas. */
function registrarSolicitudAcceso(email, nombre) {
  return db.conBloqueo(() => {
    const previa = db.primero('SolicitudesAcceso', (s) => s.email === email && s.estado !== ESTADO_SOLICITUD.APROBADA);
    if (previa && previa.estado === ESTADO_SOLICITUD.RECHAZADA) {
      return {
        estado: previa.estado, codigo: 'ACCESO_RECHAZADO',
        mensaje: `La solicitud de acceso de ${email} fue rechazada${previa.motivo ? ': ' + previa.motivo : ''}. Si cree que es un error, comuníquese con la Dirección de Tecnologías de la Información.`
      };
    }
    let solicitud = previa;
    if (solicitud) {
      db.actualizar('SolicitudesAcceso', solicitud.id, { ultimo_intento: ahoraISO(), intentos: (Number(solicitud.intentos) || 0) + 1, nombre: solicitud.nombre || nombre }, 'sistema');
    } else {
      solicitud = db.insertar('SolicitudesAcceso', {
        email, nombre, estado: ESTADO_SOLICITUD.PENDIENTE, solicitado_en: ahoraISO(), ultimo_intento: ahoraISO(), intentos: 1
      }, 'sistema');
      auditar({ email }, 'ACCESOS', 'SOLICITAR', solicitud.id, { email, nombre });
    }
    if (horasDesde(solicitud.notificado_en) >= HORAS_ENTRE_AVISOS) notificarSolicitud(solicitud, nombre);
    return {
      estado: ESTADO_SOLICITUD.PENDIENTE, codigo: 'SOLICITUD_ENVIADA',
      mensaje: `Su cuenta ${email} todavía no tiene acceso. Se envió la solicitud a la Dirección de Tecnologías de la Información; podrá entrar en cuanto la aprueben.`
    };
  });
}

function notificarSolicitud(solicitud, nombre) {
  const destino = correoAdministrador();
  if (!destino) return;
  const quien = solicitud.nombre || nombre || solicitud.email;
  const enlace = URL_WEB + '#/admin?tab=usuarios';
  try {
    if (MailApp.getRemainingDailyQuota() < 5) throw new Error('Cuota diaria de correo agotada');
    MailApp.sendEmail({
      to: destino,
      subject: `[ERP Guanipa] Solicitud de acceso: ${quien}`,
      name: 'ERP Alcaldía de Guanipa',
      htmlBody: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#1f2937">
        <p><strong>${escaparHtml(quien)}</strong> (${escaparHtml(solicitud.email)}) intentó entrar al sistema de Órdenes y no tiene acceso.</p>
        <p>Fecha: ${escaparHtml(fechaVE(String(solicitud.solicitado_en).substring(0, 10)))}${db.entorno() === ENTORNO_PRUEBAS ? ' · el sistema está en el entorno de pruebas' : ''}</p>
        <p><a href="${enlace}" style="background:#1f5f4a;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;display:inline-block">Revisar la solicitud</a></p>
        <p style="color:#6b7280;font-size:12px">Apruébela en Administración › Usuarios eligiendo su rol, o recházela. Recuerde: solo cuentas institucionales por dirección.<br>ERP Alcaldía de Guanipa · © Soluciones AFFINITY</p></div>`,
      body: `${quien} (${solicitud.email}) solicita acceso al sistema de Órdenes. Revísela en ${enlace}`
    });
    db.actualizar('SolicitudesAcceso', solicitud.id, { notificado_en: ahoraISO(), error_notificacion: '' }, 'sistema');
  } catch (e) {
    // Sin permiso de correo o sin cuota: la solicitud queda registrada y se ve en Administración.
    console.error('No se pudo enviar el aviso de solicitud de acceso: ' + e.message);
    db.actualizar('SolicitudesAcceso', solicitud.id, { error_notificacion: textoSeguro(e.message, 300) }, 'sistema');
  }
}

/* ---------- API ---------- */

function adminSolicitudes() {
  return db.leer('SolicitudesAcceso').map(db.limpiar)
    .sort((a, b) => (a.estado === b.estado ? (a.solicitado_en < b.solicitado_en ? 1 : -1) : (a.estado === ESTADO_SOLICITUD.PENDIENTE ? -1 : 1)))
    .slice(0, 100);
}

function adminResolverSolicitud(datos, usuario) {
  const s = db.porId('SolicitudesAcceso', datos.id);
  if (!s) throw new ErrorApp('No se encontró la solicitud.', 'NO_ENCONTRADO');
  if (s.estado !== ESTADO_SOLICITUD.PENDIENTE) throw new ErrorApp('Esa solicitud ya fue resuelta.', 'ESTADO');
  if (datos.aprobar) {
    const creado = adminGuardarUsuario({ email: s.email, nombre: datos.nombre || s.nombre || s.email.split('@')[0], rol: datos.rol, direccion: datos.direccion, activo: true }, usuario);
    db.actualizar('SolicitudesAcceso', s.id, { estado: ESTADO_SOLICITUD.APROBADA, resuelto_por: usuario.email, resuelto_en: ahoraISO(), rol_asignado: datos.rol }, usuario.email);
    auditar(usuario, 'ACCESOS', 'APROBAR', s.id, { email: s.email, rol: datos.rol });
    return { estado: ESTADO_SOLICITUD.APROBADA, usuario: creado };
  }
  const motivo = textoSeguro(datos.motivo, 300);
  if (motivo.length < 5) throw new ErrorApp('Indique el motivo del rechazo (mínimo 5 caracteres).', 'VALIDACION');
  db.actualizar('SolicitudesAcceso', s.id, { estado: ESTADO_SOLICITUD.RECHAZADA, resuelto_por: usuario.email, resuelto_en: ahoraISO(), motivo }, usuario.email);
  auditar(usuario, 'ACCESOS', 'RECHAZAR', s.id, { email: s.email, motivo });
  return { estado: ESTADO_SOLICITUD.RECHAZADA };
}


/* ===================== 25_EmisionLote.gs ===================== */
/**
 * Módulo: Emisión de órdenes en lote
 * Sistema: ERP Alcaldía de Guanipa · Módulo de Órdenes
 * Versión: 1.1.0-beta
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

function emitirLoteOrdenes(datos, usuario, esPago) {
  const ids = datos.ids;
  if (!Array.isArray(ids) || !ids.length || ids.length > 10 ||
      ids.some((id) => typeof id !== 'string' || !id.trim() || id.length > 100)) {
    throw new ErrorApp('Seleccione entre 1 y 10 órdenes por solicitud.', 'VALIDACION');
  }
  const tabla = esPago ? 'Pagos' : 'OrdenesCompra';
  return db.conBloqueo(() => {
    db.olvidar(tabla);
    const emitidas = [];
    const omitidas = [];
    for (const id of new Set(ids)) {
      let nombre = id;
      try {
        const orden = db.porId(tabla, id);
        if (!orden) throw new ErrorApp('No se encontró la orden.', 'NO_ENCONTRADO');
        nombre = (esPago ? 'OP' : orden.tipo) + (orden.numero ? ' ' + orden.numero : ' sin número');
        if (orden.partes > 1) nombre += ` (parte ${orden.parte} de ${orden.partes})`;
        if (orden.estado === ESTADO_ANULADA) throw new ErrorApp('La orden está anulada.', 'ESTADO');
        const html = imprimirOrdenLote(orden, usuario, esPago);
        emitidas.push({ id, nombre, html });
      } catch (error) {
        if (!(error instanceof ErrorApp)) console.error('No se pudo emitir la orden ' + id, String(error));
        omitidas.push({
          id, nombre,
          motivo: error instanceof ErrorApp ? error.message : 'No se pudo generar el documento. Intente de nuevo.'
        });
      }
    }
    return { emitidas, omitidas };
  });
}

function imprimirOrdenLote(orden, usuario, esPago) {
  if (esPago) {
    verificarAnticiposGuardadosOP(orden);
    const problema = problemaCuadreOP(orden.op_calculo, orden.monto);
    if (problema) throw new ErrorApp(problema, 'DESCUADRE');
    if (!orden.op_generada) {
      if (!esBorradorOP(orden)) throw new ErrorApp('Guarde primero el borrador de la orden.', 'ESTADO');
      return generarPdfOP(orden, usuario).html;
    }
  } else if (!orden.pdf_url) {
    return generarPdfOC(orden, usuario).html;
  }

  // Solo reutiliza una emisión si la impresión coincide con el documento que se guardó.
  const huella = esPago ? orden.op_pdf_huella : orden.pdf_huella;
  if (huella) {
    const html = esPago ? plantillaOrdenPago(datosPlantillaOP(orden)) : plantillaOrdenCompra(datosPlantillaOC(orden));
    if (hashTexto(html) === huella) return html;
  }
  throw new ErrorApp('La orden ya fue emitida. Abra el documento guardado o regenérelo desde su orden.', 'ESTADO');
}


/* ===================== 26_Permisos.gs ===================== */
/** Vistas reducidas que excluyen datos personales, bancarios y enlaces a expedientes. */

function pagoReducido(pago, verImporte) {
  const resumen = {
    id: pago.id, numero: pago.numero, fecha: pago.fecha, beneficiario: pago.beneficiario,
    estado: pago.estado, estado_datos: pago.estado_datos, op_generada: pago.op_generada === true,
    op_borrador: esBorradorOP(pago)
  };
  if (verImporte) Object.assign(resumen, { monto: pago.monto, monto_usd: pago.monto_usd, categoria: pago.categoria });
  return resumen;
}

function ordenEmitidaParaImpresion(orden) {
  return orden.estado !== ESTADO_ANULADA && Boolean(orden.pdf_huella && orden.pdf_url);
}

function ordenReducida(orden, usuario) {
  const resumen = {
    id: orden.id, tipo: orden.tipo, numero: orden.numero || null, fecha: orden.fecha || '',
    registrada_en: orden.creado_en, beneficiario: orden.beneficiario, unidad_solicitante: orden.unidad_solicitante,
    estado: orden.estado, impresion_permitida: tienePermiso(usuario, 'oc.imprimir') && ordenEmitidaParaImpresion(orden)
  };
  if (tienePermiso(usuario, 'panel.ver')) {
    Object.assign(resumen, { total_final: orden.total_final, monto_divisa: orden.monto_divisa });
  }
  return resumen;
}

function beneficiarioReducido(beneficiario) {
  return { id: beneficiario.id, nombre: beneficiario.nombre };
}

function beneficiariosPorNombre(texto) {
  return db.leer('Beneficiarios')
    .filter((b) => b.activo !== false && normalizarTexto(b.nombre).includes(texto))
    .sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'))
    .map(beneficiarioReducido);
}

function configuracionSegunPerfil(datos, usuario) {
  const lista = adminConfig();
  if (tienePermiso(usuario, 'admin')) return lista;
  return lista.filter((entrada) => entrada.clave !== 'correo_solicitudes').map((entrada) => entrada.clave === 'cuenta_debito'
    ? { ...entrada, valor: { ...entrada.valor, numero: '' } }
    : entrada);
}

function celdaExportacionOrdenes(valor) {
  if (typeof valor === 'number') return String(valor).replace('.', ',');
  let texto = valor == null ? '' : String(valor);
  // La aplicación de hojas de cálculo debe leer estos contenidos como texto.
  if (/^[\s\u200b-\u200f\ufeff]*[=+@-]/u.test(texto) || /^[\t\r\n]/u.test(texto)) texto = "'" + texto;
  return '"' + texto.replace(/"/g, '""') + '"';
}

function ordenesExportar(datos) {
  const tipo = datos.tipo;
  if (!['OP', 'OC', 'OS'].includes(tipo)) throw new ErrorApp('Seleccione OP, OC u OS para exportar.', 'VALIDACION');
  const pagos = tipo === 'OP';
  const filas = pagos
    ? filtrarPagos(datos).sort(comparadorListadoOrdenes(datos, (a, b) => (b.numero || 0) - (a.numero || 0)))
    : filtrarOrdenesCompra({ ...datos, tipo: tipo === 'OC' ? 'COMPRA' : 'SERVICIO' });
  const encabezados = ['N.º de orden', 'Fecha', 'Beneficiario', 'Estado', 'Monto (Bs.)', 'Monto (USD)',
    ...(pagos ? ['Categoría', 'Descripción', 'Estado documental', 'Orden emitida'] : ['Unidad solicitante', 'Concepto', 'Fecha de registro'])];
  const registros = filas.map((orden) => [orden.numero, orden.fecha, orden.beneficiario, orden.estado,
    ...(pagos
      ? [orden.monto, orden.monto_usd, orden.categoria, orden.descripcion, orden.estado_datos, orden.op_generada ? 'Sí' : 'No']
      : [orden.total_final, orden.monto_divisa, orden.unidad_solicitante, orden.concepto, orden.creado_en])]);
  const csv = [encabezados, ...registros].map((fila) => fila.map(celdaExportacionOrdenes).join(';')).join('\r\n');
  return { nombre: `Ordenes-${tipo}-${hoyISO()}.csv`, csv: '\ufeff' + csv };
}


/* ===================== 27_Anticipos.gs ===================== */
/**
 * Vínculos de anticipos por proveedor. El borrador final reserva cada anticipo.
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

function anticiposGuardadosOP(pago) {
  return pago.op_calculo?.anticipos_aplicados || [];
}

function mismoProveedorOP(a, b) {
  if (a.beneficiario_id && b.beneficiario_id) return a.beneficiario_id === b.beneficiario_id;
  return Boolean(a.tipo_doc && a.documento && b.tipo_doc && b.documento &&
    normalizarTipoDoc(a.tipo_doc) === normalizarTipoDoc(b.tipo_doc) &&
    normalizarDocumento(a.tipo_doc, a.documento) === normalizarDocumento(b.tipo_doc, b.documento));
}

function buscarFinalDeAnticipoOP(id, pagos, soloEmitidas) {
  return pagos.find((pago) => (pago.op_generada === true || (!soloEmitidas && pago.estado !== ESTADO_ANULADA)) &&
    anticiposGuardadosOP(pago).some((anticipo) => anticipo.id === id));
}

function anticiposDisponiblesOP(pago, pagos) {
  const reservados = new Set(pagos.filter((final) => final.id !== pago.id &&
    (final.estado !== ESTADO_ANULADA || final.op_generada === true))
    .flatMap((final) => anticiposGuardadosOP(final).map((anticipo) => anticipo.id)));
  return pagos.filter((origen) => origen.id !== pago.id && origen.estado !== ESTADO_ANULADA &&
    origen.op_calculo?.monto_anticipo > 0 && mismoProveedorOP(pago, origen) && !reservados.has(origen.id))
    .map((origen) => ({
      id: origen.id, numero: origen.numero, fecha: origen.fecha,
      monto: redondear2(origen.op_calculo.monto_anticipo), emitida: origen.op_generada === true
    }));
}

function opAnticipos(datos) {
  const pagos = db.leer('Pagos');
  const pago = pagos.find((fila) => fila.id === datos.id);
  if (!pago) throw new ErrorApp('No se encontró la OP final.', 'NO_ENCONTRADO');
  if (pago.estado === ESTADO_ANULADA) return { anticipos: [] };
  const anticipos = anticiposDisponiblesOP(pago, pagos);
  anticipos.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)) || b.numero - a.numero);
  return { anticipos };
}

function resolverAnticiposOP(pago, datos) {
  const guardados = anticiposGuardadosOP(pago);
  const ids = datos.anticipo_ids === undefined ? guardados.map((a) => a.id) : datos.anticipo_ids;
  if (!Array.isArray(ids) || ids.length > 100 || ids.some((id) => typeof id !== 'string' || !id || id.length > 100) ||
      new Set(ids).size !== ids.length) {
    throw new ErrorApp('Seleccione anticipos distintos y válidos.', 'VALIDACION');
  }
  if (pago.op_generada === true && guardados.length &&
      (ids.length !== guardados.length || guardados.some((a) => !ids.includes(a.id)))) {
    throw new ErrorApp('Los anticipos de una OP final emitida se conservan para mantener su historial.', 'ESTADO');
  }
  if (!ids.length) return [];
  const disponibles = new Map(anticiposDisponiblesOP(pago, db.leer('Pagos')).map((a) => [a.id, a]));
  const revisados = datos.anticipos_revision;
  if (revisados !== undefined && (!Array.isArray(revisados) || revisados.length !== ids.length ||
      revisados.some((a) => !a || !ids.includes(a.id) || typeof a.monto !== 'number' || !Number.isFinite(a.monto)) ||
      new Set(revisados.map((a) => a.id)).size !== ids.length)) {
    throw new ErrorApp('Revise los importes de los anticipos seleccionados.', 'VALIDACION');
  }
  const referencias = new Map((revisados || guardados).map((a) => [a.id, a.monto]));
  return ids.map((id) => {
    const actual = disponibles.get(id);
    if (!actual) {
      throw new ErrorApp('Un anticipo seleccionado ya no está disponible para esta OP. Revise los vínculos.', 'ESTADO');
    }
    if (referencias.has(id) && referencias.get(id) !== actual.monto) {
      throw new ErrorApp(`El anticipo OP ${actual.numero} cambió de importe. Revíselo antes de continuar.`, 'ESTADO');
    }
    return actual;
  });
}

function verificarAnticiposGuardadosOP(pago) {
  if (anticiposGuardadosOP(pago).length) resolverAnticiposOP(pago, {});
}

function descontarAnticiposOP(calculo, anticipos, montoPagado) {
  if (!anticipos.length) return calculo;
  if (calculo.monto_anticipo != null || !calculo.tiene_factura || calculo.monto_empresa == null) {
    throw new ErrorApp('Indique primero el neto antes de anticipos en la OP final.', 'VALIDACION');
  }
  const centimos = anticipos.reduce((suma, a) => suma + Math.round(a.monto * 100), 0);
  const antes = Math.round(calculo.monto_empresa * 100);
  if (!Number.isSafeInteger(centimos) || !Number.isSafeInteger(antes) || antes < centimos) {
    throw new ErrorApp('La suma de anticipos no puede exceder el neto antes de anticipos.', 'VALIDACION');
  }
  const saldo = (antes - centimos) / 100;
  return Object.assign(calculo, {
    anticipos_aplicados: anticipos,
    monto_antes_anticipos: calculo.monto_empresa,
    total_anticipos: centimos / 100,
    total_deducciones: redondear2((calculo.total_retenciones || 0) + centimos / 100),
    monto_empresa: saldo,
    diferencia: redondear2(montoPagado - saldo)
  });
}


/* ===================== 28_ReversionConciliacion.gs ===================== */
/**
 * Reversión de conciliaciones por período, exclusiva de Superadmin.
 * Conserva el respaldo, las constancias de importación y los documentos emitidos.
 * © 2026 Soluciones AFFINITY. Todos los derechos reservados.
 */

function periodoReversionConciliacion(datos) {
  const anio = Number(datos.anio);
  const mes = Number(datos.mes);
  if (!Number.isInteger(anio) || anio < 1900 || anio > 9999 || !Number.isInteger(mes) || mes < 1 || mes > 12) {
    throw new ErrorApp('Seleccione un año y mes válidos.', 'VALIDACION');
  }
  return { anio, mes, periodo: `${anio}-${String(mes).padStart(2, '0')}` };
}

function reversionPendienteConciliacion() {
  return db.leerExistente('ReversionesConciliacion').find((r) => r.estado === 'PENDIENTE') || null;
}

function exigirSinReversionPendiente() {
  const pendiente = reversionPendienteConciliacion();
  if (pendiente) throw new ErrorApp(`Finalice la reversión de ${pendiente.periodo} antes de modificar pagos o importar nuevamente.`, 'ESTADO');
}

function pagosImportadosDelPeriodo(pagos, periodo) {
  return pagos.filter((p) => p.origen === 'CONCILIACION' && String(p.fecha).startsWith(periodo + '-'));
}

function estadoReversionConciliacion(datos) {
  const periodo = periodoReversionConciliacion(datos);
  db.olvidar('Pagos');
  db.olvidar('Config');
  config.invalidar();
  const pagos = db.leer('Pagos');
  const pendiente = reversionPendienteConciliacion();
  const continuar = pendiente && pendiente.periodo === periodo.periodo ? pendiente : null;
  const originales = continuar
    ? pagosImportadosDelPeriodo(db.leerRespaldo('Pagos', continuar.respaldo.archivo), periodo.periodo)
    : pagosImportadosDelPeriodo(pagos, periodo.periodo);
  const ids = new Set(originales.map((p) => p.id));
  const actuales = pagos.filter((p) => ids.has(p.id));
  const restantes = pagos.filter((p) => !ids.has(p.id));
  const numerosOriginales = originales.map((p) => Number(p.numero)).filter((n) => Number.isSafeInteger(n) && n > 0);
  const minimo = numerosOriginales.length ? Math.min(...numerosOriginales) : 0;
  const maximo = numerosOriginales.length ? Math.max(...numerosOriginales) : 0;
  const correlativoActual = Number(config.obtener('correlativos')?.op) || 1;
  const maximoRestante = restantes.reduce((max, p) => Math.max(max, Number(p.numero) || 0), 0);
  const siguiente = originales.length ? Math.max(maximoRestante + 1, minimo || 1) : correlativoActual;
  const bloqueos = [];
  if (pendiente && !continuar) bloqueos.push(`Hay una reversión pendiente de ${pendiente.periodo}. Finalícela primero.`);
  const referencias = restantes.filter((p) => anticiposGuardadosOP(p).some((a) => ids.has(a.id)));
  if (referencias.length) bloqueos.push(`OP que conservan anticipos del período: ${referencias.map((p) => p.numero || p.id).join(', ')}.`);
  const respaldados = new Map(originales.map((p) => [p.id, JSON.stringify(db.limpiar(p))]));
  if (continuar && actuales.some((p) => JSON.stringify(db.limpiar(p)) !== respaldados.get(p.id))) {
    bloqueos.push('Hay registros pendientes que cambiaron desde el respaldo. Revise esos pagos antes de continuar.');
  }
  const numeroPosterior = minimo && maximoRestante >= minimo;
  const aviso = numeroPosterior
    ? 'Hay órdenes conservadas con números posteriores al inicio del período. Se respetan esos correlativos. Utilice la columna Nº de la conciliación para reimportar números libres anteriores.'
    : siguiente !== correlativoActual ? `El próximo correlativo OP cambiará de ${correlativoActual} a ${siguiente}.` : '';
  const revision = hashTexto(JSON.stringify({
    entorno: db.entorno(), libro: db.idLibro(), periodo: periodo.periodo, pendiente: continuar ? continuar.id : '',
    originales: originales.map((p) => p.id).sort(), actuales: actuales.map(db.limpiar),
    correlativoActual, siguiente, bloqueos
  }));
  return {
    originales, actuales, continuar,
    previa: {
      ...periodo, entorno: db.entorno(), revision, confirmacion: 'REVERTIR ' + periodo.periodo,
      cantidad: originales.length, restantes: actuales.length, pendiente: Boolean(continuar),
      monto_total: redondear2(originales.reduce((suma, p) => suma + (Number(p.monto) || 0), 0)),
      emitidas: originales.filter((p) => p.op_generada === true).length,
      borradores: originales.filter(esBorradorOP).length,
      importaciones: new Set(originales.map((p) => p.importacion_id).filter(Boolean)).size,
      numero_minimo: minimo, numero_maximo: maximo, proximo_correlativo: siguiente,
      aviso_correlativo: aviso, bloqueos, respaldo: continuar ? continuar.respaldo : null
    }
  };
}

function conciliacionPrevisualizarReversion(datos) {
  return db.conBloqueo(() => estadoReversionConciliacion(datos).previa);
}

function registrarReversionEnImportaciones(operacion, originales, usuario) {
  const grupos = {};
  originales.forEach((p) => {
    if (!p.importacion_id) return;
    const grupo = grupos[p.importacion_id] || { filas: 0, monto: 0 };
    grupo.filas++;
    grupo.monto = redondear2(grupo.monto + (Number(p.monto) || 0));
    grupos[p.importacion_id] = grupo;
  });
  db.olvidar('Importaciones');
  const cambios = [];
  Object.keys(grupos).forEach((id) => {
    const original = db.porId('Importaciones', id);
    if (!original) return;
    const reversiones = original.reversiones || [];
    if (reversiones.some((r) => r.operacion === operacion.id)) return;
    cambios.push({ id, cambios: {
      filas_revertidas: (Number(original.filas_revertidas) || 0) + grupos[id].filas,
      reversiones: reversiones.concat([{
        operacion: operacion.id, periodo: operacion.periodo, ...grupos[id],
        cuando: ahoraISO(), usuario: usuario.email
      }])
    } });
  });
  db.actualizarLote('Importaciones', cambios, usuario.email);
}

function conciliacionRevertirMes(datos, usuario) {
  const { periodo } = periodoReversionConciliacion(datos);
  if (datos.confirmacion !== 'REVERTIR ' + periodo) throw new ErrorApp('Escriba la confirmación exacta del período.', 'VALIDACION');
  const motivo = textoSeguro(datos.motivo, 500);
  if (motivo.length < 5) throw new ErrorApp('Explique el motivo de la reversión.', 'VALIDACION');
  return db.conBloqueo(() => {
    db.olvidar('ReversionesConciliacion');
    const repetida = db.leerExistente('ReversionesConciliacion').find((r) =>
      r.periodo === periodo && r.revision === datos.revision && r.estado === 'COMPLETADA');
    if (repetida) return repetida.resultado;
    const estado = estadoReversionConciliacion(datos);
    const previa = estado.previa;
    if (previa.bloqueos.length) throw new ErrorApp(previa.bloqueos.join('\n'), 'ESTADO');
    if (!previa.cantidad) throw new ErrorApp('No hay conciliaciones importadas en ese período.', 'VALIDACION');
    if (!datos.revision || datos.revision !== previa.revision) throw new ErrorApp('El estado del período cambió. Vuelva a previsualizar la reversión.', 'ESTADO');

    let operacion = estado.continuar;
    if (!operacion) {
      const carpeta = carpetaDocumentos('RESPALDOS', hoyISO());
      const nombre = `Antes_reversion_${db.entorno()}_${periodo}_${formatearFecha(new Date(), 'yyyy-MM-dd_HHmmss')}`;
      SpreadsheetApp.flush();
      const copia = DriveApp.getFileById(db.idLibro()).makeCopy(nombre, carpeta);
      const respaldo = { archivo: copia.getId(), url: copia.getUrl() };
      const respaldoPagos = pagosImportadosDelPeriodo(db.leerRespaldo('Pagos', respaldo.archivo), periodo);
      if (hashTexto(JSON.stringify(respaldoPagos.map(db.limpiar))) !== hashTexto(JSON.stringify(estado.originales.map(db.limpiar)))) {
        throw new ErrorApp('El respaldo no coincide con los pagos seleccionados. No se inició la reversión.', 'ESTADO');
      }
      operacion = db.insertar('ReversionesConciliacion', {
        periodo, estado: 'PENDIENTE', revision: datos.revision, motivo, respaldo,
        resumen: { cantidad: previa.cantidad, monto_total: previa.monto_total, emitidas: previa.emitidas }
      }, usuario.email);
      auditar(usuario, 'CONCILIACION', 'INICIAR_REVERSIÓN', operacion.id, { periodo, motivo, respaldo, ...operacion.resumen });
    } else {
      db.actualizar('ReversionesConciliacion', operacion.id, { revision: datos.revision, motivo }, usuario.email);
    }

    // El diario permanece pendiente si una operación posterior falla. Se reanuda con los IDs del mismo respaldo.
    db.eliminarPagosLote(estado.actuales.map((p) => p.id));
    const originalesIds = new Set(estado.originales.map((p) => p.id));
    if (db.leer('Pagos').some((p) => originalesIds.has(p.id))) {
      throw new ErrorApp('La reversión quedó pendiente. Previsualice otra vez para completarla.', 'ESTADO');
    }
    registrarReversionEnImportaciones(operacion, estado.originales, usuario);
    config.invalidar();
    db.olvidar('Config');
    config.guardar('correlativos', Object.assign({}, config.obtener('correlativos'), { op: previa.proximo_correlativo }), usuario.email);
    const resultado = {
      periodo, revertidos: previa.cantidad, monto_total: previa.monto_total,
      proximo_correlativo: previa.proximo_correlativo, respaldo: operacion.respaldo, operacion: operacion.id
    };
    db.olvidar('Auditoria');
    if (!db.primero('Auditoria', (a) => a.accion === 'REVERTIR_MES' && a.registro_id === operacion.id)) {
      auditar(usuario, 'CONCILIACION', 'REVERTIR_MES', operacion.id, { ...resultado, motivo, emitidas: previa.emitidas });
    }
    db.actualizar('ReversionesConciliacion', operacion.id, { estado: 'COMPLETADA', resultado }, usuario.email);
    return resultado;
  });
}
