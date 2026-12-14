/**
 * Unit-test environment isolation helper.
 * Loads validated non-Redis secrets via config/env.js first, then unsets
 * external REDIS_URL / REQUIRE_REDIS so standalone unit test suites run
 * deterministically without mutating or hanging on a live Redis instance.
 * (Distributed Redis integration behavior is verified explicitly in securityPhase3.test.js.)
 */
import '../src/config/env.js';

delete process.env.REDIS_URL;
delete process.env.REQUIRE_REDIS;
