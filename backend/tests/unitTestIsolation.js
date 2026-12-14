/**
 * Unit-test environment isolation helper.
 * Loads validated non-Redis secrets via config/env.js first, captures any external
 * REDIS_URL in __INITIAL_REDIS_URL for explicit integration tests, then unsets
 * REDIS_URL / REQUIRE_REDIS so standalone unit tests run deterministically.
 */
import '../src/config/env.js';

if (process.env.__INITIAL_REDIS_URL === undefined && process.env.REDIS_URL) {
  process.env.__INITIAL_REDIS_URL = process.env.REDIS_URL;
}

delete process.env.REDIS_URL;
delete process.env.REQUIRE_REDIS;
